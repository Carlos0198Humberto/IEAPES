import { useState, useEffect, useMemo } from 'react';
import { Plus, X, Users, CheckCircle2, XCircle, Search, Save, Calendar, ChevronLeft, Trash2, Edit2 } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const TIPO_COLOR = {
  domingo:'bg-primary-100 text-primary-700',
  miercoles:'bg-violet-100 text-violet-700',
  especial:'bg-amber-100 text-amber-800',
  otro:'bg-slate-100 text-slate-700',
};

const emptyForm = { titulo:'', fecha:'', tipo:'domingo', descripcion:'', predicador:'' };
const TIPOS = ['domingo','miercoles','especial','otro'];
const TIPO_LABEL = { domingo:'Domingo', miercoles:'Miércoles', especial:'Especial', otro:'Otro' };

export default function Asistencia() {
  const { user } = useAuth();
  const [cultos, setCultos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list'); // 'list' | 'registro' | 'nuevo'
  const [selectedCulto, setSelectedCulto] = useState(null);
  const [miembros, setMiembros] = useState([]);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [savingForm, setSavingForm] = useState(false);

  const canEdit = ['pastor','copastor','secretario'].includes(user?.rol);

  useEffect(() => { fetchCultos(); }, []);

  const fetchCultos = async () => {
    try {
      const res = await api.get('/asistencia/cultos');
      setCultos(res.data);
    } catch { toast.error('Error al cargar cultos'); }
    finally { setLoading(false); }
  };

  const abrirRegistro = async (culto) => {
    setSelectedCulto(culto);
    setSearch('');
    try {
      const res = await api.get(`/asistencia/cultos/${culto.id}/asistencia`);
      setMiembros(res.data);
    } catch { toast.error('Error al cargar asistencia'); }
    setView('registro');
  };

  const togglePresente = (miembro_id) => {
    if (!canEdit) return;
    setMiembros(prev => prev.map(m => m.id === miembro_id ? {...m, presente:!m.presente} : m));
  };

  const marcarTodos = (valor) => {
    if (!canEdit) return;
    setMiembros(prev => prev.map(m => ({...m, presente:valor})));
  };

  const guardarAsistencia = async () => {
    if (!canEdit) return;
    setSaving(true);
    try {
      await api.post(`/asistencia/cultos/${selectedCulto.id}/asistencia`, {
        asistencia: miembros.map(m => ({ miembro_id: m.id, presente: m.presente })),
      });
      toast.success('Asistencia guardada');
      fetchCultos();
    } catch { toast.error('Error al guardar'); }
    finally { setSaving(false); }
  };

  const crearCulto = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) return toast.error('El título es obligatorio');
    if (!form.fecha) return toast.error('La fecha es obligatoria');
    setSavingForm(true);
    try {
      await api.post('/asistencia/cultos', form);
      toast.success('Culto registrado');
      setForm(emptyForm);
      setView('list');
      fetchCultos();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al crear');
    } finally { setSavingForm(false); }
  };

  const eliminarCulto = async (id) => {
    if (!window.confirm('¿Eliminar este culto y toda su asistencia?')) return;
    try {
      await api.delete(`/asistencia/cultos/${id}`);
      toast.success('Culto eliminado');
      fetchCultos();
    } catch { toast.error('Error al eliminar'); }
  };

  const filteredMiembros = useMemo(() => {
    const q = search.toLowerCase();
    return miembros.filter(m => (m.nombre+' '+m.apellido).toLowerCase().includes(q));
  }, [miembros, search]);

  const presentesCount = miembros.filter(m => m.presente).length;
  const porcentaje = miembros.length ? Math.round((presentesCount / miembros.length) * 100) : 0;

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/>
    </div>
  );

  // ──────────────────────────── REGISTRO VIEW ────────────────────────────
  if (view === 'registro' && selectedCulto) {
    const d = new Date(selectedCulto.fecha + 'T12:00:00');
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="p-2 hover:bg-slate-100 rounded-xl transition">
            <ChevronLeft size={20} className="text-slate-600"/>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="page-title truncate">{selectedCulto.titulo}</h1>
            <p className="text-sm text-slate-500">{d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="card text-center py-3">
            <div className="text-2xl font-bold text-emerald-600">{presentesCount}</div>
            <div className="text-xs text-slate-500 mt-0.5">Presentes</div>
          </div>
          <div className="card text-center py-3">
            <div className="text-2xl font-bold text-red-500">{miembros.length - presentesCount}</div>
            <div className="text-xs text-slate-500 mt-0.5">Ausentes</div>
          </div>
          <div className="card text-center py-3">
            <div className="text-2xl font-bold text-primary-600">{porcentaje}%</div>
            <div className="text-xs text-slate-500 mt-0.5">Asistencia</div>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-600">{presentesCount} de {miembros.length} miembros</span>
            <span className="text-xs font-bold text-primary-600">{porcentaje}%</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{width:`${porcentaje}%`}} />
          </div>
        </div>

        {/* Controles */}
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-40 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar miembro..." className="input w-full pl-9 text-sm py-2"/>
          </div>
          {canEdit && (
            <>
              <button onClick={() => marcarTodos(true)} className="btn-secondary text-sm flex items-center gap-1.5 py-2">
                <CheckCircle2 size={15} className="text-emerald-500"/> Todos presentes
              </button>
              <button onClick={() => marcarTodos(false)} className="btn-secondary text-sm flex items-center gap-1.5 py-2">
                <XCircle size={15} className="text-red-400"/> Limpiar
              </button>
            </>
          )}
        </div>

        {/* Lista de miembros */}
        <div className="space-y-2">
          {filteredMiembros.map(m => (
            <button key={m.id} onClick={() => togglePresente(m.id)}
              disabled={!canEdit}
              className={`w-full flex items-center gap-3 p-3 rounded-2xl border transition-all text-left ${m.presente ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-100 hover:border-slate-200'} ${canEdit ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'}`}>
              {m.foto ? (
                <img src={m.foto} alt={m.nombre} className="w-10 h-10 rounded-xl object-cover flex-shrink-0"/>
              ) : (
                <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {m.nombre[0]}{m.apellido[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm ${m.presente ? 'text-emerald-900' : 'text-slate-700'}`}>{m.nombre} {m.apellido}</p>
                {m.ministerio && <p className="text-xs text-slate-400 capitalize">{m.ministerio}</p>}
              </div>
              {m.presente ? (
                <CheckCircle2 size={22} className="text-emerald-500 flex-shrink-0"/>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex-shrink-0"/>
              )}
            </button>
          ))}
        </div>

        {canEdit && (
          <div className="sticky bottom-4">
            <button onClick={guardarAsistencia} disabled={saving}
              className="btn-primary w-full justify-center shadow-lg py-3 text-base">
              <Save size={18}/> {saving ? 'Guardando...' : 'Guardar Asistencia'}
            </button>
          </div>
        )}
      </div>
    );
  }

  // ──────────────────────────── NUEVO CULTO VIEW ────────────────────────────
  if (view === 'nuevo') {
    return (
      <div className="space-y-4 max-w-xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="p-2 hover:bg-slate-100 rounded-xl transition">
            <ChevronLeft size={20} className="text-slate-600"/>
          </button>
          <h1 className="page-title">Nuevo Culto</h1>
        </div>

        <form onSubmit={crearCulto} className="card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Fecha *</label>
              <input type="date" className="input" value={form.fecha} onChange={e=>setForm(f=>({...f,fecha:e.target.value}))} required/>
            </div>
            <div>
              <label className="label">Tipo</label>
              <select className="select" value={form.tipo} onChange={e=>setForm(f=>({...f,tipo:e.target.value}))}>
                {TIPOS.map(t => <option key={t} value={t}>{TIPO_LABEL[t]}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Título *</label>
            <input className="input" placeholder="Ej: Culto de Domingo" value={form.titulo} onChange={e=>setForm(f=>({...f,titulo:e.target.value}))} required/>
          </div>
          <div>
            <label className="label">Predicador</label>
            <input className="input" placeholder="Nombre del predicador" value={form.predicador} onChange={e=>setForm(f=>({...f,predicador:e.target.value}))}/>
          </div>
          <div>
            <label className="label">Descripción</label>
            <textarea className="input h-20 resize-none" placeholder="Tema, observaciones..." value={form.descripcion} onChange={e=>setForm(f=>({...f,descripcion:e.target.value}))}/>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={savingForm} className="btn-primary flex-1">{savingForm ? 'Creando...' : 'Crear Culto'}</button>
            <button type="button" onClick={() => setView('list')} className="btn-secondary flex-1">Cancelar</button>
          </div>
        </form>
      </div>
    );
  }

  // ──────────────────────────── LIST VIEW ────────────────────────────
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Asistencia</h1>
          <p className="text-sm text-slate-500">Registro por culto — quién vino y quién faltó</p>
        </div>
        {canEdit && (
          <button onClick={() => setView('nuevo')} className="btn-primary flex items-center gap-2">
            <Plus size={17}/> Nuevo culto
          </button>
        )}
      </div>

      {cultos.length === 0 ? (
        <div className="card text-center py-16">
          <Calendar size={40} className="text-slate-300 mx-auto mb-3"/>
          <p className="text-slate-500 font-medium">No hay cultos registrados</p>
          {canEdit && <p className="text-sm text-slate-400 mt-1">Creá el primer registro de culto</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {cultos.map(c => {
            const d = new Date(c.fecha + 'T12:00:00');
            const pct = c.total_miembros ? Math.round((c.asistentes / c.total_miembros) * 100) : 0;
            return (
              <div key={c.id} className="card hover:shadow-md transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary-600 rounded-xl text-white flex flex-col items-center justify-center flex-shrink-0">
                    <span className="text-base font-bold leading-none">{d.getDate()}</span>
                    <span className="text-xs">{d.toLocaleDateString('es-ES',{month:'short'})}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-800 text-sm">{c.titulo}</h3>
                      <span className={`badge text-xs ${TIPO_COLOR[c.tipo] || TIPO_COLOR.otro}`}>{TIPO_LABEL[c.tipo] || c.tipo}</span>
                    </div>
                    {c.predicador && <p className="text-xs text-slate-500 mt-0.5">Predicador: {c.predicador}</p>}
                    <div className="flex items-center gap-3 mt-1.5">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{width:`${pct}%`}}/>
                      </div>
                      <span className="text-xs font-medium text-slate-600 flex-shrink-0">
                        <Users size={11} className="inline mr-1"/>{c.asistentes}/{c.total_miembros} ({pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => abrirRegistro(c)}
                      className="px-3 py-1.5 bg-primary-600 text-white text-xs font-medium rounded-xl hover:bg-primary-700 transition">
                      Ver
                    </button>
                    {canEdit && (
                      <button onClick={() => eliminarCulto(c.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition">
                        <Trash2 size={14}/>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
