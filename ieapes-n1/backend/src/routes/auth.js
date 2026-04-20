const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../database');
const { authenticate, authorize, ROLES_VALIDOS, ROLES_ADMIN } = require('../middleware/auth');
const { strRequired, emailValido, passwordValida, inEnum, httpError, wrap } = require('../middleware/validate');
const { audit } = require('../middleware/audit');
const config = require('../config');

const router = express.Router();

// Payload MINIMO en el JWT — la foto y datos pesados se traen por /me.
const makeToken = (user) => jwt.sign(
  { id: user.id, rol: user.rol },
  config.jwt.secret,
  { expiresIn: config.jwt.expiresIn }
);

const userPayload = (u) => ({
  id: u.id, nombre: u.nombre, apellido: u.apellido,
  email: u.email, username: u.username,
  rol: u.rol, ministerio: u.ministerio, foto: u.foto,
});

// === LOGIN ===
// Acepta username o email + password. Sin modos "miembro" vs "líder" separados.
router.post('/login', wrap((req, res) => {
  const { identifier, email, username, password } = req.body;
  const id = (identifier || username || email || '').trim().toLowerCase();
  if (!id || !password) throw httpError(400, 'Usuario/email y contraseña son obligatorios');

  const db = getDb();
  const user = db.prepare(
    "SELECT * FROM users WHERE (LOWER(username)=? OR LOWER(email)=?) AND estado='activo'"
  ).get(id, id);

  // Siempre consumir tiempo de bcrypt para no exponer por timing si el usuario existe.
  // IMPORTANTE: debe ser un hash bcrypt válido de exactamente 60 chars.
  const hashFallback = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
  const ok = user
    ? bcrypt.compareSync(password, user.password)
    : (bcrypt.compareSync(password, hashFallback), false);

  // Registrar intento (best effort)
  try {
    db.prepare('INSERT INTO login_attempts (identifier,ip,exito) VALUES (?,?,?)')
      .run(id, req.ip || null, ok ? 1 : 0);
  } catch (_) {}

  if (!user || !ok) throw httpError(401, 'Usuario o contraseña incorrectos');

  res.json({ token: makeToken(user), user: userPayload(user) });
}));

// === ME ===
router.get('/me', authenticate, wrap((req, res) => {
  const db = getDb();
  const u = db.prepare(
    'SELECT id,nombre,apellido,email,username,rol,ministerio,telefono,direccion,foto,ultimo_acceso FROM users WHERE id=?'
  ).get(req.user.id);
  if (!u) throw httpError(404, 'Usuario no encontrado');
  res.json(u);
}));

// === REGISTER (solo pastor/copastor) ===
// Antes era public-autenticado y sin whitelist de roles — cualquier miembro
// podía crearse a sí mismo como pastor. Ahora requiere rol admin.
router.post('/register', authenticate, authorize(...ROLES_ADMIN), wrap((req, res) => {
  const db = getDb();
  const { nombre, apellido, email, username, password, telefono, direccion, ministerio, rol } = req.body;

  const nom = strRequired(nombre, 'Nombre', { max: 60 });
  const ape = strRequired(apellido, 'Apellido', { max: 60 });
  const pass = passwordValida(password);
  const rolFinal = rol ? inEnum(rol, ROLES_VALIDOS, 'Rol') : 'miembro';

  // Un pastor solo puede crear otros pastores. Un copastor NO puede crear pastores.
  if (rolFinal === 'pastor' && req.user.rol !== 'pastor') {
    throw httpError(403, 'Solo un pastor puede crear otro pastor');
  }

  const emailLimpio = email ? emailValido(email) : null;
  const userLimpio = username ? strRequired(username, 'Username', { max: 40, pattern: /^[a-z0-9_.-]+$/i }).toLowerCase() : null;
  if (!emailLimpio && !userLimpio) throw httpError(400, 'Se requiere email o nombre de usuario');

  const hash = bcrypt.hashSync(pass, config.bcrypt.rounds);

  try {
    const r = db.prepare(
      'INSERT INTO users (nombre,apellido,email,username,password,telefono,direccion,ministerio,rol) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run(
      nom, ape, emailLimpio, userLimpio, hash,
      telefono || null, direccion || null,
      ministerio || 'general', rolFinal,
    );
    audit(req, 'user.create', 'users', r.lastInsertRowid, { rol: rolFinal, username: userLimpio });
    res.json({ id: r.lastInsertRowid, ok: true });
  } catch (e) {
    if (e.message && e.message.includes('UNIQUE')) {
      throw httpError(409, 'El email o nombre de usuario ya existe');
    }
    throw e;
  }
}));

// === UPDATE PROFILE (propio) ===
router.put('/profile', authenticate, wrap((req, res) => {
  const db = getDb();
  const { nombre, apellido, telefono, direccion, ministerio, foto } = req.body;
  const nom = strRequired(nombre, 'Nombre', { max: 60 });
  const ape = strRequired(apellido, 'Apellido', { max: 60 });
  db.prepare('UPDATE users SET nombre=?,apellido=?,telefono=?,direccion=?,ministerio=?,foto=? WHERE id=?')
    .run(nom, ape, telefono || null, direccion || null, ministerio || 'general', foto || null, req.user.id);
  res.json({ ok: true });
}));

// === CAMBIAR CONTRASEÑA (propia) ===
router.put('/password', authenticate, wrap((req, res) => {
  const db = getDb();
  const { current, nueva } = req.body;
  if (!current) throw httpError(400, 'Contraseña actual es obligatoria');
  const nuevaOk = passwordValida(nueva, 'Nueva contraseña');
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  if (!user || !bcrypt.compareSync(current, user.password)) throw httpError(400, 'Contraseña actual incorrecta');
  db.prepare('UPDATE users SET password=? WHERE id=?').run(bcrypt.hashSync(nuevaOk, config.bcrypt.rounds), req.user.id);
  audit(req, 'user.password_change', 'users', req.user.id);
  res.json({ ok: true });
}));

// === LOGOUT (opcional — marca offline) ===
router.post('/logout', authenticate, wrap((req, res) => {
  try {
    getDb().prepare('UPDATE users SET en_linea=0 WHERE id=?').run(req.user.id);
  } catch (_) {}
  res.json({ ok: true });
}));

module.exports = router;
