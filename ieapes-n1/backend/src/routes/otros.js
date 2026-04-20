const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb, getSemanaActual, transaction } = require('../database');
const {
  authenticate, authorize,
  ROLES_VALIDOS, ROLES_LIDERES, ROLES_FINANZAS, ROLES_ADMIN,
} = require('../middleware/auth');
const { strRequired, passwordValida, inEnum, fechaISO, httpError, wrap } = require('../middleware/validate');
const { audit } = require('../middleware/audit');
const config = require('../config');

const router = express.Router();
router.use(authenticate);

// ==============================================================
// CALENDARIO / ACTIVIDADES
// ==============================================================
router.get('/actividades', wrap((req, res) => {
  const db = getDb();
  const { mes, anio } = req.query;
  const mesStr = mes && anio ? `${anio}-${String(mes).padStart(2, '0')}` : null;
  const sql = mesStr
    ? "SELECT * FROM actividades WHERE substr(fecha,1,7)=? ORDER BY fecha,hora"
    : 'SELECT * FROM actividades ORDER BY fecha,hora';
  res.json(mesStr ? db.prepare(sql).all(mesStr) : db.prepare(sql).all());
}));

router.post('/actividades', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { titulo, descripcion, tipo, fecha, hora, lugar } = req.body;
  strRequired(titulo, 'Título', { max: 200 });
  fechaISO(fecha, 'Fecha');
  const r = getDb().prepare(
    'INSERT INTO actividades (titulo,descripcion,tipo,fecha,hora,lugar) VALUES (?,?,?,?,?,?)'
  ).run(titulo, descripcion || null, tipo || 'culto', fecha, hora || null, lugar || null);
  audit(req, 'actividad.create', 'actividades', r.lastInsertRowid);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/actividades/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { titulo, descripcion, tipo, fecha, hora, lugar } = req.body;
  getDb().prepare('UPDATE actividades SET titulo=?,descripcion=?,tipo=?,fecha=?,hora=?,lugar=? WHERE id=?')
    .run(titulo, descripcion || null, tipo, fecha, hora || null, lugar || null, req.params.id);
  res.json({ ok: true });
}));

router.delete('/actividades/:id', authorize('pastor', 'copastor'), wrap((req, res) => {
  getDb().prepare('DELETE FROM actividades WHERE id=?').run(req.params.id);
  audit(req, 'actividad.delete', 'actividades', req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// INVENTARIO
// ==============================================================
router.get('/inventario', wrap((req, res) => {
  res.json(getDb().prepare('SELECT * FROM inventario ORDER BY nombre').all());
}));

router.post('/inventario', authorize('pastor', 'copastor', 'sindico'), wrap((req, res) => {
  const { nombre, descripcion, cantidad, estado, ubicacion, fecha_adquisicion, valor } = req.body;
  strRequired(nombre, 'Nombre', { max: 200 });
  const r = getDb().prepare(
    'INSERT INTO inventario (nombre,descripcion,cantidad,estado,ubicacion,fecha_adquisicion,valor) VALUES (?,?,?,?,?,?,?)'
  ).run(nombre, descripcion || null, cantidad || 1, estado || 'bueno', ubicacion || null, fecha_adquisicion || null, valor || null);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/inventario/:id', authorize('pastor', 'copastor', 'sindico'), wrap((req, res) => {
  const { nombre, descripcion, cantidad, estado, ubicacion, fecha_adquisicion, valor } = req.body;
  getDb().prepare('UPDATE inventario SET nombre=?,descripcion=?,cantidad=?,estado=?,ubicacion=?,fecha_adquisicion=?,valor=? WHERE id=?')
    .run(nombre, descripcion || null, cantidad || 1, estado || 'bueno', ubicacion || null, fecha_adquisicion || null, valor || null, req.params.id);
  res.json({ ok: true });
}));

router.delete('/inventario/:id', authorize('pastor', 'sindico'), wrap((req, res) => {
  getDb().prepare('DELETE FROM inventario WHERE id=?').run(req.params.id);
  audit(req, 'inventario.delete', 'inventario', req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// PLAN BIBLICO
// ==============================================================
router.get('/plan-biblico', wrap((req, res) => {
  const db = getDb();
  const planes = db.prepare('SELECT * FROM plan_biblico ORDER BY orden,fecha').all();
  const progresoStmt = db.prepare('SELECT completado FROM progreso_biblico WHERE user_id=? AND plan_id=?');
  res.json(planes.map(p => ({ ...p, completado: !!(progresoStmt.get(req.user.id, p.id)?.completado) })));
}));

router.post('/plan-biblico', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { titulo, descripcion, lectura, fecha, orden } = req.body;
  strRequired(titulo, 'Título');
  strRequired(lectura, 'Lectura');
  fechaISO(fecha, 'Fecha');
  const r = getDb().prepare(
    'INSERT INTO plan_biblico (titulo,descripcion,lectura,fecha,orden) VALUES (?,?,?,?,?)'
  ).run(titulo, descripcion || null, lectura, fecha, orden || 0);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.delete('/plan-biblico/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM plan_biblico WHERE id=?').run(req.params.id);
  db.prepare('DELETE FROM progreso_biblico WHERE plan_id=?').run(req.params.id);
  res.json({ ok: true });
}));

router.put('/plan-biblico/:id/completar', wrap((req, res) => {
  const db = getDb();
  const userId = req.user.id, planId = req.params.id;
  const hoy = new Date().toISOString().split('T')[0];
  const existe = db.prepare('SELECT id FROM progreso_biblico WHERE user_id=? AND plan_id=?').get(userId, planId);
  if (existe) {
    db.prepare('UPDATE progreso_biblico SET completado=1,fecha_completado=? WHERE user_id=? AND plan_id=?').run(hoy, userId, planId);
  } else {
    db.prepare('INSERT INTO progreso_biblico (user_id,plan_id,completado,fecha_completado) VALUES (?,?,1,?)').run(userId, planId, hoy);
  }
  res.json({ ok: true });
}));

// ==============================================================
// CLASE NINOS
// ==============================================================
router.get('/clase-ninos', wrap((req, res) => {
  const db = getDb();
  const all = db.prepare("SELECT * FROM clase_ninos WHERE activo=1 ORDER BY nombre,apellido").all();
  const hoy = new Date();
  res.json(all.map(n => {
    let edad = null, diasParaCumple = null;
    if (n.fecha_nacimiento) {
      const nac = new Date(n.fecha_nacimiento);
      edad = hoy.getFullYear() - nac.getFullYear();
      if (hoy.getMonth() < nac.getMonth() || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())) edad--;
      const parts = n.fecha_nacimiento.split('-');
      const cumple = new Date(hoy.getFullYear(), parseInt(parts[1]) - 1, parseInt(parts[2]));
      diasParaCumple = Math.ceil((cumple - hoy) / 86400000);
      if (diasParaCumple < 0) diasParaCumple += 365;
    }
    return { ...n, edad, diasParaCumple };
  }));
}));

router.post('/clase-ninos', authorize(...ROLES_LIDERES), wrap((req, res) => {
  const { nombre, apellido, fecha_nacimiento, tutor, telefono_tutor, notas } = req.body;
  strRequired(nombre, 'Nombre');
  strRequired(apellido, 'Apellido');
  fechaISO(fecha_nacimiento, 'Fecha de nacimiento');
  const r = getDb().prepare(
    'INSERT INTO clase_ninos (nombre,apellido,fecha_nacimiento,tutor,telefono_tutor,notas) VALUES (?,?,?,?,?,?)'
  ).run(nombre, apellido, fecha_nacimiento, tutor || null, telefono_tutor || null, notas || null);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/clase-ninos/:id', authorize(...ROLES_LIDERES), wrap((req, res) => {
  const { nombre, apellido, fecha_nacimiento, tutor, telefono_tutor, notas } = req.body;
  getDb().prepare('UPDATE clase_ninos SET nombre=?,apellido=?,fecha_nacimiento=?,tutor=?,telefono_tutor=?,notas=? WHERE id=?')
    .run(nombre, apellido, fecha_nacimiento, tutor || null, telefono_tutor || null, notas || null, req.params.id);
  res.json({ ok: true });
}));

router.delete('/clase-ninos/:id', authorize(...ROLES_LIDERES), wrap((req, res) => {
  getDb().prepare('UPDATE clase_ninos SET activo=0 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// CARTAS
// ==============================================================
router.get('/cartas', wrap((req, res) => {
  res.json(getDb().prepare(
    'SELECT c.*, u.nombre as creador FROM cartas c LEFT JOIN users u ON c.creado_por=u.id ORDER BY c.created_at DESC'
  ).all());
}));

router.post('/cartas', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { tipo, titulo, contenido, fecha_creacion, firma, sello } = req.body;
  strRequired(tipo, 'Tipo');
  strRequired(titulo, 'Título');
  const r = getDb().prepare(
    'INSERT INTO cartas (tipo,titulo,contenido,fecha_creacion,firma,sello,creado_por) VALUES (?,?,?,?,?,?,?)'
  ).run(tipo, titulo, contenido || null, fecha_creacion || new Date().toISOString().split('T')[0], firma || null, sello || null, req.user.id);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/cartas/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { tipo, titulo, contenido, fecha_creacion, firma, sello } = req.body;
  getDb().prepare('UPDATE cartas SET tipo=?,titulo=?,contenido=?,fecha_creacion=?,firma=?,sello=? WHERE id=?')
    .run(tipo, titulo, contenido || null, fecha_creacion || null, firma || null, sello || null, req.params.id);
  res.json({ ok: true });
}));

router.delete('/cartas/:id', authorize('pastor', 'secretario'), wrap((req, res) => {
  getDb().prepare('DELETE FROM cartas WHERE id=?').run(req.params.id);
  audit(req, 'carta.delete', 'cartas', req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// PLAN DE TRABAJO
// ==============================================================
router.get('/plan-trabajo', authorize(...ROLES_LIDERES), wrap((req, res) => {
  const db = getDb();
  const { ministerio, estado, tipo } = req.query;
  const conds = [];
  const params = [];
  if (ministerio && ministerio !== 'todos') { conds.push('ministerio=?'); params.push(ministerio); }
  if (estado && estado !== 'todos') { conds.push('estado=?'); params.push(estado); }
  if (tipo && tipo !== 'todos') { conds.push('tipo=?'); params.push(tipo); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  res.json(db.prepare(`SELECT * FROM plan_trabajo ${where} ORDER BY fecha_inicio,prioridad`).all(...params));
}));

router.post('/plan-trabajo', authorize('pastor', 'copastor'), wrap((req, res) => {
  const { titulo, descripcion, tipo, ministerio, fecha_inicio, fecha_fin, responsable, estado, prioridad } = req.body;
  strRequired(titulo, 'Título');
  const r = getDb().prepare(
    'INSERT INTO plan_trabajo (titulo,descripcion,tipo,ministerio,fecha_inicio,fecha_fin,responsable,estado,prioridad,creado_por) VALUES (?,?,?,?,?,?,?,?,?,?)'
  ).run(titulo, descripcion || null, tipo || 'actividad', ministerio || 'general',
    fecha_inicio || null, fecha_fin || null, responsable || null,
    estado || 'pendiente', prioridad || 'normal', req.user.id);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/plan-trabajo/:id', authorize('pastor', 'copastor'), wrap((req, res) => {
  const { titulo, descripcion, tipo, ministerio, fecha_inicio, fecha_fin, responsable, estado, prioridad } = req.body;
  getDb().prepare('UPDATE plan_trabajo SET titulo=?,descripcion=?,tipo=?,ministerio=?,fecha_inicio=?,fecha_fin=?,responsable=?,estado=?,prioridad=? WHERE id=?')
    .run(titulo, descripcion || null, tipo || 'actividad', ministerio || 'general',
      fecha_inicio || null, fecha_fin || null, responsable || null,
      estado || 'pendiente', prioridad || 'normal', req.params.id);
  res.json({ ok: true });
}));

router.put('/plan-trabajo/:id/estado', authorize(...ROLES_LIDERES), wrap((req, res) => {
  const { estado } = req.body;
  getDb().prepare('UPDATE plan_trabajo SET estado=? WHERE id=?').run(estado, req.params.id);
  res.json({ ok: true });
}));

router.delete('/plan-trabajo/:id', authorize('pastor', 'copastor'), wrap((req, res) => {
  getDb().prepare('DELETE FROM plan_trabajo WHERE id=?').run(req.params.id);
  audit(req, 'plan_trabajo.delete', 'plan_trabajo', req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// USUARIOS (admin)
// ==============================================================
router.get('/usuarios', authorize(...ROLES_ADMIN), wrap((req, res) => {
  res.json(getDb().prepare(
    'SELECT id,nombre,apellido,email,username,rol,ministerio,telefono,estado,en_linea,ultimo_acceso,created_at FROM users ORDER BY nombre'
  ).all());
}));

router.put('/usuarios/:id', authorize(...ROLES_ADMIN), wrap((req, res) => {
  const { nombre, apellido, email, username, rol, ministerio, telefono, estado } = req.body;
  strRequired(nombre, 'Nombre');
  strRequired(apellido, 'Apellido');
  if (rol) inEnum(rol, ROLES_VALIDOS, 'Rol');
  // Solo pastor puede ascender a pastor
  if (rol === 'pastor' && req.user.rol !== 'pastor') throw httpError(403, 'Solo un pastor puede asignar rol pastor');
  getDb().prepare('UPDATE users SET nombre=?,apellido=?,email=?,username=?,rol=?,ministerio=?,telefono=?,estado=? WHERE id=?')
    .run(nombre, apellido, email || null, username ? String(username).toLowerCase() : null, rol, ministerio, telefono || null, estado || 'activo', req.params.id);
  audit(req, 'user.update', 'users', req.params.id, { rol });
  res.json({ ok: true });
}));

router.put('/usuarios/:id/password', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { password } = req.body;
  const pass = passwordValida(password);
  // Pastor/copastor pueden resetear cualquiera. Secretario NO puede cambiar pastor/copastor.
  if (req.user.rol === 'secretario') {
    const target = getDb().prepare('SELECT rol FROM users WHERE id=?').get(req.params.id);
    if (!target) throw httpError(404, 'Usuario no encontrado');
    if (['pastor', 'copastor'].includes(target.rol)) {
      throw httpError(403, 'El secretario no puede cambiar la contraseña de pastor/copastor');
    }
  }
  const hash = bcrypt.hashSync(pass, config.bcrypt.rounds);
  getDb().prepare('UPDATE users SET password=? WHERE id=?').run(hash, req.params.id);
  audit(req, 'user.password_reset', 'users', req.params.id);
  res.json({ ok: true });
}));

router.delete('/usuarios/:id', authorize('pastor'), wrap((req, res) => {
  if (parseInt(req.params.id, 10) === req.user.id) throw httpError(400, 'No puedes eliminarte');
  getDb().prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  audit(req, 'user.delete', 'users', req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// CONFIG
// ==============================================================
router.get('/config', wrap((req, res) => {
  const all = getDb().prepare('SELECT clave,valor FROM config').all();
  const result = {};
  all.forEach(c => result[c.clave] = c.valor);
  res.json(result);
}));

router.put('/config', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const db = getDb();
  const upd = db.prepare("UPDATE config SET valor=?, updated_at=datetime('now') WHERE clave=?");
  const ins = db.prepare('INSERT OR IGNORE INTO config (clave,valor) VALUES (?,?)');
  const tx = transaction(db, (entries) => {
    for (const [k, v] of entries) {
      ins.run(k, v);
      upd.run(v, k);
    }
  });
  tx(Object.entries(req.body));
  audit(req, 'config.update', 'config', null, Object.keys(req.body));
  res.json({ ok: true });
}));

// ==============================================================
// DASHBOARD
// Devuelve stats distintas según el rol:
//  - Staff financiero: todos los stats incluyendo ingresosMes.
//  - Staff no financiero (pastor/copastor/secretario/sindico/multimedia/líderes): sin ingresosMes.
//  - Miembro común: solo su info personal + stats público.
// ==============================================================
router.get('/dashboard', wrap((req, res) => {
  const db = getDb();
  const hoy = new Date().toISOString().split('T')[0];
  const mesActual = hoy.substring(0, 7);
  const semana = getSemanaActual();
  const rol = req.user.rol;

  // Info siempre pública para un usuario logueado
  const mensajeHoy = db.prepare('SELECT * FROM mensaje_diario WHERE fecha=?').get(hoy);
  const proximasActs = db.prepare("SELECT * FROM actividades WHERE fecha>=? ORDER BY fecha,hora LIMIT 5").all(hoy);
  const enVivoRow = db.prepare('SELECT * FROM en_vivo WHERE activo=1').get();
  const configItems = db.prepare('SELECT clave,valor FROM config').all();
  const configPublic = {};
  ['nombre_iglesia', 'nombre_app', 'lema', 'versiculo_anual', 'direccion', 'color_primario'].forEach(k => {
    const row = configItems.find(c => c.clave === k);
    if (row) configPublic[k] = row.valor;
  });

  // Si es miembro comun: devolver set reducido (sin estadísticas internas ni financieras)
  if (rol === 'miembro') {
    const misPeticiones = db.prepare('SELECT COUNT(*) as c FROM peticiones WHERE user_id=? AND semana=?')
      .get(req.user.id, semana).c;
    const misDonacionesMes = db.prepare(
      "SELECT COALESCE(SUM(monto),0) as t FROM finanzas WHERE miembro_id=? AND substr(fecha,1,7)=? AND eliminado=0"
    ).get(req.user.id, mesActual).t;
    return res.json({
      stats: { misPeticiones, misDonacionesMes },
      enVivo: !!enVivoRow,
      proximasActs,
      config: configPublic,
      mensajeHoy,
    });
  }

  // Staff (lideres / copastor / pastor / multimedia / etc)
  const totalMiembros = db.prepare("SELECT COUNT(*) as c FROM miembros").get().c;
  const bautizados = db.prepare("SELECT COUNT(*) as c FROM miembros WHERE estado_espiritual='bautizado'").get().c;
  const peticionesSemana = db.prepare('SELECT COUNT(*) as c FROM peticiones WHERE semana=?').get(semana).c;
  const totalVideos = db.prepare('SELECT COUNT(*) as c FROM videos').get().c;
  const ninos = db.prepare('SELECT COUNT(*) as c FROM clase_ninos WHERE activo=1').get().c;
  const usuariosEnLinea = db.prepare('SELECT COUNT(*) as c FROM users WHERE en_linea=1').get().c;

  const stats = {
    totalMiembros, bautizados, peticionesSemana, totalVideos, ninos, usuariosEnLinea,
  };

  // Datos financieros SOLO para roles financieros
  if (ROLES_FINANZAS.includes(rol)) {
    const r = db.prepare(
      "SELECT COALESCE(SUM(CASE WHEN tipo IN ('diezmo','ofrenda','primicia','especial','otro_ingreso') THEN monto ELSE 0 END),0) as ingresos, COALESCE(SUM(CASE WHEN tipo IN ('gasto','egreso','otro_gasto') THEN monto ELSE 0 END),0) as egresos FROM finanzas WHERE substr(fecha,1,7)=? AND eliminado=0"
    ).get(mesActual);
    stats.ingresosMes = r.ingresos;
    stats.egresosMes = r.egresos;
    stats.balanceMes = r.ingresos - r.egresos;
  }

  // Cumpleaños próximos 14 días (solo para staff)
  const proximosCumples = [];
  try {
    const hoyDate = new Date();
    const todosMiembros = db.prepare(
      "SELECT nombre, apellido, fecha_nacimiento FROM miembros WHERE membresia_activa=1 AND fecha_nacimiento IS NOT NULL"
    ).all();
    todosMiembros.forEach(m => {
      const fn = new Date(m.fecha_nacimiento);
      const proxCumple = new Date(hoyDate.getFullYear(), fn.getMonth(), fn.getDate());
      if (proxCumple < hoyDate) proxCumple.setFullYear(proxCumple.getFullYear() + 1);
      const dias = Math.ceil((proxCumple - hoyDate) / 86400000);
      if (dias <= 14) {
        proximosCumples.push({
          nombre: m.nombre,
          apellido: m.apellido,
          fecha_nacimiento: m.fecha_nacimiento,
          dias,
          hoy: dias === 0,
        });
      }
    });
    proximosCumples.sort((a, b) => a.dias - b.dias);
  } catch (_) {}

  res.json({
    stats,
    enVivo: !!enVivoRow,
    proximasActs,
    config: configPublic,
    mensajeHoy,
    proximosCumples,
  });
}));

// ==============================================================
// NOTIFICACIONES
// ==============================================================
router.get('/notificaciones', wrap((req, res) => {
  const db = getDb();
  const userId = req.user.id;
  const items = [];

  const noLeidos = db.prepare('SELECT COUNT(*) as c FROM chat_mensajes WHERE para_user_id=? AND leido=0').get(userId);
  if (noLeidos && noLeidos.c > 0) {
    items.push({
      emoji: '💬', titulo: 'Mensajes nuevos',
      mensaje: `Tienes ${noLeidos.c} mensaje${noLeidos.c > 1 ? 's' : ''} sin leer`,
      nuevo: true, tipo: 'chat',
    });
  }

  // Cumpleaños próximos 3 días
  const hoy = new Date();
  const miembros = db.prepare(
    'SELECT nombre, apellido, fecha_nacimiento FROM miembros WHERE membresia_activa=1 AND fecha_nacimiento IS NOT NULL'
  ).all();
  miembros.forEach(m => {
    try {
      const fn = new Date(m.fecha_nacimiento);
      const proxCumple = new Date(hoy.getFullYear(), fn.getMonth(), fn.getDate());
      if (proxCumple < hoy) proxCumple.setFullYear(proxCumple.getFullYear() + 1);
      const dias = Math.ceil((proxCumple - hoy) / 86400000);
      if (dias <= 3) {
        items.push({
          emoji: '🎂',
          titulo: `Cumpleaños: ${m.nombre} ${m.apellido}`,
          mensaje: dias === 0 ? '¡Hoy es su cumpleaños!' : `Cumpleaños en ${dias} día${dias > 1 ? 's' : ''}`,
          nuevo: dias <= 1,
          tipo: 'cumpleanos',
        });
      }
    } catch (_) {}
  });

  // Actividades de mañana
  const manana = new Date(hoy); manana.setDate(hoy.getDate() + 1);
  const mananaStr = manana.toISOString().slice(0, 10);
  const acts = db.prepare('SELECT titulo, fecha, hora FROM actividades WHERE fecha=?').all(mananaStr);
  acts.forEach(a => items.push({
    emoji: '📅',
    titulo: `Mañana: ${a.titulo}`,
    mensaje: `${a.hora || 'Hora por confirmar'} — No olvides asistir`,
    nuevo: false, tipo: 'actividad',
  }));

  const total = items.filter(n => n.nuevo).length;
  res.json({ total, items });
}));

// ==============================================================
// MEMORIAS
// ==============================================================
router.get('/memorias', wrap((req, res) => {
  res.json(getDb().prepare('SELECT * FROM memorias ORDER BY anio_inicio DESC').all());
}));

router.post('/memorias', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { tipo, nombre, cargo, anio_inicio, anio_fin, descripcion, foto, logros, medalla } = req.body;
  strRequired(tipo, 'Tipo'); strRequired(nombre, 'Nombre'); strRequired(cargo, 'Cargo');
  const r = getDb().prepare(
    'INSERT INTO memorias (tipo,nombre,cargo,anio_inicio,anio_fin,descripcion,foto,logros,medalla) VALUES (?,?,?,?,?,?,?,?,?)'
  ).run(tipo, nombre, cargo, anio_inicio || null, anio_fin || null, descripcion || null, foto || null, logros || null, medalla || 'bronce');
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/memorias/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { tipo, nombre, cargo, anio_inicio, anio_fin, descripcion, foto, logros, medalla } = req.body;
  getDb().prepare('UPDATE memorias SET tipo=?,nombre=?,cargo=?,anio_inicio=?,anio_fin=?,descripcion=?,foto=?,logros=?,medalla=? WHERE id=?')
    .run(tipo, nombre, cargo, anio_inicio || null, anio_fin || null, descripcion || null, foto || null, logros || null, medalla || 'bronce', req.params.id);
  res.json({ ok: true });
}));

router.delete('/memorias/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  getDb().prepare('DELETE FROM memorias WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// PLAN DE ESTUDIO
// ==============================================================
router.get('/plan-estudio', wrap((req, res) => {
  const db = getDb();
  const { ministerio, semana, anio } = req.query;
  const conds = [];
  const params = [];
  if (ministerio) { conds.push("(ministerio=? OR ministerio='todos')"); params.push(ministerio); }
  if (semana) { conds.push('semana=?'); params.push(semana); }
  if (anio) { conds.push('anio=?'); params.push(anio); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  res.json(db.prepare(`SELECT * FROM plan_estudio ${where} ORDER BY anio DESC, semana DESC`).all(...params));
}));

router.post('/plan-estudio', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { ministerio, titulo, lema, descripcion, versiculo, referencia, contenido, semana, anio } = req.body;
  strRequired(ministerio, 'Ministerio'); strRequired(titulo, 'Título');
  const r = getDb().prepare(
    'INSERT INTO plan_estudio (ministerio,titulo,lema,descripcion,versiculo,referencia,contenido,semana,anio) VALUES (?,?,?,?,?,?,?,?,?)'
  ).run(ministerio, titulo, lema || null, descripcion || null, versiculo || null, referencia || null,
    contenido || null, semana || null, anio || new Date().getFullYear());
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/plan-estudio/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  const { ministerio, titulo, lema, descripcion, versiculo, referencia, contenido, semana, anio } = req.body;
  getDb().prepare('UPDATE plan_estudio SET ministerio=?,titulo=?,lema=?,descripcion=?,versiculo=?,referencia=?,contenido=?,semana=?,anio=? WHERE id=?')
    .run(ministerio, titulo, lema || null, descripcion || null, versiculo || null, referencia || null,
      contenido || null, semana || null, anio || new Date().getFullYear(), req.params.id);
  res.json({ ok: true });
}));

router.delete('/plan-estudio/:id', authorize(...ROLES_ADMIN), wrap((req, res) => {
  getDb().prepare('DELETE FROM plan_estudio WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// RECORDATORIOS
// ==============================================================
router.get('/recordatorios', wrap((req, res) => {
  const all = getDb().prepare(
    'SELECT r.*, u.nombre as creador_nombre FROM recordatorios r LEFT JOIN users u ON r.creado_por=u.id ORDER BY r.fecha DESC, r.created_at DESC'
  ).all();
  res.json(all.map(r => {
    let leidos = [];
    try { leidos = JSON.parse(r.leido_por || '[]'); } catch (_) {}
    return { ...r, yo_lei: leidos.includes(req.user.id) };
  }));
}));

router.post('/recordatorios',
  authorize('pastor', 'copastor', 'secretario',
    'lider_jovenes', 'lider_damas', 'lider_caballeros', 'lider_biblica'),
  wrap((req, res) => {
    const { titulo, mensaje, ministerio, fecha, hora } = req.body;
    strRequired(titulo, 'Título');
    const r = getDb().prepare(
      'INSERT INTO recordatorios (titulo,mensaje,ministerio,fecha,hora,creado_por) VALUES (?,?,?,?,?,?)'
    ).run(titulo, mensaje || null, ministerio || 'todos', fecha || null, hora || null, req.user.id);
    res.json({ id: r.lastInsertRowid, ok: true });
  }));

router.put('/recordatorios/:id/leer', wrap((req, res) => {
  const db = getDb();
  const rec = db.prepare('SELECT * FROM recordatorios WHERE id=?').get(req.params.id);
  if (!rec) throw httpError(404, 'No encontrado');
  let leidos = [];
  try { leidos = JSON.parse(rec.leido_por || '[]'); } catch (_) {}
  if (!leidos.includes(req.user.id)) leidos.push(req.user.id);
  db.prepare('UPDATE recordatorios SET leido_por=? WHERE id=?').run(JSON.stringify(leidos), req.params.id);
  res.json({ ok: true });
}));

router.delete('/recordatorios/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  getDb().prepare('DELETE FROM recordatorios WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

// ==============================================================
// FAVORITOS (contactos)
// ==============================================================
router.get('/favoritos', wrap((req, res) => {
  const favs = getDb().prepare(
    'SELECT cf.contacto_id, u.nombre, u.apellido, u.foto, u.rol, u.ministerio, u.en_linea, u.ultimo_acceso FROM contactos_favoritos cf JOIN users u ON cf.contacto_id=u.id WHERE cf.user_id=?'
  ).all(req.user.id);
  res.json(favs);
}));

router.post('/favoritos/:contactoId', wrap((req, res) => {
  const db = getDb();
  const contactoId = parseInt(req.params.contactoId, 10);
  if (!contactoId) throw httpError(400, 'contactoId inválido');
  try {
    db.prepare('INSERT INTO contactos_favoritos (user_id,contacto_id) VALUES (?,?)').run(req.user.id, contactoId);
    res.json({ ok: true, favorito: true });
  } catch (_) {
    db.prepare('DELETE FROM contactos_favoritos WHERE user_id=? AND contacto_id=?').run(req.user.id, contactoId);
    res.json({ ok: true, favorito: false });
  }
}));

// ==============================================================
// AUDIT LOG (solo admin)
// ==============================================================
router.get('/audit-log', authorize(...ROLES_ADMIN), wrap((req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '200', 10), 1000);
  const rows = getDb().prepare(
    `SELECT a.*, u.nombre || ' ' || u.apellido as usuario_nombre, u.rol as usuario_rol
     FROM audit_log a LEFT JOIN users u ON a.user_id=u.id
     ORDER BY a.created_at DESC LIMIT ?`
  ).all(limit);
  res.json(rows);
}));

module.exports = router;
