import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Users2, TrendingUp, Flame, PlayCircle, Star, Sun, Calendar, Newspaper, MessageCircle, BookOpen, Droplet, Heart, Video, Baby, Cake, Megaphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import api from '../api';

const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

const VERSICULOS_MOTIVACIONALES = [
  { texto: 'Todo lo puedo en Cristo que me fortalece.', referencia: 'Filipenses 4:13' },
  { texto: 'Porque donde dos o tres se reúnen en mi nombre, allí estoy yo en medio de ellos.', referencia: 'Mateo 18:20' },
  { texto: 'El Señor es mi pastor; nada me faltará.', referencia: 'Salmo 23:1' },
  { texto: 'Confía en el Señor con todo tu corazón, y no te apoyes en tu propio entendimiento.', referencia: 'Proverbios 3:5' },
  { texto: 'Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas.', referencia: 'Mateo 6:33' },
  { texto: 'Dios ama al dador alegre.', referencia: '2 Corintios 9:7' },
  { texto: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.', referencia: 'Mateo 11:28' },
  { texto: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo.', referencia: 'Isaías 41:10' },
  { texto: 'El Señor peleará por vosotros, y vosotros estaréis tranquilos.', referencia: 'Éxodo 14:14' },
  { texto: 'Sean gratos los dichos de mi boca y la meditación de mi corazón delante de ti, oh Señor.', referencia: 'Salmo 19:14' },
  { texto: 'Porque nada hay imposible para Dios.', referencia: 'Lucas 1:37' },
  { texto: 'Y sabiduría y conocimiento te serán dados, y aun haciendas, posesiones y honra.', referencia: '2 Crónicas 1:12' },
  { texto: 'La paz os dejo, mi paz os doy; no os la doy como el mundo la da.', referencia: 'Juan 14:27' },
  { texto: 'Echad toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.', referencia: '1 Pedro 5:7' },
  { texto: 'Orad sin cesar.', referencia: '1 Tesalonicenses 5:17' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const esFinanzas = user && ['pastor','copastor','tesorero','sindico'].includes(user.rol);

  const [anuncioReciente, setAnuncioReciente] = useState(null);

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).catch(() => {});
    api.get('/anuncios/reciente').then(r => setAnuncioReciente(r.data)).catch(() => {});
  }, []);

  // Get greeting based on time
  const hora = new Date().getHours();
  let greeting = '¡Buenos días';
  let greetingMsg = 'Que Dios bendiga tu mañana';
  if (hora >= 12 && hora < 18) {
    greeting = '¡Buenas tardes';
    greetingMsg = 'Que sea una tarde bendecida';
  } else if (hora >= 18 || hora < 5) {
    greeting = '¡Buenas noches';
    greetingMsg = 'Que tengas un buen descanso';
  }

  // Get random verse
  const welcomeVerse = useMemo(() => {
    const idx = Math.floor(Math.random() * VERSICULOS_MOTIVACIONALES.length);
    return VERSICULOS_MOTIVACIONALES[idx];
  }, []);

  const stats = data?.stats || {};
  const config = data?.config || {};
  const acts = data?.proximasActs || [];
  const msg = data?.mensajeHoy;
  const cumples = data?.proximosCumples || [];

  const shortcuts = [
    { to:'/muro', icon:Newspaper, label:'Muro', color:'text-primary-600', bg:'bg-primary-50' },
    { to:'/mensaje-diario', icon:Sun, label:'Devocional', color:'text-amber-600', bg:'bg-amber-50' },
    { to:'/peticiones', icon:Heart, label:'Oración', color:'text-rose-600', bg:'bg-rose-50' },
    { to:'/chat', icon:MessageCircle, label:'Chat', color:'text-sky-600', bg:'bg-sky-50' },
    { to:'/multimedia', icon:Video, label:'Videos', color:'text-pink-600', bg:'bg-pink-50' },
    { to:'/calendario', icon:Calendar, label:'Agenda', color:'text-emerald-600', bg:'bg-emerald-50' },
    { to:'/plan-biblico', icon:BookOpen, label:'Biblia', color:'text-violet-600', bg:'bg-violet-50' },
    { to:'/clase-ninos', icon:Baby, label:'Niños', color:'text-orange-600', bg:'bg-orange-50' },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-5 text-white relative overflow-hidden">
        <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-10 select-none pointer-events-none">
          <Logo size={90} />
        </div>
        <div className="relative">
          <p className="text-white/70 text-sm mb-1">{greeting}, {user?.nombre}! {greetingMsg}</p>
          <h2 className="text-xl font-bold">{user?.nombre} {user?.apellido}</h2>
          {config.lema && (
            <p className="text-white/70 text-xs mt-2 italic">"{config.lema}"</p>
          )}
          {data?.enVivo && (
            <div className="mt-3 inline-flex items-center gap-2 bg-red-500/80 px-3 py-1.5 rounded-full text-xs font-bold animate-pulse">
              <span className="w-2 h-2 bg-white rounded-full"/>
              CULTO EN VIVO
            </div>
          )}
        </div>
      </div>

      {/* Daily Verse Card */}
      <div className="card bg-primary-50 border-l-4 border-primary-600">
        <p className="text-xs text-primary-600 font-bold mb-2">VERSÍCULO DE HOY</p>
        <p className="text-sm text-primary-900 italic leading-relaxed mb-2">"{welcomeVerse.texto}"</p>
        <p className="text-xs text-primary-600 font-bold text-right">— {welcomeVerse.referencia}</p>
      </div>

      {/* Stats row */}
      <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 ${esFinanzas ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>
        {[
          { label:'Miembros',   value:stats.totalMiembros??'—',  icon:Users2,     color:'text-primary-600', bg:'bg-primary-50',  to:'/miembros'  },
          { label:'Bautizados', value:stats.bautizados??'—',     icon:Droplet,    color:'text-blue-600',    bg:'bg-blue-50',     to:'/miembros'  },
          ...(esFinanzas ? [{ label:'Ingresos Mes', value:stats.ingresosMes?`$${Number(stats.ingresosMes).toLocaleString()}`:'—', icon:TrendingUp, color:'text-emerald-600', bg:'bg-emerald-50', to:'/finanzas' }] : []),
          { label:'Peticiones', value:stats.peticionesSemana??'—', icon:Flame,    color:'text-rose-600',    bg:'bg-rose-50',     to:'/peticiones'},
          { label:'Videos',     value:stats.totalVideos??'—',    icon:PlayCircle, color:'text-pink-600',    bg:'bg-pink-50',     to:'/multimedia'},
          { label:'Niños',      value:stats.ninos??'—',          icon:Star,       color:'text-amber-600',   bg:'bg-amber-50',    to:'/clase-ninos'},
        ].map((s,i) => {
          const Icon = typeof s.icon === 'string' ? null : s.icon;
          return (
            <Link key={i} to={s.to} className="stat-card hover:shadow-md transition-all active:scale-95">
              <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center mb-2`}>
                {Icon ? <Icon size={17} className={s.color}/> : <span className="text-base">{s.icon}</span>}
              </div>
              <div className="text-xl font-bold text-slate-800">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </Link>
          );
        })}
      </div>

      {/* Daily message preview */}
      {msg && (
        <Link to="/mensaje-diario" className="card-hover block border-l-4 border-primary-600">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center flex-shrink-0"><Sun size={20} className="text-amber-600"/></div>
            <div>
              <p className="text-xs text-primary-600 font-semibold mb-1">DEVOCIONAL DE HOY</p>
              <p className="text-sm text-slate-700 font-medium line-clamp-2 italic">"{msg.versiculo}"</p>
              <p className="text-xs text-gold font-semibold mt-1">— {msg.referencia}</p>
            </div>
          </div>
        </Link>
      )}

      {/* Anuncio / mensaje del domingo */}
      {anuncioReciente && (
        <Link to="/anuncios" className="card-hover block border-l-4 border-amber-500">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center flex-shrink-0"><Megaphone size={20} className="text-amber-600"/></div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-amber-600 font-semibold mb-1">ÚLTIMO MENSAJE</p>
              <p className="text-sm text-slate-800 font-bold line-clamp-1">{anuncioReciente.titulo}</p>
              {anuncioReciente.tema && <p className="text-xs text-slate-500 mt-0.5">{anuncioReciente.tema}</p>}
              {anuncioReciente.versiculo && <p className="text-xs text-slate-600 italic mt-1 line-clamp-2">"{anuncioReciente.versiculo}"</p>}
              {anuncioReciente.referencia && <p className="text-xs text-amber-600 font-semibold mt-0.5">— {anuncioReciente.referencia}</p>}
            </div>
          </div>
        </Link>
      )}

      {/* Quick access */}
      <div>
        <h3 className="section-title">Acceso Rápido</h3>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
          {shortcuts.map(s => {
            const Icon = s.icon;
            return (
              <Link key={s.to} to={s.to} className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white border border-slate-100 hover:border-primary-200 hover:shadow-md active:scale-95 transition-all shadow-sm">
                <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center`}>
                  <Icon size={20} className={s.color} />
                </div>
                <span className="text-xs font-medium text-slate-600 text-center leading-tight">{s.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Cumpleaños próximos */}
      {cumples.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="section-title mb-0">🎂 Cumpleaños Próximos</h3>
            <Link to="/miembros" className="text-xs text-primary-600 font-medium">Ver miembros →</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {cumples.map(c => {
              const hoy = new Date();
              const fn = new Date(c.fecha_nacimiento + 'T12:00:00');
              const prox = new Date(hoy.getFullYear(), fn.getMonth(), fn.getDate());
              if (prox < hoy) prox.setFullYear(prox.getFullYear() + 1);
              const dias = Math.ceil((prox - hoy) / (1000 * 60 * 60 * 24));
              return (
                <div key={c.id} className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-2xl px-3 py-2">
                  {c.foto ? (
                    <img src={c.foto} alt={c.nombre} className="w-7 h-7 rounded-lg object-cover flex-shrink-0"/>
                  ) : (
                    <div className="w-7 h-7 rounded-lg bg-amber-200 text-amber-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {c.nombre[0]}{c.apellido[0]}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-amber-900">{c.nombre} {c.apellido}</p>
                    <p className="text-xs text-amber-600">{dias === 0 ? '¡Hoy!' : `En ${dias} día${dias !== 1 ? 's' : ''}`}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Upcoming events */}
      {acts.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="section-title mb-0">Próximas Actividades</h3>
            <Link to="/calendario" className="text-xs text-primary-600 font-medium">Ver todo →</Link>
          </div>
          <div className="space-y-2">
            {acts.map(a => {
              const d = new Date(a.fecha + 'T12:00:00');
              return (
                <div key={a.id} className="card flex items-center gap-3 py-3">
                  <div className="w-11 h-11 bg-primary-600 rounded-xl text-white flex flex-col items-center justify-center flex-shrink-0">
                    <span className="text-base font-bold leading-none">{d.getDate()}</span>
                    <span className="text-xs">{meses[d.getMonth()]}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800 text-sm truncate">{a.titulo}</p>
                    <p className="text-xs text-slate-500">{a.hora && `${a.hora} · `}{a.lugar}</p>
                  </div>
                  <span className="badge badge-primary capitalize text-xs">{a.tipo}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
