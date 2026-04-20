import React, { useState, useEffect } from 'react';
import { Plus, X, ChevronDown } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const LEMAS = {
  jovenes: 'Porque yo sé los planes que tengo para ustedes — Jer 29:11',
  damas: 'La mujer virtuosa es corona de su marido — Prov 12:4',
  caballeros: 'Portaos varonilmente, y esforzaos — 1 Cor 16:13',
  ancianos: 'Hasta la vejez yo mismo, y hasta las canas os soportaré — Is 46:4',
  general: 'Todo lo puedo en Cristo que me fortalece — Fil 4:13',
};

function calcSemana() {
  const now = new Date();
  const inicio = new Date(now.getFullYear(), 0, 1);
  return Math.ceil(((now - inicio) / 86400000 + inicio.getDay() + 1) / 7);
}

export default function PlanEstudio() {
  const { user } = useAuth();
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const [formData, setFormData] = useState({
    ministerio: 'general',
    titulo: '',
    lema: '',
    versiculo: '',
    referencia: '',
    contenido: '',
    semana: calcSemana(),
    anio: new Date().getFullYear(),
  });

  const isPastor = ['pastor', 'copastor', 'secretario'].includes(user?.rol);
  const semanaActual = calcSemana();
  const userMinisterio = user?.ministerio || 'general';

  useEffect(() => {
    fetchPlanes();
  }, []);

  const fetchPlanes = async () => {
    try {
      const res = await api.get('/plan-estudio', { params: { ministerio: userMinisterio } });
      setPlanes(res.data);
    } catch {
      toast.error('Error al cargar planes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titulo.trim() || !formData.contenido.trim()) {
      toast.error('Completa los campos requeridos');
      return;
    }
    try {
      await api.post('/plan-estudio', formData);
      toast.success('Plan creado');
      resetForm();
      fetchPlanes();
    } catch {
      toast.error('Error al guardar');
    }
  };

  const resetForm = () => {
    setFormData({
      ministerio: 'general',
      titulo: '',
      lema: '',
      versiculo: '',
      referencia: '',
      contenido: '',
      semana: semanaActual,
      anio: new Date().getFullYear(),
    });
    setShowForm(false);
  };

  const currentWeekPlan = planes.find(p => p.semana === semanaActual);
  const lema = LEMAS[userMinisterio] || LEMAS.general;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Plan de Estudio</h1>
          <p className="text-sm text-slate-500">Estudia la Palabra a tu ritmo</p>
        </div>
        {isPastor && (
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Nuevo Plan
          </button>
        )}
      </div>

      {/* Lema Card */}
      <div className="card bg-primary-50 border-l-4 border-primary-600">
        <p className="text-xs text-primary-600 font-bold mb-1">LEMA DE ESTA SEMANA</p>
        <p className="text-lg font-semibold text-primary-900">{lema}</p>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center px-6 py-4 border-b sticky top-0 bg-white rounded-t-2xl">
              <h2 className="section-title mb-0">Nuevo Plan de Estudio</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <div className="px-6 py-5">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Ministerio</label>
                    <select value={formData.ministerio} onChange={e => setFormData({...formData, ministerio:e.target.value})} className="input w-full">
                      <option value="general">General</option>
                      <option value="jovenes">Jóvenes</option>
                      <option value="damas">Damas</option>
                      <option value="caballeros">Caballeros</option>
                      <option value="ancianos">Ancianos</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Semana</label>
                    <input type="number" min="1" max="52" value={formData.semana} onChange={e => setFormData({...formData, semana:parseInt(e.target.value)})} className="input w-full" />
                  </div>
                </div>

                <div>
                  <label className="label">Título</label>
                  <input type="text" required value={formData.titulo} onChange={e => setFormData({...formData, titulo:e.target.value})} placeholder="Título del estudio" className="input w-full" />
                </div>

                <div>
                  <label className="label">Lema (opcional)</label>
                  <input type="text" value={formData.lema} onChange={e => setFormData({...formData, lema:e.target.value})} placeholder="Lema o tema central" className="input w-full" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Versículo</label>
                    <input type="text" value={formData.versiculo} onChange={e => setFormData({...formData, versiculo:e.target.value})} placeholder="Ej: Juan 3:16" className="input w-full" />
                  </div>
                  <div>
                    <label className="label">Referencia</label>
                    <input type="text" value={formData.referencia} onChange={e => setFormData({...formData, referencia:e.target.value})} placeholder="Versículo principal" className="input w-full" />
                  </div>
                </div>

                <div>
                  <label className="label">Contenido del Estudio</label>
                  <textarea required value={formData.contenido} onChange={e => setFormData({...formData, contenido:e.target.value})} placeholder="Escribe el contenido del estudio..." className="input w-full h-40 resize-none" />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-primary flex-1">Guardar Plan</button>
                  <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Current Week Plan */}
      {currentWeekPlan ? (
        <div className="card border-l-4 border-green-500 bg-green-50">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-green-600 font-bold mb-1">ESTA SEMANA</p>
              <h3 className="text-xl font-bold text-green-900 mb-2">{currentWeekPlan.titulo}</h3>
              {currentWeekPlan.lema && <p className="text-sm text-green-700 italic mb-2">"{currentWeekPlan.lema}"</p>}
              {currentWeekPlan.versiculo && <p className="text-sm font-semibold text-green-800 mb-2">{currentWeekPlan.versiculo}</p>}
              <p className="text-sm text-green-700 leading-relaxed whitespace-pre-wrap">{currentWeekPlan.contenido}</p>
              {currentWeekPlan.referencia && <p className="text-xs text-green-600 font-semibold mt-3">— {currentWeekPlan.referencia}</p>}
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-center py-12 border-2 border-dashed border-slate-200">
          <p className="text-slate-600 font-medium mb-2">Próximamente</p>
          <p className="text-sm text-slate-500 mb-3">No hay un plan de estudio para esta semana</p>
          <p className="text-sm text-primary-600 italic">"{lema}"</p>
        </div>
      )}

      {/* Other Plans */}
      {planes.length > 0 && (
        <div>
          <h3 className="section-title mb-4">Otros Estudios</h3>
          <div className="space-y-3">
            {planes.filter(p => p.semana !== semanaActual).slice(0, 10).map(plan => (
              <div key={plan.id} className="card">
                <button
                  onClick={() => setExpandedId(expandedId === plan.id ? null : plan.id)}
                  className="w-full flex items-center justify-between"
                >
                  <div className="text-left flex-1">
                    <p className="text-xs text-primary-600 font-bold">Semana {plan.semana}</p>
                    <p className="font-semibold text-slate-800">{plan.titulo}</p>
                    {plan.versiculo && <p className="text-xs text-slate-500 mt-0.5">{plan.versiculo}</p>}
                  </div>
                  <ChevronDown size={18} className={`text-slate-400 transition-transform ${expandedId === plan.id ? 'rotate-180' : ''}`} />
                </button>
                {expandedId === plan.id && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-sm text-slate-700">
                    {plan.lema && <p className="italic text-slate-600 mb-2">"{plan.lema}"</p>}
                    <p className="whitespace-pre-wrap leading-relaxed">{plan.contenido}</p>
                    {plan.referencia && <p className="text-xs text-primary-600 font-semibold mt-3">— {plan.referencia}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Add Button */}
      {!showForm && isPastor && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          title="Nuevo plan"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
