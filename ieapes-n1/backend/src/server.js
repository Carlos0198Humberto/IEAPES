const config = require('./config'); // carga dotenv y valida JWT_SECRET
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const { initializeDatabase, getDb } = require('./database');
const log = require('./logger');

// node-sqlite3-wasm devuelve lastInsertRowid como BigInt. JSON.stringify
// no serializa BigInt por defecto, asi que le enseñamos a hacerlo como Number.
// (Para valores > 2^53, esto pierde precision, pero los IDs auto-increment
// de SQLite no alcanzan ese rango en la practica de esta aplicacion.)
// eslint-disable-next-line no-extend-native
BigInt.prototype.toJSON = function () { return Number(this); };

const app = express();

// Para que rate-limit y req.ip funcionen detrás de proxies (Railway, ngrok)
app.set('trust proxy', 1);

// === Seguridad HTTP ===
app.use(helmet({
  // CSP la dejamos en 'report-only' por ahora — los assets de producción los sirve la SPA
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// === CORS con whitelist ===
// Solo aplica a /api — los assets estaticos son same-origin y no necesitan CORS.
// (Aplicar CORS a /assets rompe cuando el HTML tiene <script crossorigin>, porque
// el browser manda Origin y el whitelist lo rechaza con 500.)
const corsOptions = {
  origin: (origin, cb) => {
    // Permitir requests sin origin (curl, mobile native, server-to-server)
    if (!origin) return cb(null, true);
    if (config.cors.origins.includes('*')) return cb(null, true);
    if (config.cors.origins.includes(origin)) return cb(null, true);
    // Auto-permitir same-origin (host + puerto del propio backend) para que la
    // misma app sirviendo frontend y API no necesite self-listarse en .env.
    try {
      const u = new URL(origin);
      if (u.port === String(config.port) && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) {
        return cb(null, true);
      }
    } catch (_) { /* origin malformado */ }
    log.warn(`CORS bloqueado: ${origin}`);
    return cb(new Error('Origin no permitido por CORS'));
  },
  credentials: true,
};
app.use('/api', cors(corsOptions));

// === Body parsing ===
// 5 MB es suficiente para subidas de fotos en base64 (que deberían migrarse a archivos)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// === Rate limiting ===
// General: 300 req/15min por IP (suficiente para uso normal de un usuario)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Intenta más tarde.' },
});
// Login: 10 intentos / 15 min — protege contra brute-force
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos de inicio de sesión. Espera unos minutos.' },
});

// === Logger basico de requests (sólo errores y status >= 400) ===
app.use((req, res, next) => {
  const t = Date.now();
  res.on('finish', () => {
    if (res.statusCode >= 400) {
      log.warn(`${req.method} ${req.path} → ${res.statusCode} (${Date.now() - t}ms)`);
    }
  });
  next();
});

// Frontend estático (cuando se sirve junto)
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');

// Servir assets con MIME types explicitos. En Windows, express.static + helmet
// a veces colisionan y terminan con respuestas 500 application/json para
// .js/.css. Este handler manual es mas simple y mas robusto.
const MIME = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
};

// Endpoint de diagnostico — si este responde, estas en el servidor NUEVO.
app.get('/__version', (req, res) => {
  res.json({
    build: 'v2-assets-manual-2026-04-19',
    frontendDist,
    distExists: fs.existsSync(frontendDist),
    indexHtmlExists: fs.existsSync(path.join(frontendDist, 'index.html')),
    assetsDir: fs.existsSync(path.join(frontendDist, 'assets')),
    files: fs.existsSync(path.join(frontendDist, 'assets'))
      ? fs.readdirSync(path.join(frontendDist, 'assets'))
      : [],
  });
});

app.get(/\.(js|mjs|css|html|json|svg|png|jpe?g|ico|woff2?|ttf|map)$/i, (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  // Normalizar ruta, bloquear path traversal
  const rel = path.normalize(req.path).replace(/^(\.\.[\/\\])+/, '');
  const full = path.join(frontendDist, rel);
  console.log(`[assets] ${req.method} ${req.path} -> ${full}`);
  if (!full.startsWith(frontendDist)) return res.status(403).end();
  fs.stat(full, (err, stat) => {
    if (err) {
      console.log(`[assets] stat error: ${err.code} ${err.message}`);
      return next(); // cae al SPA fallback
    }
    if (!stat.isFile()) {
      console.log(`[assets] not a file`);
      return next();
    }
    const ext = path.extname(full).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    console.log(`[assets] OK ${stat.size} bytes, type=${mime}`);
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Content-Length', stat.size);
    fs.createReadStream(full).pipe(res);
  });
});

// === Rutas API ===
app.use('/api/auth/login', loginLimiter);
app.use('/api', apiLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/miembros', require('./routes/miembros'));
app.use('/api/finanzas', require('./routes/finanzas'));
app.use('/api', require('./routes/social'));
app.use('/api/multimedia', require('./routes/multimedia'));
app.use('/api/predicaciones', require('./routes/predicaciones'));
app.use('/api/departamentos', require('./routes/departamentos'));
app.use('/api/anuncios', require('./routes/anuncios'));
app.use('/api/asistencia', require('./routes/asistencia'));
app.use('/api/proyectos', require('./routes/proyectos'));
app.use('/api', require('./routes/otros'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'IEAPES N1', version: '2.0.0' }));

// SPA fallback (todo lo que no sea /api/*)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint no encontrado' });
  const idx = path.join(frontendDist, 'index.html');
  if (fs.existsSync(idx)) return res.sendFile(idx);
  return res.status(404).json({ error: 'Frontend no construido' });
});

// === Manejador de errores centralizado ===
// Usa err.status y err.expose (de validate.js / httpError) para devolver
// mensajes seguros al cliente. Errores no-expose devuelven mensaje genérico.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) log.error(`${req.method} ${req.path}`, err.stack || err.message);
  res.status(status).json({
    error: err.expose ? err.message : (status >= 500 ? 'Error del servidor' : err.message || 'Error'),
  });
});

initializeDatabase();

// Marca usuarios como offline si no tuvieron actividad en los últimos 3 minutos.
// El middleware de auth ya actualiza ultimo_acceso y en_linea=1 en cada request,
// así que este job es el único que los vuelve a 0.
setInterval(() => {
  try {
    const cutoff = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    getDb().prepare('UPDATE users SET en_linea=0 WHERE en_linea=1 AND (ultimo_acceso IS NULL OR ultimo_acceso < ?)').run(cutoff);
  } catch (_) {}
}, 60 * 1000);

app.listen(config.port, () => {
  log.info(`IEAPES N1 backend escuchando en :${config.port} (${config.isProd ? 'production' : 'development'})`);
  log.info('>>> SERVER BUILD: v2-assets-manual (fix MIME 2026-04-19) <<<');
});
