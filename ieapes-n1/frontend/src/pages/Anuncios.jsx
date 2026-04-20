import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Megaphone, BookOpen, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const TIPOS = ['domingo', 'miercoles', 'especial', 'conferencia', 'otro'];
const TIPO_LABEL = { domingo:'Domingo', miercoles:'Miércoles', especial:'Especial', conferencia:'Conferencia', otro:'Otro' };
const TIPO_COLOR = {
  domingo:'bg-primary-100 text-primary-700',
  miercoles:'bg-violet-100 text-violet-700',
  especial:'bg-amber-100 text-amber-800',
  conferencia:'bg-emerald-100 text-emerald-700',
  otro:'bg-slate-100 text-slate-700',
};

const emptyForm = { titulo:'', tema:'', versiculo:'', referencia:'', contenido:'', fecha:'', tipo:'domingo' };

function AnuncioCard({ anuncio, canEdit, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const d = new Date(anuncio.fecha + 'T12:00:00');

  return (
    <div className="card space-y-3">
      <div className="flex items-start gap-3">
        {/* Date badge */}
        <div className="w-12 h-12 bg-primary-600 rounded-xl text-white flex flex-col items-center justify-center flex-shrink-0 shadow-sm">
          <span className="text-base font-bold leading-none">{d.getDate()}</span>
          <span className="text-xs">{d.toLocaleDateString('es-ES',{month:'short'})}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`badge text-xs ${TIPO_COLOR[anuncio.tipo] || TIPO_COLOR.otro}`}>{TIPO_LABEL[anuncio.tipo] || anuncio.tipo}</span>
            {anuncio.autor_nombre && (
              <span className="text-xs text-slate-400">{anuncio.autor_nombre} {anuncio.autor_apellido}</span>
            )}
          </div>
          <h3 className="font-bold text-slate-800 mt-1 leading-tight">{anuncio.titulo}</h3>
          {anuncio.tema && <p className="text-sm text-slate-600 mt-0.5">Tema: <span className="font-medium">{anuncio.tema}</span></p>}
        </div>
        {canEdit && (
          <div className="flex gap-1 flex-shrink-0">
            <button onClick={() => onEdit(anuncio)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition"><Edit2 size={14}/></button>
            <button onClick={() => onDelete(anuncio.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition"><Trash2 size={14}/></button>
          </div>
        )}
      </div>

      {(anuncio.versiculo || anuncio.contenido) && (
        <>
          {anuncio.versiculo && (
            <div className="bg-primary-50 rounded-xl px-4 py-3 border-l-4 border-primary-400">
              <p className="text-sm text-primary-900 italic">"{anuncio.versiculo}"</p>
              {anuncio.referencia && <p className="text-xs text-primary-600 font-bold mt-1 text-right">— {anuncio.referencia}</p>}
            </div>
          )}
          {anuncio.contenido && (
            <>
              <button onClick={() => setExpanded(v => !v)} className="flex items-center gap-1.5 text-xs text-primary-600 font-medium hover:underline">
                {expanded ? <><ChevronUp size={14}/> Ocultar notas</> : <><ChevronDown size={14}/> Ver notas del mensaje</>}
              </button>
              {expanded && (
                <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">
                  {anuncio.contenido}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function Anuncios() {
  const { user } = useAuth();
  const [anuncios, setAnuncios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [tipoFilter, setTipoFilter] = useState('all');

  const canEdit = ['pastor','copastor','secretario'].includes(user?.rol);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const res = await api.get('/anuncios?limit=50');
      setAnuncios(res.data);
    } catch { toast.error('Error al cargar anuncios'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) return toast.error('El título es obligatorio');
    if (!form.fecha) return toast.error('La fecha es obligatoria');
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/anuncios/${editingId}`, form);
        toast.success('Anuncio actualizado');
      } else {
        await api.post('/anuncios', form);
        toast.success('Anuncio creado');
      }
      resetForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const handleEdit = (a) => {
    setForm({ titulo:a.titulo||'', tema:a.tema||'', versiculo:a.versiculo||'', referencia:a.referencia||'', contenido:a.contenido||'', fecha:a.fecha||'', tipo:a.tipo||'domingo' });
    setEditingId(a.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este anuncio?')) return;
    try { await api.delete(`/anuncios/${id}`); toast.success('Eliminado'); fetchData(); }
    catch { toast.error('Error al eliminar'); }
  };

  const resetForm = () => { setForm(emptyForm); setEditingId(null); setShowForm(false); };

  const filtered = tipoFilter === 'all' ? anuncios : anuncios.filter(a => a.tipo === tipoFilter);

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
          <h1 className="page-title">Anuncios y Mensajes</h1>
          <p className="text-sm text-slate-500">Temas y textos de cada servicio</p>
        </div>
        {canEdit && (
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={17}/> Nuevo
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        {['all', ...TIPOS].map(t => (
          <button key={t} onClick={() => setTipoFilter(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${tipoFilter === t ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
            {t === 'all' ? 'Todos' : TIPO_LABEL[t]}
          </button>
        ))}
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="card text-center py-16">
          <Megaphone size={40} className="text-slate-300 mx-auto mb-3"/>
          <p className="text-slate-500 font-medium">No hay anuncios aún</p>
          {canEdit && <p className="text-sm text-slate-400 mt-1">Creá el primer mensaje del domingo</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(a => (
            <AnuncioCard key={a.id} anuncio={a} canEdit={canEdit} onEdit={handleEdit} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {/* Modal formulario */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-6 py-4 flex justify-between items-center rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Megaphone size={18} className="text-primary-600"/>
                <h2 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Anuncio' : 'Nuevo Anuncio'}</h2>
              </div>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-xl"><X size={18}/></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Fecha *</label>
                  <input type="date" className="input" value={form.fecha} onChange={e => setForm(f => ({...f, fecha:e.target.value}))} required />
                </div>
                <div>
                  <label className="label">Tipo</label>
                  <select className="select" value={form.tipo} onChange={e => setForm(f => ({...f, tipo:e.target.value}))}>
                    {TIPOS.map(t => <option key={t} value={t}>{TIPO_LABEL[t]}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Título del Mensaje *</label>
                <input className="input" placeholder="Ej: La Gracia de Dios" value={form.titulo} onChange={e => setForm(f => ({...f, titulo:e.target.value}))} required />
              </div>

              <div>
                <label className="label"><BookOpen size={13} className="inline mr-1"/>Tema / Serie</label>
                <input className="input" placeholder="Ej: Serie: Fe que mueve montañas" value={form.tema} onChange={e => setForm(f => ({...f, tema:e.target.value}))} />
              </div>

              <div>
                <label className="label">Versículo base</label>
                <textarea className="input h-20 resize-none" placeholder="Escribe el texto del versículo..." value={form.versiculo} onChange={e => setForm(f => ({...f, versiculo:e.target.value}))} />
              </div>

              <div>
                <label className="label">Referencia</label>
                <input className="input" placeholder="Ej: Juan 3:16" value={form.referencia} onChange={e => setForm(f => ({...f, referencia:e.target.value}))} />
              </div>

              <div>
                <label className="label">Notas del mensaje</label>
                <textarea className="input h-28 resize-none" placeholder="Puntos, ideas, división del mensaje..." value={form.contenido} onChange={e => setForm(f => ({...f, contenido:e.target.value}))} />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear Anuncio'}
                </button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
