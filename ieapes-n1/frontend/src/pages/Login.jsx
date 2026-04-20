import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import { Lock, User, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const { user, login } = useAuth();
  const [modo, setModo] = useState('bienvenida'); // 'bienvenida' | 'miembro' | 'lider'
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [username, setUsername] = useState('');
  const [passM, setPassM] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async e => {
    e.preventDefault();
    // Validación cliente mínima antes de ir al backend.
    if (modo === 'lider') {
      if (!email.trim() || !pass) { toast.error('Ingresa correo y contraseña'); return; }
    } else {
      if (!username.trim() || !passM) { toast.error('Ingresa usuario y contraseña'); return; }
    }
    setLoading(true);
    try {
      if (modo === 'lider') {
        await login(email.trim(), pass);
      } else {
        await login(null, null, { modo: 'miembro', username: username.trim(), password: passM });
      }
      toast.success('¡Bienvenido!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Credenciales incorrectas');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#0f2347' }}>
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-8">

        {/* Logo + Nombre */}
        <div className="flex flex-col items-center mb-8">
          <Logo size={100} className="mb-5 shadow-2xl" />
          <h1 className="text-3xl font-bold text-white tracking-tight">IEAPES N1</h1>
          <p className="text-white/50 text-xs mt-1 text-center max-w-xs">
            Iglesia Evangélica Apóstoles y Profetas de El Salvador
          </p>
        </div>

        {/* ── PANTALLA DE BIENVENIDA ── */}
        {modo === 'bienvenida' && (
          <div className="w-full max-w-sm space-y-4">
            {/* Mensaje bienvenida */}
            <div className="bg-white/10 rounded-3xl p-6 border border-white/15 text-center mb-2">
              <div className="text-4xl mb-3">🕊️</div>
              <h2 className="text-xl font-bold text-white mb-2">¡Bienvenido!</h2>
              <p className="text-white/70 text-sm leading-relaxed">
                Si eres miembro de <span className="text-white font-semibold">IEAPES N1</span>, aquí puedes acceder a tu comunidad de fe.
              </p>
              <p className="text-white/40 text-xs mt-3 italic">
                "Porque donde dos o tres se reúnen en mi nombre, allí estoy yo en medio de ellos." — Mt 18:20
              </p>
            </div>

            {/* Botón Miembro */}
            <button
              onClick={() => setModo('miembro')}
              className="w-full flex items-center gap-4 bg-white text-primary-700 px-6 py-4 rounded-2xl font-bold shadow-lg hover:bg-white/95 transition-all active:scale-[0.98]"
            >
              <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <User size={20} className="text-primary-600"/>
              </div>
              <div className="text-left">
                <div className="font-bold text-base">Soy Miembro</div>
                <div className="text-xs text-slate-500 font-normal">Ingresa con tu usuario y contraseña</div>
              </div>
            </button>

            {/* Botón Líder */}
            <button
              onClick={() => setModo('lider')}
              className="w-full flex items-center gap-4 bg-white/10 border border-white/20 text-white px-6 py-4 rounded-2xl font-bold hover:bg-white/15 transition-all active:scale-[0.98]"
            >
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Lock size={20} className="text-white/80"/>
              </div>
              <div className="text-left">
                <div className="font-bold text-base">Soy Líder / Personal</div>
                <div className="text-xs text-white/50 font-normal">Acceso con correo y contraseña</div>
              </div>
            </button>
          </div>
        )}

        {/* ── FORMULARIO MIEMBRO ── */}
        {modo === 'miembro' && (
          <div className="w-full max-w-sm">
            <button onClick={() => setModo('bienvenida')} className="flex items-center gap-1 text-white/50 hover:text-white text-sm mb-5 transition-colors">
              <ChevronUp size={16}/> Volver
            </button>
            <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-2xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <User size={20} className="text-white"/>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Acceso de Miembro</h2>
                  <p className="text-white/50 text-xs">Usa tu usuario y contraseña de miembro</p>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-white/80 text-sm font-medium mb-1.5 block" htmlFor="login-username">Nombre de Usuario</label>
                  <input id="login-username" type="text" required value={username} onChange={e => setUsername(e.target.value)}
                    className="input-dark" placeholder="Ej: mariaIEAPES"
                    autoCapitalize="none" autoCorrect="off" autoComplete="username" spellCheck={false} />
                </div>
                <div>
                  <label className="text-white/80 text-sm font-medium mb-1.5 block" htmlFor="login-passM">Contraseña</label>
                  <input id="login-passM" type="password" required value={passM} onChange={e => setPassM(e.target.value)}
                    className="input-dark" placeholder="••••••••" autoComplete="current-password" />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-white text-primary-700 hover:bg-white/90 py-3.5 rounded-2xl font-bold text-base transition-all shadow-lg disabled:opacity-60 mt-2">
                  {loading ? 'Verificando...' : 'Entrar'}
                </button>
              </form>
              <p className="text-white/35 text-xs text-center mt-4">
                Tu usuario y contraseña los asigna el secretario de la iglesia.
              </p>
            </div>
          </div>
        )}

        {/* ── FORMULARIO LÍDER ── */}
        {modo === 'lider' && (
          <div className="w-full max-w-sm">
            <button onClick={() => setModo('bienvenida')} className="flex items-center gap-1 text-white/50 hover:text-white text-sm mb-5 transition-colors">
              <ChevronUp size={16}/> Volver
            </button>
            <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-2xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <Lock size={20} className="text-white"/>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Acceso de Líderes</h2>
                  <p className="text-white/50 text-xs">Pastores, Directivos y Personal</p>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-white/80 text-sm font-medium mb-1.5 block" htmlFor="login-email">Usuario o Correo</label>
                  <input id="login-email" type="text" required value={email} onChange={e => setEmail(e.target.value)}
                    className="input-dark" placeholder="pastor o correo@ieapes.com"
                    autoCapitalize="none" autoCorrect="off" autoComplete="username" spellCheck={false} />
                </div>
                <div>
                  <label className="text-white/80 text-sm font-medium mb-1.5 block" htmlFor="login-pass">Contraseña</label>
                  <input id="login-pass" type="password" required value={pass} onChange={e => setPass(e.target.value)}
                    className="input-dark" placeholder="••••••••" autoComplete="current-password" />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-white text-primary-700 hover:bg-white/90 py-3.5 rounded-2xl font-bold text-base transition-all shadow-lg disabled:opacity-60 mt-2">
                  {loading ? 'Entrando...' : 'Entrar'}
                </button>
              </form>
              <p className="text-white/35 text-xs text-center mt-4">
                El acceso es asignado por el pastor principal.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="text-center pb-6">
        <p className="text-white/20 text-xs">IEAPES N1 &copy; {new Date().getFullYear()}</p>
      </div>
    </div>
  );
}
