const jwt = require('jsonwebtoken');
const config = require('../config');

// Jerarquía de roles. Mayor número = más privilegios.
const ROLES_NIVEL = {
  pastor: 9,
  copastor: 8,
  secretario: 6,
  tesorero: 6,
  sindico: 6,
  multimedia: 4,
  lider_jovenes: 5,
  lider_damas: 5,
  lider_caballeros: 5,
  lider_biblica: 5,
  presidente_jovenes: 5,
  presidente_senoras: 5,
  presidente_varones: 5,
  directora_biblica: 5,
  miembro: 1,
};

const ROLES_VALIDOS = Object.keys(ROLES_NIVEL);
const ROLES_LIDERES = ['pastor', 'copastor', 'secretario', 'tesorero', 'sindico', 'multimedia',
  'lider_jovenes', 'lider_damas', 'lider_caballeros', 'lider_biblica',
  'presidente_jovenes', 'presidente_senoras', 'presidente_varones', 'directora_biblica'];
const ROLES_FINANZAS = ['pastor', 'copastor', 'tesorero', 'sindico'];
const ROLES_ADMIN = ['pastor', 'copastor'];
const ROLES_PRINT = ['pastor', 'copastor', 'secretario', 'tesorero', 'sindico'];

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token requerido' });
  }
  const token = auth.slice(7);
  try {
    req.user = jwt.verify(token, config.jwt.secret);
  } catch (e) {
    return res.status(401).json({ error: 'Token invalido o expirado' });
  }

  // Update last seen — mejor esfuerzo, no rompe la request si falla.
  try {
    const { getDb } = require('../database');
    getDb().prepare('UPDATE users SET ultimo_acceso=?, en_linea=1 WHERE id=?')
      .run(new Date().toISOString(), req.user.id);
  } catch (_) {}
  next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    next();
  };
}

function authorizeMin(nivel) {
  return (req, res, next) => {
    const userNivel = ROLES_NIVEL[req.user?.rol] || 0;
    if (userNivel < nivel) return res.status(403).json({ error: 'Acceso denegado' });
    next();
  };
}

function canPrint(req, res, next) {
  if (!ROLES_PRINT.includes(req.user?.rol)) {
    return res.status(403).json({ error: 'Sin permiso para imprimir' });
  }
  next();
}

module.exports = {
  authenticate,
  authorize,
  authorizeMin,
  canPrint,
  ROLES_NIVEL,
  ROLES_VALIDOS,
  ROLES_LIDERES,
  ROLES_FINANZAS,
  ROLES_ADMIN,
  ROLES_PRINT,
};
