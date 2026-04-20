// node-sqlite3-wasm es SQLite puro en WebAssembly:
// - No requiere compilacion nativa (adios Visual Studio C++).
// - Funciona en cualquier version de Node (18, 20, 22, 24, ...).
// - API casi identica a better-sqlite3: prepare/run/get/all.
const { Database } = require('node-sqlite3-wasm');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const config = require('./config');
const log = require('./logger');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'ieapes_n1.db');

let _db = null;

function getDb() {
  if (!_db) throw new Error('DB not initialized');
  return _db;
}

/**
 * Helper transaccional compatible con el patron de better-sqlite3.
 * Uso:
 *   const tx = transaction(db, (entries) => { ... });
 *   tx(datos);
 */
function transaction(db, fn) {
  return (...args) => {
    db.exec('BEGIN');
    try {
      const result = fn(...args);
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
}

/**
 * Adaptador: node-sqlite3-wasm solo acepta `stmt.run([args])` (array),
 * pero el codigo de este proyecto esta escrito estilo better-sqlite3
 * (`stmt.run(a, b, c)` variadico). En vez de reescribir ~40 callsites,
 * envolvemos las statements para aceptar ambos estilos.
 */
function _toArgs(args) {
  if (args.length === 0) return undefined;
  if (args.length === 1) {
    const a = args[0];
    if (Array.isArray(a)) return a;
    // Objeto plano = parametros nombrados
    if (a !== null && typeof a === 'object' && Object.getPrototypeOf(a) === Object.prototype) return a;
    return [a];
  }
  return [...args];
}

function _wrapStmt(stmt) {
  const origRun = stmt.run.bind(stmt);
  const origGet = stmt.get.bind(stmt);
  const origAll = stmt.all.bind(stmt);
  stmt.run = (...args) => origRun(_toArgs(args));
  stmt.get = (...args) => origGet(_toArgs(args));
  stmt.all = (...args) => origAll(_toArgs(args));
  return stmt;
}

function initializeDatabase() {
  // Asegurar carpeta
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // Limpiar lock huérfano de una corrida anterior que murió abruptamente
  // (Ctrl+C, cierre de ventana, kill, crash). node-sqlite3-wasm usa una
  // carpeta `<db>.lock` como mutex a nivel de filesystem; si queda stale,
  // el siguiente arranque muere con "database is locked".
  // Como esta app es monoproceso (un solo server Node), es seguro asumir
  // que cualquier .lock existente al arrancar es huérfano.
  const lockPath = `${DB_PATH}.lock`;
  if (fs.existsSync(lockPath)) {
    try {
      fs.rmdirSync(lockPath);
      log.info('Lock huerfano de DB removido (arranque previo no cerro limpio)');
    } catch (err) {
      log.warn(`No se pudo remover ${lockPath}: ${err.message}. Intenta borrarlo a mano.`);
    }
  }

  _db = new Database(DB_PATH);

  // Parchar db.prepare para que devuelva statements con API variadica.
  const origPrepare = _db.prepare.bind(_db);
  _db.prepare = (sql) => _wrapStmt(origPrepare(sql));

  // PRAGMAs soportados por node-sqlite3-wasm.
  // (WAL no se puede usar en WASM porque requiere mmap/file-locking del SO,
  //  asi que dejamos el journal_mode por defecto = DELETE, que funciona bien
  //  para una app de un solo proceso como esta.)
  _db.exec('PRAGMA foreign_keys = ON');
  _db.exec('PRAGMA synchronous = NORMAL');

  createTables();
  migrateDatabase();
  if (config.seed.enabled) seedData();
  else log.info('Seed data desactivado (production o SEED_DATA=false)');

  // Cerrar la DB limpiamente al terminar el proceso (evita que el lock
  // quede colgado y falle el siguiente arranque).
  const shutdown = () => { try { _db && _db.close(); } catch (_) {} process.exit(0); };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return _db;
}

function createTables() {
  _db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      email TEXT UNIQUE,
      username TEXT UNIQUE,
      password TEXT NOT NULL,
      telefono TEXT,
      direccion TEXT,
      foto TEXT,
      ministerio TEXT DEFAULT 'general',
      rol TEXT NOT NULL DEFAULT 'miembro',
      estado TEXT DEFAULT 'activo',
      ultimo_acceso TEXT,
      en_linea INTEGER DEFAULT 0,
      favoritos TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_rol ON users(rol);

    CREATE TABLE IF NOT EXISTS miembros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      telefono TEXT,
      email TEXT,
      direccion TEXT,
      foto TEXT,
      fecha_nacimiento TEXT,
      fecha_bautismo TEXT,
      ministerio TEXT DEFAULT 'general',
      estado_espiritual TEXT DEFAULT 'en_doctrina',
      membresia_activa INTEGER DEFAULT 0,
      notas TEXT,
      cargo TEXT,
      sirve_anio INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS finanzas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      descripcion TEXT,
      monto REAL NOT NULL CHECK(monto >= 0),
      fecha TEXT NOT NULL,
      miembro_id INTEGER,
      nombre_donante TEXT,
      registrado_por INTEGER,
      eliminado INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_finanzas_fecha ON finanzas(fecha);
    CREATE INDEX IF NOT EXISTS idx_finanzas_miembro ON finanzas(miembro_id);

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      accion TEXT NOT NULL,
      entidad TEXT,
      entidad_id INTEGER,
      datos TEXT,
      ip TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_fecha ON audit_log(created_at);

    CREATE TABLE IF NOT EXISTS actividades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      tipo TEXT DEFAULT 'culto',
      fecha TEXT NOT NULL,
      hora TEXT,
      lugar TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inventario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT,
      cantidad INTEGER DEFAULT 1,
      estado TEXT DEFAULT 'bueno',
      ubicacion TEXT,
      fecha_adquisicion TEXT,
      valor REAL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS plan_biblico (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      lectura TEXT NOT NULL,
      fecha TEXT NOT NULL,
      orden INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS progreso_biblico (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_id INTEGER NOT NULL,
      completado INTEGER DEFAULT 0,
      fecha_completado TEXT,
      UNIQUE(user_id, plan_id)
    );

    CREATE TABLE IF NOT EXISTS muro (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      contenido TEXT,
      tipo TEXT DEFAULT 'texto',
      archivo TEXT,
      imagen TEXT,
      reacciones TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS muro_comentarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      muro_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      comentario TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS peticiones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      nombre TEXT NOT NULL,
      peticion TEXT NOT NULL,
      respondida INTEGER DEFAULT 0,
      semana TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chat_mensajes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      de_user_id INTEGER NOT NULL,
      para_user_id INTEGER NOT NULL,
      mensaje TEXT NOT NULL,
      imagen TEXT,
      editado INTEGER DEFAULT 0,
      leido INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_chat_para ON chat_mensajes(para_user_id);
    CREATE INDEX IF NOT EXISTS idx_chat_par ON chat_mensajes(de_user_id, para_user_id);

    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      url TEXT,
      tipo TEXT DEFAULT 'predicacion',
      fecha TEXT NOT NULL,
      serie TEXT,
      subido_por INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS en_vivo (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      activo INTEGER DEFAULT 0,
      iniciado_por INTEGER,
      inicio TEXT,
      fin TEXT
    );

    CREATE TABLE IF NOT EXISTS mensaje_diario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      versiculo TEXT NOT NULL,
      referencia TEXT NOT NULL,
      reflexion TEXT NOT NULL,
      fecha TEXT UNIQUE NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mensaje_comentarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mensaje_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      comentario TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS clase_ninos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      fecha_nacimiento TEXT NOT NULL,
      tutor TEXT,
      telefono_tutor TEXT,
      notas TEXT,
      activo INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS config (
      clave TEXT PRIMARY KEY,
      valor TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cartas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      titulo TEXT NOT NULL,
      contenido TEXT,
      fecha_creacion TEXT,
      firma TEXT,
      sello TEXT,
      creado_por INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS plan_trabajo (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      tipo TEXT DEFAULT 'actividad',
      ministerio TEXT DEFAULT 'general',
      fecha_inicio TEXT,
      fecha_fin TEXT,
      responsable TEXT,
      estado TEXT DEFAULT 'pendiente',
      prioridad TEXT DEFAULT 'normal',
      creado_por INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS plan_estudio (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ministerio TEXT NOT NULL,
      titulo TEXT NOT NULL,
      lema TEXT,
      descripcion TEXT,
      versiculo TEXT,
      referencia TEXT,
      contenido TEXT,
      semana INTEGER,
      anio INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS memorias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      nombre TEXT NOT NULL,
      cargo TEXT NOT NULL,
      anio_inicio INTEGER,
      anio_fin INTEGER,
      descripcion TEXT,
      foto TEXT,
      logros TEXT,
      medalla TEXT DEFAULT 'bronce',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recordatorios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      mensaje TEXT,
      ministerio TEXT DEFAULT 'todos',
      fecha TEXT,
      hora TEXT,
      creado_por INTEGER,
      leido_por TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contactos_favoritos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      contacto_id INTEGER NOT NULL,
      UNIQUE(user_id, contacto_id)
    );

    CREATE TABLE IF NOT EXISTS predicaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      titulo TEXT NOT NULL,
      tipo TEXT DEFAULT 'expositivo',
      texto_base TEXT,
      serie TEXT,
      fecha TEXT,
      contexto_historico TEXT,
      contexto_literario TEXT,
      tema_central TEXT,
      proposicion TEXT,
      audiencia TEXT,
      introduccion TEXT,
      puntos TEXT DEFAULT '[]',
      conclusion TEXT,
      llamado TEXT,
      notas TEXT,
      completado INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT NOT NULL,
      ip TEXT,
      exito INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_login_attempts_id ON login_attempts(identifier, created_at);

    CREATE TABLE IF NOT EXISTS departamentos_config (
      tipo TEXT PRIMARY KEY,
      datos TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT DEFAULT (datetime('now')),
      updated_by INTEGER
    );

    CREATE TABLE IF NOT EXISTS celulas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      zona TEXT NOT NULL,
      lider TEXT,
      dia TEXT,
      fecha_inicio TEXT,
      fecha_fin TEXT,
      tema TEXT,
      objetivo TEXT,
      activo INTEGER DEFAULT 1,
      anio INTEGER DEFAULT 2027,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS musicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      instrumento TEXT,
      activo INTEGER DEFAULT 1,
      orden INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS anuncios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      tema TEXT,
      versiculo TEXT,
      referencia TEXT,
      contenido TEXT,
      fecha TEXT NOT NULL,
      tipo TEXT DEFAULT 'domingo',
      creado_por INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_anuncios_fecha ON anuncios(fecha);

    CREATE TABLE IF NOT EXISTS cultos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      fecha TEXT NOT NULL,
      tipo TEXT DEFAULT 'domingo',
      descripcion TEXT,
      predicador TEXT,
      creado_por INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_cultos_fecha ON cultos(fecha);

    CREATE TABLE IF NOT EXISTS asistencia (
      culto_id INTEGER NOT NULL,
      miembro_id INTEGER NOT NULL,
      presente INTEGER DEFAULT 1,
      PRIMARY KEY (culto_id, miembro_id)
    );

    CREATE TABLE IF NOT EXISTS historial_espiritual (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      miembro_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      descripcion TEXT,
      cargo TEXT,
      fecha TEXT,
      registrado_por INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_historial_miembro ON historial_espiritual(miembro_id);

    CREATE TABLE IF NOT EXISTS proyectos_anio (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      anio INTEGER NOT NULL,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      estado TEXT DEFAULT 'pendiente',
      prioridad TEXT DEFAULT 'media',
      responsable TEXT,
      fecha_inicio TEXT,
      fecha_fin TEXT,
      presupuesto REAL,
      porcentaje INTEGER DEFAULT 0,
      notas TEXT,
      creado_por INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_proyectos_anio ON proyectos_anio(anio);
  `);
}

/**
 * Migraciones sobre bases creadas con la versión anterior (sql.js).
 * Estas ALTER TABLE son idempotentes: se ignoran si la columna ya existe.
 */
function migrateDatabase() {
  const migrations = [
    'ALTER TABLE miembros ADD COLUMN cargo TEXT',
    'ALTER TABLE miembros ADD COLUMN sirve_anio INTEGER DEFAULT 0',
    'ALTER TABLE cartas ADD COLUMN fecha_creacion TEXT',
    'ALTER TABLE cartas ADD COLUMN firma TEXT',
    'ALTER TABLE cartas ADD COLUMN sello TEXT',
    'ALTER TABLE users ADD COLUMN username TEXT',
    "ALTER TABLE users ADD COLUMN favoritos TEXT DEFAULT '[]'",
    'ALTER TABLE users ADD COLUMN foto TEXT',
    'ALTER TABLE muro ADD COLUMN imagen TEXT',
    "ALTER TABLE muro ADD COLUMN reacciones TEXT DEFAULT '{}'",
    'ALTER TABLE chat_mensajes ADD COLUMN imagen TEXT',
    'ALTER TABLE chat_mensajes ADD COLUMN editado INTEGER DEFAULT 0',
    'ALTER TABLE videos ADD COLUMN serie TEXT',
    'ALTER TABLE finanzas ADD COLUMN eliminado INTEGER DEFAULT 0',
  ];
  migrations.forEach(sql => { try { _db.exec(sql); } catch (_) { /* ya aplicada */ } });
}

function getSemanaActual() {
  const now = new Date();
  const inicio = new Date(now.getFullYear(), 0, 1);
  const semana = Math.ceil(((now - inicio) / 86400000 + inicio.getDay() + 1) / 7);
  return `${now.getFullYear()}-S${semana}`;
}

function seedData() {
  const count = _db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (count && count.c > 0) return;

  log.info('Sembrando datos iniciales de DEMO (no usar en produccion)');

  const h = (p) => bcrypt.hashSync(p, config.bcrypt.rounds);
  const hoy = new Date().toISOString().split('T')[0];
  const semana = getSemanaActual();

  const insUser = _db.prepare(
    'INSERT INTO users (nombre,apellido,email,password,rol,ministerio,username) VALUES (?,?,?,?,?,?,?)'
  );

  // Usuarios demo — ¡cámbialos en la primera sesión!
  insUser.run('Pastor', 'Carlos', 'pastor@ieapes.local', h('CambiarEsto!123'), 'pastor', 'general', 'pastor');
  insUser.run('Co-Pastor', 'Ana', 'copastor@ieapes.local', h('CambiarEsto!123'), 'copastor', 'general', 'copastor');
  insUser.run('Secretario', 'Juan', 'secretario@ieapes.local', h('CambiarEsto!123'), 'secretario', 'general', 'secretario');
  insUser.run('Tesorera', 'María', 'tesorero@ieapes.local', h('CambiarEsto!123'), 'tesorero', 'damas', 'tesorero');
  insUser.run('Síndico', 'Roberto', 'sindico@ieapes.local', h('CambiarEsto!123'), 'sindico', 'general', 'sindico');
  insUser.run('Multimedia', 'Diego', 'multimedia@ieapes.local', h('CambiarEsto!123'), 'multimedia', 'general', 'multimedia');
  insUser.run('Pedro', 'García', 'miembro@ieapes.local', h('CambiarEsto!123'), 'miembro', 'jovenes', 'pedroIEAPES');

  const insMiembro = _db.prepare(
    'INSERT INTO miembros (nombre,apellido,telefono,ministerio,estado_espiritual,membresia_activa,cargo,sirve_anio,fecha_nacimiento,fecha_bautismo) VALUES (?,?,?,?,?,?,?,?,?,?)'
  );
  [
    ['Carlos', 'González', '555-1001', 'jovenes', 'bautizado', 1, 'Líder de Jóvenes', 1, '1995-06-15', '2015-04-10'],
    ['Ana', 'Martínez', '555-1002', 'damas', 'bautizado', 1, 'Presidenta de Damas', 1, '1985-03-22', '2010-08-15'],
    ['Luis', 'Pérez', '555-1003', 'jovenes', 'bautizado', 1, 'Músico', 1, '1998-11-08', '2018-01-20'],
    ['María', 'López', '555-1004', 'damas', 'bautizado', 1, 'Maestra de Niños', 1, '1990-07-14', '2012-05-12'],
    ['José', 'Hernández', '555-1005', 'ancianos', 'bautizado', 1, 'Anciano', 1, '1965-01-30', '2000-03-05'],
    ['Rosa', 'Díaz', '555-1006', 'damas', 'en_doctrina', 1, '', 0, '2000-09-18', null],
    ['Pedro', 'Ramírez', '555-1007', 'jovenes', 'en_doctrina', 1, '', 0, '2002-04-25', null],
    ['Elena', 'Torres', '555-1008', 'damas', 'bautizado', 1, 'Secretaria de Damas', 1, '1988-12-03', '2014-07-19'],
  ].forEach(args => insMiembro.run(...args));

  const insFin = _db.prepare('INSERT INTO finanzas (tipo,monto,fecha,nombre_donante,registrado_por) VALUES (?,?,?,?,?)');
  [['diezmo', 500, 'Carlos González'], ['ofrenda', 300, 'Ana Martínez'], ['diezmo', 750, 'Luis Pérez'], ['ofrenda', 200, 'General']]
    .forEach(([tipo, monto, nombre]) => insFin.run(tipo, monto, hoy, nombre, 1));

  const insAct = _db.prepare('INSERT INTO actividades (titulo,tipo,fecha,hora,lugar,descripcion) VALUES (?,?,?,?,?,?)');
  insAct.run('Culto Dominical', 'culto', hoy, '10:00', 'Templo Principal', 'Culto general de la iglesia');
  insAct.run('Reunion de Jovenes', 'reunion', hoy, '18:00', 'Salon Juvenil', 'Reunion semanal');

  const insInv = _db.prepare('INSERT INTO inventario (nombre,descripcion,cantidad,estado,ubicacion) VALUES (?,?,?,?,?)');
  insInv.run('Microfono inalambrico', 'Microfono Shure', 2, 'bueno', 'Templo principal');
  insInv.run('Proyector', 'Proyector Epson', 1, 'bueno', 'Templo principal');
  insInv.run('Sillas plasticas', 'Sillas de plastico blanco', 50, 'bueno', 'Almacen');

  const insPlan = _db.prepare('INSERT INTO plan_biblico (titulo,descripcion,lectura,fecha,orden) VALUES (?,?,?,?,?)');
  [
    ['Génesis 1-3', 'La Creacion', 'Lee Génesis 1 al 3 y reflexiona sobre el origen de todas las cosas.', hoy, 1],
    ['Juan 3:1-21', 'El Nuevo Nacimiento', 'Medita en Juan 3:16 y el significado del amor de Dios.', hoy, 2],
    ['Salmos 23', 'El Buen Pastor', 'El Senor es tu pastor, nada te faltara.', hoy, 3],
  ].forEach(([lectura, titulo, descripcion, fecha, orden]) =>
    insPlan.run(titulo, descripcion, lectura, fecha, orden));

  const insPet = _db.prepare('INSERT INTO peticiones (user_id,nombre,peticion,semana) VALUES (?,?,?,?)');
  insPet.run(1, 'Carlos Gonzalez', 'Oracion por sanidad de mi familia', semana);
  insPet.run(2, 'Ana Martinez', 'Peticion por trabajo y provision', semana);

  const mensajes = [
    ['Porque yo se los pensamientos que tengo acerca de vosotros, dice Jehova', 'Jeremias 29:11', 'Dios tiene planes de bien para tu vida. Confía en Su dirección incluso cuando el camino no está claro.'],
    ['Todo lo puedo en Cristo que me fortalece', 'Filipenses 4:13', 'No estás solo en tus desafíos. Cristo es tu fuerza en cada momento difícil.'],
    ['El Señor es mi pastor; nada me faltará', 'Salmos 23:1', 'Como un buen pastor cuida de sus ovejas, así Dios cuida de cada aspecto de tu vida.'],
  ];
  const dias = [hoy, new Date(Date.now() - 86400000).toISOString().split('T')[0], new Date(Date.now() - 172800000).toISOString().split('T')[0]];
  const insMsg = _db.prepare('INSERT OR IGNORE INTO mensaje_diario (versiculo,referencia,reflexion,fecha) VALUES (?,?,?,?)');
  mensajes.forEach(([v, r, ref], i) => insMsg.run(v, r, ref, dias[i]));

  const insCN = _db.prepare('INSERT INTO clase_ninos (nombre,apellido,fecha_nacimiento,tutor,telefono_tutor) VALUES (?,?,?,?,?)');
  [
    ['Sofia', 'Garcia', '2018-03-15', 'Pedro Garcia', '555-2001'],
    ['Diego', 'Martinez', '2019-07-22', 'Ana Martinez', '555-2002'],
    ['Valentina', 'Lopez', '2017-11-08', 'Jose Lopez', '555-2003'],
    ['Mateo', 'Hernandez', '2020-01-30', 'Rosa Hernandez', '555-2004'],
  ].forEach(n => insCN.run(...n));

  _db.prepare('INSERT INTO videos (titulo,descripcion,url,tipo,fecha,subido_por) VALUES (?,?,?,?,?,?)')
    .run('El Poder de la Fe', 'Predicacion dominical sobre Hebreos 11', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'predicacion', hoy, 6);

  const anioActual = new Date().getFullYear();
  const insPT = _db.prepare('INSERT INTO plan_trabajo (titulo,descripcion,tipo,ministerio,fecha_inicio,fecha_fin,responsable,estado,prioridad,creado_por) VALUES (?,?,?,?,?,?,?,?,?,?)');
  [
    ['Campaña Evangelística Anual', 'Campaña de evangelismo en el parque central.', 'evento', 'general', `${anioActual}-03-15`, `${anioActual}-03-17`, 'Pastor Carlos', 'pendiente', 'alta'],
    ['Retiro Espiritual de Líderes', 'Retiro de un día para ministros y líderes.', 'retiro', 'general', `${anioActual}-04-20`, `${anioActual}-04-20`, 'Pastor Carlos', 'pendiente', 'alta'],
    ['Congreso de Jóvenes', 'Congreso juvenil con predicadores invitados.', 'evento', 'jovenes', `${anioActual}-06-10`, `${anioActual}-06-12`, 'Líder de Jóvenes', 'pendiente', 'normal'],
    ['Día de la Madre', 'Celebración especial para las madres.', 'evento', 'damas', `${anioActual}-05-12`, `${anioActual}-05-12`, 'Ministerio de Damas', 'pendiente', 'normal'],
    ['Escuela Bíblica de Verano', 'Semana para niños y jóvenes.', 'educacion', 'jovenes', `${anioActual}-07-01`, `${anioActual}-07-05`, 'Maestros', 'pendiente', 'normal'],
    ['Aniversario de la Iglesia', 'Celebración de IEAPES N1.', 'evento', 'general', `${anioActual}-09-15`, `${anioActual}-09-15`, 'Pastor Carlos', 'pendiente', 'urgente'],
    ['Mantenimiento del Templo', 'Pintura y reparaciones generales.', 'proyecto', 'sindico', `${anioActual}-02-01`, `${anioActual}-02-28`, 'Síndico Roberto', 'completado', 'normal'],
  ].forEach(args => insPT.run(...args, 1));

  const insCfg = _db.prepare('INSERT INTO config (clave,valor) VALUES (?,?)');
  [
    ['nombre_iglesia', 'Iglesia Evangelica Apostoles y Profetas de El Salvador'],
    ['nombre_app', 'IEAPES N1'],
    ['lema', 'Creciendo en Fe y Unidad'],
    ['versiculo_anual', 'Filipenses 4:13'],
    ['mision', 'Predicar el evangelio de Jesucristo, hacer discipulos y edificar el cuerpo de Cristo.'],
    ['vision', 'Ser una iglesia integra, llena del Espiritu Santo, que transforma vidas.'],
    ['valores', 'Fe, Amor, Unidad, Servicio, Integridad, Adoracion'],
    ['direccion', 'El Salvador'],
    ['color_primario', '#1a3a6b'],
  ].forEach(([k, v]) => insCfg.run(k, v));

  const insMem = _db.prepare('INSERT INTO memorias (tipo,nombre,cargo,anio_inicio,anio_fin,descripcion,medalla) VALUES (?,?,?,?,?,?,?)');
  insMem.run('pastor', 'Pastor Fundador', 'Pastor Principal', 2010, 2020, 'Fundador de IEAPES N1.', 'oro');
  insMem.run('damas', 'Hermana Rosa Martínez', 'Presidenta de Damas', 2010, 2018, 'Primera presidenta del ministerio de damas.', 'plata');
  insMem.run('jovenes', 'Hermano Luis García', 'Presidente de Jóvenes', 2012, 2016, 'Líder de jóvenes fundador.', 'bronce');

  log.info('Datos DEMO sembrados. Credenciales por defecto: CambiarEsto!123 — CAMBIALAS inmediatamente.');
}

module.exports = { getDb, initializeDatabase, getSemanaActual, transaction };
