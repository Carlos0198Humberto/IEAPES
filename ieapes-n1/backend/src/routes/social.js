const express = require('express');
const { getDb } = require('../database');
const { authenticate } = require('../middleware/auth');
const { getSemanaActual } = require('../database');
const router = express.Router();
router.use(authenticate);

// === MURO SOCIAL ===
router.get('/muro', (req, res) => {
  const db = getDb();
  const posts = db.prepare('SELECT m.*, u.nombre, u.apellido, u.foto, u.rol FROM muro m JOIN users u ON m.user_id=u.id ORDER BY m.created_at DESC').all();
  const result = posts.map(p => {
    const comentarios = db.prepare('SELECT c.*, u.nombre, u.apellido FROM muro_comentarios c JOIN users u ON c.user_id=u.id WHERE c.muro_id=? ORDER BY c.created_at').all(p.id);
    return { ...p, comentarios };
  });
  res.json(result);
});

router.post('/muro', (req, res) => {
  const db = getDb();
  const { contenido, tipo, archivo, imagen } = req.body;
  const r = db.prepare('INSERT INTO muro (user_id,contenido,tipo,archivo,imagen) VALUES (?,?,?,?,?)').run(req.user.id, contenido||null, tipo||'texto', archivo||null, imagen||null);
  res.json({ id:r.lastInsertRowid, ok:true });
});

router.post('/muro/:id/comentar', (req, res) => {
  const db = getDb();
  const { comentario } = req.body;
  const r = db.prepare('INSERT INTO muro_comentarios (muro_id,user_id,comentario) VALUES (?,?,?)').run(req.params.id, req.user.id, comentario);
  res.json({ id:r.lastInsertRowid, ok:true });
});

router.delete('/muro/:id', (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM muro WHERE id=?').get(req.params.id);
  if (!post) return res.status(404).json({ error:'No encontrado' });
  const staffRoles = ['pastor','copastor','secretario','tesorero','sindico','multimedia'];
  if (post.user_id !== req.user.id && !staffRoles.includes(req.user.rol)) return res.status(403).json({ error:'Sin permiso' });
  db.prepare('DELETE FROM muro_comentarios WHERE muro_id=?').run(req.params.id);
  db.prepare('DELETE FROM muro WHERE id=?').run(req.params.id);
  res.json({ ok:true });
});

// === PETICIONES ===
router.get('/peticiones', (req, res) => {
  const db = getDb();
  const semana = getSemanaActual();
  const all = db.prepare('SELECT p.*, u.nombre as user_nombre FROM peticiones p LEFT JOIN users u ON p.user_id=u.id WHERE p.semana=? ORDER BY p.created_at DESC').all(semana);
  res.json(all);
});

router.post('/peticiones', (req, res) => {
  const db = getDb();
  const { peticion } = req.body;
  if (!peticion || typeof peticion !== 'string' || !peticion.trim()) {
    return res.status(400).json({ error: 'La petición es obligatoria' });
  }
  if (peticion.length > 1000) return res.status(400).json({ error: 'La petición es demasiado larga' });
  const semana = getSemanaActual();
  const u = db.prepare('SELECT nombre, apellido FROM users WHERE id=?').get(req.user.id);
  const nombre = `${u?.nombre || ''} ${u?.apellido || ''}`.trim() || 'Anónimo';
  const r = db.prepare('INSERT INTO peticiones (user_id,nombre,peticion,semana) VALUES (?,?,?,?)')
    .run(req.user.id, nombre, peticion.trim(), semana);
  res.json({ id: r.lastInsertRowid, ok: true });
});

router.put('/peticiones/:id/responder', (req, res) => {
  getDb().prepare('UPDATE peticiones SET respondida=1 WHERE id=?').run(req.params.id);
  res.json({ ok:true });
});

router.put('/peticiones/:id', (req, res) => {
  const db = getDb();
  const peticion = db.prepare('SELECT * FROM peticiones WHERE id=?').get(req.params.id);
  if (!peticion) return res.status(404).json({ error:'No encontrada' });
  const esDuenio = peticion.user_id === req.user.id;
  const esPastor = ['pastor','copastor'].includes(req.user.rol);
  if (!esDuenio && !esPastor) return res.status(403).json({ error:'Sin permiso' });
  const { peticion: texto } = req.body;
  db.prepare('UPDATE peticiones SET peticion=? WHERE id=?').run(texto, req.params.id);
  res.json({ ok:true });
});

router.delete('/peticiones/:id', (req, res) => {
  const db = getDb();
  const peticion = db.prepare('SELECT * FROM peticiones WHERE id=?').get(req.params.id);
  if (!peticion) return res.status(404).json({ error:'No encontrada' });
  const esDuenio = peticion.user_id === req.user.id;
  const esPastor = ['pastor','copastor'].includes(req.user.rol);
  if (!esDuenio && !esPastor) return res.status(403).json({ error:'Sin permiso' });
  db.prepare('DELETE FROM peticiones WHERE id=?').run(req.params.id);
  res.json({ ok:true });
});

// === MENSAJE DIARIO ===
router.get('/mensaje-diario', (req, res) => {
  const db = getDb();
  const hoy = new Date().toISOString().split('T')[0];
  const msg = db.prepare('SELECT * FROM mensaje_diario WHERE fecha=?').get(hoy);
  if (!msg) {
    // Generar mensaje del día desde lista predefinida
    const versiculos = [
      { v:'Jehova es mi pastor; nada me faltara', r:'Salmos 23:1', ref:'Dios te guia como pastor fiel. Descansa en Su cuidado hoy.' },
      { v:'Todo lo puedo en Cristo que me fortalece', r:'Filipenses 4:13', ref:'No hay situacion demasiado dificil cuando Cristo es tu fuerza.' },
      { v:'El amor de Dios ha sido derramado en nuestros corazones', r:'Romanos 5:5', ref:'El amor de Dios no es una promesa lejana, es una realidad presente en ti.' },
      { v:'Buscad primeramente el reino de Dios y su justicia', r:'Mateo 6:33', ref:'Cuando pones a Dios primero, todo lo demas toma su lugar correcto.' },
      { v:'Confía en el Señor con todo tu corazón', r:'Proverbios 3:5', ref:'La confianza total en Dios es el camino a la paz verdadera.' },
      { v:'Sean fuertes y valientes. No teman', r:'Josue 1:9', ref:'Dios te llama a ser valiente hoy. El esta contigo.' },
      { v:'Porque de tal manera amo Dios al mundo', r:'Juan 3:16', ref:'El amor de Dios por ti es tan grande que envio a Su Hijo. Ese amor es para ti hoy.' },
    ];
    const idx = Math.floor(Math.random() * versiculos.length);
    const v = versiculos[idx];
    try { db.prepare('INSERT INTO mensaje_diario (versiculo,referencia,reflexion,fecha) VALUES (?,?,?,?)').run(v.v, v.r, v.ref, hoy); } catch(e) {}
    const nuevo = db.prepare('SELECT * FROM mensaje_diario WHERE fecha=?').get(hoy);
    return res.json(nuevo || { versiculo:v.v, referencia:v.r, reflexion:v.ref, fecha:hoy });
  }
  const comentarios = db.prepare('SELECT c.*, u.nombre, u.apellido FROM mensaje_comentarios c JOIN users u ON c.user_id=u.id WHERE c.mensaje_id=? ORDER BY c.created_at').all(msg.id);
  res.json({ ...msg, comentarios });
});

router.post('/mensaje-diario/:id/comentar', (req, res) => {
  const db = getDb();
  const r = db.prepare('INSERT INTO mensaje_comentarios (mensaje_id,user_id,comentario) VALUES (?,?,?)').run(req.params.id, req.user.id, req.body.comentario);
  res.json({ id:r.lastInsertRowid, ok:true });
});

// === CHAT ===
router.get('/chat/:userId', (req, res) => {
  const db = getDb();
  const myId = req.user.id, otherId = parseInt(req.params.userId, 10);
  if (!otherId) return res.status(400).json({ error: 'userId inválido' });
  const limit = Math.min(parseInt(req.query.limit || '200', 10), 1000);
  const msgs = db.prepare(
    'SELECT m.*, u.nombre, u.apellido FROM chat_mensajes m JOIN users u ON m.de_user_id=u.id WHERE (m.de_user_id=? AND m.para_user_id=?) OR (m.de_user_id=? AND m.para_user_id=?) ORDER BY m.created_at DESC LIMIT ?'
  ).all(myId, otherId, otherId, myId, limit).reverse();
  db.prepare('UPDATE chat_mensajes SET leido=1 WHERE para_user_id=? AND de_user_id=?').run(myId, otherId);
  res.json(msgs);
});

router.get('/chat', (req, res) => {
  const db = getDb();
  const myId = req.user.id;
  const users = db.prepare("SELECT id,nombre,apellido,foto,rol,en_linea,ultimo_acceso FROM users WHERE id!=? AND estado='activo' ORDER BY nombre").all(myId);
  const result = users.map(u => {
    const noLeidos = db.prepare('SELECT COUNT(*) as c FROM chat_mensajes WHERE para_user_id=? AND de_user_id=? AND leido=0').get(myId, u.id);
    const ultimo = db.prepare('SELECT mensaje,created_at FROM chat_mensajes WHERE (de_user_id=? AND para_user_id=?) OR (de_user_id=? AND para_user_id=?) ORDER BY created_at DESC').get(myId,u.id,u.id,myId);
    return { ...u, mensajes_no_leidos:noLeidos?.c||0, ultimoMensaje:ultimo };
  });
  res.json(result);
});

router.post('/chat', (req, res) => {
  const db = getDb();
  const { para_user_id, mensaje, imagen } = req.body;
  if (!para_user_id) return res.status(400).json({ error: 'Destinatario requerido' });
  if (parseInt(para_user_id, 10) === req.user.id) return res.status(400).json({ error: 'No puedes enviarte mensajes a ti mismo' });
  if (!mensaje && !imagen) return res.status(400).json({ error: 'Mensaje vacío' });
  if (mensaje && mensaje.length > 2000) return res.status(400).json({ error: 'Mensaje demasiado largo' });
  // Confirmar que el destinatario existe y está activo
  const dest = db.prepare("SELECT id FROM users WHERE id=? AND estado='activo'").get(para_user_id);
  if (!dest) return res.status(404).json({ error: 'Destinatario no encontrado' });
  const r = db.prepare('INSERT INTO chat_mensajes (de_user_id,para_user_id,mensaje,imagen) VALUES (?,?,?,?)')
    .run(req.user.id, para_user_id, mensaje || '', imagen || null);
  res.json({ id: r.lastInsertRowid, ok: true });
});

// === MURO: reacciones ===
router.post('/muro/:id/reaccion', (req, res) => {
  const db = getDb();
  const { tipo } = req.body; // 'orando' | 'animos' | 'valiente'
  const post = db.prepare('SELECT * FROM muro WHERE id=?').get(req.params.id);
  if (!post) return res.status(404).json({ error:'No encontrado' });
  let reacciones = {};
  try { reacciones = JSON.parse(post.reacciones || '{}'); } catch {}
  if (!reacciones[tipo]) reacciones[tipo] = [];
  const userId = req.user.id;
  const idx = reacciones[tipo].indexOf(userId);
  if (idx >= 0) reacciones[tipo].splice(idx, 1); // toggle off
  else reacciones[tipo].push(userId);
  db.prepare('UPDATE muro SET reacciones=? WHERE id=?').run(JSON.stringify(reacciones), req.params.id);
  res.json({ ok:true, reacciones });
});

// === CHAT: edit/delete ===
router.put('/chat/:id', (req, res) => {
  const db = getDb();
  const msg = db.prepare('SELECT * FROM chat_mensajes WHERE id=?').get(req.params.id);
  if (!msg) return res.status(404).json({ error:'No encontrado' });
  if (msg.de_user_id !== req.user.id) return res.status(403).json({ error:'Sin permiso' });
  db.prepare('UPDATE chat_mensajes SET mensaje=?,editado=1 WHERE id=?').run(req.body.mensaje, req.params.id);
  res.json({ ok:true });
});

router.delete('/chat/:id', (req, res) => {
  const db = getDb();
  const msg = db.prepare('SELECT * FROM chat_mensajes WHERE id=?').get(req.params.id);
  if (!msg) return res.status(404).json({ error:'No encontrado' });
  if (msg.de_user_id !== req.user.id && !['pastor','copastor'].includes(req.user.rol)) return res.status(403).json({ error:'Sin permiso' });
  db.prepare('DELETE FROM chat_mensajes WHERE id=?').run(req.params.id);
  res.json({ ok:true });
});

module.exports = router;
