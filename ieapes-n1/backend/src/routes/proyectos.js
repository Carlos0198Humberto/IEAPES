const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize } = require('../middleware/auth');
const { strRequired, wrap } = require('../middleware/validate');
const { audit } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const ROLES_EDIT = ['pastor', 'copastor', 'secretario', 'tesorero', 'sindico'];

// GET todos los años que tienen proyectos
router.get('/anios', wrap((req, res) => {
  const rows = getDb().prepare(
    'SELECT DISTINCT anio FROM proyectos_anio ORDER BY anio DESC'
  ).all();
  res.json(rows.map(r => r.anio));
}));

// GET proyectos de un año
router.get('/', wrap((req, res) => {
  const { anio } = req.query;
  const db = getDb();
  const rows = anio
    ? db.prepare('SELECT * FROM proyectos_anio WHERE anio=? ORDER BY prioridad_orden, created_at').all(
        parseInt(anio)
      )
    : db.prepare('SELECT * FROM proyectos_anio ORDER BY anio DESC, created_at').all();
  res.json(rows);
}));

// GET stats por año
router.get('/stats', wrap((req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT
      anio,
      COUNT(*) as total,
      SUM(CASE WHEN estado='completado' THEN 1 ELSE 0 END) as completados,
      SUM(CASE WHEN estado='en_progreso' THEN 1 ELSE 0 END) as en_progreso,
      SUM(CASE WHEN estado='pendiente' THEN 1 ELSE 0 END) as pendientes,
      SUM(CASE WHEN estado='cancelado' THEN 1 ELSE 0 END) as cancelados,
      ROUND(AVG(porcentaje), 0) as avance_promedio
    FROM proyectos_anio
    GROUP BY anio
    ORDER BY anio DESC
  `).all();
  res.json(rows);
}));

// POST crear proyecto
router.post('/', authorize(...ROLES_EDIT), wrap((req, res) => {
  const { anio, titulo, descripcion, estado, prioridad, responsable, fecha_inicio, fecha_fin, presupuesto, porcentaje, notas } = req.body;
  strRequired(titulo, 'Título', { max: 200 });
  if (!anio || parseInt(anio) < 2027) return res.status(400).json({ error: 'Año inválido (mínimo 2027)' });
  const r = getDb().prepare(
    'INSERT INTO proyectos_anio (anio,titulo,descripcion,estado,prioridad,responsable,fecha_inicio,fecha_fin,presupuesto,porcentaje,notas,creado_por) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
  ).run(
    parseInt(anio), titulo.trim(),
    descripcion || null, estado || 'pendiente', prioridad || 'media',
    responsable || null, fecha_inicio || null, fecha_fin || null,
    presupuesto ? parseFloat(presupuesto) : null,
    parseInt(porcentaje) || 0,
    notas || null, req.user.id
  );
  audit(req, 'proyecto.create', 'proyectos_anio', r.lastInsertRowid);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

// PUT editar proyecto
router.put('/:id', authorize(...ROLES_EDIT), wrap((req, res) => {
  const { anio, titulo, descripcion, estado, prioridad, responsable, fecha_inicio, fecha_fin, presupuesto, porcentaje, notas } = req.body;
  strRequired(titulo, 'Título', { max: 200 });
  getDb().prepare(
    "UPDATE proyectos_anio SET anio=?,titulo=?,descripcion=?,estado=?,prioridad=?,responsable=?,fecha_inicio=?,fecha_fin=?,presupuesto=?,porcentaje=?,notas=?,updated_at=datetime('now') WHERE id=?"
  ).run(
    parseInt(anio), titulo.trim(),
    descripcion || null, estado || 'pendiente', prioridad || 'media',
    responsable || null, fecha_inicio || null, fecha_fin || null,
    presupuesto ? parseFloat(presupuesto) : null,
    parseInt(porcentaje) || 0,
    notas || null, req.params.id
  );
  res.json({ ok: true });
}));

// PATCH solo actualizar porcentaje/estado rápido
router.patch('/:id/avance', authorize(...ROLES_EDIT), wrap((req, res) => {
  const { porcentaje, estado } = req.body;
  const db = getDb();
  if (porcentaje !== undefined) {
    db.prepare("UPDATE proyectos_anio SET porcentaje=?,updated_at=datetime('now') WHERE id=?")
      .run(Math.max(0, Math.min(100, parseInt(porcentaje))), req.params.id);
  }
  if (estado) {
    db.prepare("UPDATE proyectos_anio SET estado=?,updated_at=datetime('now') WHERE id=?")
      .run(estado, req.params.id);
  }
  res.json({ ok: true });
}));

// DELETE
router.delete('/:id', authorize('pastor', 'copastor', 'secretario'), wrap((req, res) => {
  getDb().prepare('DELETE FROM proyectos_anio WHERE id=?').run(req.params.id);
  audit(req, 'proyecto.delete', 'proyectos_anio', req.params.id);
  res.json({ ok: true });
}));

module.exports = router;
