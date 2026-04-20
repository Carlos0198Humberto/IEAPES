import React, { useState, useEffect } from 'react';
import { Plus, X, Edit2, Trash2, Target, CheckCircle, Clock, AlertCircle, Calendar, User, Tag } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ANIO = new Date().getFullYear();

const ESTADOS = ['todos','pendiente','en_proceso','completado','cancelado'];
const ESTADO_LABEL = { todos:'Todos', pendiente:'Pendiente', en_proceso:'En Proceso', completado:'Completado', cancelado:'Cancelado' };
const ESTADO_COLOR = { pendiente:'bg-amber-100 text-amber-800', en_proceso:'bg-blue-100 text-blue-800', completado:'bg-green-100 text-green-800', cancelado:'bg-red-100 text-red-600' };
const ESTADO_ICON = { pendiente: Clock, en_proceso: Target, completado: CheckCircle, cancelado: AlertCircle };

const PRIORIDADES = ['baja','normal','alta','urgente'];
const PRIO_COLOR = { baja:'text-slate-400', normal:'text-blue-500', alta:'text-amber-500', urgente:'text-red-500' };
const PRIO_LABEL = { baja:'Baja', normal:'Normal', alta:'Alta', urgente:'Urgente' };
const PRIO_DOT = { baja:'bg-slate-400', normal:'bg-blue-500', alta:'bg-amber-500', urgente:'bg-red-500' };

const TIPOS = ['actividad','evento','retiro','proyecto','educacion','reunion','otro'];
const TIPO_LABEL = { actividad:'Actividad', evento:'Evento', retiro:'Retiro', proyecto:'Proyecto', educacion:'Educación', reunion:'Reunión', otro:'Otro' };
const TIPO_COLOR = { actividad:'bg-blue-50 text-blue-700', evento:'bg-purple-50 text-purple-700', retiro:'bg-cyan-50 text-cyan-700', proyecto:'bg-amber-50 text-amber-700', educacion:'bg-green-50 text-green-700', reunion:'bg-slate-50 text-slate-600', otro:'bg-gray-50 text-gray-600' };

const MINISTERIOS_FILTRO = ['todos','general','jovenes','damas','ancianos','multimedia','musica','ninos'];
const MIN_LABEL = { todos:'Todos', general:'General', jovenes:'Jóvenes', damas:'Damas', ancianos:'Ancianos', multimedia:'Multimedia', musica:'Música', ninos:'Niños' };

const EMPTY_FORM = {
  titulo:'', descripcion:'', tipo:'evento', ministerio:'general',
  fecha_inicio:'', fecha_fin:'', responsable:'', estado:'pendiente', prioridad:'normal',
};

export default function PlanTrabajo() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroMin, setFiltroMin] = useState('todos');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [expandedId, setExpandedId] = useState(null);

  const canEdit = ['pastor','copastor'].includes(user?.rol);

  useEffect(() => { fetchPlan(); }, []);

  const fetchPlan = async () => {
    try {
      const res = await api.get('/plan-trabajo');
      setItems(res.data);
    } catch { toast.error('No tienes acceso al Plan de Trabajo'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titulo.trim()) { toast.error('El título es requerido'); return; }
    try {
      if (editingId) {
        await api.put(`/plan-trabajo/${editingId}`, formData);
        toast.success('Actualizado');
      } else {
        await api.post('/plan-trabajo', formData);
        toast.success('Actividad añadida al plan');
      }
      resetForm();
      fetchPlan();
    } catch { toast.error('Error al guardar'); }
  };

  const handleEstado = async (id, estado) => {
    try {
      await api.put(`/plan-trabajo/${id}/estado`, { estado });
      toast.success(`Marcado como ${ESTADO_LABEL[estado]}`);
      fetchPlan();
    } catch { toast.error('Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta actividad del plan?')) return;
    try {
      await api.delete(`/plan-trabajo/${id}`);
      toast.success('Eliminado');
      fetchPlan();
    } catch { toast.error('Error'); }
  };

  const openEdit = (item) => {
    setFormData({ ...EMPTY_FORM, ...item });
    setEditingId(item.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
  };

  const filtered = items.filter(it => {
    if (filtroEstado !== 'todos' && it.estado !== filtroEstado) return false;
    if (filtroMin !== 'todos' && it.ministerio !== filtroMin) return false;
    return true;
  }).sort((a,b) => {
    const pOrder = ['urgente','alta','normal','baja'];
    return pOrder.indexOf(a.prioridad) - pOrder.indexOf(b.prioridad) || (a.fecha_inicio||'').localeCompare(b.fecha_inicio||'');
  });

  const stats = {
    total: items.length,
    pendientes: items.filter(i => i.estado === 'pendiente').length,
    en_proceso: items.filter(i => i.estado === 'en_proceso').length,
    completados: items.filter(i => i.estado === 'completado').length,
  };
  const pct = stats.total > 0 ? Math.round((stats.completados / stats.total) * 100) : 0;

  if (loading) return <div className="flex items-center justify-center py-24"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Plan de Trabajo {ANIO}</h1>
          <p className="text-sm text-slate-500">Solo visible para líderes</p>
        </div>
        {canEdit && (
          <button onClick={() => { setFormData(EMPTY_FORM); setEditingId(null); setShowForm(true); }} className="btn-primary flex items-center gap-2">
            <Plus size={18}/> Añadir
          </button>
        )}
      </div>

      {/* Progress */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-slate-700">Progreso general del plan</p>
          <span className="text-2xl font-bold text-primary-700">{pct}%</span>
        </div>
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden mb-3">
          <div className="h-full bg-gradient-to-r from-primary-500 to-primary-700 rounded-full transition-all duration-500" style={{ width: `${pct}%` }}/>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div><p className="text-slate-400">Total</p><p className="font-bold text-slate-700">{stats.total}</p></div>
          <div><p className="text-amber-500">Pendientes</p><p className="font-bold text-amber-600">{stats.pendientes}</p></div>
          <div><p className="text-blue-500">En Proceso</p><p className="font-bold text-blue-600">{stats.en_proceso}</p></div>
          <div><p className="text-green-500">Completados</p><p className="font-bold text-green-600">{stats.completados}</p></div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {ESTADOS.map(e => (
            <button key={e} onClick={() => setFiltroEstado(e)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${filtroEstado===e ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
              {ESTADO_LABEL[e]}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {MINISTERIOS_FILTRO.map(m => (
            <button key={m} onClick={() => setFiltroMin(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${filtroMin===m ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
              {MIN_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-400">{filtered.length} actividad{filtered.length!==1?'es':''}</p>

      {/* Plan Items */}
      {filtered.length === 0 ? (
        <div className="card text-center py-12">
          <Target size={40} className="mx-auto text-slate-200 mb-3"/>
          <p className="text-slate-500">No hay actividades en el plan</p>
          {canEdit && <p className="text-xs text-slate-400 mt-1">Haz clic en "Añadir" para crear la primera</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(item => {
            const EstIcon = ESTADO_ICON[item.estado] || Clock;
            const isExpanded = expandedId === item.id;
            return (
              <div key={item.id} className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
                {/* Priority stripe */}
                <div className={`h-1 ${PRIO_DOT[item.prioridad] || 'bg-slate-300'}`}/>
                <div className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${TIPO_COLOR[item.tipo] || 'bg-slate-50 text-slate-500'}`}>
                      <Tag size={16}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-900 leading-tight">{item.titulo}</h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ESTADO_COLOR[item.estado]}`}>
                              <EstIcon size={10} className="inline mr-1"/>
                              {ESTADO_LABEL[item.estado]}
                            </span>
                            <span className="text-xs text-slate-400">{TIPO_LABEL[item.tipo]}</span>
                            <span className="text-xs text-slate-400">{MIN_LABEL[item.ministerio]||item.ministerio}</span>
                            <span className={`text-xs font-semibold ${PRIO_COLOR[item.prioridad]}`}>
                              ● {PRIO_LABEL[item.prioridad]}
                            </span>
                          </div>
                        </div>
                        <button onClick={() => setExpandedId(isExpanded ? null : item.id)} className="text-slate-400 hover:text-slate-600 mt-0.5 flex-shrink-0">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`transition-transform ${isExpanded?'rotate-180':''}`}><path d="M6 9l6 6 6-6"/></svg>
                        </button>
                      </div>

                      {/* Dates & Responsible */}
                      <div className="flex gap-4 mt-2 flex-wrap">
                        {item.fecha_inicio && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Calendar size={11}/>
                            <span>
                              {new Date(item.fecha_inicio).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}
                              {item.fecha_fin && item.fecha_fin !== item.fecha_inicio && ` — ${new Date(item.fecha_fin).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}`}
                            </span>
                          </div>
                        )}
                        {item.responsable && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <User size={11}/>
                            <span>{item.responsable}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded */}
                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                      {item.descripcion && (
                        <p className="text-sm text-slate-600 leading-relaxed">{item.descripcion}</p>
                      )}

                      {/* Estado quick-change */}
                      <div>
                        <p className="text-xs text-slate-400 mb-2 font-medium uppercase tracking-wider">Cambiar estado</p>
                        <div className="flex gap-2 flex-wrap">
                          {ESTADOS.filter(e=>e!=='todos').map(e => (
                            <button key={e} onClick={() => handleEstado(item.id, e)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${item.estado===e ? 'ring-2 ring-primary-400 border-primary-300 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                              {ESTADO_LABEL[e]}
                            </button>
                          ))}
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex gap-2 pt-1">
                          <button onClick={() => openEdit(item)} className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline">
                            <Edit2 size={12}/> Editar
                          </button>
                          <span className="text-slate-200">|</span>
                          <button onClick={() => handleDelete(item.id)} className="flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:underline">
                            <Trash2 size={12}/> Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-2xl">
              <h2 className="section-title mb-0">{editingId ? 'Editar Actividad' : 'Nueva Actividad del Plan'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={20}/></button>
            </div>
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
              <div>
                <label className="label">Título *</label>
                <input required value={formData.titulo} onChange={e => setFormData(fd=>({...fd,titulo:e.target.value}))} placeholder="Ej: Campaña Evangelística..." className="input w-full"/>
              </div>

              <div>
                <label className="label">Descripción</label>
                <textarea value={formData.descripcion} onChange={e => setFormData(fd=>({...fd,descripcion:e.target.value}))} placeholder="Detalles de la actividad..." className="input w-full h-20 resize-none"/>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Tipo</label>
                  <select value={formData.tipo} onChange={e => setFormData(fd=>({...fd,tipo:e.target.value}))} className="input w-full">
                    {TIPOS.map(t => <option key={t} value={t}>{TIPO_LABEL[t]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Ministerio</label>
                  <select value={formData.ministerio} onChange={e => setFormData(fd=>({...fd,ministerio:e.target.value}))} className="input w-full">
                    {MINISTERIOS_FILTRO.filter(m=>m!=='todos').map(m => <option key={m} value={m}>{MIN_LABEL[m]}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Fecha de inicio</label>
                  <input type="date" value={formData.fecha_inicio} onChange={e => setFormData(fd=>({...fd,fecha_inicio:e.target.value}))} className="input w-full"/>
                </div>
                <div>
                  <label className="label">Fecha fin</label>
                  <input type="date" value={formData.fecha_fin} onChange={e => setFormData(fd=>({...fd,fecha_fin:e.target.value}))} className="input w-full"/>
                </div>
              </div>

              <div>
                <label className="label">Responsable</label>
                <input value={formData.responsable} onChange={e => setFormData(fd=>({...fd,responsable:e.target.value}))} placeholder="Nombre del líder responsable" className="input w-full"/>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Estado</label>
                  <select value={formData.estado} onChange={e => setFormData(fd=>({...fd,estado:e.target.value}))} className="input w-full">
                    {ESTADOS.filter(e=>e!=='todos').map(e => <option key={e} value={e}>{ESTADO_LABEL[e]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Prioridad</label>
                  <select value={formData.prioridad} onChange={e => setFormData(fd=>({...fd,prioridad:e.target.value}))} className="input w-full">
                    {PRIORIDADES.map(p => <option key={p} value={p}>{PRIO_LABEL[p]}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button type="submit" className="btn-primary flex-1">{editingId ? 'Actualizar' : 'Añadir al Plan'}</button>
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
