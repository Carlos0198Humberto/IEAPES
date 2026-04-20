const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/videos', (req, res) => {
  const db = getDb();
  const { tipo } = req.query;
  let all = db.prepare('SELECT v.*, u.nombre, u.apellido FROM videos v LEFT JOIN users u ON v.subido_por=u.id ORDER BY v.fecha DESC, v.created_at DESC').all();
  if (tipo) all = all.filter(v => v.tipo === tipo);
  res.json(all);
});

router.post('/videos', authorize('pastor','copastor','multimedia'), (req, res) => {
  const db = getDb();
  const { titulo, descripcion, url, tipo, fecha, serie } = req.body;
  const r = db.prepare('INSERT INTO videos (titulo,descripcion,url,tipo,fecha,serie,subido_por) VALUES (?,?,?,?,?,?,?)').run(titulo,descripcion||null,url||null,tipo||'predicacion',fecha||new Date().toISOString().split('T')[0],serie||null,req.user.id);
  res.json({ id:r.lastInsertRowid, ok:true });
});

router.put('/videos/:id', authorize('pastor','copastor','multimedia'), (req, res) => {
  const db = getDb();
  const { titulo, descripcion, url, tipo, fecha, serie } = req.body;
  db.prepare('UPDATE videos SET titulo=?,descripcion=?,url=?,tipo=?,fecha=?,serie=? WHERE id=?').run(titulo,descripcion||null,url||null,tipo,fecha,serie||null,req.params.id);
  res.json({ ok:true });
});

router.delete('/videos/:id', authorize('pastor','copastor','multimedia'), (req, res) => {
  getDb().prepare('DELETE FROM videos WHERE id=?').run(req.params.id);
  res.json({ ok:true });
});

// En vivo
router.get('/en-vivo', (req, res) => {
  const db = getDb();
  const activo = db.prepare('SELECT e.*, u.nombre, u.apellido FROM en_vivo e LEFT JOIN users u ON e.iniciado_por=u.id WHERE e.activo=1').get();
  res.json(activo || null);
});

router.post('/en-vivo/iniciar', authorize('pastor','copastor','multimedia'), (req, res) => {
  const db = getDb();
  // Finalizar cualquier en vivo previo
  db.prepare('UPDATE en_vivo SET activo=0, fin=? WHERE activo=1').run(new Date().toISOString());
  const { titulo } = req.body;
  const r = db.prepare('INSERT INTO en_vivo (titulo,activo,iniciado_por,inicio) VALUES (?,1,?,?)').run(titulo||'Culto en vivo', req.user.id, new Date().toISOString());
  res.json({ id:r.lastInsertRowid, ok:true });
});

router.post('/en-vivo/finalizar', authorize('pastor','copastor','multimedia'), (req, res) => {
  getDb().prepare('UPDATE en_vivo SET activo=0, fin=? WHERE activo=1').run(new Date().toISOString());
  res.json({ ok:true });
});

router.get('/en-vivo/historial', (req, res) => {
  const db = getDb();
  const hist = db.prepare('SELECT e.*, u.nombre FROM en_vivo e LEFT JOIN users u ON e.iniciado_por=u.id ORDER BY e.inicio DESC').all();
  res.json(hist);
});

module.exports = router;
