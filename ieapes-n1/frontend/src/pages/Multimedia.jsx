import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Radio, Play, X, Trash2, Edit2, Layers, ExternalLink } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const TIPO_LABEL = { predicacion: 'Predicación', evento: 'Evento', otro: 'Otro' };
const TIPO_COLOR = {
  predicacion: 'bg-red-100 text-red-800',
  evento: 'bg-blue-100 text-blue-800',
  otro: 'bg-gray-100 text-gray-800',
};

// Extracts YouTube video ID from any YouTube URL format
function getYouTubeId(url) {
  if (!url) return null;
  // Already an embed URL
  if (url.includes('/embed/')) {
    return url.split('/embed/')[1]?.split('?')[0]?.split('&')[0];
  }
  // youtu.be short link
  if (url.includes('youtu.be/')) {
    return url.split('youtu.be/')[1]?.split('?')[0];
  }
  // youtube.com/watch?v=
  const vMatch = url.match(/[?&]v=([^&]+)/);
  if (vMatch) return vMatch[1];
  // youtube.com/shorts/
  if (url.includes('/shorts/')) {
    return url.split('/shorts/')[1]?.split('?')[0];
  }
  // Fallback: raw ID
  return url.trim();
}

function getEmbedUrl(url) {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
}

function getThumbnail(url) {
  const id = getYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null;
}

export default function Multimedia() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [liveSession, setLiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tipoFilter, setTipoFilter] = useState('all');
  const [serieFilter, setSerieFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [formData, setFormData] = useState({
    titulo: '',
    url: '',
    tipo: 'predicacion',
    serie: '',
    descripcion: '',
    fecha: new Date().toISOString().split('T')[0],
  });

  const canManage = ['multimedia', 'pastor', 'copastor'].includes(user?.rol);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [videosRes, liveRes] = await Promise.all([
        api.get('/multimedia/videos'),
        api.get('/multimedia/en-vivo'),
      ]);
      setVideos(videosRes.data);
      setLiveSession(liveRes.data);
    } catch {
      toast.error('Error al cargar multimedia');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.titulo.trim() || !formData.url.trim()) {
      toast.error('Completa título y URL');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/multimedia/videos/${editingId}`, formData);
        toast.success('Video actualizado');
      } else {
        await api.post('/multimedia/videos', formData);
        toast.success('Video añadido');
      }
      resetForm();
      fetchData();
    } catch {
      toast.error('Error al guardar video');
    }
  };

  const handleEdit = (v) => {
    setFormData({
      titulo: v.titulo,
      url: v.url || '',
      tipo: v.tipo || 'predicacion',
      serie: v.serie || '',
      descripcion: v.descripcion || '',
      fecha: v.fecha || new Date().toISOString().split('T')[0],
    });
    setEditingId(v.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este video?')) return;
    try {
      await api.delete(`/multimedia/videos/${id}`);
      toast.success('Video eliminado');
      fetchData();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const handleStartLive = async () => {
    try {
      await api.post('/multimedia/en-vivo/iniciar');
      toast.success('Transmisión en vivo iniciada');
      fetchData();
    } catch {
      toast.error('Error al iniciar transmisión');
    }
  };

  const handleEndLive = async () => {
    try {
      await api.post('/multimedia/en-vivo/finalizar');
      toast.success('Transmisión finalizada');
      fetchData();
    } catch {
      toast.error('Error al finalizar transmisión');
    }
  };

  const resetForm = () => {
    setFormData({ titulo:'', url:'', tipo:'predicacion', serie:'', descripcion:'', fecha: new Date().toISOString().split('T')[0] });
    setEditingId(null);
    setShowForm(false);
  };

  // Build series list from videos
  const allSeries = useMemo(() => {
    const s = [...new Set(videos.map(v => v.serie).filter(Boolean))];
    return s.sort();
  }, [videos]);

  // Apply filters
  const filtered = videos
    .filter(v => tipoFilter === 'all' || v.tipo === tipoFilter)
    .filter(v => serieFilter === 'all' || v.serie === serieFilter);

  // Group by series when a series filter is active, or show flat list
  const grouped = useMemo(() => {
    if (serieFilter !== 'all') return null; // flat when filtering by series
    if (allSeries.length === 0) return null;
    const groups = {};
    const sinSerie = [];
    filtered.forEach(v => {
      if (v.serie) {
        if (!groups[v.serie]) groups[v.serie] = [];
        groups[v.serie].push(v);
      } else {
        sinSerie.push(v);
      }
    });
    return { groups, sinSerie };
  }, [filtered, allSeries, serieFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const VideoCard = ({ video }) => {
    const isPlaying = playingId === video.id;
    const embedUrl = getEmbedUrl(video.url);
    const thumb = getThumbnail(video.url);

    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
        {/* Video frame / thumbnail */}
        <div className="relative bg-slate-900 aspect-video">
          {isPlaying && embedUrl ? (
            <iframe
              src={`${embedUrl}&autoplay=1`}
              title={video.titulo}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="w-full h-full relative cursor-pointer" onClick={() => setPlayingId(video.id)}>
              {thumb ? (
                <img src={thumb} alt={video.titulo} className="w-full h-full object-cover"/>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800">
                  <Play size={32} className="text-slate-400"/>
                </div>
              )}
              {/* Play overlay */}
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
                  <Play size={24} className="text-slate-800 ml-1"/>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-slate-900 text-sm line-clamp-2 leading-tight">{video.titulo}</h3>
              <div className="flex flex-wrap gap-1 mt-1.5">
                <span className={`badge text-xs ${TIPO_COLOR[video.tipo] || 'bg-gray-100 text-gray-800'}`}>
                  {TIPO_LABEL[video.tipo] || video.tipo}
                </span>
                {video.serie && (
                  <span className="badge text-xs bg-violet-100 text-violet-800 flex items-center gap-0.5">
                    <Layers size={10}/> {video.serie}
                  </span>
                )}
              </div>
              {video.descripcion && (
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{video.descripcion}</p>
              )}
              <p className="text-xs text-slate-400 mt-1">
                {new Date(video.fecha || video.created_at).toLocaleDateString('es-ES', { day:'numeric', month:'short', year:'numeric' })}
              </p>
            </div>

            {/* Actions */}
            {canManage && (
              <div className="flex flex-col gap-1 flex-shrink-0">
                <button
                  onClick={() => handleEdit(video)}
                  className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition"
                  title="Editar"
                >
                  <Edit2 size={13}/>
                </button>
                <button
                  onClick={() => handleDelete(video.id)}
                  className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition"
                  title="Eliminar"
                >
                  <Trash2 size={13}/>
                </button>
                {video.url && (
                  <a
                    href={`https://www.youtube.com/watch?v=${getYouTubeId(video.url)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition"
                    title="Abrir en YouTube"
                  >
                    <ExternalLink size={13}/>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Live Banner */}
      {liveSession && (
        <div className="sticky top-0 z-20 bg-red-600 text-white px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse"/>
                <span className="font-bold text-lg">EN VIVO</span>
              </div>
              <p className="text-red-100 text-sm">{liveSession.titulo}</p>
            </div>
            {canManage && (
              <button onClick={handleEndLive}
                className="bg-red-700 hover:bg-red-800 text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition">
                Finalizar
              </button>
            )}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-4 pb-24 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Multimedia</h1>
            <p className="text-sm text-slate-500">Videos y transmisiones en vivo</p>
          </div>
          <div className="flex gap-2">
            {canManage && !liveSession && (
              <button onClick={handleStartLive}
                className="flex items-center gap-2 bg-red-600 text-white px-3 py-2 rounded-xl hover:bg-red-700 transition font-semibold text-sm">
                <Radio size={16}/> <span className="hidden sm:inline">En Vivo</span>
              </button>
            )}
            {canManage && (
              <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary flex items-center gap-2">
                <Plus size={18}/> <span className="hidden sm:inline">Añadir</span>
              </button>
            )}
          </div>
        </div>

        {/* Form Modal */}
        {showForm && canManage && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="section-title mb-0">{editingId ? 'Editar Video' : 'Nuevo Video'}</h3>
                <button onClick={resetForm} className="p-1 hover:bg-slate-100 rounded-lg"><X size={20}/></button>
              </div>
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="label">Título *</label>
                  <input type="text" required value={formData.titulo}
                    onChange={e => setFormData({...formData, titulo: e.target.value})}
                    placeholder="Título del mensaje o video"
                    className="input w-full"/>
                </div>
                <div>
                  <label className="label">URL de YouTube *</label>
                  <input type="text" required value={formData.url}
                    onChange={e => setFormData({...formData, url: e.target.value})}
                    placeholder="https://youtu.be/... o https://youtube.com/watch?v=..."
                    className="input w-full font-mono text-sm"/>
                  <p className="text-xs text-slate-400 mt-1">Pega el enlace normal de YouTube — no necesitas el link de embebido</p>
                </div>

                {/* Live preview */}
                {formData.url && getYouTubeId(formData.url) && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-900">
                    <iframe
                      src={getEmbedUrl(formData.url)}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Tipo</label>
                    <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="input w-full">
                      <option value="predicacion">Predicación</option>
                      <option value="evento">Evento</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Serie (opcional)</label>
                    <input type="text" value={formData.serie}
                      onChange={e => setFormData({...formData, serie: e.target.value})}
                      placeholder="Ej: Fe que mueve montañas"
                      className="input w-full"/>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Fecha</label>
                    <input type="date" value={formData.fecha}
                      onChange={e => setFormData({...formData, fecha: e.target.value})}
                      className="input w-full"/>
                  </div>
                  <div>
                    <label className="label">Descripción (opcional)</label>
                    <input type="text" value={formData.descripcion}
                      onChange={e => setFormData({...formData, descripcion: e.target.value})}
                      placeholder="Breve descripción"
                      className="input w-full"/>
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button type="submit" className="btn-primary flex-1">{editingId ? 'Actualizar' : 'Guardar Video'}</button>
                  <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="space-y-2">
          {/* Type filter */}
          <div className="flex gap-2 flex-wrap">
            {['all','predicacion','evento','otro'].map(t => (
              <button key={t} onClick={() => setTipoFilter(t)}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all border ${tipoFilter===t ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
                {t === 'all' ? 'Todos' : TIPO_LABEL[t]}
              </button>
            ))}
          </div>
          {/* Series filter */}
          {allSeries.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setSerieFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border flex items-center gap-1 ${serieFilter==='all' ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-500 border-slate-200 hover:border-violet-300'}`}>
                <Layers size={12}/> Todas las series
              </button>
              {allSeries.map(s => (
                <button key={s} onClick={() => setSerieFilter(s)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border flex items-center gap-1 ${serieFilter===s ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-500 border-slate-200 hover:border-violet-300'}`}>
                  <Layers size={12}/> {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Videos */}
        {filtered.length === 0 ? (
          <div className="card text-center py-14">
            <Play size={48} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-500 font-medium">No hay videos disponibles</p>
            {canManage && <p className="text-xs text-slate-400 mt-1">Añade el primer video con el botón de arriba</p>}
          </div>
        ) : grouped ? (
          // Grouped by series
          <div className="space-y-8">
            {Object.entries(grouped.groups).map(([serie, vids]) => (
              <div key={serie}>
                <div className="flex items-center gap-2 mb-3">
                  <Layers size={16} className="text-violet-600"/>
                  <h2 className="font-bold text-slate-800">{serie}</h2>
                  <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{vids.length} videos</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {vids.map(v => <VideoCard key={v.id} video={v}/>)}
                </div>
              </div>
            ))}
            {grouped.sinSerie.length > 0 && (
              <div>
                <h2 className="font-bold text-slate-600 mb-3 text-sm uppercase tracking-wide">Sin serie</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {grouped.sinSerie.map(v => <VideoCard key={v.id} video={v}/>)}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(v => <VideoCard key={v.id} video={v}/>)}
          </div>
        )}
      </div>

      {/* FAB */}
      {canManage && !showForm && (
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          title="Añadir video"
        >
          <Plus size={24}/>
        </button>
      )}
    </>
  );
}
