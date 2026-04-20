const express = require('express');
const { getDb } = require('../database');
const { authenticate, authorize, ROLES_FINANZAS } = require('../middleware/auth');
const { strRequired, numRequired, fechaISO, inEnum, httpError, wrap } = require('../middleware/validate');
const { audit } = require('../middleware/audit');

const router = express.Router();

const TIPOS_INGRESO = ['diezmo', 'ofrenda', 'primicia', 'especial', 'otro_ingreso'];
const TIPOS_EGRESO = ['gasto', 'egreso', 'otro_gasto'];
const TIPOS_VALIDOS = [...TIPOS_INGRESO, ...TIPOS_EGRESO];

// Todas las rutas autenticadas
router.use(authenticate);

// Listado para selector de donante (staff)
router.get('/miembros-lista', authorize(...ROLES_FINANZAS, 'secretario'), wrap((req, res) => {
  const users = getDb().prepare(
    "SELECT id, nombre, apellido, username, rol, foto FROM users WHERE estado='activo' ORDER BY nombre, apellido"
  ).all();
  res.json(users);
}));

// MIS donaciones — cualquier usuario autenticado ve SOLO las suyas.
router.get('/mias', wrap((req, res) => {
  const rows = getDb().prepare(
    'SELECT id,tipo,descripcion,monto,fecha,nombre_donante,created_at FROM finanzas WHERE miembro_id=? AND eliminado=0 ORDER BY fecha DESC, created_at DESC LIMIT 500'
  ).all(req.user.id);
  res.json(rows);
}));

// Listado global (solo staff financiero)
router.get('/', authorize(...ROLES_FINANZAS), wrap((req, res) => {
  const db = getDb();
  const { mes, anio, tipo, limit } = req.query;

  const conds = ['eliminado=0'];
  const params = [];
  if (mes && anio) {
    conds.push("substr(fecha,1,7)=?");
    params.push(`${anio}-${String(mes).padStart(2, '0')}`);
  }
  if (tipo) {
    inEnum(tipo, TIPOS_VALIDOS, 'Tipo');
    conds.push('tipo=?');
    params.push(tipo);
  }
  const lim = Math.min(parseInt(limit || '1000', 10), 5000);
  const sql = `SELECT * FROM finanzas WHERE ${conds.join(' AND ')} ORDER BY fecha DESC, created_at DESC LIMIT ?`;
  const rows = db.prepare(sql).all(...params, lim);
  res.json(rows);
}));

// Resumen anual (solo staff financiero)
router.get('/resumen', authorize(...ROLES_FINANZAS), wrap((req, res) => {
  const db = getDb();
  const year = String(req.query.anio || new Date().getFullYear());
  const all = db.prepare("SELECT tipo,monto,fecha FROM finanzas WHERE eliminado=0 AND substr(fecha,1,4)=?").all(year);

  const porMes = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, '0');
    const filas = all.filter(f => f.fecha.startsWith(`${year}-${m}`));
    const totalIngresos = filas.filter(f => TIPOS_INGRESO.includes(f.tipo)).reduce((s, f) => s + f.monto, 0);
    const totalEgresos = filas.filter(f => TIPOS_EGRESO.includes(f.tipo)).reduce((s, f) => s + f.monto, 0);
    return { mes: i + 1, totalIngresos, totalEgresos };
  });

  const totalAnioIngresos = all.filter(f => TIPOS_INGRESO.includes(f.tipo)).reduce((s, f) => s + f.monto, 0);
  const totalAnioEgresos = all.filter(f => TIPOS_EGRESO.includes(f.tipo)).reduce((s, f) => s + f.monto, 0);
  const mesActual = String(new Date().getMonth() + 1).padStart(2, '0');
  const estesMes = all.filter(f => f.fecha.startsWith(`${year}-${mesActual}`));
  const totalMesIngresos = estesMes.filter(f => TIPOS_INGRESO.includes(f.tipo)).reduce((s, f) => s + f.monto, 0);
  const totalMesEgresos = estesMes.filter(f => TIPOS_EGRESO.includes(f.tipo)).reduce((s, f) => s + f.monto, 0);

  res.json({ porMes, totalAnioIngresos, totalAnioEgresos, totalMesIngresos, totalMesEgresos });
}));

// POST nuevo movimiento
router.post('/', authorize(...ROLES_FINANZAS), wrap((req, res) => {
  const { tipo, descripcion, monto, fecha, miembro_id, nombre_donante } = req.body;
  inEnum(tipo, TIPOS_VALIDOS, 'Tipo');
  const montoNum = numRequired(monto, 'Monto', { min: 0 });
  if (montoNum <= 0) throw httpError(400, 'Monto debe ser mayor que cero');
  const fechaOk = fecha ? fechaISO(fecha, 'Fecha') : new Date().toISOString().split('T')[0];

  const descr = descripcion ? strRequired(descripcion, 'Descripción', { max: 500 }) : null;
  const donante = nombre_donante ? strRequired(nombre_donante, 'Donante', { max: 100 }) : null;

  const r = getDb().prepare(
    'INSERT INTO finanzas (tipo,descripcion,monto,fecha,miembro_id,nombre_donante,registrado_por) VALUES (?,?,?,?,?,?,?)'
  ).run(tipo, descr, montoNum, fechaOk, miembro_id || null, donante, req.user.id);

  audit(req, 'finanzas.create', 'finanzas', r.lastInsertRowid, { tipo, monto: montoNum });
  res.json({ id: r.lastInsertRowid, ok: true });
}));

// DELETE (soft delete + audit)
router.delete('/:id', authorize('pastor', 'tesorero'), wrap((req, res) => {
  const db = getDb();
  const id = parseInt(req.params.id, 10);
  const row = db.prepare('SELECT * FROM finanzas WHERE id=? AND eliminado=0').get(id);
  if (!row) throw httpError(404, 'Movimiento no encontrado');
  db.prepare('UPDATE finanzas SET eliminado=1 WHERE id=?').run(id);
  audit(req, 'finanzas.delete', 'finanzas', id, { tipo: row.tipo, monto: row.monto });
  res.json({ ok: true });
}));

module.exports = router;
