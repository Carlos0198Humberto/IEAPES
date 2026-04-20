import React, { useState, useEffect } from 'react';
import { Plus, BookOpen, Edit2, Trash2, X, ChevronDown, ChevronUp, FileText, CheckCircle2, Clock, Lightbulb, BookMarked, Users, List, Mic } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const TIPOS = [
  { value: 'expositivo',  label: 'Expositivo',  desc: 'Desarrolla un pasaje versículo por versículo' },
  { value: 'textual',     label: 'Textual',     desc: 'Basado en un texto corto o versículo específico' },
  { value: 'tematico',    label: 'Temático',    desc: 'Desarrolla un tema bíblico con varios textos' },
  { value: 'biografico',  label: 'Biográfico',  desc: 'Basado en la vida de un personaje bíblico' },
  { value: 'narrativo',   label: 'Narrativo',   desc: 'Cuenta una historia o relato bíblico' },
  { value: 'doctrinal',   label: 'Doctrinal',   desc: 'Enseña una doctrina bíblica específica' },
  { value: 'evangelistico',label:'Evangelístico',desc: 'Orientado a presentar el evangelio' },
];

const PREGUNTAS_HERMENEUTICAS = [
  '¿Qué dice el texto literalmente?',
  '¿Quién escribió esto y para quién?',
  '¿Cuál era la situación histórica?',
  '¿Qué significa en su contexto literario?',
  '¿Qué principio eterno enseña?',
  '¿Cómo se aplica hoy?',
  '¿Qué respuesta demanda del oyente?',
];

const EMPTY_FORM = {
  titulo:'', tipo:'expositivo', texto_base:'', serie:'', fecha:'',
  contexto_historico:'', contexto_literario:'', tema_central:'',
  proposicion:'', audiencia:'', introduccion:'', puntos:'[]',
  conclusion:'', llamado:'', notas:'', completado:0,
};

const PUNTOS_VACIO = [{ titulo:'', subtitulos:[''], ilustracion:'', aplicacion:'' }];

function PuntosEditor({ value, onChange }) {
  let puntos = [];
  try { puntos = JSON.parse(value || '[]'); } catch { puntos = []; }
  if (puntos.length === 0) puntos = [{ titulo:'', subtitulos:[''], ilustracion:'', aplicacion:'' }];

  const update = (newPuntos) => onChange(JSON.stringify(newPuntos));

  const addPunto = () => update([...puntos, { titulo:'', subtitulos:[''], ilustracion:'', aplicacion:'' }]);
  const removePunto = (i) => { const p = [...puntos]; p.splice(i,1); update(p); };
  const updatePunto = (i, field, val) => { const p = [...puntos]; p[i] = {...p[i], [field]: val}; update(p); };
  const addSub = (i) => { const p = [...puntos]; p[i].subtitulos = [...(p[i].subtitulos||[]),''] ; update(p); };
  const updateSub = (i,j,val) => { const p = [...puntos]; p[i].subtitulos[j] = val; update(p); };
  const removeSub = (i,j) => { const p = [...puntos]; p[i].subtitulos.splice(j,1); update(p); };

  return (
    <div className="space-y-4">
      {puntos.map((punto, i) => (
        <div key={i} className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 bg-primary-600 text-white rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0">{i+1}</div>
            <input type="text" value={punto.titulo} onChange={e => updatePunto(i,'titulo',e.target.value)}
              placeholder={`Punto ${i+1}: Título principal`} className="input flex-1 text-sm font-semibold"/>
            {puntos.length > 1 && (
              <button type="button" onClick={() => removePunto(i)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                <X size={14}/>
              </button>
            )}
          </div>
          <div className="ml-8 space-y-2">
            <p className="text-xs text-slate-500 font-medium">Subpuntos:</p>
            {(punto.subtitulos || ['']).map((sub, j) => (
              <div key={j} className="flex items-center gap-2">
                <span className="text-xs text-slate-400 w-4">{i+1}.{j+1}</span>
                <input type="text" value={sub} onChange={e => updateSub(i,j,e.target.value)}
                  placeholder={`Subpunto ${j+1}`} className="input flex-1 text-sm"/>
                <button type="button" onClick={() => removeSub(i,j)} className="p-1 text-slate-300 hover:text-red-400">
                  <X size={12}/>
                </button>
              </div>
            ))}
            <button type="button" onClick={() => addSub(i)} className="text-xs text-primary-600 hover:underline">+ Añadir subpunto</button>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div>
                <p className="text-xs text-slate-500 mb-1">Ilustración</p>
                <textarea value={punto.ilustracion||''} onChange={e => updatePunto(i,'ilustracion',e.target.value)}
                  placeholder="Historia, analogía, ejemplo..." className="input w-full text-xs h-16 resize-none"/>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Aplicación</p>
                <textarea value={punto.aplicacion||''} onChange={e => updatePunto(i,'aplicacion',e.target.value)}
                  placeholder="¿Cómo lo vivo hoy?" className="input w-full text-xs h-16 resize-none"/>
              </div>
            </div>
          </div>
        </div>
      ))}
      <button type="button" onClick={addPunto} className="flex items-center gap-2 text-sm text-primary-600 font-medium hover:underline">
        <Plus size={14}/> Añadir otro punto
      </button>
    </div>
  );
}

function BosquejoVista({ pred }) {
  let puntos = [];
  try { puntos = JSON.parse(pred.puntos || '[]'); } catch {}
  const tipo = TIPOS.find(t => t.value === pred.tipo) || TIPOS[0];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-sm">
      <div className="border-b border-primary-100 pb-4">
        <p className="text-xs text-primary-600 font-bold uppercase tracking-wide mb-1">{tipo.label}</p>
        <h2 className="text-lg font-bold text-slate-900">{pred.titulo}</h2>
        {pred.texto_base && <p className="text-slate-600 italic mt-1">"{pred.texto_base}"</p>}
        {pred.serie && <p className="text-xs text-slate-400 mt-1">Serie: {pred.serie}</p>}
      </div>
      {pred.proposicion && (
        <div className="bg-primary-50 rounded-xl p-3 border-l-4 border-primary-500">
          <p className="text-xs font-bold text-primary-600 uppercase mb-1">Proposición Central</p>
          <p className="text-slate-800">{pred.proposicion}</p>
        </div>
      )}
      {pred.introduccion && (
        <div>
          <p className="font-bold text-slate-700 mb-1">I. INTRODUCCIÓN</p>
          <p className="text-slate-600 leading-relaxed pl-4">{pred.introduccion}</p>
        </div>
      )}
      {puntos.length > 0 && (
        <div>
          <p className="font-bold text-slate-700 mb-2">II. DESARROLLO</p>
          {puntos.map((p, i) => (
            <div key={i} className="pl-4 mb-3">
              <p className="font-semibold text-slate-800">{i+1}. {p.titulo}</p>
              {(p.subtitulos||[]).filter(Boolean).map((s,j) => (
                <p key={j} className="pl-4 text-slate-600 mt-0.5">{i+1}.{j+1} {s}</p>
              ))}
              {p.ilustracion && <p className="pl-4 text-slate-500 italic mt-1 text-xs">Ilustración: {p.ilustracion}</p>}
              {p.aplicacion && <p className="pl-4 text-emerald-700 mt-1 text-xs font-medium">Aplicación: {p.aplicacion}</p>}
            </div>
          ))}
        </div>
      )}
      {pred.conclusion && (
        <div>
          <p className="font-bold text-slate-700 mb-1">III. CONCLUSIÓN</p>
          <p className="text-slate-600 leading-relaxed pl-4">{pred.conclusion}</p>
        </div>
      )}
      {pred.llamado && (
        <div className="bg-amber-50 rounded-xl p-3 border-l-4 border-amber-500">
          <p className="text-xs font-bold text-amber-700 uppercase mb-1">Llamado a la Acción</p>
          <p className="text-slate-800">{pred.llamado}</p>
        </div>
      )}
    </div>
  );
}

export default function MisPredicaciones() {
  const { user } = useAuth();
  const [predicaciones, setPredicaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [step, setStep] = useState(1); // 1=info, 2=hermeneutica, 3=bosquejo
  const [expanded, setExpanded] = useState(null);
  const [viewMode, setViewMode] = useState(null); // show formatted outline
  const [filtroTipo, setFiltroTipo] = useState('todos');

  useEffect(() => { fetchPredicaciones(); }, []);

  const fetchPredicaciones = async () => {
    try { const r = await api.get('/predicaciones'); setPredicaciones(r.data); }
    catch { toast.error('Error al cargar predicaciones'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titulo) { toast.error('El título es requerido'); return; }
    try {
      // Parse puntos from JSON string to array before sending (backend will re-stringify)
      let puntosArr = [];
      try { puntosArr = JSON.parse(formData.puntos || '[]'); } catch { puntosArr = []; }
      const data = { ...formData, puntos: puntosArr };
      if (editingId) { await api.put(`/predicaciones/${editingId}`, data); toast.success('Actualizado'); }
      else { await api.post('/predicaciones', data); toast.success('Bosquejo guardado'); }
      resetForm(); fetchPredicaciones();
    } catch { toast.error('Error al guardar'); }
  };

  const handleEdit = (p) => {
    setFormData({ ...EMPTY_FORM, ...p });
    setEditingId(p.id); setStep(1); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este bosquejo?')) return;
    try { await api.delete(`/predicaciones/${id}`); toast.success('Eliminado'); fetchPredicaciones(); }
    catch { toast.error('Error al eliminar'); }
  };

  const resetForm = () => { setFormData(EMPTY_FORM); setEditingId(null); setShowForm(false); setStep(1); };

  const setPuntos = (val) => setFormData(f => ({ ...f, puntos: val }));

  const filtradas = filtroTipo === 'todos' ? predicaciones : predicaciones.filter(p => p.tipo === filtroTipo);

  if (loading) return <div className="flex items-center justify-center py-24"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/></div>;

  return (
    <div className="space-y-5 pb-28">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title flex items-center gap-2"><Mic size={22} className="text-primary-600"/> Mis Predicaciones</h1>
          <p className="text-sm text-slate-500">Biblioteca personal de bosquejos</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={17}/> Nuevo
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card">
          <div className="text-xl font-bold text-slate-800">{predicaciones.length}</div>
          <div className="text-xs text-slate-400">Total</div>
        </div>
        <div className="stat-card">
          <div className="text-xl font-bold text-emerald-600">{predicaciones.filter(p=>p.completado).length}</div>
          <div className="text-xs text-slate-400">Completos</div>
        </div>
        <div className="stat-card">
          <div className="text-xl font-bold text-amber-600">{predicaciones.filter(p=>!p.completado).length}</div>
          <div className="text-xs text-slate-400">En progreso</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button onClick={() => setFiltroTipo('todos')}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${filtroTipo==='todos' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
          Todos
        </button>
        {TIPOS.map(t => (
          <button key={t.value} onClick={() => setFiltroTipo(t.value)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${filtroTipo===t.value ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* List */}
      {filtradas.length === 0 ? (
        <div className="card text-center py-14">
          <BookOpen size={48} className="mx-auto text-slate-200 mb-3"/>
          <p className="text-slate-500 font-medium">Sin bosquejos aún</p>
          <p className="text-slate-400 text-sm mt-1">Crea tu primera predicación con la guía homilética</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtradas.map(pred => {
            const tipo = TIPOS.find(t => t.value === pred.tipo) || TIPOS[0];
            const isExpanded = expanded === pred.id;
            return (
              <div key={pred.id} className="card">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${pred.completado ? 'bg-emerald-100' : 'bg-amber-50'}`}>
                    {pred.completado ? <CheckCircle2 size={20} className="text-emerald-600"/> : <Clock size={20} className="text-amber-500"/>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-900 leading-tight">{pred.titulo}</h3>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <span className="badge bg-primary-50 text-primary-700 text-xs">{tipo.label}</span>
                      {pred.texto_base && <span className="badge bg-slate-100 text-slate-600 text-xs italic">{pred.texto_base}</span>}
                      {pred.serie && <span className="badge bg-violet-50 text-violet-700 text-xs">Serie: {pred.serie}</span>}
                    </div>
                    {pred.proposicion && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">"{pred.proposicion}"</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => setViewMode(viewMode === pred.id ? null : pred.id)}
                      className="p-2 hover:bg-primary-50 rounded-xl text-primary-600 transition" title="Ver bosquejo">
                      <FileText size={15}/>
                    </button>
                    <button onClick={() => handleEdit(pred)} className="p-2 hover:bg-blue-50 rounded-xl text-blue-600 transition">
                      <Edit2 size={15}/>
                    </button>
                    <button onClick={() => handleDelete(pred.id)} className="p-2 hover:bg-red-50 rounded-xl text-red-500 transition">
                      <Trash2 size={15}/>
                    </button>
                    <button onClick={() => setExpanded(isExpanded ? null : pred.id)}
                      className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition">
                      {isExpanded ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    {pred.contexto_historico && <p><span className="font-semibold">Contexto histórico:</span> {pred.contexto_historico}</p>}
                    {pred.tema_central && <p><span className="font-semibold">Tema central:</span> {pred.tema_central}</p>}
                    {pred.audiencia && <p><span className="font-semibold">Audiencia:</span> {pred.audiencia}</p>}
                    {pred.notas && <p><span className="font-semibold">Notas:</span> {pred.notas}</p>}
                  </div>
                )}

                {viewMode === pred.id && (
                  <div className="mt-4">
                    <BosquejoVista pred={pred}/>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ===== Form Modal ===== */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-2">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-2xl max-h-[95vh] flex flex-col shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
              <h2 className="font-bold text-slate-900">{editingId ? 'Editar Bosquejo' : 'Nuevo Bosquejo'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={18}/></button>
            </div>

            {/* Steps */}
            <div className="flex gap-0 border-b border-slate-100 flex-shrink-0">
              {[
                { n:1, icon:BookMarked, label:'Información' },
                { n:2, icon:Lightbulb, label:'Hermenéutica' },
                { n:3, icon:List, label:'Bosquejo' },
              ].map(s => (
                <button key={s.n} onClick={() => setStep(s.n)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition border-b-2 ${step===s.n ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
                  <s.icon size={14}/> <span className="hidden sm:block">{s.label}</span>
                </button>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 p-5">
              <form onSubmit={handleSubmit} id="pred-form">

                {/* Step 1: Basic info */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div>
                      <label className="label">Título del Mensaje *</label>
                      <input type="text" required value={formData.titulo}
                        onChange={e => setFormData(f => ({...f, titulo: e.target.value}))}
                        placeholder="Ej: El amor de Dios en acción" className="input w-full font-semibold"/>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label">Tipo de Mensaje</label>
                        <select value={formData.tipo} onChange={e => setFormData(f => ({...f, tipo: e.target.value}))} className="input w-full">
                          {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                        <p className="text-xs text-slate-400 mt-1">{TIPOS.find(t=>t.value===formData.tipo)?.desc}</p>
                      </div>
                      <div>
                        <label className="label">Serie (opcional)</label>
                        <input type="text" value={formData.serie}
                          onChange={e => setFormData(f => ({...f, serie: e.target.value}))}
                          placeholder="Nombre de la serie" className="input w-full"/>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label">Texto Base</label>
                        <input type="text" value={formData.texto_base}
                          onChange={e => setFormData(f => ({...f, texto_base: e.target.value}))}
                          placeholder="Ej: Juan 3:16 o Romanos 8:1-11" className="input w-full"/>
                      </div>
                      <div>
                        <label className="label">Fecha</label>
                        <input type="date" value={formData.fecha}
                          onChange={e => setFormData(f => ({...f, fecha: e.target.value}))} className="input w-full"/>
                      </div>
                    </div>
                    <div>
                      <label className="label">Audiencia Objetivo</label>
                      <input type="text" value={formData.audiencia}
                        onChange={e => setFormData(f => ({...f, audiencia: e.target.value}))}
                        placeholder="Ej: Jóvenes, familias, congregación general" className="input w-full"/>
                    </div>
                    <div>
                      <label className="label">Proposición Central (Big Idea)</label>
                      <textarea value={formData.proposicion}
                        onChange={e => setFormData(f => ({...f, proposicion: e.target.value}))}
                        placeholder="Una oración que resume el mensaje: ¿Qué verdad quiero que el oyente conozca, sienta y haga?"
                        className="input w-full h-20 resize-none"/>
                    </div>
                    <div className="flex items-center gap-3">
                      <input type="checkbox" id="completado" checked={!!formData.completado}
                        onChange={e => setFormData(f => ({...f, completado: e.target.checked ? 1 : 0}))}
                        className="rounded"/>
                      <label htmlFor="completado" className="text-sm text-slate-700">Marcar como bosquejo completo</label>
                    </div>
                  </div>
                )}

                {/* Step 2: Hermeneutics */}
                {step === 2 && (
                  <div className="space-y-4">
                    <div className="bg-primary-50 rounded-2xl p-4 border border-primary-100">
                      <p className="text-xs font-bold text-primary-700 uppercase mb-2">Preguntas Hermenéuticas</p>
                      <ul className="space-y-1">
                        {PREGUNTAS_HERMENEUTICAS.map((p,i) => (
                          <li key={i} className="text-xs text-primary-800 flex items-start gap-2">
                            <span className="text-primary-500 font-bold">{i+1}.</span> {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <label className="label">Contexto Histórico</label>
                      <textarea value={formData.contexto_historico}
                        onChange={e => setFormData(f => ({...f, contexto_historico: e.target.value}))}
                        placeholder="¿Quién escribió? ¿Cuándo? ¿A quién? ¿Cuál era la situación?"
                        className="input w-full h-24 resize-none"/>
                    </div>
                    <div>
                      <label className="label">Contexto Literario</label>
                      <textarea value={formData.contexto_literario}
                        onChange={e => setFormData(f => ({...f, contexto_literario: e.target.value}))}
                        placeholder="¿Qué viene antes y después del texto? ¿Qué género literario es?"
                        className="input w-full h-24 resize-none"/>
                    </div>
                    <div>
                      <label className="label">Tema Central del Texto</label>
                      <textarea value={formData.tema_central}
                        onChange={e => setFormData(f => ({...f, tema_central: e.target.value}))}
                        placeholder="¿Cuál es el tema principal que el autor inspirado quiso comunicar?"
                        className="input w-full h-20 resize-none"/>
                    </div>
                    <div>
                      <label className="label">Lluvia de Ideas / Notas</label>
                      <textarea value={formData.notas}
                        onChange={e => setFormData(f => ({...f, notas: e.target.value}))}
                        placeholder="Ideas, conexiones, ilustraciones posibles, versículos relacionados..."
                        className="input w-full h-28 resize-none"/>
                    </div>
                  </div>
                )}

                {/* Step 3: Outline */}
                {step === 3 && (
                  <div className="space-y-4">
                    <div>
                      <label className="label">Introducción</label>
                      <textarea value={formData.introduccion}
                        onChange={e => setFormData(f => ({...f, introduccion: e.target.value}))}
                        placeholder="Gancho inicial, contexto, relevancia del tema, presentación del texto..."
                        className="input w-full h-24 resize-none"/>
                    </div>
                    <div>
                      <label className="label mb-3 block">Puntos del Mensaje</label>
                      <PuntosEditor value={formData.puntos} onChange={setPuntos}/>
                    </div>
                    <div>
                      <label className="label">Conclusión</label>
                      <textarea value={formData.conclusion}
                        onChange={e => setFormData(f => ({...f, conclusion: e.target.value}))}
                        placeholder="Resumen de puntos, aplicación final, cierre del mensaje..."
                        className="input w-full h-24 resize-none"/>
                    </div>
                    <div>
                      <label className="label">Llamado a la Acción / Decisión</label>
                      <textarea value={formData.llamado}
                        onChange={e => setFormData(f => ({...f, llamado: e.target.value}))}
                        placeholder="¿Qué respuesta concreta esperas del oyente? ¿Qué deben hacer?"
                        className="input w-full h-20 resize-none"/>
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-slate-100 flex items-center gap-3 flex-shrink-0">
              {step > 1 && (
                <button type="button" onClick={() => setStep(s => s-1)} className="btn-secondary">
                  ← Anterior
                </button>
              )}
              <div className="flex-1"/>
              {step < 3 ? (
                <button type="button" onClick={() => setStep(s => s+1)} className="btn-primary">
                  Siguiente →
                </button>
              ) : (
                <button type="submit" form="pred-form" className="btn-primary">
                  Guardar Bosquejo
                </button>
              )}
              {step === 1 && (
                <button type="button" onClick={resetForm} className="btn-secondary">Cancelar</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FAB */}
      {!showForm && (
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}>
          <Plus size={22}/>
        </button>
      )}
    </div>
  );
}
