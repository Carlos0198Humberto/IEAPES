import React, { useState, useEffect } from 'react';
import { Plus, ChevronLeft, ChevronRight, X, Edit2, Trash2 } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Calendario() {
  const { user } = useAuth();
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [actividades, setActividades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    fecha: '',
    hora: '',
    tipo: 'culto',
    ubicacion: '',
  });

  const canEdit = ['pastor', 'copastor', 'secretario'].includes(user?.rol);

  useEffect(() => {
    fetchActividades();
  }, [mes, anio]);

  const fetchActividades = async () => {
    try {
      const res = await api.get('/actividades', { params: { mes, anio } });
      setActividades(res.data);
    } catch (error) {
      toast.error('Error al cargar actividades');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titulo || !formData.fecha) {
      toast.error('Completa los campos requeridos');
      return;
    }

    try {
      if (editingId) {
        await api.put(`/actividades/${editingId}`, formData);
        toast.success('Actividad actualizada');
      } else {
        await api.post('/actividades', formData);
        toast.success('Actividad creada');
      }
      resetForm();
      fetchActividades();
    } catch (error) {
      toast.error('Error al guardar');
    }
  };

  const handleEdit = (activity) => {
    setFormData(activity);
    setEditingId(activity.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Eliminar esta actividad?')) {
      try {
        await api.delete(`/actividades/${id}`);
        toast.success('Actividad eliminada');
        fetchActividades();
      } catch (error) {
        toast.error('Error al eliminar');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      titulo: '',
      descripcion: '',
      fecha: '',
      hora: '',
      tipo: 'culto',
      ubicacion: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const getTipoColor = (tipo) => {
    const colors = {
      culto: 'bg-blue-100 text-blue-800',
      reunion: 'bg-green-100 text-green-800',
      oracion: 'bg-purple-100 text-purple-800',
      ayuno: 'bg-orange-100 text-orange-800',
      convivio: 'bg-pink-100 text-pink-800',
      otro: 'bg-slate-100 text-slate-800',
    };
    return colors[tipo] || 'bg-slate-100 text-slate-800';
  };

  const getTipoLabel = (tipo) => {
    const labels = {
      culto: 'Culto',
      reunion: 'Reunión',
      oracion: 'Oración',
      ayuno: 'Ayuno',
      convivio: 'Convivio',
      otro: 'Otro',
    };
    return labels[tipo] || tipo;
  };

  const getMesNombre = (m) => {
    const meses = [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre',
    ];
    return meses[m - 1];
  };

  const getDaysInMonth = (m, a) => new Date(a, m, 0).getDate();
  const getFirstDayOfMonth = (m, a) => new Date(a, m - 1, 1).getDay();

  const actividadesPorFecha = {};
  actividades.forEach((act) => {
    const fecha = act.fecha.split('T')[0];
    if (!actividadesPorFecha[fecha]) {
      actividadesPorFecha[fecha] = [];
    }
    actividadesPorFecha[fecha].push(act);
  });

  const daysInMonth = getDaysInMonth(mes, anio);
  const firstDay = getFirstDayOfMonth(mes, anio);
  const days = [];

  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div>
        <h1 className="page-title">Calendario</h1>
        <p className="text-sm text-slate-500">Actividades y eventos de la iglesia</p>
      </div>

      {/* Main Content */}
      <div>
        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="section-title mb-0">
                  {editingId ? 'Editar Actividad' : 'Nueva Actividad'}
                </h2>
                <button
                  onClick={resetForm}
                  className="p-1 hover:bg-slate-100 rounded"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Título</label>
                  <input
                    type="text"
                    required
                    value={formData.titulo}
                    onChange={(e) =>
                      setFormData({ ...formData, titulo: e.target.value })
                    }
                    placeholder="Nombre de la actividad"
                    className="input w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Fecha</label>
                    <input
                      type="date"
                      required
                      value={formData.fecha}
                      onChange={(e) =>
                        setFormData({ ...formData, fecha: e.target.value })
                      }
                      className="input w-full"
                    />
                  </div>
                  <div>
                    <label className="label">Hora</label>
                    <input
                      type="time"
                      value={formData.hora}
                      onChange={(e) =>
                        setFormData({ ...formData, hora: e.target.value })
                      }
                      className="input w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Tipo</label>
                  <select
                    value={formData.tipo}
                    onChange={(e) =>
                      setFormData({ ...formData, tipo: e.target.value })
                    }
                    className="input w-full"
                  >
                    <option value="culto">Culto</option>
                    <option value="reunion">Reunión</option>
                    <option value="oracion">Oración</option>
                    <option value="ayuno">Ayuno</option>
                    <option value="convivio">Convivio</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="label">Ubicación</label>
                  <input
                    type="text"
                    value={formData.ubicacion}
                    onChange={(e) =>
                      setFormData({ ...formData, ubicacion: e.target.value })
                    }
                    placeholder="Dónde se realiza"
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Descripción</label>
                  <textarea
                    value={formData.descripcion}
                    onChange={(e) =>
                      setFormData({ ...formData, descripcion: e.target.value })
                    }
                    placeholder="Detalles"
                    className="input w-full h-20 resize-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-primary flex-1">
                    {editingId ? 'Actualizar' : 'Crear'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn-secondary flex-1"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setMes(mes === 1 ? 12 : mes - 1);
                if (mes === 1) setAnio(anio - 1);
              }}
              className="p-2 hover:bg-white rounded-lg transition"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="text-2xl font-bold text-slate-900 min-w-max">
              {getMesNombre(mes)} {anio}
            </h2>
            <button
              onClick={() => {
                setMes(mes === 12 ? 1 : mes + 1);
                if (mes === 12) setAnio(anio + 1);
              }}
              className="p-2 hover:bg-white rounded-lg transition"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {canEdit && (
            <button
              onClick={() => {
                setFormData({
                  ...formData,
                  fecha: new Date().toISOString().split('T')[0],
                });
                setShowForm(true);
              }}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={18} />
              Nueva Actividad
            </button>
          )}
        </div>

        {/* Calendar Grid */}
        <div className="card mb-6">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sab'].map((day) => (
              <div
                key={day}
                className="p-2 text-center font-semibold text-slate-700 text-sm"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => {
              const fecha = day
                ? `${anio}-${String(mes).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                : null;
              const actsDiaActual = fecha ? actividadesPorFecha[fecha] || [] : [];
              const esHoy =
                day &&
                new Date().getDate() === day &&
                new Date().getMonth() === mes - 1 &&
                new Date().getFullYear() === anio;

              return (
                <div
                  key={idx}
                  className={`min-h-24 p-2 rounded-lg border ${
                    day
                      ? esHoy
                        ? 'bg-primary-50 border-primary-300'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  {day && (
                    <>
                      <div
                        className={`text-sm font-semibold mb-1 ${
                          esHoy ? 'text-primary-700' : 'text-slate-700'
                        }`}
                      >
                        {day}
                      </div>
                      <div className="space-y-1">
                        {actsDiaActual.slice(0, 2).map((act) => (
                          <div
                            key={act.id}
                            className={`text-xs p-1 rounded cursor-pointer hover:opacity-80 transition ${getTipoColor(
                              act.tipo
                            )} truncate`}
                            title={act.titulo}
                          >
                            {act.titulo}
                          </div>
                        ))}
                        {actsDiaActual.length > 2 && (
                          <div className="text-xs text-slate-600 font-semibold">
                            +{actsDiaActual.length - 2} más
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Activities List */}
        <div className="card">
          <h3 className="section-title mb-4">Actividades del Mes</h3>

          {actividades.length === 0 ? (
            <p className="text-slate-500 text-center py-8">
              No hay actividades en este mes
            </p>
          ) : (
            <div className="space-y-3">
              {actividades
                .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
                .map((act) => (
                  <div key={act.id} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-slate-900">
                            {act.titulo}
                          </h4>
                          <span
                            className={`badge text-xs ${getTipoColor(
                              act.tipo
                            )}`}
                          >
                            {getTipoLabel(act.tipo)}
                          </span>
                        </div>

                        <div className="text-sm text-slate-600 space-y-1">
                          <p>
                            <strong>Fecha:</strong>{' '}
                            {new Date(act.fecha).toLocaleDateString('es-ES', {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                            })}
                            {act.hora && ` a las ${act.hora}`}
                          </p>
                          {act.ubicacion && (
                            <p>
                              <strong>Ubicación:</strong> {act.ubicacion}
                            </p>
                          )}
                          {act.descripcion && (
                            <p>
                              <strong>Descripción:</strong> {act.descripcion}
                            </p>
                          )}
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex gap-2 flex-shrink-0">
                          <button
                            onClick={() => handleEdit(act)}
                            className="p-2 hover:bg-blue-50 rounded text-blue-600 transition"
                            title="Editar"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(act.id)}
                            className="p-2 hover:bg-red-50 rounded text-red-600 transition"
                            title="Eliminar"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Add Button */}
      {canEdit && !showForm && (
        <button
          onClick={() => {
            setFormData({
              ...formData,
              fecha: new Date().toISOString().split('T')[0],
            });
            setShowForm(true);
          }}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30" style={{ bottom: "calc(72px + env(safe-area-inset-bottom, 0px))" }}
          title="Nueva actividad"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
