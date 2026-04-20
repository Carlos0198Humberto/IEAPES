import React, { useState, useEffect } from 'react';
import {
  Edit2, X,
  Heart, Users, Shield, BookOpen, Globe, Home, Music2,
  Sun, Star, Megaphone, Sparkles, Leaf, GraduationCap,
  Flame, Anchor, Compass, Zap, HeartHandshake,
} from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import toast from 'react-hot-toast';

export default function Iglesia() {
  const { user } = useAuth();
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({});

  const isPastor = user?.rol === 'pastor';

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await api.get('/config');
      setConfig(res.data);
      setFormData(res.data);
    } catch (error) {
      toast.error('Error al cargar información');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put('/config', formData);
      toast.success('Información actualizada');
      fetchConfig();
      setShowForm(false);
    } catch (error) {
      toast.error('Error al guardar');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="card text-center max-w-md">
          <p className="text-slate-600">Error al cargar la información</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Acerca de Nosotros</h1>
          <p className="text-sm text-slate-500">
            Información de la iglesia
          </p>
        </div>
        {isPastor && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Edit2 size={18} />
            Editar
          </button>
        )}
      </div>

      {/* Main Content */}
      <div>
        {/* Edit Form Modal */}
        {showForm && isPastor && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="section-title mb-0">Editar Información</h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-1 hover:bg-slate-100 rounded"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Nombre de la Iglesia</label>
                  <input
                    type="text"
                    value={formData.nombre_iglesia || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        nombre_iglesia: e.target.value,
                      })
                    }
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Nombre de la App</label>
                  <input
                    type="text"
                    value={formData.nombre_app || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        nombre_app: e.target.value,
                      })
                    }
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Lema</label>
                  <input
                    type="text"
                    value={formData.lema || ''}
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
                  <label className="label">Versículo Anual</label>
                  <input
                    type="text"
                    value={formData.versiculo_anual || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        versiculo_anual: e.target.value,
                      })
                    }
                    placeholder="Versículo de enfoque para el año"
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Dirección</label>
                  <input
                    type="text"
                    value={formData.direccion || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        direccion: e.target.value,
                      })
                    }
                    placeholder="Ubicación física"
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="label">Misión</label>
                  <textarea
                    value={formData.mision || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        mision: e.target.value,
                      })
                    }
                    placeholder="Propósito y misión de la iglesia"
                    className="input w-full h-20 resize-none"
                  />
                </div>

                <div>
                  <label className="label">Visión</label>
                  <textarea
                    value={formData.vision || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        vision: e.target.value,
                      })
                    }
                    placeholder="Visión y aspiraciones"
                    className="input w-full h-20 resize-none"
                  />
                </div>

                <div>
                  <label className="label">Valores</label>
                  <textarea
                    value={formData.valores || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        valores: e.target.value,
                      })
                    }
                    placeholder="Valores principales (uno por línea)"
                    className="input w-full h-24 resize-none"
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <button type="submit" className="btn-primary flex-1">
                    Guardar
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

        {/* Church Header */}
        <div className="card mb-8 text-center border-l-4 border-gold">
          <div className="flex justify-center mb-4">
            <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center shadow-md border border-slate-100 p-2">
              <Logo size={80} />
            </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-primary-700 mb-2">
            {config.nombre_iglesia || 'IEAPES N1'}
          </h1>
          {config.lema && (
            <p className="text-xl text-gold font-semibold mb-4">
              "{config.lema}"
            </p>
          )}
          {config.versiculo_anual && (
            <p className="text-lg text-slate-700 italic mb-4">
              "{config.versiculo_anual}"
            </p>
          )}
          {config.direccion && (
            <p className="text-slate-600">{config.direccion}</p>
          )}
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Mission */}
          <div className="card border-l-4 border-primary-600">
            <h2 className="section-title mb-4 text-primary-700">Misión</h2>
            <p className="text-slate-700 leading-relaxed text-center">
              {config.mision || 'No hay información de misión configurada'}
            </p>
          </div>

          {/* Vision */}
          <div className="card border-l-4 border-primary-600">
            <h2 className="section-title mb-4 text-primary-700">Visión</h2>
            <p className="text-slate-700 leading-relaxed text-center">
              {config.vision || 'No hay información de visión configurada'}
            </p>
          </div>
        </div>

        {/* Values */}
        {config.valores && (() => {
          // Cada entrada: [palabras clave, Icono, clases de color]
          const VALUE_MAP = [
            { keys: ['fe','faith','cree'],          Icon: Flame,        icon: 'text-amber-500',  bg: 'from-amber-50 to-amber-100',  border: 'border-amber-200' },
            { keys: ['amor','love'],                 Icon: Heart,        icon: 'text-rose-500',   bg: 'from-rose-50 to-rose-100',    border: 'border-rose-200'  },
            { keys: ['unidad','unity','union'],      Icon: Users,        icon: 'text-blue-500',   bg: 'from-blue-50 to-blue-100',    border: 'border-blue-200'  },
            { keys: ['servicio','service','serve'],  Icon: HeartHandshake, icon: 'text-teal-500', bg: 'from-teal-50 to-teal-100',    border: 'border-teal-200'  },
            { keys: ['integridad','integrity'],      Icon: Shield,       icon: 'text-indigo-500', bg: 'from-indigo-50 to-indigo-100', border: 'border-indigo-200'},
            { keys: ['adoracion','adoración','worship','alabanza','alabar'], Icon: Music2, icon: 'text-violet-500', bg: 'from-violet-50 to-violet-100', border: 'border-violet-200' },
            { keys: ['esperanza','hope'],            Icon: Anchor,       icon: 'text-sky-500',    bg: 'from-sky-50 to-sky-100',      border: 'border-sky-200'   },
            { keys: ['santidad','holiness','santo'], Icon: Sparkles,     icon: 'text-pink-500',   bg: 'from-pink-50 to-pink-100',    border: 'border-pink-200'  },
            { keys: ['oracion','oración','prayer','oramos'], Icon: BookOpen, icon: 'text-primary-500', bg: 'from-primary-50 to-primary-100', border: 'border-primary-200' },
            { keys: ['comunidad','community','hermandad'], Icon: Users,  icon: 'text-emerald-500', bg: 'from-emerald-50 to-emerald-100', border: 'border-emerald-200' },
            { keys: ['mision','misión','mission'],   Icon: Globe,        icon: 'text-cyan-500',   bg: 'from-cyan-50 to-cyan-100',    border: 'border-cyan-200'  },
            { keys: ['gracia','grace'],              Icon: Sparkles,     icon: 'text-fuchsia-500', bg: 'from-fuchsia-50 to-fuchsia-100', border: 'border-fuchsia-200' },
            { keys: ['verdad','truth','biblia','palabra'], Icon: BookOpen, icon: 'text-slate-600', bg: 'from-slate-50 to-slate-100',  border: 'border-slate-200' },
            { keys: ['paz','peace'],                 Icon: Leaf,         icon: 'text-green-500',  bg: 'from-green-50 to-green-100',  border: 'border-green-200' },
            { keys: ['familia','family'],            Icon: Home,         icon: 'text-orange-500', bg: 'from-orange-50 to-orange-100', border: 'border-orange-200'},
            { keys: ['discipulado','discipleship','enseñanza','ensenanza'], Icon: GraduationCap, icon: 'text-purple-500', bg: 'from-purple-50 to-purple-100', border: 'border-purple-200' },
            { keys: ['evangelismo','evangelism','evangelizar'], Icon: Megaphone, icon: 'text-red-500', bg: 'from-red-50 to-red-100', border: 'border-red-200' },
            { keys: ['poder','power','fuego'],       Icon: Zap,          icon: 'text-yellow-500', bg: 'from-yellow-50 to-yellow-100', border: 'border-yellow-200'},
            { keys: ['proposito','propósito','vision','visión'], Icon: Compass, icon: 'text-amber-600', bg: 'from-amber-50 to-orange-50', border: 'border-amber-200' },
            { keys: ['luz','light','iluminacion'],   Icon: Sun,          icon: 'text-yellow-600', bg: 'from-yellow-50 to-amber-50',  border: 'border-yellow-200'},
          ];

          const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

          const getStyle = (val) => {
            const key = normalize(val.trim());
            for (const entry of VALUE_MAP) {
              if (entry.keys.some(k => key.includes(normalize(k)))) return entry;
            }
            return { Icon: Star, icon: 'text-primary-500', bg: 'from-primary-50 to-primary-100', border: 'border-primary-200' };
          };

          return (
            <div className="card mb-8">
              <h2 className="section-title mb-6 text-center text-primary-700">Nuestros Valores</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {config.valores
                  .split(/[\n,]+/)
                  .filter((v) => v.trim())
                  .map((valor, idx) => {
                    const { Icon, icon, bg, border } = getStyle(valor);
                    return (
                      <div key={idx}
                        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br ${bg} p-5 rounded-2xl border ${border} text-center min-h-[110px] hover:shadow-md transition-all hover:-translate-y-0.5`}>
                        <div className={`w-11 h-11 rounded-xl bg-white shadow-sm flex items-center justify-center flex-shrink-0`}>
                          <Icon size={22} className={icon} />
                        </div>
                        <p className="font-semibold text-slate-800 text-sm leading-tight">
                          {valor.trim()}
                        </p>
                      </div>
                    );
                  })}
              </div>
            </div>
          );
        })()}

        {/* App Name */}
        {config.nombre_app && (
          <div className="card text-center bg-gradient-to-r from-slate-100 to-primary-100">
            <p className="text-slate-600 text-sm mb-2">Plataforma Digital</p>
            <h3 className="text-2xl font-bold text-primary-700">
              {config.nombre_app}
            </h3>
            <p className="text-slate-600 text-sm mt-2">
              Conectando a la comunidad de fe
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
