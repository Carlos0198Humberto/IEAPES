import React, { useState, useEffect, useRef } from 'react';
import { Plus, X, Edit2, Trash2, Star, BookOpen, ScrollText, BookMarked, Users, Camera, Save, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// ─── Tipos de registro ───────────────────────────────────────────────────────
const TIPOS = {
  pastor:      { label: 'Pastores',                  color: 'from-amber-500 to-amber-700',   bg: 'bg-amber-50',   badge: 'bg-amber-100 text-amber-800' },
  copastor:    { label: 'Co-Pastores',               color: 'from-violet-500 to-violet-700', bg: 'bg-violet-50',  badge: 'bg-violet-100 text-violet-800' },
  anciano:     { label: 'Ancianos',                  color: 'from-teal-500 to-teal-700',     bg: 'bg-teal-50',    badge: 'bg-teal-100 text-teal-800' },
  senoras:     { label: 'Señoras / Damas',           color: 'from-pink-500 to-pink-700',     bg: 'bg-pink-50',    badge: 'bg-pink-100 text-pink-800' },
  jovenes:     { label: 'Presidentes de Jóvenes',   color: 'from-blue-500 to-blue-700',     bg: 'bg-blue-50',    badge: 'bg-blue-100 text-blue-800' },
  presidente:  { label: 'Presidentes de la Iglesia', color: 'from-primary-600 to-primary-800', bg: 'bg-primary-50', badge: 'bg-primary-100 text-primary-800' },
  caballeros:  { label: 'Líderes de Caballeros',    color: 'from-indigo-500 to-indigo-700', bg: 'bg-indigo-50',  badge: 'bg-indigo-100 text-indigo-800' },
  biblica:     { label: 'Escuela Bíblica',           color: 'from-emerald-500 to-emerald-700', bg: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-800' },
  otro:        { label: 'Otros Siervos',             color: 'from-slate-500 to-slate-700',   bg: 'bg-slate-50',   badge: 'bg-slate-100 text-slate-700' },
};

const TIPO_KEYS = Object.keys(TIPOS);

const TABS = [
  { key: 'registros', label: 'Registros',  icon: Users },
  { key: 'historia',  label: 'Historia',   icon: BookOpen },
  { key: 'doctrinas', label: 'Doctrinas',  icon: BookMarked },
  { key: 'reglamento',label: 'Reglamento', icon: ScrollText },
];

const emptyForm = {
  tipo: 'pastor', nombre: '', cargo: '',
  anio_inicio: new Date().getFullYear(),
  anio_fin: '', descripcion: '', logros: '', foto: '',
};

// ─── Estrellas por años de servicio ─────────────────────────────────────────
function Estrellas({ inicio, fin }) {
  if (!inicio) return null;
  const años = (fin || new Date().getFullYear()) - inicio + 1;
  if (años <= 0) return null;
  const MAX_VISIBLE = 12;
  return (
    <div className="flex items-center gap-0.5 flex-wrap mt-1" title={`${años} año${años !== 1 ? 's' : ''} de servicio`}>
      {Array.from({ length: Math.min(años, MAX_VISIBLE) }).map((_, i) => (
        <Star key={i} size={12} className="text-amber-400 fill-amber-400" />
      ))}
      {años > MAX_VISIBLE && (
        <span className="text-xs text-amber-600 font-bold ml-1">+{años - MAX_VISIBLE}</span>
      )}
      <span className="text-xs text-slate-400 ml-1.5">{años} año{años !== 1 ? 's' : ''}</span>
    </div>
  );
}

// ─── Tarjeta de memoria ──────────────────────────────────────────────────────
function MemoriaCard({ m, canEdit, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const tipo = TIPOS[m.tipo] || TIPOS.otro;
  const anioStr = m.anio_fin ? `${m.anio_inicio} – ${m.anio_fin}` : `${m.anio_inicio} – Presente`;

  return (
    <div className="card transition-all hover:shadow-md">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          {m.foto ? (
            <img src={m.foto} alt={m.nombre} className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-100"/>
          ) : (
            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${tipo.color} flex items-center justify-center text-white text-xl font-bold shadow-sm`}>
              {m.nombre.charAt(0)}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 leading-tight">{m.nombre}</h3>
              <p className="text-sm text-slate-600 font-medium">{m.cargo}</p>
              <p className="text-xs text-slate-400 mt-0.5">{anioStr}</p>
              <Estrellas inicio={m.anio_inicio} fin={m.anio_fin} />
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <span className={`badge text-xs ${tipo.badge}`}>{tipo.label}</span>
              {canEdit && (
                <>
                  <button onClick={() => onEdit(m)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition"><Edit2 size={14}/></button>
                  <button onClick={() => onDelete(m.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition"><Trash2 size={14}/></button>
                </>
              )}
            </div>
          </div>

          {(m.descripcion || m.logros) && (
            <>
              <button onClick={() => setExpanded(v => !v)} className="mt-2 flex items-center gap-1 text-xs text-primary-600 hover:underline font-medium">
                {expanded ? <><ChevronUp size={12}/> Ocultar</> : <><ChevronDown size={12}/> Ver más</>}
              </button>
              {expanded && (
                <div className="mt-2 space-y-1.5">
                  {m.descripcion && <p className="text-sm text-slate-700 leading-relaxed">{m.descripcion}</p>}
                  {m.logros && <p className="text-xs text-slate-600 italic border-l-2 border-primary-200 pl-2">{m.logros}</p>}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Sección de texto editable (Historia / Doctrinas / Reglamento) ───────────
function SeccionTexto({ configKey, titulo, placeholder, canEdit }) {
  const [texto, setTexto] = useState('');
  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/config').then(r => {
      setTexto(r.data[configKey] || '');
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [configKey]);

  const guardar = async () => {
    setSaving(true);
    try {
      await api.put('/config', { [configKey]: draft });
      setTexto(draft);
      setEditando(false);
      toast.success('Guardado');
    } catch { toast.error('Error al guardar'); }
    finally { setSaving(false); }
  };

  const iniciarEdicion = () => { setDraft(texto); setEditando(true); };
  const cancelar = () => setEditando(false);

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"/></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">{titulo}</h2>
        {canEdit && !editando && (
          <button onClick={iniciarEdicion} className="btn-secondary flex items-center gap-2 text-sm">
            <Edit2 size={15}/> Editar
          </button>
        )}
      </div>

      {editando ? (
        <div className="space-y-3">
          <textarea
            className="input w-full resize-none text-sm leading-relaxed"
            style={{ minHeight: '320px' }}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={placeholder}
            autoFocus
          />
          <div className="flex gap-2">
            <button onClick={guardar} disabled={saving} className="btn-primary flex items-center gap-2">
              <Save size={15}/> {saving ? 'Guardando...' : 'Guardar'}
            </button>
            <button onClick={cancelar} className="btn-secondary">Cancelar</button>
          </div>
        </div>
      ) : texto ? (
        <div className="prose prose-slate max-w-none">
          <div className="card bg-slate-50 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {texto}
          </div>
        </div>
      ) : (
        <div className="card text-center py-16 bg-slate-50">
          <p className="text-slate-400 text-sm">
            {canEdit ? 'No hay contenido aún. Presioná "Editar" para agregar.' : 'Contenido pendiente de carga.'}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export default function Memorias() {
  const { user } = useAuth();
  const fileRef = useRef();
  const [tab, setTab] = useState('registros');
  const [memorias, setMemorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [tipoFilter, setTipoFilter] = useState('all');

  const canEdit = ['pastor', 'copastor', 'secretario'].includes(user?.rol);

  useEffect(() => { fetchMemorias(); }, []);

  const fetchMemorias = async () => {
    try {
      const res = await api.get('/memorias');
      setMemorias(res.data);
    } catch { toast.error('Error al cargar memorias'); }
    finally { setLoading(false); }
  };

  const handleFoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('La foto no puede superar 2 MB'); return; }
    const reader = new FileReader();
    reader.onloadend = () => setForm(f => ({ ...f, foto: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.cargo.trim()) return toast.error('Nombre y cargo son obligatorios');
    setSaving(true);
    try {
      const payload = {
        ...form,
        anio_inicio: parseInt(form.anio_inicio) || null,
        anio_fin: form.anio_fin ? parseInt(form.anio_fin) : null,
      };
      if (editingId) {
        await api.put(`/memorias/${editingId}`, payload);
        toast.success('Memoria actualizada');
      } else {
        await api.post('/memorias', payload);
        toast.success('Memoria registrada');
      }
      resetForm();
      fetchMemorias();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const handleEdit = (m) => {
    setForm({ ...emptyForm, ...m, anio_fin: m.anio_fin || '' });
    setEditingId(m.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta memoria?')) return;
    try { await api.delete(`/memorias/${id}`); toast.success('Eliminada'); fetchMemorias(); }
    catch { toast.error('Error al eliminar'); }
  };

  const resetForm = () => { setForm(emptyForm); setEditingId(null); setShowForm(false); };

  // Agrupar por tipo para la vista de registros
  const porTipo = TIPO_KEYS.reduce((acc, t) => {
    const items = memorias.filter(m => m.tipo === t);
    if (tipoFilter !== 'all' && t !== tipoFilter) return acc;
    if (items.length > 0) acc[t] = items;
    return acc;
  }, {});

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Libro de Memorias</h1>
          <p className="text-sm text-slate-500">La historia y legado de nuestra iglesia</p>
        </div>
        {canEdit && tab === 'registros' && (
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={17}/> Agregar
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl overflow-x-auto scrollbar-hide">
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all flex-shrink-0 ${active ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <Icon size={15}/>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── REGISTROS ── */}
      {tab === 'registros' && (
        <div className="space-y-5">
          {/* Filtro por tipo */}
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setTipoFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${tipoFilter === 'all' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
              Todos
            </button>
            {TIPO_KEYS.map(t => (
              <button key={t} onClick={() => setTipoFilter(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${tipoFilter === t ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
                {TIPOS[t].label}
              </button>
            ))}
          </div>

          {/* Cards por sección */}
          {Object.keys(porTipo).length === 0 ? (
            <div className="card text-center py-16">
              <Star size={40} className="text-slate-300 mx-auto mb-3"/>
              <p className="text-slate-500 font-medium">No hay memorias registradas</p>
              {canEdit && <p className="text-sm text-slate-400 mt-1">Los siervos de Dios que han dejado su legado aparecerán aquí</p>}
            </div>
          ) : (
            Object.entries(porTipo).map(([tipo, items]) => {
              const t = TIPOS[tipo];
              return (
                <div key={tipo}>
                  <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl mb-3 ${t.bg}`}>
                    <Star size={15} className="text-amber-500 fill-amber-400"/>
                    <h2 className="font-bold text-slate-800">{t.label}</h2>
                    <span className="ml-auto text-xs text-slate-400">{items.length} registros</span>
                  </div>
                  <div className="space-y-3">
                    {items.map(m => (
                      <MemoriaCard key={m.id} m={m} canEdit={canEdit} onEdit={handleEdit} onDelete={handleDelete}/>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── HISTORIA ── */}
      {tab === 'historia' && (
        <SeccionTexto
          configKey="historia_iglesia"
          titulo="Historia de la Iglesia"
          placeholder="Escribí la historia de la iglesia: origen, fundación, momentos importantes, crecimiento..."
          canEdit={canEdit}
        />
      )}

      {/* ── DOCTRINAS ── */}
      {tab === 'doctrinas' && (
        <SeccionTexto
          configKey="doctrinas_iglesia"
          titulo="Doctrinas"
          placeholder="Escribí las doctrinas y creencias fundamentales de la iglesia..."
          canEdit={canEdit}
        />
      )}

      {/* ── REGLAMENTO ── */}
      {tab === 'reglamento' && (
        <SeccionTexto
          configKey="reglamento_iglesia"
          titulo="Reglamento y Normas"
          placeholder="Escribí el reglamento, normas de conducta, estatutos y disposiciones de la iglesia..."
          canEdit={canEdit}
        />
      )}

      {/* ── Modal formulario ── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-6 py-4 flex justify-between items-center rounded-t-2xl">
              <h2 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Memoria' : 'Nueva Memoria'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-xl"><X size={18}/></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Foto */}
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  {form.foto ? (
                    <img src={form.foto} alt="foto" className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200"/>
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center border-2 border-dashed border-primary-300">
                      <Camera size={22} className="text-primary-400"/>
                    </div>
                  )}
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-600 rounded-lg flex items-center justify-center shadow-md hover:bg-primary-700 transition">
                    <Camera size={11} className="text-white"/>
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFoto}/>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Foto</p>
                  <p className="text-xs text-slate-400">JPG o PNG, máx. 2 MB</p>
                  {form.foto && <button type="button" onClick={() => setForm(f=>({...f,foto:''}))} className="text-xs text-red-400 hover:underline mt-1">Quitar</button>}
                </div>
              </div>

              <div>
                <label className="label">Categoría</label>
                <select className="select" value={form.tipo} onChange={e=>setForm(f=>({...f,tipo:e.target.value}))}>
                  {TIPO_KEYS.map(t => <option key={t} value={t}>{TIPOS[t].label}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nombre *</label>
                  <input className="input" placeholder="Nombre completo" value={form.nombre} onChange={e=>setForm(f=>({...f,nombre:e.target.value}))} required/>
                </div>
                <div>
                  <label className="label">Cargo / Función *</label>
                  <input className="input" placeholder="Ej: Pastor, Presidente..." value={form.cargo} onChange={e=>setForm(f=>({...f,cargo:e.target.value}))} required/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Año inicio *</label>
                  <input type="number" className="input" min="1900" max="2100" value={form.anio_inicio} onChange={e=>setForm(f=>({...f,anio_inicio:e.target.value}))} required/>
                </div>
                <div>
                  <label className="label">Año fin</label>
                  <input type="number" className="input" min="1900" max="2100" placeholder="Dejar vacío si sigue activo" value={form.anio_fin} onChange={e=>setForm(f=>({...f,anio_fin:e.target.value}))}/>
                </div>
              </div>

              <div>
                <label className="label">Descripción</label>
                <textarea className="input h-20 resize-none" placeholder="Descripción de su labor y ministerio..." value={form.descripcion} onChange={e=>setForm(f=>({...f,descripcion:e.target.value}))}/>
              </div>

              <div>
                <label className="label">Logros</label>
                <textarea className="input h-16 resize-none" placeholder="Contribuciones y logros destacados..." value={form.logros} onChange={e=>setForm(f=>({...f,logros:e.target.value}))}/>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Registrar'}</button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
