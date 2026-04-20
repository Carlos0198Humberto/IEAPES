const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize } = require('../middleware/auth');
const { strRequired, fechaISO, wrap } = require('../middleware/validate');
const { audit } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const ROLES_REGISTER = ['pastor', 'copastor', 'secretario'];

// ────────────────────────────────────────────────
// CULTOS
// ────────────────────────────────────────────────
router.get('/cultos', wrap((req, res) => {
  const { anio } = req.query;
  const db = getDb();
  let rows;
  if (anio) {
    rows = db.prepare("SELECT * FROM cultos WHERE substr(fecha,1,4)=? ORDER BY fecha DESC").all(String(anio));
  } else {
    rows = db.prepare("SELECT * FROM cultos ORDER BY fecha DESC LIMIT 50").all();
  }
  // Para cada culto agregar conteo de asistentes
  const countStmt = db.prepare('SELECT COUNT(*) as c FROM asistencia WHERE culto_id=? AND presente=1');
  const totalStmt = db.prepare('SELECT COUNT(*) as t FROM miembros WHERE membresia_activa=1');
  const totalMiembros = (totalStmt.get() || {}).t || 0;
  res.json(rows.map(c => ({
    ...c,
    asistentes: (countStmt.get(c.id) || {}).c || 0,
    total_miembros: totalMiembros,
  })));
}));

router.post('/cultos', authorize(...ROLES_REGISTER), wrap((req, res) => {
  const { titulo, fecha, tipo, descripcion, predicador } = req.body;
  strRequired(titulo, 'Título', { max: 200 });
  fechaISO(fecha, 'Fecha');
  const r = getDb().prepare(
    'INSERT INTO cultos (titulo,fecha,tipo,descripcion,predicador,creado_por) VALUES (?,?,?,?,?,?)'
  ).run(titulo.trim(), fecha, tipo||'domingo', descripcion||null, predicador||null, req.user.id);
  audit(req, 'culto.create', 'cultos', r.lastInsertRowid);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/cultos/:id', authorize(...ROLES_REGISTER), wrap((req, res) => {
  const { titulo, fecha, tipo, descripcion, predicador } = req.body;
  getDb().prepare('UPDATE cultos SET titulo=?,fecha=?,tipo=?,descripcion=?,predicador=? WHERE id=?')
    .run(titulo, fecha, tipo||'domingo', descripcion||null, predicador||null, req.params.id);
  res.json({ ok: true });
}));

router.delete('/cultos/:id', authorize('pastor', 'copastor'), wrap((req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM asistencia WHERE culto_id=?').run(req.params.id);
  db.prepare('DELETE FROM cultos WHERE id=?').run(req.params.id);
  audit(req, 'culto.delete', 'cultos', req.params.id);
  res.json({ ok: true });
}));

// ────────────────────────────────────────────────
// ASISTENCIA POR CULTO
// ────────────────────────────────────────────────
router.get('/cultos/:id/asistencia', wrap((req, res) => {
  const db = getDb();
  const cultoId = req.params.id;
  const miembros = db.prepare(
    "SELECT m.id, m.nombre, m.apellido, m.ministerio, m.foto FROM miembros m WHERE m.membresia_activa=1 ORDER BY m.nombre, m.apellido"
  ).all();
  const asistStmt = db.prepare('SELECT presente FROM asistencia WHERE culto_id=? AND miembro_id=?');
  res.json(miembros.map(m => ({
    ...m,
    presente: !!(asistStmt.get(cultoId, m.id)?.presente),
  })));
}));

// Guardar asistencia de un culto (array de {miembro_id, presente})
router.post('/cultos/:id/asistencia', authorize(...ROLES_REGISTER), wrap((req, res) => {
  const db = getDb();
  const cultoId = parseInt(req.params.id);
  const { asistencia } = req.body; // [{ miembro_id, presente }]
  if (!Array.isArray(asistencia)) return res.status(400).json({ error: 'Formato inválido' });

  // Borrar asistencia anterior y reescribir
  db.prepare('DELETE FROM asistencia WHERE culto_id=?').run(cultoId);
  const ins = db.prepare('INSERT INTO asistencia (culto_id, miembro_id, presente) VALUES (?,?,?)');
  asistencia.forEach(({ miembro_id, presente }) => {
    ins.run(cultoId, miembro_id, presente ? 1 : 0);
  });
  audit(req, 'asistencia.save', 'cultos', cultoId, { total: asistencia.length });
  res.json({ ok: true, guardados: asistencia.length });
}));

// ────────────────────────────────────────────────
// HISTORIAL ESPIRITUAL
// ────────────────────────────────────────────────
router.get('/historial/:miembro_id', wrap((req, res) => {
  const rows = getDb().prepare(
    'SELECT h.*, u.nombre as registrado_nombre FROM historial_espiritual h LEFT JOIN users u ON h.registrado_por=u.id WHERE h.miembro_id=? ORDER BY h.fecha DESC, h.created_at DESC'
  ).all(req.params.miembro_id);
  res.json(rows);
}));

router.post('/historial', authorize(...ROLES_REGISTER), wrap((req, res) => {
  const { miembro_id, tipo, descripcion, cargo, fecha } = req.body;
  if (!miembro_id) return res.status(400).json({ error: 'miembro_id requerido' });
  strRequired(tipo, 'Tipo');
  const r = getDb().prepare(
    'INSERT INTO historial_espiritual (miembro_id,tipo,descripcion,cargo,fecha,registrado_por) VALUES (?,?,?,?,?,?)'
  ).run(miembro_id, tipo, descripcion||null, cargo||null, fecha||null, req.user.id);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.delete('/historial/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  getDb().prepare('DELETE FROM historial_espiritual WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

module.exports = router;
