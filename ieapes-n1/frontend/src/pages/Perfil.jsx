import { useState, useRef } from 'react';
import { Camera, Save, Lock, User, Phone, MapPin, BookOpen, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import toast from 'react-hot-toast';

const MINISTERIOS = ['general','jovenes','damas','ancianos','ninos','multimedia'];
const MINISTERIO_LABEL = { general:'General', jovenes:'Jóvenes', damas:'Damas', ancianos:'Ancianos', ninos:'Niños', multimedia:'Multimedia' };
const ROL_LABEL = { pastor:'Pastor', copastor:'Co-Pastor', secretario:'Secretario', tesorero:'Tesorero', sindico:'Síndico', multimedia:'Multimedia', miembro:'Miembro', lider_jovenes:'Líder Jóvenes', lider_damas:'Líder Damas', lider_caballeros:'Líder Caballeros', lider_biblica:'Líder Bíblica' };

export default function Perfil() {
  const { user, updateUser } = useAuth();
  const fileRef = useRef();

  const [form, setForm] = useState({
    nombre: user?.nombre || '',
    apellido: user?.apellido || '',
    telefono: user?.telefono || '',
    direccion: user?.direccion || '',
    ministerio: user?.ministerio || 'general',
    foto: user?.foto || '',
  });

  const [passForm, setPassForm] = useState({ current: '', nueva: '', confirmar: '' });
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const initials = `${user?.nombre?.[0] || ''}${user?.apellido?.[0] || ''}`.toUpperCase();

  const handleFoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('La foto no puede superar 2 MB'); return; }
    const reader = new FileReader();
    reader.onloadend = () => setForm(f => ({ ...f, foto: reader.result }));
    reader.readAsDataURL(file);
  };

  const guardarInfo = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellido.trim()) return toast.error('Nombre y apellido son obligatorios');
    setSavingInfo(true);
    try {
      await api.put('/auth/profile', form);
      const me = await api.get('/auth/me');
      updateUser(me.data);
      toast.success('Perfil actualizado');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar');
    } finally { setSavingInfo(false); }
  };

  const cambiarPass = async (e) => {
    e.preventDefault();
    if (!passForm.current) return toast.error('Ingresá tu contraseña actual');
    if (passForm.nueva.length < 8) return toast.error('La nueva contraseña debe tener al menos 8 caracteres');
    if (passForm.nueva !== passForm.confirmar) return toast.error('Las contraseñas no coinciden');
    setSavingPass(true);
    try {
      await api.put('/auth/password', { current: passForm.current, nueva: passForm.nueva });
      setPassForm({ current: '', nueva: '', confirmar: '' });
      toast.success('Contraseña actualizada');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Contraseña actual incorrecta');
    } finally { setSavingPass(false); }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="page-title">Mi Perfil</h1>
        <p className="text-sm text-slate-500 mt-0.5">Administrá tu información personal y contraseña</p>
      </div>

      {/* Info card */}
      <form onSubmit={guardarInfo} className="card space-y-5">
        <div className="flex items-center gap-2 mb-1">
          <User size={18} className="text-primary-600" />
          <h2 className="font-bold text-slate-800">Información Personal</h2>
        </div>

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            {form.foto ? (
              <img src={form.foto} alt="foto" className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-200" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-2xl font-bold">
                {initials}
              </div>
            )}
            <button type="button" onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-600 rounded-lg flex items-center justify-center text-white shadow-md hover:bg-primary-700 transition-colors">
              <Camera size={13} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFoto} />
          </div>
          <div>
            <p className="font-bold text-slate-800 text-lg">{user?.nombre} {user?.apellido}</p>
            <div className="flex items-center gap-2 mt-1">
              <Shield size={13} className="text-primary-500" />
              <span className="text-sm text-primary-600 font-medium">{ROL_LABEL[user?.rol] || user?.rol}</span>
            </div>
            {user?.username && <p className="text-xs text-slate-400 mt-0.5">@{user.username}</p>}
          </div>
        </div>

        {/* Campos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Nombre *</label>
            <input className="input" value={form.nombre} onChange={e => setForm(f => ({...f, nombre: e.target.value}))} placeholder="Nombre" />
          </div>
          <div>
            <label className="label">Apellido *</label>
            <input className="input" value={form.apellido} onChange={e => setForm(f => ({...f, apellido: e.target.value}))} placeholder="Apellido" />
          </div>
          <div>
            <label className="label"><Phone size={13} className="inline mr-1"/>Teléfono</label>
            <input className="input" value={form.telefono} onChange={e => setForm(f => ({...f, telefono: e.target.value}))} placeholder="+503 7000-0000" />
          </div>
          <div>
            <label className="label"><BookOpen size={13} className="inline mr-1"/>Ministerio</label>
            <select className="select" value={form.ministerio} onChange={e => setForm(f => ({...f, ministerio: e.target.value}))}>
              {MINISTERIOS.map(m => <option key={m} value={m}>{MINISTERIO_LABEL[m]}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label"><MapPin size={13} className="inline mr-1"/>Dirección</label>
            <input className="input" value={form.direccion} onChange={e => setForm(f => ({...f, direccion: e.target.value}))} placeholder="Dirección de residencia" />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button type="submit" disabled={savingInfo} className="btn-primary">
            <Save size={16} /> {savingInfo ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>

      {/* Cambiar contraseña */}
      <form onSubmit={cambiarPass} className="card space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Lock size={18} className="text-amber-500" />
          <h2 className="font-bold text-slate-800">Cambiar Contraseña</h2>
        </div>
        <div>
          <label className="label">Contraseña actual</label>
          <input type="password" className="input" value={passForm.current} onChange={e => setPassForm(f => ({...f, current: e.target.value}))} placeholder="••••••••" autoComplete="current-password" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Nueva contraseña</label>
            <input type="password" className="input" value={passForm.nueva} onChange={e => setPassForm(f => ({...f, nueva: e.target.value}))} placeholder="Mín. 8 caracteres" autoComplete="new-password" />
          </div>
          <div>
            <label className="label">Confirmar contraseña</label>
            <input type="password" className="input" value={passForm.confirmar} onChange={e => setPassForm(f => ({...f, confirmar: e.target.value}))} placeholder="Repetir contraseña" autoComplete="new-password" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={savingPass} className="btn-primary bg-amber-500 hover:bg-amber-600">
            <Lock size={16} /> {savingPass ? 'Actualizando...' : 'Actualizar contraseña'}
          </button>
        </div>
      </form>
    </div>
  );
}
