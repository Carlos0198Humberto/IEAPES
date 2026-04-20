import { useState, useEffect, useRef } from 'react';
import {
  Building2, Users2, Users, Globe, Music2, LayoutGrid,
  GraduationCap, Wrench, Edit2, Save, X, Plus, Trash2,
  ChevronDown, ChevronUp, UserCheck, Calendar, MapPin, Target
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import toast from 'react-hot-toast';

// ───────────────────────────────────────────────────────
// CONFIGURACIÓN DE TABS
// ───────────────────────────────────────────────────────
const TABS = [
  { id:'directiva',     label:'Directiva',    icon:Building2,   color:'text-blue-600',    bg:'bg-blue-50',    ring:'ring-blue-200'   },
  { id:'jovenes',       label:'Jóvenes',      icon:Users2,      color:'text-violet-600',  bg:'bg-violet-50',  ring:'ring-violet-200' },
  { id:'senoras',       label:'Señoras',      icon:UserCheck,   color:'text-pink-600',    bg:'bg-pink-50',    ring:'ring-pink-200'   },
  { id:'ancianos',      label:'Ancianos',     icon:Users,       color:'text-amber-600',   bg:'bg-amber-50',   ring:'ring-amber-200'  },
  { id:'evangelismo',   label:'Evangelismo',  icon:Globe,       color:'text-emerald-600', bg:'bg-emerald-50', ring:'ring-emerald-200'},
  { id:'musicos',       label:'Músicos',      icon:Music2,      color:'text-indigo-600',  bg:'bg-indigo-50',  ring:'ring-indigo-200' },
  { id:'celulas',       label:'Células',      icon:LayoutGrid,  color:'text-teal-600',    bg:'bg-teal-50',    ring:'ring-teal-200'   },
  { id:'ninos',         label:'Niños',        icon:GraduationCap,color:'text-orange-600', bg:'bg-orange-50',  ring:'ring-orange-200' },
  { id:'mantenimiento', label:'Mantenimiento',icon:Wrench,      color:'text-slate-600',   bg:'bg-slate-100',  ring:'ring-slate-200'  },
];

const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

// ───────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ───────────────────────────────────────────────────────
export default function Departamentos() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('directiva');
  const tabsRef = useRef(null);

  const esAdmin = user && ['pastor','copastor','secretario'].includes(user.rol);

  const activeTabData = TABS.find(t => t.id === activeTab);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="page-title">Departamentos</h1>
        <p className="text-sm text-slate-500 mt-0.5">Organización ministerial de la iglesia</p>
      </div>

      {/* Tabs — scrollable horizontal */}
      <div
        ref={tabsRef}
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        style={{ scrollbarWidth:'none', msOverflowStyle:'none' }}
      >
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all flex-shrink-0
                ${active
                  ? `${tab.bg} ${tab.color} ring-1 ${tab.ring} shadow-sm`
                  : 'bg-white text-slate-500 border border-slate-100 hover:border-slate-200 hover:text-slate-700'}`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="animate-in">
        {activeTab === 'musicos'      && <SeccionMusicos esAdmin={esAdmin} tab={activeTabData} />}
        {activeTab === 'celulas'      && <SeccionCelulas esAdmin={esAdmin} tab={activeTabData} />}
        {['directiva','jovenes','senoras','ancianos','evangelismo','ninos','mantenimiento'].includes(activeTab) && (
          <SeccionDirectivos tipo={activeTab} esAdmin={esAdmin} tab={activeTabData} />
        )}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────
// SECCIÓN DIRECTIVOS (cargos + nombres)
// ───────────────────────────────────────────────────────
function SeccionDirectivos({ tipo, esAdmin, tab }) {
  const [posiciones, setPosiciones] = useState([]);
  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get(`/departamentos/${tipo}`)
      .then(r => { setPosiciones(r.data); setDraft(r.data.map(p => ({ ...p }))); })
      .catch(() => toast.error('Error al cargar datos'))
      .finally(() => setLoading(false));
  }, [tipo]);

  const iniciarEdicion = () => {
    setDraft(posiciones.map(p => ({ ...p })));
    setEditando(true);
  };

  const guardar = async () => {
    setSaving(true);
    try {
      await api.put(`/departamentos/${tipo}`, { datos: draft });
      setPosiciones(draft.map(p => ({ ...p })));
      setEditando(false);
      toast.success('Guardado correctamente');
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const cancelar = () => {
    setDraft(posiciones.map(p => ({ ...p })));
    setEditando(false);
  };

  if (loading) {
    return (
      <div className="card py-10 text-center text-slate-400 text-sm">Cargando...</div>
    );
  }

  const Icon = tab.icon;

  return (
    <div className="space-y-4">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 ${tab.bg} rounded-xl flex items-center justify-center`}>
            <Icon size={18} className={tab.color} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-base">{tab.label}</h2>
            <p className="text-xs text-slate-500">{posiciones.length} posiciones</p>
          </div>
        </div>
        {esAdmin && !editando && (
          <button onClick={iniciarEdicion} className="btn-secondary text-xs gap-1.5 py-2 px-3">
            <Edit2 size={14} /> Editar
          </button>
        )}
        {editando && (
          <div className="flex gap-2">
            <button onClick={cancelar} className="btn-secondary text-xs py-2 px-3 gap-1.5">
              <X size={14} /> Cancelar
            </button>
            <button onClick={guardar} disabled={saving} className="btn-primary text-xs py-2 px-3 gap-1.5">
              <Save size={14} /> {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        )}
      </div>

      {/* Posiciones grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {(editando ? draft : posiciones).map((pos, idx) => (
          <div key={idx} className="card flex items-center gap-3 py-3">
            {/* Número de orden */}
            <div className={`w-9 h-9 ${tab.bg} rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${tab.color}`}>
              {pos.orden}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide leading-none mb-1">
                {pos.cargo}
              </p>
              {editando ? (
                <input
                  type="text"
                  value={draft[idx].nombre}
                  onChange={e => {
                    const nd = [...draft];
                    nd[idx] = { ...nd[idx], nombre: e.target.value };
                    setDraft(nd);
                  }}
                  placeholder="Nombre del responsable"
                  className="input py-1.5 text-sm"
                />
              ) : (
                <p className={`text-sm font-semibold truncate ${pos.nombre ? 'text-slate-800' : 'text-slate-300 italic'}`}>
                  {pos.nombre || 'Sin asignar'}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────
// SECCIÓN MÚSICOS
// ───────────────────────────────────────────────────────
function SeccionMusicos({ esAdmin, tab }) {
  const [musicos, setMusicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ nombre:'', instrumento:'' });
  const [saving, setSaving] = useState(false);

  const cargar = () => {
    setLoading(true);
    api.get('/departamentos/musicos')
      .then(r => setMusicos(r.data))
      .catch(() => toast.error('Error al cargar'))
      .finally(() => setLoading(false));
  };
  useEffect(cargar, []);

  const abrirModal = (item = null) => {
    setEditItem(item);
    setForm(item ? { nombre: item.nombre, instrumento: item.instrumento || '' } : { nombre:'', instrumento:'' });
    setModalOpen(true);
  };

  const guardar = async () => {
    if (!form.nombre.trim()) return toast.error('Nombre requerido');
    setSaving(true);
    try {
      if (editItem) {
        await api.put(`/departamentos/musicos/${editItem.id}`, form);
      } else {
        await api.post('/departamentos/musicos', form);
      }
      toast.success(editItem ? 'Actualizado' : 'Músico agregado');
      setModalOpen(false);
      cargar();
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar músico?')) return;
    try {
      await api.delete(`/departamentos/musicos/${id}`);
      toast.success('Eliminado');
      cargar();
    } catch {
      toast.error('Error');
    }
  };

  const Icon = tab.icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 ${tab.bg} rounded-xl flex items-center justify-center`}>
            <Icon size={18} className={tab.color} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-base">Músicos</h2>
            <p className="text-xs text-slate-500">{musicos.length} registrados</p>
          </div>
        </div>
        {esAdmin && (
          <button onClick={() => abrirModal()} className="btn-primary text-xs gap-1.5 py-2 px-3">
            <Plus size={14} /> Agregar
          </button>
        )}
      </div>

      {loading ? (
        <div className="card py-10 text-center text-slate-400 text-sm">Cargando...</div>
      ) : musicos.length === 0 ? (
        <div className="card py-10 text-center">
          <Music2 size={32} className="text-slate-200 mx-auto mb-2" />
          <p className="text-slate-400 text-sm">No hay músicos registrados</p>
          {esAdmin && <button onClick={() => abrirModal()} className="text-primary-600 text-sm font-medium mt-2 hover:underline">Agregar músico</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {musicos.map((m, i) => (
            <div key={m.id} className="card flex items-center gap-3 py-3">
              <div className={`w-9 h-9 ${tab.bg} rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${tab.color}`}>
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800 text-sm truncate">{m.nombre}</p>
                {m.instrumento && <p className="text-xs text-slate-500 truncate">{m.instrumento}</p>}
              </div>
              {esAdmin && (
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => abrirModal(m)} className="btn-icon text-slate-400 hover:text-primary-600 hover:bg-primary-50 p-1.5">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => eliminar(m.id)} className="btn-icon text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5">
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="modal-box max-w-sm">
            <div className="modal-header">
              <span className="font-bold text-slate-800">{editItem ? 'Editar Músico' : 'Nuevo Músico'}</span>
              <button onClick={() => setModalOpen(false)} className="btn-icon text-slate-400 hover:text-slate-600"><X size={18}/></button>
            </div>
            <div className="modal-body space-y-3">
              <div>
                <label className="label">Nombre completo *</label>
                <input className="input" placeholder="Nombre del músico" value={form.nombre} onChange={e => setForm(p => ({...p, nombre: e.target.value}))} />
              </div>
              <div>
                <label className="label">Instrumento</label>
                <input className="input" placeholder="Ej: Guitarra, Piano, Batería..." value={form.instrumento} onChange={e => setForm(p => ({...p, instrumento: e.target.value}))} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
              <button onClick={guardar} disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ───────────────────────────────────────────────────────
// SECCIÓN CÉLULAS
// ───────────────────────────────────────────────────────
function SeccionCelulas({ esAdmin, tab }) {
  const [celulas, setCelulas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [expandido, setExpandido] = useState(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = { zona:'', lider:'', dia:'', fecha_inicio:'', fecha_fin:'', tema:'', objetivo:'', anio:2027 };
  const [form, setForm] = useState(emptyForm);

  const cargar = () => {
    setLoading(true);
    api.get('/departamentos/celulas')
      .then(r => setCelulas(r.data))
      .catch(() => toast.error('Error al cargar'))
      .finally(() => setLoading(false));
  };
  useEffect(cargar, []);

  const abrirModal = (item = null) => {
    setEditItem(item);
    setForm(item ? {
      zona: item.zona, lider: item.lider||'', dia: item.dia||'',
      fecha_inicio: item.fecha_inicio||'', fecha_fin: item.fecha_fin||'',
      tema: item.tema||'', objetivo: item.objetivo||'', anio: item.anio||2027
    } : emptyForm);
    setModalOpen(true);
  };

  const guardar = async () => {
    if (!form.zona.trim()) return toast.error('Zona requerida');
    setSaving(true);
    try {
      if (editItem) {
        await api.put(`/departamentos/celulas/${editItem.id}`, form);
      } else {
        await api.post('/departamentos/celulas', form);
      }
      toast.success(editItem ? 'Actualizado' : 'Célula registrada');
      setModalOpen(false);
      cargar();
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar esta célula?')) return;
    try {
      await api.delete(`/departamentos/celulas/${id}`);
      toast.success('Eliminada');
      cargar();
    } catch {
      toast.error('Error');
    }
  };

  const Icon = tab.icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 ${tab.bg} rounded-xl flex items-center justify-center`}>
            <Icon size={18} className={tab.color} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-base">Células</h2>
            <p className="text-xs text-slate-500">{celulas.length} zonas registradas</p>
          </div>
        </div>
        {esAdmin && (
          <button onClick={() => abrirModal()} className="btn-primary text-xs gap-1.5 py-2 px-3">
            <Plus size={14} /> Agregar Zona
          </button>
        )}
      </div>

      {loading ? (
        <div className="card py-10 text-center text-slate-400 text-sm">Cargando...</div>
      ) : celulas.length === 0 ? (
        <div className="card py-10 text-center">
          <LayoutGrid size={32} className="text-slate-200 mx-auto mb-2" />
          <p className="text-slate-400 text-sm">No hay células registradas</p>
          {esAdmin && <button onClick={() => abrirModal()} className="text-primary-600 text-sm font-medium mt-2 hover:underline">Agregar primera zona</button>}
        </div>
      ) : (
        <div className="space-y-3">
          {celulas.map(c => {
            const abierto = expandido === c.id;
            return (
              <div key={c.id} className="card p-0 overflow-hidden">
                {/* Header de la célula */}
                <button
                  onClick={() => setExpandido(abierto ? null : c.id)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className={`w-10 h-10 ${tab.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    <MapPin size={18} className={tab.color} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 text-sm">{c.zona}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {c.lider && <span className="text-xs text-slate-500">Líder: {c.lider}</span>}
                      {c.dia && <span className="text-xs text-slate-400">{c.dia}</span>}
                      {c.anio && <span className="badge badge-primary text-xs">{c.anio}</span>}
                    </div>
                  </div>
                  {abierto ? <ChevronUp size={16} className="text-slate-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-slate-400 flex-shrink-0" />}
                </button>

                {/* Detalle expandido */}
                {abierto && (
                  <div className="border-t border-slate-100 p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      {c.fecha_inicio && (
                        <div className="flex items-start gap-2">
                          <Calendar size={14} className="text-teal-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs text-slate-400">Inicio</p>
                            <p className="text-sm font-medium text-slate-700">{c.fecha_inicio}</p>
                          </div>
                        </div>
                      )}
                      {c.fecha_fin && (
                        <div className="flex items-start gap-2">
                          <Calendar size={14} className="text-teal-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs text-slate-400">Fin</p>
                            <p className="text-sm font-medium text-slate-700">{c.fecha_fin}</p>
                          </div>
                        </div>
                      )}
                    </div>
                    {c.tema && (
                      <div>
                        <p className="text-xs text-slate-400 mb-0.5">Tema</p>
                        <p className="text-sm text-slate-700">{c.tema}</p>
                      </div>
                    )}
                    {c.objetivo && (
                      <div className="flex items-start gap-2 bg-teal-50 rounded-xl p-3">
                        <Target size={14} className="text-teal-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-teal-600 font-semibold mb-0.5">Objetivo</p>
                          <p className="text-sm text-teal-800">{c.objetivo}</p>
                        </div>
                      </div>
                    )}
                    {esAdmin && (
                      <div className="flex gap-2 pt-1">
                        <button onClick={() => abrirModal(c)} className="btn-secondary text-xs py-1.5 px-3 gap-1.5">
                          <Edit2 size={12} /> Editar
                        </button>
                        <button onClick={() => eliminar(c.id)} className="btn-danger text-xs py-1.5 px-3 gap-1.5">
                          <Trash2 size={12} /> Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal célula */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="modal-box">
            <div className="modal-header">
              <span className="font-bold text-slate-800">{editItem ? 'Editar Célula' : 'Nueva Célula / Zona'}</span>
              <button onClick={() => setModalOpen(false)} className="btn-icon text-slate-400 hover:text-slate-600"><X size={18}/></button>
            </div>
            <div className="modal-body space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">Zona *</label>
                  <input className="input" placeholder="Ej: Zona 1, Zona Norte..." value={form.zona} onChange={e => setForm(p => ({...p, zona: e.target.value}))} />
                </div>
                <div className="col-span-2">
                  <label className="label">Líder</label>
                  <input className="input" placeholder="Nombre del líder" value={form.lider} onChange={e => setForm(p => ({...p, lider: e.target.value}))} />
                </div>
                <div>
                  <label className="label">Día de reunión</label>
                  <select className="select" value={form.dia} onChange={e => setForm(p => ({...p, dia: e.target.value}))}>
                    <option value="">Seleccionar...</option>
                    {DIAS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Año</label>
                  <input type="number" className="input" min="2027" value={form.anio} onChange={e => setForm(p => ({...p, anio: parseInt(e.target.value)||2027}))} />
                </div>
                <div>
                  <label className="label">Fecha inicio</label>
                  <input type="date" className="input" min="2027-01-01" value={form.fecha_inicio} onChange={e => setForm(p => ({...p, fecha_inicio: e.target.value}))} />
                </div>
                <div>
                  <label className="label">Fecha fin</label>
                  <input type="date" className="input" min="2027-01-01" value={form.fecha_fin} onChange={e => setForm(p => ({...p, fecha_fin: e.target.value}))} />
                </div>
                <div className="col-span-2">
                  <label className="label">Tema</label>
                  <input className="input" placeholder="Tema a ver en las reuniones" value={form.tema} onChange={e => setForm(p => ({...p, tema: e.target.value}))} />
                </div>
                <div className="col-span-2">
                  <label className="label">¿Qué se pretende lograr?</label>
                  <textarea className="input resize-none" rows={3} placeholder="Objetivo de la célula..." value={form.objetivo} onChange={e => setForm(p => ({...p, objetivo: e.target.value}))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
              <button onClick={guardar} disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
