const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize } = require('../middleware/auth');
const { strRequired, fechaISO, wrap } = require('../middleware/validate');
const { audit } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const ROLES_ADMIN = ['pastor', 'copastor', 'secretario'];

// GET todos los anuncios (más reciente primero)
router.get('/', wrap((req, res) => {
  const { limit = 20, offset = 0 } = req.query;
  const rows = getDb().prepare(
    'SELECT a.*, u.nombre as autor_nombre, u.apellido as autor_apellido FROM anuncios a LEFT JOIN users u ON a.creado_por=u.id ORDER BY a.fecha DESC, a.created_at DESC LIMIT ? OFFSET ?'
  ).all(parseInt(limit), parseInt(offset));
  res.json(rows);
}));

// GET anuncio más reciente (para Dashboard)
router.get('/reciente', wrap((req, res) => {
  const row = getDb().prepare(
    'SELECT a.*, u.nombre as autor_nombre, u.apellido as autor_apellido FROM anuncios a LEFT JOIN users u ON a.creado_por=u.id ORDER BY a.fecha DESC, a.created_at DESC LIMIT 1'
  ).get();
  res.json(row || null);
}));

// GET un anuncio
router.get('/:id', wrap((req, res) => {
  const row = getDb().prepare('SELECT * FROM anuncios WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'No encontrado' });
  res.json(row);
}));

// POST crear anuncio
router.post('/', authorize(...ROLES_ADMIN), wrap((req, res) => {
  const { titulo, tema, versiculo, referencia, contenido, fecha, tipo } = req.body;
  strRequired(titulo, 'Título', { max: 200 });
  fechaISO(fecha, 'Fecha');
  const r = getDb().prepare(
    'INSERT INTO anuncios (titulo,tema,versiculo,referencia,contenido,fecha,tipo,creado_por) VALUES (?,?,?,?,?,?,?,?)'
  ).run(titulo.trim(), tema||null, versiculo||null, referencia||null, contenido||null, fecha, tipo||'domingo', req.user.id);
  audit(req, 'anuncio.create', 'anuncios', r.lastInsertRowid);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

// PUT editar anuncio
router.put('/:id', authorize(...ROLES_ADMIN), wrap((req, res) => {
  const { titulo, tema, versiculo, referencia, contenido, fecha, tipo } = req.body;
  strRequired(titulo, 'Título', { max: 200 });
  getDb().prepare(
    'UPDATE anuncios SET titulo=?,tema=?,versiculo=?,referencia=?,contenido=?,fecha=?,tipo=? WHERE id=?'
  ).run(titulo.trim(), tema||null, versiculo||null, referencia||null, contenido||null, fecha, tipo||'domingo', req.params.id);
  res.json({ ok: true });
}));

// DELETE
router.delete('/:id', authorize('pastor', 'copastor'), wrap((req, res) => {
  getDb().prepare('DELETE FROM anuncios WHERE id=?').run(req.params.id);
  audit(req, 'anuncio.delete', 'anuncios', req.params.id);
  res.json({ ok: true });
}));

module.exports = router;
