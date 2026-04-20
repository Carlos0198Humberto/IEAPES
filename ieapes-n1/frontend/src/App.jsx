import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import Login from './pages/Login';
import Bienvenida from './pages/Bienvenida';
import Dashboard from './pages/Dashboard';
import Miembros from './pages/Miembros';
import Finanzas from './pages/Finanzas';
import Calendario from './pages/Calendario';
import Muro from './pages/Muro';
import Peticiones from './pages/Peticiones';
import Chat from './pages/Chat';
import Multimedia from './pages/Multimedia';
import MensajeDiario from './pages/MensajeDiario';
import ClaseNinos from './pages/ClaseNinos';
import PlanBiblico from './pages/PlanBiblico';
import Inventario from './pages/Inventario';
import Cartas from './pages/Cartas';
import Usuarios from './pages/Usuarios';
import Config from './pages/Config';
import Iglesia from './pages/Iglesia';
import Membresia from './pages/Membresia';
import PlanTrabajo from './pages/PlanTrabajo';
import PlanEstudio from './pages/PlanEstudio';
import Memorias from './pages/Memorias';
import Recordatorios from './pages/Recordatorios';
import MisPredicaciones from './pages/MisPredicaciones';
import Departamentos from './pages/Departamentos';
import ProyectosAnio from './pages/ProyectosAnio';
import Perfil from './pages/Perfil';
import Anuncios from './pages/Anuncios';
import Asistencia from './pages/Asistencia';

function Guard({ children, roles }) {
  const { user } = useAuth();
  if (!user) {
    // Mostrar bienvenida solo la primera vez por sesión
    const shown = sessionStorage.getItem('ieapes_bienvenida');
    return <Navigate to={shown ? '/login' : '/bienvenida'} replace />;
  }
  if (roles && !roles.includes(user.rol)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-center" toastOptions={{
          style:{ borderRadius:'16px', fontSize:'14px', fontWeight:'500' },
          success:{ style:{ background:'#f0fdf4', color:'#166534', border:'1px solid #bbf7d0' } },
          error:{ style:{ background:'#fef2f2', color:'#991b1b', border:'1px solid #fecaca' } },
        }} />
        <Routes>
          <Route path="/bienvenida" element={<Bienvenida />} />
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Guard><Layout /></Guard>}>
            <Route index element={<Dashboard />} />
            <Route path="muro" element={<Muro />} />
            <Route path="mensaje-diario" element={<MensajeDiario />} />
            <Route path="miembros" element={<Guard roles={['pastor','copastor','secretario']}><Miembros /></Guard>} />
            <Route path="finanzas" element={<Guard roles={['pastor','copastor','tesorero','sindico']}><Finanzas /></Guard>} />
            <Route path="calendario" element={<Calendario />} />
            <Route path="peticiones" element={<Peticiones />} />
            <Route path="chat" element={<Chat />} />
            <Route path="multimedia" element={<Multimedia />} />
            <Route path="clase-ninos" element={<ClaseNinos />} />
            <Route path="plan-biblico" element={<PlanBiblico />} />
            <Route path="plan-estudio" element={<PlanEstudio />} />
            <Route path="memorias" element={<Memorias />} />
            <Route path="recordatorios" element={<Recordatorios />} />
            <Route path="mis-predicaciones" element={<MisPredicaciones />} />
            <Route path="inventario" element={<Guard roles={['pastor','copastor','sindico']}><Inventario /></Guard>} />
            <Route path="cartas" element={<Guard roles={['pastor','copastor','secretario']}><Cartas /></Guard>} />
            <Route path="usuarios" element={<Guard roles={['pastor','copastor']}><Usuarios /></Guard>} />
            <Route path="iglesia" element={<Iglesia />} />
            <Route path="membresia" element={<Guard roles={['pastor','copastor','secretario','tesorero','sindico','multimedia']}><Membresia /></Guard>} />
            <Route path="plan-trabajo" element={<Guard roles={['pastor','copastor','secretario','tesorero','sindico','multimedia']}><PlanTrabajo /></Guard>} />
            <Route path="departamentos" element={<Departamentos />} />
            <Route path="proyectos-anio" element={<Guard roles={['pastor','copastor','secretario','tesorero','sindico']}><ProyectosAnio /></Guard>} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="anuncios" element={<Anuncios />} />
            <Route path="asistencia" element={<Guard roles={['pastor','copastor','secretario']}><Asistencia /></Guard>} />
            <Route path="config" element={<Guard roles={['pastor']}><Config /></Guard>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
          {/* Redirect root for unauthenticated users with first-time splash */}
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
