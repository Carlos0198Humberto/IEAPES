require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';

// JWT_SECRET es OBLIGATORIO — sin fallback inseguro
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  if (isProd) {
    console.error('[FATAL] JWT_SECRET ausente o demasiado corto. Configura una clave de >= 32 chars.');
    process.exit(1);
  } else {
    // Generar uno temporal en dev para que la app arranque, pero avisar.
    const crypto = require('crypto');
    process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
    console.warn('[WARN] JWT_SECRET no definido. Usando uno temporal (sesiones se invalidan al reiniciar).');
  }
}

const config = {
  isProd,
  port: parseInt(process.env.PORT || '3002', 10),
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '12h',
  },
  cors: {
    origins: (process.env.CORS_ORIGINS || '*').split(',').map(s => s.trim()),
  },
  seed: {
    enabled: !isProd && process.env.SEED_DATA !== 'false',
  },
  bcrypt: {
    rounds: isProd ? 12 : 10,
  },
  logLevel: process.env.LOG_LEVEL || 'info',
};

module.exports = config;
