const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

const VALID_TIPOS = ['directiva','jovenes','senoras','ancianos','evangelismo','ninos','mantenimiento'];

const DEFAULTS = {
  directiva: [
    { cargo:'Pastor', nombre:'', orden:1 },
    { cargo:'Pastor Auxiliar', nombre:'', orden:2 },
    { cargo:'Secretario', nombre:'', orden:3 },
    { cargo:'Tesorero', nombre:'', orden:4 },
    { cargo:'Síndico', nombre:'', orden:5 },
    { cargo:'Vocal', nombre:'', orden:6 },
    { cargo:'Diácono 1', nombre:'', orden:7 },
    { cargo:'Diácono 2', nombre:'', orden:8 },
    { cargo:'Diácono 3', nombre:'', orden:9 },
    { cargo:'Diácono 4', nombre:'', orden:10 },
  ],
  jovenes: [
    { cargo:'Presidente/a', nombre:'', orden:1 },
    { cargo:'Vicepresidente', nombre:'', orden:2 },
    { cargo:'Secretario', nombre:'', orden:3 },
    { cargo:'Tesorero', nombre:'', orden:4 },
    { cargo:'Síndico', nombre:'', orden:5 },
    { cargo:'Vocal 1', nombre:'', orden:6 },
    { cargo:'Vocal 2', nombre:'', orden:7 },
    { cargo:'Vocal 3', nombre:'', orden:8 },
  ],
  senoras: [
    { cargo:'Presidente/a', nombre:'', orden:1 },
    { cargo:'Vicepresidente', nombre:'', orden:2 },
    { cargo:'Secretario', nombre:'', orden:3 },
    { cargo:'Tesorero', nombre:'', orden:4 },
    { cargo:'Síndico', nombre:'', orden:5 },
    { cargo:'Vocal 1', nombre:'', orden:6 },
    { cargo:'Vocal 2', nombre:'', orden:7 },
    { cargo:'Vocal 3', nombre:'', orden:8 },
  ],
  ancianos: [
    { cargo:'Presidente/a', nombre:'', orden:1 },
    { cargo:'Vicepresidente', nombre:'', orden:2 },
    { cargo:'Secretario', nombre:'', orden:3 },
    { cargo:'Tesorero', nombre:'', orden:4 },
    { cargo:'Síndico', nombre:'', orden:5 },
    { cargo:'Vocal 1', nombre:'', orden:6 },
    { cargo:'Vocal 2', nombre:'', orden:7 },
    { cargo:'Vocal 3', nombre:'', orden:8 },
  ],
  evangelismo: [
    { cargo:'Presidente', nombre:'', orden:1 },
    { cargo:'Vicepresidente', nombre:'', orden:2 },
    { cargo:'Secretario', nombre:'', orden:3 },
    { cargo:'Tesorero', nombre:'', orden:4 },
    { cargo:'Vocal', nombre:'', orden:5 },
  ],
  ninos: [
    { cargo:'Presidente', nombre:'', orden:1 },
    { cargo:'Vicepresidente', nombre:'', orden:2 },
    { cargo:'Secretario', nombre:'', orden:3 },
    { cargo:'Tesorero', nombre:'', orden:4 },
    { cargo:'Vocal', nombre:'', orden:5 },
  ],
  mantenimiento: [
    { cargo:'Coordinador', nombre:'', orden:1 },
    { cargo:'Ayudante 1', nombre:'', orden:2 },
    { cargo:'Ayudante 2', nombre:'', orden:3 },
    { cargo:'Ayudante 3', nombre:'', orden:4 },
    { cargo:'Ayudante 4', nombre:'', orden:5 },
  ],
};

// ──────────────────────────────────────────────
// CÉLULAS
// ──────────────────────────────────────────────
router.get('/celulas', wrap((req, res) => {
  const rows = getDb().prepare('SELECT * FROM celulas WHERE activo=1 ORDER BY zona, anio').all();
  res.json(rows);
}));

router.post('/celulas', authorize('pastor','copastor','secretario'), wrap((req, res) => {
  const { zona, lider, dia, fecha_inicio, fecha_fin, tema, objetivo, anio } = req.body;
  if (!zona || !zona.trim()) return res.status(400).json({ error: 'Zona requerida' });
  const anioNum = parseInt(anio) || 2027;
  const r = getDb().prepare(
    'INSERT INTO celulas (zona,lider,dia,fecha_inicio,fecha_fin,tema,objetivo,anio) VALUES (?,?,?,?,?,?,?,?)'
  ).run(zona.trim(), lider||null, dia||null, fecha_inicio||null, fecha_fin||null, tema||null, objetivo||null, anioNum);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/celulas/:id', authorize('pastor','copastor','secretario'), wrap((req, res) => {
  const { zona, lider, dia, fecha_inicio, fecha_fin, tema, objetivo, anio } = req.body;
  const anioNum = parseInt(anio) || 2027;
  getDb().prepare(
    'UPDATE celulas SET zona=?,lider=?,dia=?,fecha_inicio=?,fecha_fin=?,tema=?,objetivo=?,anio=? WHERE id=?'
  ).run(zona, lider||null, dia||null, fecha_inicio||null, fecha_fin||null, tema||null, objetivo||null, anioNum, req.params.id);
  res.json({ ok: true });
}));

router.delete('/celulas/:id', authorize('pastor','copastor'), wrap((req, res) => {
  getDb().prepare('UPDATE celulas SET activo=0 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

// ──────────────────────────────────────────────
// MÚSICOS
// ──────────────────────────────────────────────
router.get('/musicos', wrap((req, res) => {
  const rows = getDb().prepare('SELECT * FROM musicos WHERE activo=1 ORDER BY orden, nombre').all();
  res.json(rows);
}));

router.post('/musicos', authorize('pastor','copastor','secretario'), wrap((req, res) => {
  const { nombre, instrumento } = req.body;
  if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'Nombre requerido' });
  const max = getDb().prepare('SELECT MAX(orden) as m FROM musicos').get();
  const orden = ((max && max.m) || 0) + 1;
  const r = getDb().prepare('INSERT INTO musicos (nombre,instrumento,orden) VALUES (?,?,?)').run(nombre.trim(), instrumento||null, orden);
  res.json({ id: r.lastInsertRowid, ok: true });
}));

router.put('/musicos/:id', authorize('pastor','copastor','secretario'), wrap((req, res) => {
  const { nombre, instrumento } = req.body;
  getDb().prepare('UPDATE musicos SET nombre=?,instrumento=? WHERE id=?').run(nombre, instrumento||null, req.params.id);
  res.json({ ok: true });
}));

router.delete('/musicos/:id', authorize('pastor','copastor'), wrap((req, res) => {
  getDb().prepare('UPDATE musicos SET activo=0 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
}));

// ──────────────────────────────────────────────
// DIRECTIVOS (posiciones por departamento)
// Estas rutas deben ir DESPUÉS de /celulas y /musicos
// ──────────────────────────────────────────────
router.get('/:tipo', wrap((req, res) => {
  const tipo = req.params.tipo;
  if (!VALID_TIPOS.includes(tipo)) return res.status(404).json({ error: 'Departamento inválido' });
  const row = getDb().prepare('SELECT datos FROM departamentos_config WHERE tipo=?').get(tipo);
  if (!row) return res.json(DEFAULTS[tipo] || []);
  try { res.json(JSON.parse(row.datos)); }
  catch { res.json(DEFAULTS[tipo] || []); }
}));

router.put('/:tipo', authorize('pastor','copastor','secretario'), wrap((req, res) => {
  const tipo = req.params.tipo;
  if (!VALID_TIPOS.includes(tipo)) return res.status(404).json({ error: 'Departamento inválido' });
  const datos = JSON.stringify(req.body.datos || []);
  const existing = getDb().prepare('SELECT tipo FROM departamentos_config WHERE tipo=?').get(tipo);
  if (existing) {
    getDb().prepare('UPDATE departamentos_config SET datos=?,updated_at=datetime("now"),updated_by=? WHERE tipo=?').run(datos, req.user.id, tipo);
  } else {
    getDb().prepare('INSERT INTO departamentos_config (tipo,datos,updated_by) VALUES (?,?,?)').run(tipo, datos, req.user.id);
  }
  res.json({ ok: true });
}));

module.exports = router;
