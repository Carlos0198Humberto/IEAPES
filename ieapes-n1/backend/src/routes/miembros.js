const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize, canPrint } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/', (req, res) => {
  const db = getDb();
  const { search, ministerio, estado } = req.query;
  let all = db.prepare('SELECT * FROM miembros ORDER BY nombre,apellido').all();
  if (search) { const s=search.toLowerCase(); all=all.filter(m=>(m.nombre+' '+m.apellido).toLowerCase().includes(s)); }
  if (ministerio) all=all.filter(m=>m.ministerio===ministerio);
  if (estado) all=all.filter(m=>m.estado_espiritual===estado);
  res.json(all);
});

router.get('/stats', (req, res) => {
  const db = getDb();
  const total = db.prepare('SELECT COUNT(*) as c FROM miembros').get().c;
  const bautizados = db.prepare("SELECT COUNT(*) as c FROM miembros WHERE estado_espiritual='bautizado'").get().c;
  const enDoctrina = db.prepare("SELECT COUNT(*) as c FROM miembros WHERE estado_espiritual='en_doctrina'").get().c;
  const conMembresia = db.prepare("SELECT COUNT(*) as c FROM miembros WHERE membresia_activa=1").get().c;
  res.json({ total, bautizados, enDoctrina, conMembresia });
});

router.get('/cumpleanos', (req, res) => {
  const db = getDb();
  const hoy = new Date();
  const all = db.prepare('SELECT * FROM miembros WHERE fecha_nacimiento IS NOT NULL').all();
  const proximos = all.filter(m => {
    if (!m.fecha_nacimiento) return false;
    const parts = m.fecha_nacimiento.split('-');
    if (parts.length < 3) return false;
    const mes = parseInt(parts[1]), dia = parseInt(parts[2]);
    const cumple = new Date(hoy.getFullYear(), mes-1, dia);
    if (cumple < hoy) cumple.setFullYear(hoy.getFullYear()+1);
    const diff = (cumple - hoy) / 86400000;
    return diff >= 0 && diff <= 30;
  }).map(m => {
    const parts = m.fecha_nacimiento.split('-');
    return { ...m, dias_para_cumple: Math.floor((new Date(hoy.getFullYear(), parseInt(parts[1])-1, parseInt(parts[2])) - hoy) / 86400000) };
  }).sort((a,b) => a.dias_para_cumple - b.dias_para_cumple);
  res.json(proximos);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const m = db.prepare('SELECT * FROM miembros WHERE id=?').get(req.params.id);
  if (!m) return res.status(404).json({ error:'No encontrado' });
  res.json(m);
});

router.post('/', authorize('pastor','copastor','secretario'), (req, res) => {
  const db = getDb();
  const { nombre,apellido,telefono,email,direccion,fecha_nacimiento,fecha_bautismo,ministerio,estado_espiritual,membresia_activa,notas,foto,cargo,sirve_anio } = req.body;
  const r = db.prepare('INSERT INTO miembros (nombre,apellido,telefono,email,direccion,fecha_nacimiento,fecha_bautismo,ministerio,estado_espiritual,membresia_activa,notas,foto,cargo,sirve_anio) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(nombre,apellido,telefono||null,email||null,direccion||null,fecha_nacimiento||null,fecha_bautismo||null,ministerio||'general',estado_espiritual||'en_doctrina',membresia_activa?1:0,notas||null,foto||null,cargo||null,sirve_anio?1:0);
  res.json({ id:r.lastInsertRowid, ok:true });
});

router.put('/:id', authorize('pastor','copastor','secretario'), (req, res) => {
  const db = getDb();
  const { nombre,apellido,telefono,email,direccion,fecha_nacimiento,fecha_bautismo,ministerio,estado_espiritual,membresia_activa,notas,foto,cargo,sirve_anio } = req.body;
  db.prepare('UPDATE miembros SET nombre=?,apellido=?,telefono=?,email=?,direccion=?,fecha_nacimiento=?,fecha_bautismo=?,ministerio=?,estado_espiritual=?,membresia_activa=?,notas=?,foto=?,cargo=?,sirve_anio=? WHERE id=?').run(nombre,apellido,telefono||null,email||null,direccion||null,fecha_nacimiento||null,fecha_bautismo||null,ministerio||'general',estado_espiritual||'en_doctrina',membresia_activa?1:0,notas||null,foto||null,cargo||null,sirve_anio?1:0,req.params.id);
  res.json({ ok:true });
});

router.delete('/:id', authorize('pastor','secretario'), (req, res) => {
  getDb().prepare('DELETE FROM miembros WHERE id=?').run(req.params.id);
  res.json({ ok:true });
});

module.exports = router;
