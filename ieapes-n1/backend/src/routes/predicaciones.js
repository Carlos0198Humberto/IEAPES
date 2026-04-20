const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { authenticate } = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(authenticate);

// GET mis predicaciones
router.get('/', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM predicaciones WHERE user_id=? ORDER BY updated_at DESC').all(req.user.id);
  res.json(rows);
});

// GET una predicación
router.get('/:id', (req, res) => {
  const db = getDb();
  const pred = db.prepare('SELECT * FROM predicaciones WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!pred) return res.status(404).json({ error: 'No encontrada' });
  res.json(pred);
});

// POST nueva predicación
router.post('/', (req, res) => {
  const db = getDb();
  const {
    titulo, tipo, texto_base, serie, fecha,
    contexto_historico, contexto_literario, tema_central,
    proposicion, audiencia, introduccion, puntos,
    conclusion, llamado, notas, completado
  } = req.body;

  if (!titulo) return res.status(400).json({ error: 'El título es requerido' });

  const r = db.prepare(`
    INSERT INTO predicaciones
    (user_id,titulo,tipo,texto_base,serie,fecha,contexto_historico,contexto_literario,
     tema_central,proposicion,audiencia,introduccion,puntos,conclusion,llamado,notas,completado)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    req.user.id, titulo, tipo || 'expositivo', texto_base || null, serie || null, fecha || null,
    contexto_historico || null, contexto_literario || null, tema_central || null,
    proposicion || null, audiencia || null, introduccion || null,
    JSON.stringify(puntos || []), conclusion || null, llamado || null,
    notas || null, completado ? 1 : 0
  );
  res.json({ id: r.lastInsertRowid, ok: true });
});

// PUT actualizar predicación
router.put('/:id', (req, res) => {
  const db = getDb();
  const pred = db.prepare('SELECT * FROM predicaciones WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!pred) return res.status(404).json({ error: 'No encontrada' });

  const {
    titulo, tipo, texto_base, serie, fecha,
    contexto_historico, contexto_literario, tema_central,
    proposicion, audiencia, introduccion, puntos,
    conclusion, llamado, notas, completado
  } = req.body;

  db.prepare(`
    UPDATE predicaciones SET
    titulo=?,tipo=?,texto_base=?,serie=?,fecha=?,contexto_historico=?,contexto_literario=?,
    tema_central=?,proposicion=?,audiencia=?,introduccion=?,puntos=?,conclusion=?,llamado=?,
    notas=?,completado=?,updated_at=datetime('now')
    WHERE id=? AND user_id=?
  `).run(
    titulo, tipo, texto_base || null, serie || null, fecha || null,
    contexto_historico || null, contexto_literario || null, tema_central || null,
    proposicion || null, audiencia || null, introduccion || null,
    JSON.stringify(puntos || []), conclusion || null, llamado || null,
    notas || null, completado ? 1 : 0,
    req.params.id, req.user.id
  );
  res.json({ ok: true });
});

// DELETE predicación
router.delete('/:id', (req, res) => {
  const db = getDb();
  const pred = db.prepare('SELECT * FROM predicaciones WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!pred) return res.status(404).json({ error: 'No encontrada' });
  db.prepare('DELETE FROM predicaciones WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
