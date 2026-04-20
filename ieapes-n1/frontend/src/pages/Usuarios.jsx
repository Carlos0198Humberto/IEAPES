import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Shield, Eye, EyeOff, KeyRound, Copy } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ROL_LABELS = {
  pastor:'Pastor', copastor:'Copastor', secretario:'Secretario', tesorero:'Tesorero',
  sindico:'Síndico', multimedia:'Multimedia',
  lider_jovenes:'Líder Jóvenes', lider_damas:'Líder Damas',
  lider_caballeros:'Líder Caballeros', lider_biblica:'Líder Bíblica',
  presidente_jovenes:'Presidente Jóvenes', presidente_senoras:'Presidente Señoras',
  presidente_varones:'Presidente Varones', directora_biblica:'Directora Bíblica',
  miembro:'Miembro',
};
const ROL_COLOR = {
  pastor:'bg-red-100 text-red-800', copastor:'bg-orange-100 text-orange-800',
  secretario:'bg-blue-100 text-blue-800', tesorero:'bg-emerald-100 text-emerald-800',
  sindico:'bg-teal-100 text-teal-800', multimedia:'bg-pink-100 text-pink-800',
  lider_jovenes:'bg-sky-100 text-sky-800', lider_damas:'bg-fuchsia-100 text-fuchsia-800',
  lider_caballeros:'bg-indigo-100 text-indigo-800', lider_biblica:'bg-amber-100 text-amber-800',
  presidente_jovenes:'bg-cyan-100 text-cyan-800', presidente_senoras:'bg-rose-100 text-rose-800',
  presidente_varones:'bg-violet-100 text-violet-800', directora_biblica:'bg-yellow-100 text-yellow-800',
  miembro:'bg-slate-100 text-slate-700',
};
const MIN_LABELS = {
  general:'General', jovenes:'Jóvenes', damas:'Damas',
  ancianos:'Ancianos', ninos:'Niños', musica:'Música', multimedia:'Multimedia',
};

const EMPTY_FORM = {
  nombre:'', apellido:'', email:'', username:'', telefono:'',
  rol:'miembro', ministerio:'general', password:'', foto:'',
};

export default function Usuarios() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [nuevosCreds, setNuevosCreds] = useState(null);
  // Password update modal
  const [pwModal, setPwModal] = useState(null); // { id, nombre }
  const [newPw, setNewPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);

  const canManage = ['pastor','copastor'].includes(user?.rol);
  const canUpdatePw = ['pastor','copastor','secretario'].includes(user?.rol);

  useEffect(() => {
    if (!canManage) { toast.error('Sin permiso'); return; }
    fetchUsuarios();
  }, []);

  const fetchUsuarios = async () => {
    try {
      const res = await api.get('/usuarios');
      setUsuarios(res.data);
    } catch { toast.error('Error al cargar usuarios'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre || !formData.apellido) { toast.error('Nombre y apellido son requeridos'); return; }
    if (!formData.username && !formData.email) { toast.error('Ingresa al menos usuario o correo'); return; }
    if (!editingId && !formData.password) { toast.error('La contraseña es requerida'); return; }
    if (!editingId && formData.password.length < 8) { toast.error('La contraseña debe tener al menos 8 caracteres'); return; }
    try {
      if (editingId) {
        await api.put(`/usuarios/${editingId}`, formData);
        toast.success('Usuario actualizado');
        resetForm();
      } else {
        await api.post('/auth/register', formData);
        // SEGURIDAD: NO almacenamos las credenciales en localStorage.
        // Mostramos las credenciales una sola vez en pantalla; el admin debe
        // entregarlas personalmente al miembro (en papel o en privado).
        const creds = {
          nombre: `${formData.nombre} ${formData.apellido}`,
          username: formData.username || formData.email,
          password: formData.password,
        };
        // Limpiar cualquier rastro de la versión anterior insegura (migración silenciosa)
        try { localStorage.removeItem('ieapes_creds'); } catch {}
        setNuevosCreds(creds);
        resetForm();
      }
      fetchUsuarios();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al guardar'); }
  };

  const handleEdit = (u) => {
    setFormData({ nombre:u.nombre, apellido:u.apellido, email:u.email||'', username:u.username||'', telefono:u.telefono||'', rol:u.rol, ministerio:u.ministerio||'general', password:'', foto:u.foto||'' });
    setEditingId(u.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este usuario?')) return;
    try { await api.delete(`/usuarios/${id}`); toast.success('Eliminado'); fetchUsuarios(); }
    catch { toast.error('Error al eliminar'); }
  };

  const handleUpdatePassword = async () => {
    if (!newPw || newPw.length < 8) { toast.error('Mínimo 8 caracteres'); return; }
    try {
      await api.put(`/usuarios/${pwModal.id}/password`, { password: newPw });
      toast.success(`Contraseña de ${pwModal.nombre} actualizada`);
      setPwModal(null); setNewPw('');
    } catch { toast.error('Error al actualizar contraseña'); }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => toast.success('Copiado')).catch(() => {});
  };

  const resetForm = () => { setFormData(EMPTY_FORM); setEditingId(null); setShowForm(false); setShowPassword(false); };

  if (!canManage) return (
    <div className="flex items-center justify-center py-24">
      <div className="card text-center max-w-sm">
        <Shield size={48} className="mx-auto text-slate-300 mb-3"/>
        <p className="text-slate-600">Solo pastor/copastor pueden gestionar usuarios</p>
      </div>
    </div>
  );

  if (loading) return <div className="flex items-center justify-center py-24"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/></div>;

  return (
    <div className="space-y-5 pb-28">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Usuarios</h1>
          <p className="text-sm text-slate-500">{usuarios.length} usuarios registrados</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus size={17}/> Nuevo
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card">
          <div className="text-xl font-bold text-slate-800">{usuarios.length}</div>
          <div className="text-xs text-slate-400">Total</div>
        </div>
        <div className="stat-card">
          <div className="text-xl font-bold text-red-600">{usuarios.filter(u => ['pastor','copastor'].includes(u.rol)).length}</div>
          <div className="text-xs text-slate-400">Pastores</div>
        </div>
        <div className="stat-card">
          <div className="text-xl font-bold text-blue-600">{usuarios.filter(u => u.rol === 'miembro').length}</div>
          <div className="text-xs text-slate-400">Miembros</div>
        </div>
      </div>

      {/* Users list */}
      <div className="space-y-3">
        {usuarios.map((u) => (
          <div key={u.id} className="card flex items-center gap-3">
            {u.foto ? (
              <img src={u.foto} alt="foto" className="w-12 h-12 rounded-xl object-cover flex-shrink-0"/>
            ) : (
              <div className="w-12 h-12 rounded-xl bg-primary-100 text-primary-700 font-bold flex items-center justify-center flex-shrink-0">
                {u.nombre[0]}{u.apellido[0]}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900">{u.nombre} {u.apellido}</p>
              {u.username && <p className="text-xs text-primary-500 font-mono">@{u.username}</p>}
              <div className="flex flex-wrap gap-1 mt-1">
                <span className={`badge text-xs ${ROL_COLOR[u.rol] || 'bg-slate-100 text-slate-700'}`}>{ROL_LABELS[u.rol] || u.rol}</span>
                <span className="badge text-xs bg-primary-50 text-primary-700">{MIN_LABELS[u.ministerio] || u.ministerio}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {canUpdatePw && (
                <button onClick={() => { setPwModal({ id: u.id, nombre: `${u.nombre} ${u.apellido}` }); setNewPw(''); }}
                  className="p-2 hover:bg-amber-50 rounded-xl text-amber-600 transition" title="Cambiar contraseña">
                  <KeyRound size={15}/>
                </button>
              )}
              <button onClick={() => handleEdit(u)} className="p-2 hover:bg-blue-50 rounded-xl text-blue-600 transition">
                <Edit2 size={15}/>
              </button>
              {u.id !== user?.id && (
                <button onClick={() => handleDelete(u.id)} className="p-2 hover:bg-red-50 rounded-xl text-red-500 transition">
                  <Trash2 size={15}/>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ===== Form Modal ===== */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Upload */}
              <div>
                <label className="label">Foto de Perfil (opcional)</label>
                <div className="flex items-center gap-3">
                  {formData.foto ? (
                    <img src={formData.foto} alt="Foto" className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-slate-200"/>
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-primary-100 text-primary-700 font-bold flex items-center justify-center flex-shrink-0 text-lg">
                      {formData.nombre?.[0] || '?'}
                    </div>
                  )}
                  <div className="flex-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <span className="btn-secondary text-sm py-2 px-3 inline-flex items-center gap-1.5">
                        Subir foto
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => setFormData(f => ({...f, foto: ev.target?.result}));
                          reader.readAsDataURL(file);
                        }
                      }}/>
                    </label>
                    {formData.foto && (
                      <button type="button" onClick={() => setFormData(f => ({...f, foto:''}))}
                        className="text-xs text-red-400 hover:text-red-600 mt-1 block">Quitar foto</button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Nombre *</label>
                  <input type="text" required value={formData.nombre}
                    onChange={e => setFormData({...formData, nombre: e.target.value})}
                    className="input w-full" autoComplete="off"/>
                </div>
                <div>
                  <label className="label">Apellido *</label>
                  <input type="text" required value={formData.apellido}
                    onChange={e => setFormData({...formData, apellido: e.target.value})}
                    className="input w-full" autoComplete="off"/>
                </div>
              </div>

              <div>
                <label className="label">Nombre de Usuario</label>
                <input type="text" value={formData.username}
                  onChange={e => setFormData({...formData, username: e.target.value.toLowerCase().replace(/\s/g,'')})}
                  placeholder="Ej: carlosIEAPES"
                  className="input w-full font-mono" autoCapitalize="none" autoCorrect="off" spellCheck="false"/>
                <p className="text-xs text-slate-400 mt-1">El miembro usa este nombre para ingresar</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Correo (opcional)</label>
                  <input type="email" value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                    placeholder="opcional" className="input w-full" autoComplete="off"/>
                </div>
                <div>
                  <label className="label">Teléfono (opcional)</label>
                  <input type="tel" value={formData.telefono}
                    onChange={e => setFormData({...formData, telefono: e.target.value})}
                    placeholder="opcional" className="input w-full"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Rol</label>
                  <select value={formData.rol} onChange={e => setFormData({...formData, rol: e.target.value})} className="input w-full">
                    <option value="miembro">Miembro</option>
                    <optgroup label="Líderes">
                      <option value="lider_jovenes">Líder Jóvenes</option>
                      <option value="lider_damas">Líder Damas</option>
                      <option value="lider_caballeros">Líder Caballeros</option>
                      <option value="lider_biblica">Líder Bíblica</option>
                    </optgroup>
                    <optgroup label="Presidentes">
                      <option value="presidente_jovenes">Presidente Jóvenes</option>
                      <option value="presidente_senoras">Presidente Señoras</option>
                      <option value="presidente_varones">Presidente Varones</option>
                      <option value="directora_biblica">Directora Bíblica</option>
                    </optgroup>
                    <optgroup label="Junta">
                      <option value="multimedia">Multimedia</option>
                      <option value="secretario">Secretario</option>
                      <option value="tesorero">Tesorero</option>
                      <option value="sindico">Síndico</option>
                      <option value="copastor">Copastor</option>
                      <option value="pastor">Pastor</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="label">Ministerio</label>
                  <select value={formData.ministerio} onChange={e => setFormData({...formData, ministerio: e.target.value})} className="input w-full">
                    <option value="general">General</option>
                    <option value="jovenes">Jóvenes</option>
                    <option value="damas">Damas</option>
                    <option value="ancianos">Ancianos</option>
                    <option value="ninos">Niños</option>
                    <option value="musica">Música</option>
                    <option value="multimedia">Multimedia</option>
                  </select>
                </div>
              </div>

              {!editingId && (
                <div>
                  <label className="label">Contraseña *</label>
                  <div className="relative">
                    <input type={showPassword ? 'text' : 'password'} required value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      placeholder="Contraseña inicial" className="input w-full pr-10"
                      autoComplete="new-password"/>
                    <button type="button" onClick={() => setShowPassword(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editingId ? 'Actualizar' : 'Crear Usuario'}</button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Credentials Modal ===== */}
      {nuevosCreds && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center">
            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Shield size={28} className="text-emerald-600"/>
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-1">Cuenta Creada</h3>
            <p className="text-slate-500 text-sm mb-5">Entrega estas credenciales a <strong>{nuevosCreds.nombre}</strong></p>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-3 mb-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Usuario</p>
                  <p className="font-bold text-primary-700 text-base font-mono">{nuevosCreds.username}</p>
                </div>
                <button onClick={() => copyToClipboard(nuevosCreds.username)} className="p-2 hover:bg-slate-200 rounded-lg text-slate-500 transition">
                  <Copy size={14}/>
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Contraseña</p>
                  <p className="font-bold text-primary-700 text-base font-mono">{nuevosCreds.password}</p>
                </div>
                <button onClick={() => copyToClipboard(nuevosCreds.password)} className="p-2 hover:bg-slate-200 rounded-lg text-slate-500 transition">
                  <Copy size={14}/>
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4">El miembro ingresa con estos datos en "Soy Miembro"</p>
            <button onClick={() => setNuevosCreds(null)} className="btn-primary w-full">Listo, ya lo anoté</button>
          </div>
        </div>
      )}

      {/* ===== Password Update Modal ===== */}
      {pwModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900">Cambiar Contraseña</h3>
              <button onClick={() => { setPwModal(null); setNewPw(''); }} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={16}/></button>
            </div>
            <p className="text-sm text-slate-500 mb-4">Nueva contraseña para <strong>{pwModal.nombre}</strong></p>
            <div className="relative mb-4">
              <input type={showNewPw ? 'text' : 'password'} value={newPw}
                onChange={e => setNewPw(e.target.value)} placeholder="Nueva contraseña"
                className="input w-full pr-10" autoFocus/>
              <button type="button" onClick={() => setShowNewPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                {showNewPw ? <EyeOff size={16}/> : <Eye size={16}/>}
              </button>
            </div>
            <div className="flex gap-3">
              <button onClick={handleUpdatePassword} className="btn-primary flex-1">Actualizar</button>
              <button onClick={() => { setPwModal(null); setNewPw(''); }} className="btn-secondary flex-1">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* FAB */}
      {!showForm && (
        <button onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}>
          <Plus size={22}/>
        </button>
      )}
    </div>
  );
}
