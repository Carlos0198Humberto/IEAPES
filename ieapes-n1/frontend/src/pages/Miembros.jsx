import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit2, Trash2, Search, Cake, X, Camera, BookMarked, ChevronRight, CheckCircle2 } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const estadoLabel = { bautizado:'Bautizado', en_doctrina:'En Doctrina', visitante:'Visitante' };
const estadoColor = { bautizado:'bg-emerald-100 text-emerald-800', en_doctrina:'bg-amber-100 text-amber-800', visitante:'bg-blue-100 text-blue-800' };
const ministerioLabel = { jovenes:'Jóvenes', damas:'Damas', ancianos:'Ancianos', ninos:'Niños', general:'General' };

const emptyForm = {
  nombre:'', apellido:'', telefono:'', email:'', direccion:'',
  fecha_nacimiento:'', fecha_bautismo:'', ministerio:'general',
  estado_espiritual:'en_doctrina', membresia_activa:true,
  cargo:'', sirve_anio:false, notas:'', foto:''
};

export default function Miembros() {
  const { user } = useAuth();
  const [miembros, setMiembros] = useState([]);
  const [cumpleanos, setCumpleanos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [ministerioFilter, setMinisterioFilter] = useState('all');
  const [estadoFilter, setEstadoFilter] = useState('all');
  const [formData, setFormData] = useState(emptyForm);
  const fileRef = useRef();

  // Historial espiritual
  const [historialMiembro, setHistorialMiembro] = useState(null); // miembro seleccionado
  const [historial, setHistorial] = useState([]);
  const [historialLoading, setHistorialLoading] = useState(false);
  const [histForm, setHistForm] = useState({ tipo:'', descripcion:'', cargo:'', fecha:'' });
  const [savingHist, setSavingHist] = useState(false);

  const canEdit = ['pastor','copastor','secretario'].includes(user?.rol);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [mr, cr] = await Promise.all([api.get('/miembros'), api.get('/miembros/cumpleanos')]);
      setMiembros(mr.data);
      setCumpleanos(cr.data);
    } catch { toast.error('Error al cargar miembros'); }
    finally { setLoading(false); }
  };

  const handleFoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('La foto no puede superar 2 MB'); return; }
    const reader = new FileReader();
    reader.onloadend = () => setFormData(f => ({ ...f, foto: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/miembros/${editingId}`, formData);
        toast.success('Miembro actualizado');
      } else {
        await api.post('/miembros', formData);
        toast.success('¡Miembro añadido!');
      }
      resetForm();
      fetchData();
    } catch { toast.error('Error al guardar'); }
  };

  const handleEdit = (m) => { setFormData({ ...emptyForm, ...m }); setEditingId(m.id); setShowForm(true); };
  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este miembro?')) return;
    try { await api.delete(`/miembros/${id}`); toast.success('Eliminado'); fetchData(); }
    catch { toast.error('Error al eliminar'); }
  };
  const resetForm = () => { setFormData(emptyForm); setEditingId(null); setShowForm(false); };

  const abrirHistorial = async (m) => {
    setHistorialMiembro(m);
    setHistorialLoading(true);
    setHistorial([]);
    try {
      const res = await api.get(`/asistencia/historial/${m.id}`);
      setHistorial(res.data);
    } catch { toast.error('Error al cargar historial'); }
    finally { setHistorialLoading(false); }
  };

  const guardarHist = async (e) => {
    e.preventDefault();
    if (!histForm.tipo.trim()) return toast.error('El tipo es obligatorio');
    setSavingHist(true);
    try {
      await api.post('/asistencia/historial', { miembro_id: historialMiembro.id, ...histForm });
      toast.success('Evento registrado');
      setHistForm({ tipo:'', descripcion:'', cargo:'', fecha:'' });
      const res = await api.get(`/asistencia/historial/${historialMiembro.id}`);
      setHistorial(res.data);
    } catch { toast.error('Error al guardar'); }
    finally { setSavingHist(false); }
  };

  const eliminarHist = async (id) => {
    if (!window.confirm('¿Eliminar este evento?')) return;
    try {
      await api.delete(`/asistencia/historial/${id}`);
      setHistorial(prev => prev.filter(h => h.id !== id));
      toast.success('Eliminado');
    } catch { toast.error('Error'); }
  };

  const diasCumple = (fecha) => {
    if (!fecha) return 999;
    const hoy = new Date();
    const fn = new Date(fecha + 'T12:00:00');
    const prox = new Date(hoy.getFullYear(), fn.getMonth(), fn.getDate());
    if (prox < hoy) prox.setFullYear(prox.getFullYear()+1);
    return Math.ceil((prox - hoy) / (1000*60*60*24));
  };

  const filtered = miembros.filter(m => {
    const q = search.toLowerCase();
    return (m.nombre+' '+m.apellido).toLowerCase().includes(q) &&
      (ministerioFilter === 'all' || m.ministerio === ministerioFilter) &&
      (estadoFilter === 'all' || m.estado_espiritual === estadoFilter);
  });

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="space-y-5 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Miembros</h1>
          <p className="text-sm text-slate-500">Directorio de la iglesia — {miembros.length} miembros</p>
        </div>
        {canEdit && (
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={17}/> Nuevo
          </button>
        )}
      </div>

      {/* Cumpleaños próximos */}
      {cumpleanos.length > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Cake size={18} className="text-amber-600"/>
            <p className="font-semibold text-amber-900 text-sm">Cumpleaños Próximos</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {cumpleanos.map(c => (
              <span key={c.id} className="inline-flex items-center gap-1.5 bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-medium text-amber-800">
                <span>🎂</span>
                <span>{c.nombre} {c.apellido}</span>
                {c.fecha_nacimiento && (
                  <span className="text-amber-500">
                    — {diasCumple(c.fecha_nacimiento) === 0 ? '¡Hoy!' : `${diasCumple(c.fecha_nacimiento)} días`}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label:'Total', value:miembros.length, color:'text-primary-700', bg:'bg-primary-50' },
          { label:'Bautizados', value:miembros.filter(m=>m.estado_espiritual==='bautizado').length, color:'text-emerald-700', bg:'bg-emerald-50' },
          { label:'En Doctrina', value:miembros.filter(m=>m.estado_espiritual==='en_doctrina').length, color:'text-amber-700', bg:'bg-amber-50' },
          { label:'Visitantes', value:miembros.filter(m=>m.estado_espiritual==='visitante').length, color:'text-blue-700', bg:'bg-blue-50' },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl p-3 text-center ${s.bg}`}>
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        <div className="flex-1 min-w-40 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar miembro..." className="input w-full pl-9 text-sm py-2"/>
        </div>
        <select value={ministerioFilter} onChange={e=>setMinisterioFilter(e.target.value)} className="input text-sm py-2">
          <option value="all">Todos los ministerios</option>
          {Object.entries(ministerioLabel).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={estadoFilter} onChange={e=>setEstadoFilter(e.target.value)} className="input text-sm py-2">
          <option value="all">Todos los estados</option>
          {Object.entries(estadoLabel).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {/* Grid miembros */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="card sm:col-span-2 lg:col-span-3 text-center py-12">
            <p className="text-slate-500">No se encontraron miembros</p>
          </div>
        ) : filtered.map(m => {
          const dc = diasCumple(m.fecha_nacimiento);
          const esCumple = dc === 0;
          return (
            <div key={m.id} className={`card transition-all hover:shadow-md ${esCumple ? 'ring-2 ring-amber-400' : ''}`}>
              <div className="flex items-start gap-3 mb-3">
                {m.foto ? (
                  <img src={m.foto} alt={m.nombre} className="w-12 h-12 rounded-2xl object-cover flex-shrink-0 border-2 border-slate-100"/>
                ) : (
                  <div className="avatar-md bg-primary-600 text-white flex items-center justify-center flex-shrink-0 text-sm font-bold">
                    {m.nombre[0]}{m.apellido[0]}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900">{m.nombre} {m.apellido}</p>
                  {m.telefono && <p className="text-xs text-slate-500">{m.telefono}</p>}
                </div>
                {canEdit && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => handleEdit(m)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition"><Edit2 size={14}/></button>
                    <button onClick={() => handleDelete(m.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition"><Trash2 size={14}/></button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-2">
                <span className={`badge text-xs ${estadoColor[m.estado_espiritual] || 'bg-slate-100 text-slate-700'}`}>
                  {estadoLabel[m.estado_espiritual] || m.estado_espiritual}
                </span>
                <span className="badge text-xs bg-slate-100 text-slate-700">
                  {ministerioLabel[m.ministerio] || 'General'}
                </span>
                {!m.membresia_activa && <span className="badge text-xs bg-red-100 text-red-700">Inactiva</span>}
              </div>

              {m.fecha_nacimiento && (
                <div className={`text-xs rounded-xl px-3 py-1.5 flex items-center gap-1.5 ${esCumple ? 'bg-amber-100 text-amber-800 font-semibold' : 'bg-slate-50 text-slate-500'}`}>
                  <Cake size={12}/>
                  <span>
                    {new Date(m.fecha_nacimiento+'T12:00:00').toLocaleDateString('es-ES', {day:'numeric', month:'short'})}
                    {esCumple ? ' — ¡Cumpleaños hoy! 🎉' : dc <= 7 ? ` — en ${dc} días` : ''}
                  </span>
                </div>
              )}
              <button onClick={() => abrirHistorial(m)}
                className="mt-2 w-full flex items-center gap-2 px-3 py-2 bg-slate-50 hover:bg-primary-50 rounded-xl text-xs font-medium text-slate-600 hover:text-primary-700 transition-all border border-transparent hover:border-primary-200">
                <BookMarked size={13}/>
                <span>Historial Espiritual</span>
                <ChevronRight size={13} className="ml-auto"/>
              </button>
            </div>
          );
        })}
      </div>

      {/* Modal historial espiritual */}
      {historialMiembro && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-6 py-4 flex justify-between items-center rounded-t-2xl">
              <div>
                <div className="flex items-center gap-2">
                  <BookMarked size={18} className="text-primary-600"/>
                  <h2 className="text-lg font-bold text-slate-800">Historial Espiritual</h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{historialMiembro.nombre} {historialMiembro.apellido}</p>
              </div>
              <button onClick={() => setHistorialMiembro(null)} className="p-1.5 hover:bg-slate-100 rounded-xl"><X size={18}/></button>
            </div>

            <div className="p-6 space-y-5">
              {/* Formulario nuevo evento */}
              {canEdit && (
                <form onSubmit={guardarHist} className="bg-slate-50 rounded-2xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Registrar Evento</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="label">Tipo *</label>
                      <input className="input" placeholder="Ej: Bautismo, Confirmación..." value={histForm.tipo} onChange={e=>setHistForm(f=>({...f,tipo:e.target.value}))} required/>
                    </div>
                    <div>
                      <label className="label">Fecha</label>
                      <input type="date" className="input" value={histForm.fecha} onChange={e=>setHistForm(f=>({...f,fecha:e.target.value}))}/>
                    </div>
                  </div>
                  <div>
                    <label className="label">Cargo / Posición</label>
                    <input className="input" placeholder="Ej: Líder de Jóvenes, Diácono..." value={histForm.cargo} onChange={e=>setHistForm(f=>({...f,cargo:e.target.value}))}/>
                  </div>
                  <div>
                    <label className="label">Descripción</label>
                    <textarea className="input h-16 resize-none" placeholder="Detalles del evento..." value={histForm.descripcion} onChange={e=>setHistForm(f=>({...f,descripcion:e.target.value}))}/>
                  </div>
                  <button type="submit" disabled={savingHist} className="btn-primary w-full justify-center">
                    {savingHist ? 'Guardando...' : 'Agregar Evento'}
                  </button>
                </form>
              )}

              {/* Línea de tiempo */}
              {historialLoading ? (
                <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"/></div>
              ) : historial.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle2 size={36} className="text-slate-300 mx-auto mb-2"/>
                  <p className="text-slate-500 text-sm">Sin eventos registrados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Historial</p>
                  {historial.map(h => (
                    <div key={h.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full bg-primary-600 mt-1.5 flex-shrink-0"/>
                        <div className="w-0.5 bg-slate-200 flex-1 mt-1"/>
                      </div>
                      <div className="flex-1 min-w-0 pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block bg-primary-100 text-primary-700 text-xs font-semibold rounded-lg px-2 py-0.5">{h.tipo}</span>
                            {h.cargo && <span className="ml-2 text-xs text-slate-500">{h.cargo}</span>}
                            {h.fecha && <span className="ml-2 text-xs text-slate-400">{new Date(h.fecha+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'})}</span>}
                          </div>
                          {canEdit && (
                            <button onClick={() => eliminarHist(h.id)} className="p-1 hover:bg-red-50 rounded-lg text-red-400 transition flex-shrink-0"><Trash2 size={13}/></button>
                          )}
                        </div>
                        {h.descripcion && <p className="text-xs text-slate-600 mt-1">{h.descripcion}</p>}
                        {h.registrado_nombre && <p className="text-xs text-slate-400 mt-1">Registrado por: {h.registrado_nombre}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal formulario */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-6 py-4 flex justify-between items-center rounded-t-2xl">
              <h2 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Miembro' : 'Nuevo Miembro'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-xl"><X size={18}/></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Foto de perfil */}
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  {formData.foto ? (
                    <img src={formData.foto} alt="foto" className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-200"/>
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-primary-100 flex items-center justify-center border-2 border-dashed border-primary-300">
                      <Camera size={24} className="text-primary-400"/>
                    </div>
                  )}
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="absolute -bottom-2 -right-2 w-7 h-7 bg-primary-600 rounded-lg flex items-center justify-center shadow-md hover:bg-primary-700 transition">
                    <Camera size={13} className="text-white"/>
                  </button>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Foto de perfil</p>
                  <p className="text-xs text-slate-400">JPG o PNG, máx. 2 MB</p>
                  <button type="button" onClick={() => fileRef.current?.click()} className="text-xs text-primary-600 hover:underline mt-1">
                    Seleccionar foto
                  </button>
                  {formData.foto && (
                    <button type="button" onClick={() => setFormData(f=>({...f,foto:''}))} className="ml-3 text-xs text-red-400 hover:underline">
                      Quitar
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFoto}/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Nombre *</label>
                  <input type="text" required value={formData.nombre} onChange={e=>setFormData({...formData,nombre:e.target.value})} className="input w-full"/>
                </div>
                <div>
                  <label className="label">Apellido *</label>
                  <input type="text" required value={formData.apellido} onChange={e=>setFormData({...formData,apellido:e.target.value})} className="input w-full"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Teléfono</label>
                  <input type="tel" value={formData.telefono} onChange={e=>setFormData({...formData,telefono:e.target.value})} className="input w-full" placeholder="7777-1234"/>
                </div>
                <div>
                  <label className="label">Email</label>
                  <input type="email" value={formData.email} onChange={e=>setFormData({...formData,email:e.target.value})} className="input w-full"/>
                </div>
              </div>

              <div>
                <label className="label">Dirección</label>
                <input type="text" value={formData.direccion} onChange={e=>setFormData({...formData,direccion:e.target.value})} className="input w-full"/>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Fecha Nacimiento</label>
                  <input type="date" value={formData.fecha_nacimiento} onChange={e=>setFormData({...formData,fecha_nacimiento:e.target.value})} className="input w-full"/>
                </div>
                <div>
                  <label className="label">Fecha Bautismo</label>
                  <input type="date" value={formData.fecha_bautismo} onChange={e=>setFormData({...formData,fecha_bautismo:e.target.value})} className="input w-full"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Ministerio</label>
                  <select value={formData.ministerio} onChange={e=>setFormData({...formData,ministerio:e.target.value})} className="input w-full">
                    {Object.entries(ministerioLabel).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Estado Espiritual</label>
                  <select value={formData.estado_espiritual} onChange={e=>setFormData({...formData,estado_espiritual:e.target.value})} className="input w-full">
                    {Object.entries(estadoLabel).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Cargo / Función</label>
                <input type="text" value={formData.cargo} onChange={e=>setFormData({...formData,cargo:e.target.value})} className="input w-full" placeholder="Ej: Líder de alabanza, Ujieres..."/>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
                  <input type="checkbox" id="membresia" checked={formData.membresia_activa}
                    onChange={e=>setFormData({...formData,membresia_activa:e.target.checked})}
                    className="w-4 h-4 rounded border-slate-300 accent-primary-600"/>
                  <label htmlFor="membresia" className="text-sm font-medium text-slate-700">Membresía Activa</label>
                </div>
                <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
                  <input type="checkbox" id="sirve" checked={!!formData.sirve_anio}
                    onChange={e=>setFormData({...formData,sirve_anio:e.target.checked})}
                    className="w-4 h-4 rounded border-slate-300 accent-primary-600"/>
                  <label htmlFor="sirve" className="text-sm font-medium text-slate-700">Sirve este año</label>
                </div>
              </div>

              <div>
                <label className="label">Notas</label>
                <textarea value={formData.notas} onChange={e=>setFormData({...formData,notas:e.target.value})}
                  className="input w-full h-20 resize-none" placeholder="Notas adicionales..."/>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editingId ? 'Actualizar' : 'Crear Miembro'}</button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
