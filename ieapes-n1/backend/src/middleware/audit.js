const { getDb } = require('../database');
const log = require('../logger');

/**
 * Registra una accion en audit_log. Best-effort: nunca rompe la request.
 */
function audit(req, accion, entidad, entidadId, datos) {
  try {
    getDb().prepare('INSERT INTO audit_log (user_id,accion,entidad,entidad_id,datos,ip) VALUES (?,?,?,?,?,?)')
      .run(
        req.user?.id || null,
        accion,
        entidad || null,
        entidadId || null,
        datos ? JSON.stringify(datos).slice(0, 1000) : null,
        req.ip || req.headers['x-forwarded-for'] || null,
      );
  } catch (e) {
    log.warn('audit log falló', e.message);
  }
}

module.exports = { audit };
