import { Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Logo from '../Logo';
import api from '../../api';
import {
  LayoutDashboard, Users, DollarSign, Calendar, Newspaper,
  Heart, MessageCircle, Video, Sun, Baby, BookOpen, Package,
  FileText, UserCog, Settings, Building2, Menu, X, Bell, ChevronRight, LogOut,
  CreditCard, ClipboardList, BookMarked, Trophy, Mic, LayoutGrid, FolderKanban,
  Megaphone, ClipboardCheck, UserCircle
} from 'lucide-react';

const NAV = [
  { to:'/', icon:LayoutDashboard, label:'Dashboard', exact:true },
  { to:'/muro', icon:Newspaper, label:'Muro' },
  { to:'/mensaje-diario', icon:Sun, label:'Dev. Diaria' },
  { to:'/peticiones', icon:Heart, label:'Peticiones' },
  { to:'/chat', icon:MessageCircle, label:'Chat' },
  { to:'/multimedia', icon:Video, label:'Multimedia' },
  { to:'/calendario', icon:Calendar, label:'Calendario' },
  { to:'/plan-biblico', icon:BookOpen, label:'Plan Bíblico' },
  { to:'/plan-estudio', icon:BookMarked, label:'Plan de Estudio' },
  { to:'/clase-ninos', icon:Baby, label:'Clase Niños' },
  { to:'/memorias', icon:Trophy, label:'Libro de Memorias' },
  { to:'/mis-predicaciones', icon:Mic, label:'Mis Predicaciones' },
  { to:'/recordatorios', icon:Bell, label:'Recordatorios' },
  { to:'/membresia', icon:CreditCard, label:'Membresía', roles:['pastor','copastor','secretario','tesorero','sindico','multimedia'] },
  { to:'/plan-trabajo', icon:ClipboardList, label:'Plan de Trabajo', roles:['pastor','copastor','secretario','tesorero','sindico','multimedia'] },
  { to:'/miembros', icon:Users, label:'Miembros', roles:['pastor','copastor','secretario'] },
  { to:'/finanzas', icon:DollarSign, label:'Finanzas', roles:['pastor','copastor','tesorero','sindico'] },
  { to:'/inventario', icon:Package, label:'Inventario', roles:['pastor','copastor','sindico'] },
  { to:'/cartas', icon:FileText, label:'Cartas', roles:['pastor','copastor','secretario'] },
  { to:'/anuncios', icon:Megaphone, label:'Anuncios' },
  { to:'/asistencia', icon:ClipboardCheck, label:'Asistencia', roles:['pastor','copastor','secretario'] },
  { to:'/departamentos', icon:LayoutGrid, label:'Departamentos' },
  { to:'/iglesia', icon:Building2, label:'Nuestra Iglesia' },
  { to:'/proyectos-anio', icon:FolderKanban, label:'Proyectos del Año', roles:['pastor','copastor','secretario','tesorero','sindico'] },
  { to:'/usuarios', icon:UserCog, label:'Usuarios', roles:['pastor','copastor'] },
  { to:'/perfil', icon:UserCircle, label:'Mi Perfil' },
  { to:'/config', icon:Settings, label:'Configuración', roles:['pastor'] },
];

const BOTTOM_NAV = [
  { to:'/', icon:LayoutDashboard, label:'Inicio', exact:true },
  { to:'/muro', icon:Newspaper, label:'Muro' },
  { to:'/mensaje-diario', icon:Sun, label:'Devocional' },
  { to:'/peticiones', icon:Heart, label:'Oración' },
  { to:'/chat', icon:MessageCircle, label:'Chat' },
];

const ROL_COLOR = {
  pastor:'from-amber-500 to-amber-700',
  copastor:'from-violet-500 to-violet-700',
  secretario:'from-blue-500 to-blue-700',
  tesorero:'from-emerald-500 to-emerald-700',
  sindico:'from-teal-500 to-teal-700',
  multimedia:'from-pink-500 to-pink-700',
  lider_jovenes:'from-blue-500 to-blue-700',
  lider_damas:'from-pink-500 to-pink-700',
  lider_caballeros:'from-indigo-500 to-indigo-700',
  lider_biblica:'from-amber-500 to-amber-700',
  miembro:'from-slate-400 to-slate-600'
};

export default function Layout() {
  const { user, logout, is } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);

  const isActive = (item) => item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to) && item.to !== '/';
  const visibleNav = NAV.filter(n => !n.roles || (user && n.roles.includes(user.rol)));

  // Polling notificaciones (mensajes no leídos + cumpleaños + eventos)
  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const res = await api.get('/notificaciones');
        setNotifCount(res.data.total || 0);
        setNotifs(res.data.items || []);
      } catch {}
    };
    fetchNotifs();
    const iv = setInterval(fetchNotifs, 15000);
    return () => clearInterval(iv);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      {/* SIDEBAR - desktop */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 flex flex-col bg-primary-600 text-white transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} shadow-2xl`}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm p-1">
            <Logo size={30} />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white text-sm">IEAPES N1</div>
            <div className="text-white/60 text-xs truncate">Apostoles y Profetas</div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden text-white/60 hover:text-white"><X size={20}/></button>
        </div>

        {/* User */}
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            {user?.foto ? (
              <img src={user.foto} alt="foto" className="w-10 h-10 rounded-xl object-cover border-2 border-white/30 flex-shrink-0" />
            ) : (
              <div className={`avatar-md bg-gradient-to-br ${ROL_COLOR[user?.rol] || 'from-slate-400 to-slate-600'} text-sm font-bold`}>
                {user?.nombre?.charAt(0)}{user?.apellido?.charAt(0)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white truncate">{user?.nombre} {user?.apellido}</div>
              <div className="text-xs text-white/60 capitalize">{user?.rol}</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {visibleNav.map(item => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${active ? 'bg-white/20 text-white shadow-sm' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
                <Icon size={17} />
                <span>{item.label}</span>
                {active && <ChevronRight size={14} className="ml-auto"/>}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 pb-4 border-t border-white/10 pt-3">
          <button onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-red-300 hover:bg-red-500/10 transition-all w-full">
            <LogOut size={17} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="bg-white border-b border-slate-100 px-4 py-3 flex items-center gap-3 sticky top-0 z-20 shadow-sm">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden btn-icon text-slate-500 hover:bg-slate-100">
            <Menu size={22}/>
          </button>
          <div className="flex items-center gap-2">
            <Logo size={32} />
            <span className="font-bold text-primary-600 text-base hidden sm:block">IEAPES N1</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {/* Bell de notificaciones */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(v => !v)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-all"
              >
                <Bell size={20} className="text-slate-500"/>
                {notifCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center leading-none">
                    {notifCount > 9 ? '9+' : notifCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="font-bold text-slate-800">Notificaciones</span>
                    <button onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={16}/></button>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifs.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-sm">Sin notificaciones nuevas</div>
                    ) : notifs.map((n, i) => (
                      <div key={i} className={`px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition-all ${n.nuevo ? 'bg-primary-50' : ''}`}>
                        <div className="flex gap-3">
                          <span className="text-lg flex-shrink-0">{n.emoji}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 leading-tight">{n.titulo}</p>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.mensaje}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-2 border-t border-slate-100">
                    <Link to="/chat" onClick={() => setNotifOpen(false)} className="text-xs text-primary-600 font-medium hover:underline">Ver todos los mensajes →</Link>
                  </div>
                </div>
              )}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              En línea
            </div>
          </div>
        </header>

        {/* Content — overflow-y-auto con -webkit-overflow-scrolling para scroll suave en iOS */}
        <main className="flex-1 min-h-0 overflow-y-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="pb-nav animate-in content-wrap">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Bottom nav - mobile */}
      <nav className="bottom-nav">
        {BOTTOM_NAV.map(item => {
          const Icon = item.icon;
          const active = item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to) && item.to !== '/';
          return (
            <Link key={item.to} to={item.to} className={`bottom-nav-item ${active ? 'active' : ''}`}>
              <Icon size={22} strokeWidth={active ? 2.5 : 1.8}/>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
        {/* Cerrar sesión */}
        <button onClick={() => { logout(); navigate('/login'); }} className="bottom-nav-item text-red-400">
          <LogOut size={22} strokeWidth={1.8}/>
          <span className="text-xs font-medium">Salir</span>
        </button>
      </nav>
    </div>
  );
}
