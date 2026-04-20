const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const current = LEVELS[(process.env.LOG_LEVEL || 'info').toLowerCase()] ?? 2;

const fmt = (lvl, msg, extra) => {
  const ts = new Date().toISOString();
  const base = `[${ts}] ${lvl.toUpperCase()} ${msg}`;
  return extra ? `${base} ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : base;
};

const log = {
  error: (m, e) => current >= 0 && console.error(fmt('error', m, e)),
  warn: (m, e) => current >= 1 && console.warn(fmt('warn', m, e)),
  info: (m, e) => current >= 2 && console.log(fmt('info', m, e)),
  debug: (m, e) => current >= 3 && console.log(fmt('debug', m, e)),
};

module.exports = log;
