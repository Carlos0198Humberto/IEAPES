import React, { useState, useEffect } from 'react';
import { Plus, X, Bell, Check } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Recordatorios() {
  const { user } = useAuth();
  const [recordatorios, setRecordatorios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    titulo: '',
    mensaje: '',
    ministerio: 'todos',
    fecha: new Date().toISOString().split('T')[0],
    hora: '',
  });

  const canCreate = ['pastor', 'copastor', 'secretario', 'lider_jovenes', 'lider_damas', 'lider_caballeros', 'lider_biblica'].includes(user?.rol);
  const userMinisterio = user?.ministerio || 'general';

  useEffect(() => {
    fetchRecordatorios();
  }, []);

  const fetchRecordatorios = async () => {
    try {
      const res = await api.get('/recordatorios');
      setRecordatorios(res.data);
    } catch {
      toast.error('Error al cargar recordatorios');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titulo.trim()) {
      toast.error('El título es requerido');
      return;
    }
    try {
      await api.post('/recordatorios', formData);
      toast.success('Recordatorio creado');
      resetForm();
      fetchRecordatorios();
    } catch {
      toast.error('Error al guardar');
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/recordatorios/${id}/leer`);
      fetchRecordatorios();
    } catch {
      toast.error('Error al marcar como leído');
    }
  };

  const resetForm = () => {
    setFormData({
      titulo: '',
      mensaje: '',
      ministerio: 'todos',
      fecha: new Date().toISOString().split('T')[0],
      hora: '',
    });
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Filter for user's ministerio
  const relevantes = recordatorios.filter(r => r.ministerio === 'todos' || r.ministerio === userMinisterio);
  const noLeidos = relevantes.filter(r => !r.yo_lei);

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Recordatorios</h1>
          <p className="text-sm text-slate-500">No te pierdas información importante</p>
        </div>
        {canCreate && (
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Nuevo
          </button>
        )}
      </div>

      {/* Unread Badge */}
      {noLeidos.length > 0 && (
        <div className="card bg-amber-50 border-l-4 border-amber-400 flex items-center gap-3">
          <Bell size={20} className="text-amber-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-amber-900">Tienes {noLeidos.length} recordatorio{noLeidos.length > 1 ? 's' : ''} sin leer</p>
            <p className="text-xs text-amber-700">Revísa la información importante para no perderte nada</p>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="section-title mb-0">Nuevo Recordatorio</h2>
              <button onClick={resetForm} className="p-1 hover:bg-slate-100 rounded">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Título</label>
                <input type="text" required value={formData.titulo} onChange={e => setFormData({...formData, titulo:e.target.value})} placeholder="Título del recordatorio" className="input w-full" />
              </div>

              <div>
                <label className="label">Mensaje</label>
                <textarea value={formData.mensaje} onChange={e => setFormData({...formData, mensaje:e.target.value})} placeholder="Descripción o detalles" className="input w-full h-20 resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Ministerio</label>
                  <select value={formData.ministerio} onChange={e => setFormData({...formData, ministerio:e.target.value})} className="input w-full">
                    <option value="todos">Todos</option>
                    <option value="general">General</option>
                    <option value="jovenes">Jóvenes</option>
                    <option value="damas">Damas</option>
                    <option value="caballeros">Caballeros</option>
                    <option value="ancianos">Ancianos</option>
                  </select>
                </div>
                <div>
                  <label className="label">Fecha</label>
                  <input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha:e.target.value})} className="input w-full" />
                </div>
              </div>

              <div>
                <label className="label">Hora (opcional)</label>
                <input type="time" value={formData.hora} onChange={e => setFormData({...formData, hora:e.target.value})} className="input w-full" />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary flex-1">Guardar</button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recordatorios List */}
      {relevantes.length === 0 ? (
        <div className="card text-center py-12">
          <Bell size={44} className="mx-auto text-slate-200 mb-3" />
          <p className="text-slate-600 font-medium">No hay recordatorios</p>
          <p className="text-sm text-slate-500 mt-1">Los recordatorios importantes aparecerán aquí</p>
        </div>
      ) : (
        <div className="space-y-3">
          {relevantes.map(rec => (
            <div key={rec.id} className={`card ${rec.yo_lei ? '' : 'bg-blue-50 border-l-4 border-blue-500'}`}>
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${rec.yo_lei ? 'bg-slate-300' : 'bg-blue-500'}`}></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <h3 className={`font-semibold ${rec.yo_lei ? 'text-slate-700' : 'text-blue-900'}`}>{rec.titulo}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Por {rec.creador_nombre} • {new Date(rec.created_at).toLocaleDateString('es-ES')}
                      </p>
                    </div>
                    {!rec.yo_lei && (
                      <button
                        onClick={() => handleMarkAsRead(rec.id)}
                        className="flex-shrink-0 p-1 hover:bg-blue-100 text-blue-600 rounded transition"
                        title="Marcar como leído"
                      >
                        <Check size={16} />
                      </button>
                    )}
                  </div>

                  {rec.mensaje && (
                    <p className={`text-sm ${rec.yo_lei ? 'text-slate-600' : 'text-blue-800'} leading-relaxed mb-2`}>
                      {rec.mensaje}
                    </p>
                  )}

                  {rec.fecha && (
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{new Date(rec.fecha).toLocaleDateString('es-ES')}</span>
                      {rec.hora && <span>• {rec.hora}</span>}
                    </div>
                  )}

                  {rec.ministerio && rec.ministerio !== 'todos' && (
                    <p className="text-xs text-primary-600 font-semibold mt-1 capitalize">{rec.ministerio}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Add Button */}
      {!showForm && canCreate && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          title="Nuevo recordatorio"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
