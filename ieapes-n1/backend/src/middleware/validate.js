/**
 * Helpers de validación reutilizables.
 * Filosofía: fallar pronto y devolver mensajes claros en español.
 */

function isStr(v) { return typeof v === 'string' && v.trim().length > 0; }

function strRequired(value, name, opts = {}) {
  if (!isStr(value)) throw httpError(400, `${name} es obligatorio`);
  const trimmed = value.trim();
  if (opts.min && trimmed.length < opts.min) throw httpError(400, `${name} debe tener al menos ${opts.min} caracteres`);
  if (opts.max && trimmed.length > opts.max) throw httpError(400, `${name} no debe superar ${opts.max} caracteres`);
  if (opts.pattern && !opts.pattern.test(trimmed)) throw httpError(400, `${name} tiene formato inválido`);
  return trimmed;
}

function numRequired(value, name, opts = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw httpError(400, `${name} debe ser un número válido`);
  if (opts.min !== undefined && n < opts.min) throw httpError(400, `${name} debe ser >= ${opts.min}`);
  if (opts.max !== undefined && n > opts.max) throw httpError(400, `${name} debe ser <= ${opts.max}`);
  if (opts.int && !Number.isInteger(n)) throw httpError(400, `${name} debe ser entero`);
  return n;
}

function fechaISO(value, name) {
  const s = strRequired(value, name);
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) throw httpError(400, `${name} debe ser YYYY-MM-DD`);
  return s.slice(0, 10);
}

function emailValido(value, name = 'Email') {
  if (!value) return null;
  const s = String(value).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw httpError(400, `${name} no es válido`);
  return s;
}

function passwordValida(value, name = 'Contraseña') {
  const s = String(value || '');
  if (s.length < 8) throw httpError(400, `${name} debe tener al menos 8 caracteres`);
  if (s.length > 128) throw httpError(400, `${name} es demasiado larga`);
  return s;
}

function inEnum(value, allowed, name) {
  if (!allowed.includes(value)) throw httpError(400, `${name} debe ser uno de: ${allowed.join(', ')}`);
  return value;
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  err.expose = true;
  return err;
}

/**
 * Wrapper para handlers async / con throw httpError.
 * Reemplaza try/catch repetido en cada ruta.
 */
function wrap(fn) {
  return (req, res, next) => {
    try {
      const result = fn(req, res, next);
      if (result && typeof result.catch === 'function') {
        result.catch(next);
      }
    } catch (e) {
      next(e);
    }
  };
}

module.exports = {
  isStr,
  strRequired,
  numRequired,
  fechaISO,
  emailValido,
  passwordValida,
  inEnum,
  httpError,
  wrap,
};
