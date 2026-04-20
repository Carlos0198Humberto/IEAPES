import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';

export default function Bienvenida() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Marcar que ya se mostró la bienvenida
    sessionStorage.setItem('ieapes_bienvenida', '1');
    // Fade in
    const t1 = setTimeout(() => setVisible(true), 100);
    // Auto-redirect después de 3.5 segundos
    const t2 = setTimeout(() => navigate('/login', { replace: true }), 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [navigate]);

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center transition-opacity duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}
      style={{ backgroundColor: '#0f2347' }}
      onClick={() => navigate('/login', { replace: true })}
    >

      <div className="relative z-10 flex flex-col items-center text-center px-8">
        {/* Logo grande */}
        <div className={`w-36 h-36 bg-white rounded-[2rem] flex items-center justify-center shadow-2xl mb-8 p-3 transition-transform duration-1000 ${visible ? 'scale-100' : 'scale-90'}`}>
          <Logo size={108} />
        </div>

        {/* Nombre */}
        <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">IEAPES N1</h1>
        <p className="text-white/70 text-base mb-1 font-medium">Iglesia Evangélica Apóstoles y Profetas</p>
        <p className="text-white/50 text-sm mb-10">de El Salvador</p>

        {/* Mensaje de bienvenida */}
        <div className="bg-white/10 backdrop-blur rounded-2xl px-6 py-4 border border-white/20 max-w-xs">
          <p className="text-white/90 text-sm leading-relaxed italic">
            "Sean fuertes y valientes. No teman, porque Jehová su Dios estará con ustedes dondequiera que vayan."
          </p>
          <p className="text-amber-300 text-xs font-semibold mt-2">— Josué 1:9</p>
        </div>

        <p className="text-white/30 text-xs mt-10 animate-pulse">Toca para continuar</p>
      </div>

      {/* Barra de progreso */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
        <div
          className="h-full bg-amber-400 transition-all ease-linear"
          style={{ width: visible ? '100%' : '0%', transitionDuration: '3.5s' }}
        />
      </div>
    </div>
  );
}
