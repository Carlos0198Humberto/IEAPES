import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, X, Edit2, Trash2, User, Phone, Mail, MapPin, Calendar, Award, CheckCircle, Clock, BookOpen, Users } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const MINISTERIOS = ['todos','general','jovenes','damas','ancianos','multimedia','musica','ninos'];
const MIN_LABEL = { todos:'Todos', general:'General', jovenes:'Jóvenes', damas:'Damas', ancianos:'Ancianos', multimedia:'Multimedia', musica:'Música', ninos:'Niños' };
const MIN_COLOR = { general:'bg-slate-100 text-slate-700', jovenes:'bg-blue-100 text-blue-700', damas:'bg-pink-100 text-pink-700', ancianos:'bg-amber-100 text-amber-800', multimedia:'bg-purple-100 text-purple-700', musica:'bg-green-100 text-green-700', ninos:'bg-orange-100 text-orange-700' };

const ANIO = new Date().getFullYear();

function Avatar({ miembro, size = 56 }) {
  const initials = `${miembro.nombre?.charAt(0) || ''}${miembro.apellido?.charAt(0) || ''}`;
  const colors = ['bg-blue-500','bg-violet-500','bg-emerald-500','bg-amber-500','bg-rose-500','bg-cyan-500','bg-fuchsia-500','bg-teal-500'];
  const colorIdx = (miembro.nombre?.charCodeAt(0) || 0) % colors.length;

  if (miembro.foto) {
    return (
      <img
        src={miembro.foto}
        alt={`${miembro.nombre} ${miembro.apellido}`}
        className="rounded-full object-cover border-2 border-white shadow"
        style={{ width: size, height: size, flexShrink: 0 }}
      />
    );
  }
  return (
    <div
      className={`rounded-full ${colors[colorIdx]} flex items-center justify-center text-white font-bold border-2 border-white shadow`}
      style={{ width: size, height: size, fontSize: size * 0.35, flexShrink: 0 }}
    >
      {initials}
    </div>
  );
}

const EMPTY_FORM = {
  nombre:'', apellido:'', telefono:'', email:'', direccion:'',
  fecha_nacimiento:'', fecha_bautismo:'', ministerio:'general',
  estado_espiritual:'en_doctrina', membresia_activa:true,
  cargo:'', sirve_anio:false, notas:'', foto:'',
};

export default function Membresia() {
  const { user } = useAuth();
  const [miembros, setMiembros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroMin, setFiltroMin] = useState('todos');
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const fileRef = useRef(null);

  const canEdit = ['pastor','copastor','secretario'].includes(user?.rol);

  useEffect(() => { fetchMiembros(); }, []);

  const fetchMiembros = async () => {
    try {
      const res = await api.get('/miembros');
      setMiembros(res.data);
    } catch { toast.error('Error al cargar'); }
    finally { setLoading(false); }
  };

  const handleFoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('La foto debe ser menor a 2MB'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => setFormData(fd => ({...fd, foto: ev.target.result}));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre.trim() || !formData.apellido.trim()) {
      toast.error('Nombre y apellido son requeridos'); return;
    }
    try {
      if (editingId) {
        await api.put(`/miembros/${editingId}`, formData);
        toast.success('Miembro actualizado');
      } else {
        await api.post('/miembros', formData);
        toast.success('Miembro registrado');
      }
      resetForm();
      fetchMiembros();
    } catch { toast.error('Error al guardar'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este miembro?')) return;
    try {
      await api.delete(`/miembros/${id}`);
      toast.success('Eliminado');
      if (selected?.id === id) setSelected(null);
      fetchMiembros();
    } catch { toast.error('Error al eliminar'); }
  };

  const openEdit = (m) => {
    setFormData({ ...EMPTY_FORM, ...m, membresia_activa: !!m.membresia_activa, sirve_anio: !!m.sirve_anio });
    setEditingId(m.id);
    setShowForm(true);
    setSelected(null);
  };

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
  };

  const filtered = miembros
    .filter(m => {
      const q = search.toLowerCase();
      if (q && !`${m.nombre} ${m.apellido}`.toLowerCase().includes(q) && !m.telefono?.includes(q)) return false;
      if (filtroMin !== 'todos' && m.ministerio !== filtroMin) return false;
      return true;
    })
    .sort((a,b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`));

  const stats = {
    total: miembros.length,
    bautizados: miembros.filter(m => m.estado_espiritual === 'bautizado').length,
    sirven: miembros.filter(m => m.sirve_anio).length,
    activos: miembros.filter(m => m.membresia_activa).length,
  };

  if (loading) return <div className="flex items-center justify-center py-24"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Membresía</h1>
          <p className="text-sm text-slate-500">Directorio oficial de la congregación</p>
        </div>
        {canEdit && (
          <button onClick={() => { setFormData(EMPTY_FORM); setEditingId(null); setShowForm(true); }} className="btn-primary flex items-center gap-2">
            <Plus size={18}/> Nuevo
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label:'Total Miembros', value:stats.total, color:'text-primary-700', bg:'bg-primary-50', icon:Users },
          { label:'Bautizados', value:stats.bautizados, color:'text-blue-700', bg:'bg-blue-50', icon:Award },
          { label:`Sirviendo ${ANIO}`, value:stats.sirven, color:'text-emerald-700', bg:'bg-emerald-50', icon:CheckCircle },
          { label:'Membresía Activa', value:stats.activos, color:'text-amber-700', bg:'bg-amber-50', icon:BookOpen },
        ].map(s => (
          <div key={s.label} className={`card ${s.bg} border-0`}>
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por nombre o teléfono..."
            className="input w-full pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {MINISTERIOS.map(m => (
            <button key={m} onClick={() => setFiltroMin(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${filtroMin===m ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
              {MIN_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-400">{filtered.length} miembro{filtered.length !== 1 ? 's' : ''}</p>

      {/* Members Grid */}
      {filtered.length === 0 ? (
        <div className="card text-center py-12">
          <Users size={40} className="mx-auto text-slate-200 mb-3"/>
          <p className="text-slate-500">No se encontraron miembros</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(m => (
            <div key={m.id}
              onClick={() => setSelected(m)}
              className="bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden group">
              {/* Card Top */}
              <div className="bg-gradient-to-br from-primary-700 to-primary-900 px-4 pt-5 pb-8 relative">
                <div className="flex justify-between items-start">
                  <div className="flex gap-2 flex-wrap">
                    {m.membresia_activa ? (
                      <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-medium">Activo</span>
                    ) : (
                      <span className="text-xs bg-red-400/30 text-red-200 px-2 py-0.5 rounded-full font-medium">Inactivo</span>
                    )}
                    {m.sirve_anio ? (
                      <span className="text-xs bg-emerald-400/30 text-emerald-200 px-2 py-0.5 rounded-full font-medium">Sirve {ANIO}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Avatar overlap */}
              <div className="px-4 -mt-7 pb-4">
                <div className="flex items-end gap-3 mb-3">
                  <Avatar miembro={m} size={60} />
                  <div className="min-w-0 flex-1 pb-1">
                    <p className="font-bold text-slate-900 leading-tight truncate">{m.nombre} {m.apellido}</p>
                    {m.cargo && <p className="text-xs text-primary-600 font-medium truncate">{m.cargo}</p>}
                  </div>
                </div>

                {/* Badges */}
                <div className="flex gap-1.5 flex-wrap mb-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${MIN_COLOR[m.ministerio] || 'bg-slate-100 text-slate-600'}`}>
                    {MIN_LABEL[m.ministerio] || m.ministerio}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.estado_espiritual === 'bautizado' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>
                    {m.estado_espiritual === 'bautizado' ? '✓ Bautizado' : 'En Doctrina'}
                  </span>
                </div>

                {/* Contact info */}
                {m.telefono && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Phone size={12}/> <span>{m.telefono}</span>
                  </div>
                )}
                {m.fecha_bautismo && (
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <Calendar size={12}/> <span>Bautizado: {new Date(m.fecha_bautismo).toLocaleDateString('es-ES', {day:'numeric',month:'short',year:'numeric'})}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Header */}
            <div className="bg-gradient-to-br from-primary-800 to-primary-900 px-6 pt-6 pb-10 relative">
              <button onClick={() => setSelected(null)} className="absolute top-4 right-4 text-white/60 hover:text-white">
                <X size={22}/>
              </button>
              <div className="flex gap-1.5 flex-wrap mb-4">
                {selected.membresia_activa ? <span className="text-xs bg-white/20 text-white px-2.5 py-1 rounded-full">Activo</span> : <span className="text-xs bg-red-400/30 text-red-200 px-2.5 py-1 rounded-full">Inactivo</span>}
                {selected.sirve_anio ? <span className="text-xs bg-emerald-400/30 text-emerald-200 px-2.5 py-1 rounded-full">Sirviendo {ANIO}</span> : null}
              </div>
            </div>

            <div className="px-6 -mt-8 pb-6">
              <div className="flex items-end gap-4 mb-4">
                <Avatar miembro={selected} size={72} />
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-slate-900 leading-tight">{selected.nombre} {selected.apellido}</h2>
                  {selected.cargo && <p className="text-sm text-primary-600 font-semibold">{selected.cargo}</p>}
                </div>
              </div>

              <div className="flex gap-2 flex-wrap mb-5">
                <span className={`text-xs px-3 py-1 rounded-full font-semibold ${MIN_COLOR[selected.ministerio] || 'bg-slate-100 text-slate-600'}`}>
                  {MIN_LABEL[selected.ministerio] || selected.ministerio}
                </span>
                <span className={`text-xs px-3 py-1 rounded-full font-semibold ${selected.estado_espiritual === 'bautizado' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>
                  {selected.estado_espiritual === 'bautizado' ? '✓ Bautizado' : 'En Doctrina'}
                </span>
              </div>

              {/* Info Grid */}
              <div className="space-y-3">
                {selected.telefono && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <Phone size={16} className="text-primary-500 flex-shrink-0"/>
                    <div>
                      <p className="text-xs text-slate-400">Teléfono</p>
                      <p className="text-sm font-semibold text-slate-800">{selected.telefono}</p>
                    </div>
                  </div>
                )}
                {selected.email && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <Mail size={16} className="text-primary-500 flex-shrink-0"/>
                    <div>
                      <p className="text-xs text-slate-400">Email</p>
                      <p className="text-sm font-semibold text-slate-800 break-all">{selected.email}</p>
                    </div>
                  </div>
                )}
                {selected.direccion && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <MapPin size={16} className="text-primary-500 flex-shrink-0"/>
                    <div>
                      <p className="text-xs text-slate-400">Dirección</p>
                      <p className="text-sm font-semibold text-slate-800">{selected.direccion}</p>
                    </div>
                  </div>
                )}
                {selected.fecha_nacimiento && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <Calendar size={16} className="text-amber-500 flex-shrink-0"/>
                    <div>
                      <p className="text-xs text-slate-400">Fecha de Nacimiento</p>
                      <p className="text-sm font-semibold text-slate-800">
                        {new Date(selected.fecha_nacimiento).toLocaleDateString('es-ES', {day:'numeric',month:'long',year:'numeric'})}
                      </p>
                    </div>
                  </div>
                )}
                {selected.fecha_bautismo && (
                  <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                    <Award size={16} className="text-blue-500 flex-shrink-0"/>
                    <div>
                      <p className="text-xs text-slate-400">Fecha de Bautismo</p>
                      <p className="text-sm font-semibold text-slate-800">
                        {new Date(selected.fecha_bautismo).toLocaleDateString('es-ES', {day:'numeric',month:'long',year:'numeric'})}
                      </p>
                    </div>
                  </div>
                )}
                {selected.sirve_anio && selected.cargo && (
                  <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-xl">
                    <CheckCircle size={16} className="text-emerald-500 flex-shrink-0"/>
                    <div>
                      <p className="text-xs text-slate-400">Sirviendo en {ANIO}</p>
                      <p className="text-sm font-semibold text-slate-800">{selected.cargo}</p>
                    </div>
                  </div>
                )}
                {selected.notas && (
                  <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-xl">
                    <BookOpen size={16} className="text-amber-500 flex-shrink-0 mt-0.5"/>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Notas</p>
                      <p className="text-sm text-slate-700 leading-relaxed">{selected.notas}</p>
                    </div>
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="flex gap-2 mt-5 pt-4 border-t border-slate-100">
                  <button onClick={() => openEdit(selected)} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    <Edit2 size={15}/> Editar
                  </button>
                  <button onClick={() => handleDelete(selected.id)} className="btn-secondary flex items-center gap-2 text-red-600 border-red-200 hover:bg-red-50">
                    <Trash2 size={15}/> Eliminar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-2xl">
              <h2 className="section-title mb-0">{editingId ? 'Editar Miembro' : 'Nuevo Miembro'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={20}/></button>
            </div>
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

              {/* Foto */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center border-2 border-dashed border-slate-300">
                  {formData.foto ? (
                    <img src={formData.foto} alt="" className="w-full h-full object-cover"/>
                  ) : (
                    <User size={28} className="text-slate-300"/>
                  )}
                </div>
                <div className="flex-1">
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn-secondary text-sm w-full">
                    {formData.foto ? 'Cambiar foto' : 'Subir foto'}
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFoto}/>
                  {formData.foto && (
                    <button type="button" onClick={() => setFormData(fd => ({...fd, foto:''}))} className="text-xs text-red-500 hover:underline mt-1 block">
                      Quitar foto
                    </button>
                  )}
                </div>
              </div>

              {/* Nombre */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Nombre *</label>
                  <input required value={formData.nombre} onChange={e => setFormData(fd=>({...fd,nombre:e.target.value}))} placeholder="Nombre" className="input w-full"/>
                </div>
                <div>
                  <label className="label">Apellido *</label>
                  <input required value={formData.apellido} onChange={e => setFormData(fd=>({...fd,apellido:e.target.value}))} placeholder="Apellido" className="input w-full"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Teléfono</label>
                  <input value={formData.telefono} onChange={e => setFormData(fd=>({...fd,telefono:e.target.value}))} placeholder="555-0000" className="input w-full"/>
                </div>
                <div>
                  <label className="label">Email</label>
                  <input type="email" value={formData.email} onChange={e => setFormData(fd=>({...fd,email:e.target.value}))} placeholder="correo@..." className="input w-full"/>
                </div>
              </div>

              <div>
                <label className="label">Dirección</label>
                <input value={formData.direccion} onChange={e => setFormData(fd=>({...fd,direccion:e.target.value}))} placeholder="Colonia, municipio..." className="input w-full"/>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Fecha de Nacimiento</label>
                  <input type="date" value={formData.fecha_nacimiento} onChange={e => setFormData(fd=>({...fd,fecha_nacimiento:e.target.value}))} className="input w-full"/>
                </div>
                <div>
                  <label className="label">Fecha de Bautismo</label>
                  <input type="date" value={formData.fecha_bautismo || ''} onChange={e => setFormData(fd=>({...fd,fecha_bautismo:e.target.value}))} className="input w-full"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Ministerio</label>
                  <select value={formData.ministerio} onChange={e => setFormData(fd=>({...fd,ministerio:e.target.value}))} className="input w-full">
                    {MINISTERIOS.filter(m=>m!=='todos').map(m => <option key={m} value={m}>{MIN_LABEL[m]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Estado Espiritual</label>
                  <select value={formData.estado_espiritual} onChange={e => setFormData(fd=>({...fd,estado_espiritual:e.target.value}))} className="input w-full">
                    <option value="en_doctrina">En Doctrina</option>
                    <option value="bautizado">Bautizado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Cargo / Rol en la Iglesia</label>
                <input value={formData.cargo} onChange={e => setFormData(fd=>({...fd,cargo:e.target.value}))} placeholder="Ej: Líder de Jóvenes, Músico..." className="input w-full"/>
              </div>

              {/* Checkboxes */}
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input type="checkbox" checked={!!formData.membresia_activa} onChange={e => setFormData(fd=>({...fd,membresia_activa:e.target.checked}))} className="w-4 h-4 rounded accent-primary-600"/>
                  <span className="text-sm font-medium text-slate-700">Membresía activa</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input type="checkbox" checked={!!formData.sirve_anio} onChange={e => setFormData(fd=>({...fd,sirve_anio:e.target.checked}))} className="w-4 h-4 rounded accent-emerald-600"/>
                  <span className="text-sm font-medium text-slate-700">Sirviendo en {ANIO}</span>
                </label>
              </div>

              <div>
                <label className="label">Notas</label>
                <textarea value={formData.notas} onChange={e => setFormData(fd=>({...fd,notas:e.target.value}))} placeholder="Observaciones..." className="input w-full h-20 resize-none"/>
              </div>

              <div className="flex gap-2 pt-1">
                <button type="submit" className="btn-primary flex-1">{editingId ? 'Actualizar' : 'Registrar'}</button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FAB */}
      {canEdit && !showForm && (
        <button
          onClick={() => { setFormData(EMPTY_FORM); setEditingId(null); setShowForm(true); }}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
        >
          <Plus size={24}/>
        </button>
      )}
    </div>
  );
}
