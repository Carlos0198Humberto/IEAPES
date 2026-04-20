import React, { useState, useEffect } from 'react';
import { Plus, CheckCircle2, Circle, X, Trash2 } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function PlanBiblico() {
  const { user } = useAuth();
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    lectura: '',
    fecha: new Date().toISOString().split('T')[0],
    descripcion: '',
  });

  const canCreate = ['pastor', 'copastor', 'secretario'].includes(user?.rol);
  const canDelete = ['pastor', 'copastor', 'secretario'].includes(user?.rol);

  useEffect(() => {
    fetchPlanes();
  }, []);

  const fetchPlanes = async () => {
    try {
      const res = await api.get('/plan-biblico');
      setPlanes(res.data);
    } catch (error) {
      toast.error('Error al cargar el plan bíblico');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.lectura.trim()) {
      toast.error('Ingresa la lectura');
      return;
    }

    try {
      await api.post('/plan-biblico', formData);
      setFormData({
        lectura: '',
        fecha: new Date().toISOString().split('T')[0],
        descripcion: '',
      });
      setShowForm(false);
      toast.success('Lectura añadida al plan');
      fetchPlanes();
    } catch (error) {
      toast.error('Error al guardar');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta lectura del plan?')) return;
    try {
      await api.delete(`/plan-biblico/${id}`);
      toast.success('Lectura eliminada');
      fetchPlanes();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const handleToggleCompletar = async (planId, completado) => {
    try {
      await api.put(`/plan-biblico/${planId}/completar`, {
        completado: !completado,
      });
      toast.success(
        !completado ? 'Lectura marcada como completada' : 'Lectura desmarcada'
      );
      fetchPlanes();
    } catch (error) {
      toast.error('Error al actualizar');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const completadas = planes.filter((p) => p.completado).length;
  const porcentaje = planes.length > 0 ? Math.round((completadas / planes.length) * 100) : 0;
  const planesOrdenados = [...planes].sort(
    (a, b) => new Date(a.fecha) - new Date(b.fecha)
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div>
        <h1 className="page-title">Plan Bíblico</h1>
        <p className="text-sm text-slate-500">Lee la Biblia de forma ordenada</p>
      </div>

      {/* Main Content */}
      <div>
        {/* Form Modal */}
        {showForm && canCreate && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="section-title mb-0">Nueva Lectura</h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-1 hover:bg-slate-100 rounded"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Lectura Bíblica</label>
                  <input
                    type="text"
                    required
                    value={formData.lectura}
                    onChange={(e) =>
                      setFormData({ ...formData, lectura: e.target.value })
                    }
                    placeholder="Ej: Génesis 1-3, Salmo 23"
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Fecha</label>
                  <input
                    type="date"
                    value={formData.fecha}
                    onChange={(e) =>
                      setFormData({ ...formData, fecha: e.target.value })
                    }
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Descripción / Tema</label>
                  <textarea
                    value={formData.descripcion}
                    onChange={(e) =>
                      setFormData({ ...formData, descripcion: e.target.value })
                    }
                    placeholder="Tema o reflexión sobre esta lectura"
                    className="input w-full h-20 resize-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-primary flex-1">
                    Agregar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="btn-secondary flex-1"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Progress Card */}
        <div className="card mb-6">
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="section-title mb-0">Mi Progreso</h3>
              <span className="text-2xl font-bold text-primary-700">
                {porcentaje}%
              </span>
            </div>
            <p className="text-sm text-slate-600">
              {completadas} de {planes.length} lecturas completadas
            </p>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-primary-600 to-primary-700 h-full transition-all duration-500"
              style={{ width: `${porcentaje}%` }}
            ></div>
          </div>
        </div>

        {/* Add Button */}
        {canCreate && (
          <div className="mb-6">
            <button
              onClick={() => setShowForm(true)}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Plus size={18} />
              Agregar Lectura
            </button>
          </div>
        )}

        {/* Reading Plan */}
        <div className="space-y-3">
          {planesOrdenados.length === 0 ? (
            <div className="card text-center py-12">
              <div className="text-5xl mb-3">📖</div>
              <p className="text-slate-600 mb-2">No hay lecturas en el plan</p>
              <p className="text-sm text-slate-500">
                {canCreate ? 'Crea una nueva lectura para comenzar' : 'Espera a que se agreguen lecturas'}
              </p>
            </div>
          ) : (
            planesOrdenados.map((plan) => (
              <div
                key={plan.id}
                className={`card card-hover transition ${
                  plan.completado ? 'bg-green-50 border-l-4 border-green-500' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <button
                    onClick={() => handleToggleCompletar(plan.id, plan.completado)}
                    className="flex-shrink-0 mt-1 text-slate-400 hover:text-primary-600 transition"
                  >
                    {plan.completado ? (
                      <CheckCircle2 size={24} className="text-green-600" />
                    ) : (
                      <Circle size={24} />
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <h3
                          className={`font-bold text-lg ${
                            plan.completado
                              ? 'text-slate-500 line-through'
                              : 'text-slate-900'
                          }`}
                        >
                          {plan.lectura}
                        </h3>
                        <p
                          className={`text-sm ${
                            plan.completado ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {new Date(plan.fecha).toLocaleDateString('es-ES', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {plan.completado && (
                          <span className="badge bg-green-100 text-green-800 text-xs">
                            ✓ Completada
                          </span>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(plan.id)}
                            className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 hover:text-red-600 transition"
                            title="Eliminar"
                          >
                            <Trash2 size={15}/>
                          </button>
                        )}
                      </div>
                    </div>

                    {plan.descripcion && (
                      <p className="text-slate-700 text-sm leading-relaxed mt-3">
                        {plan.descripcion}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Stats */}
        {planes.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <div className="card">
              <p className="text-slate-600 text-sm">Total</p>
              <p className="text-3xl font-bold text-primary-700">{planes.length}</p>
            </div>
            <div className="card">
              <p className="text-slate-600 text-sm">Completadas</p>
              <p className="text-3xl font-bold text-green-600">{completadas}</p>
            </div>
            <div className="card">
              <p className="text-slate-600 text-sm">Pendientes</p>
              <p className="text-3xl font-bold text-amber-600">
                {planes.length - completadas}
              </p>
            </div>
            <div className="card">
              <p className="text-slate-600 text-sm">Progreso</p>
              <p className="text-3xl font-bold text-blue-600">{porcentaje}%</p>
            </div>
          </div>
        )}
      </div>

      {/* Floating Add Button */}
      {canCreate && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30" style={{ bottom: "calc(72px + env(safe-area-inset-bottom, 0px))" }}
          title="Agregar lectura"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
