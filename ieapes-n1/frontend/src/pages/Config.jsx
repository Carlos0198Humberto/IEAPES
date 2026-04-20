import React, { useState, useEffect } from 'react';
import { Save, Settings } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Config() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nombre_iglesia: '',
    nombre_app: '',
    lema: '',
    versiculo_anual: '',
    mision: '',
    vision: '',
    valores: '',
    direccion: '',
    color_primario: '#1a3a6b',
  });

  const isPastor = user?.rol === 'pastor';

  useEffect(() => {
    if (!isPastor) {
      toast.error('Solo el pastor puede acceder a esta sección');
      return;
    }
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await api.get('/config');
      setFormData(res.data);
    } catch (error) {
      toast.error('Error al cargar la configuración');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await api.put('/config', formData);
      toast.success('Configuración guardada correctamente');
    } catch (error) {
      toast.error('Error al guardar la configuración');
    } finally {
      setSaving(false);
    }
  };

  if (!isPastor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="card text-center max-w-md">
          <Settings size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-600 mb-2">Acceso Denegado</p>
          <p className="text-sm text-slate-500">Solo el pastor puede acceder a la configuración</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Settings className="text-primary-600" size={28} />
            <div>
              <h1 className="page-title">Configuración</h1>
              <p className="text-sm text-slate-600">Personalización de la aplicación</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Información Básica */}
          <div className="card">
            <h2 className="section-title mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-primary-600 rounded-full"></span>
              Información Básica
            </h2>

            <div className="space-y-4">
              <div>
                <label className="label">Nombre de la Iglesia</label>
                <input
                  type="text"
                  value={formData.nombre_iglesia}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nombre_iglesia: e.target.value,
                    })
                  }
                  placeholder="Ej: IEAPES N1"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="label">Nombre de la Aplicación</label>
                <input
                  type="text"
                  value={formData.nombre_app}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nombre_app: e.target.value,
                    })
                  }
                  placeholder="Ej: Mi Iglesia App"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="label">Lema</label>
                <input
                  type="text"
                  value={formData.lema}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      lema: e.target.value,
                    })
                  }
                  placeholder="Lema de la iglesia"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="label">Dirección Física</label>
                <input
                  type="text"
                  value={formData.direccion}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      direccion: e.target.value,
                    })
                  }
                  placeholder="Ubicación de la iglesia"
                  className="input w-full"
                />
              </div>
            </div>
          </div>

          {/* Visión y Misión */}
          <div className="card">
            <h2 className="section-title mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-primary-600 rounded-full"></span>
              Propósito y Dirección
            </h2>

            <div className="space-y-4">
              <div>
                <label className="label">Misión</label>
                <textarea
                  value={formData.mision}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      mision: e.target.value,
                    })
                  }
                  placeholder="¿Cuál es el propósito de nuestra iglesia?"
                  className="input w-full h-24 resize-none"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Define claramente el propósito y llamado de tu iglesia
                </p>
              </div>

              <div>
                <label className="label">Visión</label>
                <textarea
                  value={formData.vision}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      vision: e.target.value,
                    })
                  }
                  placeholder="¿Hacia dónde queremos ir?"
                  className="input w-full h-24 resize-none"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Describe la visión a futuro de tu iglesia
                </p>
              </div>
            </div>
          </div>

          {/* Valores */}
          <div className="card">
            <h2 className="section-title mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-primary-600 rounded-full"></span>
              Valores
            </h2>

            <div>
              <label className="label">Valores Principales (uno por línea)</label>
              <textarea
                value={formData.valores}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    valores: e.target.value,
                  })
                }
                placeholder="Integridad&#10;Amor&#10;Comunidad&#10;Servicio"
                className="input w-full h-24 resize-none font-mono text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">
                Escribe cada valor en una línea separada
              </p>
            </div>
          </div>

          {/* Énfasis Espiritual */}
          <div className="card">
            <h2 className="section-title mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-primary-600 rounded-full"></span>
              Énfasis Espiritual
            </h2>

            <div>
              <label className="label">Versículo Anual</label>
              <input
                type="text"
                value={formData.versiculo_anual}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    versiculo_anual: e.target.value,
                  })
                }
                placeholder='Ej: "Porque Dios amó al mundo..." (Juan 3:16)'
                className="input w-full"
              />
              <p className="text-xs text-slate-500 mt-1">
                Versículo o tema de enfoque para este año
              </p>
            </div>
          </div>

          {/* Personalización Visual */}
          <div className="card">
            <h2 className="section-title mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-primary-600 rounded-full"></span>
              Personalización
            </h2>

            <div>
              <label className="label">Color Primario</label>
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <input
                    type="color"
                    value={formData.color_primario}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        color_primario: e.target.value,
                      })
                    }
                    className="w-full h-12 rounded border-2 border-slate-300 cursor-pointer"
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="text"
                    value={formData.color_primario}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        color_primario: e.target.value,
                      })
                    }
                    placeholder="#1a3a6b"
                    className="input w-full font-mono text-sm"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Color principal para la interfaz (código hexadecimal)
              </p>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900">
              <strong>Nota:</strong> Estos cambios afectarán la apariencia y
              contenido que ven todos los usuarios de la aplicación. Usa la
              información clara y completa.
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save size={18} />
              {saving ? 'Guardando...' : 'Guardar Configuración'}
            </button>
            <button
              type="button"
              onClick={fetchConfig}
              className="btn-secondary flex-1"
            >
              Descartar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
