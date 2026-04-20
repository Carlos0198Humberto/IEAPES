import React, { useState, useEffect } from 'react';
import { Plus, Cake, Edit2, Trash2, X, Star, Heart, Sprout, Zap, Flame, Baby } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// Grupos de edad para la clase de niños
const GRUPOS = [
  { min: 0,  max: 2,  label: 'Cunas',       Icon: Baby,   color: 'bg-pink-100 text-pink-800 border-pink-200',   badge: 'bg-pink-500',   iconColor: 'text-pink-600' },
  { min: 3,  max: 5,  label: 'Infantes',     Icon: Heart,  color: 'bg-orange-100 text-orange-800 border-orange-200', badge: 'bg-orange-500', iconColor: 'text-orange-600' },
  { min: 6,  max: 8,  label: 'Primarios',    Icon: Sprout, color: 'bg-green-100 text-green-800 border-green-200',   badge: 'bg-green-500',  iconColor: 'text-green-600' },
  { min: 9,  max: 11, label: 'Intermedios',  Icon: Zap,    color: 'bg-blue-100 text-blue-800 border-blue-200',     badge: 'bg-blue-500',   iconColor: 'text-blue-600' },
  { min: 12, max: 22, label: 'Juveniles',    Icon: Flame,  color: 'bg-purple-100 text-purple-800 border-purple-200', badge: 'bg-purple-500', iconColor: 'text-purple-600' },
];

function getGrupo(edad) {
  return GRUPOS.find(g => edad >= g.min && edad <= g.max) || GRUPOS[GRUPOS.length - 1];
}

export default function ClaseNinos() {
  const { user } = useAuth();
  const [ninos, setNinos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [sortBy, setSortBy] = useState('cumpleanos');
  const [grupoFiltro, setGrupoFiltro] = useState('todos');

  const [formData, setFormData] = useState({
    nombre: '', apellido: '', fecha_nacimiento: '',
    tutor: '', telefono_tutor: '',
  });

  const canEdit = ['pastor','copastor','secretario'].includes(user?.rol);

  useEffect(() => { fetchNinos(); }, []);

  const fetchNinos = async () => {
    try {
      const res = await api.get('/clase-ninos');
      setNinos(res.data);
    } catch { toast.error('Error al cargar niños'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre.trim() || !formData.apellido.trim() || !formData.fecha_nacimiento) {
      toast.error('Completa los campos requeridos');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/clase-ninos/${editingId}`, formData);
        toast.success('Niño actualizado');
      } else {
        await api.post('/clase-ninos', formData);
        toast.success('¡Niño añadido!');
      }
      resetForm();
      fetchNinos();
    } catch { toast.error('Error al guardar'); }
  };

  const handleEdit = (nino) => {
    setFormData(nino);
    setEditingId(nino.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Eliminar este niño del registro?')) {
      try {
        await api.delete(`/clase-ninos/${id}`);
        toast.success('Niño eliminado');
        fetchNinos();
      } catch { toast.error('Error al eliminar'); }
    }
  };

  const resetForm = () => {
    setFormData({ nombre:'', apellido:'', fecha_nacimiento:'', tutor:'', telefono_tutor:'' });
    setEditingId(null);
    setShowForm(false);
  };

  const calcularEdad = (fecha) => {
    const hoy = new Date();
    const n = new Date(fecha + 'T12:00:00');
    let edad = hoy.getFullYear() - n.getFullYear();
    const m = hoy.getMonth() - n.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < n.getDate())) edad--;
    return edad;
  };

  const diasParaCumple = (fecha) => {
    const hoy = new Date();
    const n = new Date(fecha + 'T12:00:00');
    const proxCumple = new Date(hoy.getFullYear(), n.getMonth(), n.getDate());
    if (proxCumple < hoy) proxCumple.setFullYear(proxCumple.getFullYear() + 1);
    return Math.ceil((proxCumple - hoy) / (1000 * 60 * 60 * 24));
  };

  const proximosCumples = ninos.filter(n => diasParaCumple(n.fecha_nacimiento) <= 7);

  // Ordenar y filtrar
  let ninosMostrar = [...ninos];
  if (grupoFiltro !== 'todos') {
    ninosMostrar = ninosMostrar.filter(n => {
      const g = getGrupo(calcularEdad(n.fecha_nacimiento));
      return g.label === grupoFiltro;
    });
  }
  ninosMostrar.sort((a, b) => {
    if (sortBy === 'cumpleanos') return diasParaCumple(a.fecha_nacimiento) - diasParaCumple(b.fecha_nacimiento);
    if (sortBy === 'edad') return calcularEdad(a.fecha_nacimiento) - calcularEdad(b.fecha_nacimiento);
    return a.nombre.localeCompare(b.nombre);
  });

  // Stats por grupo
  const statsGrupos = GRUPOS.map(g => ({
    ...g,
    count: ninos.filter(n => {
      const edad = calcularEdad(n.fecha_nacimiento);
      return edad >= g.min && edad <= g.max;
    }).length
  }));

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="space-y-5 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Clase de Niños</h1>
          <p className="text-sm text-slate-500">Ministerio infantil — {ninos.length} registrados</p>
        </div>
        {canEdit && (
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={17}/> Nuevo
          </button>
        )}
      </div>

      {/* Alerta cumpleaños */}
      {proximosCumples.length > 0 && (
        <div className="bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Cake size={18} className="text-pink-600"/>
            <p className="font-semibold text-pink-800 text-sm">Cumpleaños Próximos</p>
          </div>
          <div className="space-y-1">
            {proximosCumples.map(n => {
              const dias = diasParaCumple(n.fecha_nacimiento);
              return (
                <div key={n.id} className="flex items-center gap-2 text-sm text-pink-900">
                  <span>{dias === 0 ? '🎉' : '🎂'}</span>
                  <strong>{n.nombre} {n.apellido}</strong>
                  <span className="text-pink-600">{dias === 0 ? '¡Hoy!' : `en ${dias} día${dias>1?'s':''}`}</span>
                  <Star size={12} className="text-amber-500 fill-amber-400"/>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stats por grupo */}
      <div className="grid grid-cols-5 gap-2">
        {statsGrupos.map(g => (
          <button
            key={g.label}
            onClick={() => setGrupoFiltro(grupoFiltro === g.label ? 'todos' : g.label)}
            className={`rounded-2xl p-3 text-center border-2 transition-all ${grupoFiltro === g.label ? 'border-primary-500 bg-primary-50' : 'border-transparent bg-white hover:border-slate-200'} shadow-sm`}
          >
            <div className="flex justify-center mb-1"><g.Icon size={20} className={g.iconColor}/></div>
            <div className="text-lg font-bold text-slate-800">{g.count}</div>
            <div className="text-xs text-slate-500 leading-tight">{g.label}</div>
            <div className="text-xs text-slate-400">{g.min}-{g.max} años</div>
          </button>
        ))}
      </div>

      {/* Controles */}
      <div className="flex flex-wrap gap-2 items-center">
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="input text-sm py-2 flex-1 min-w-28">
          <option value="cumpleanos">Por Cumpleaños</option>
          <option value="nombre">Por Nombre</option>
          <option value="edad">Por Edad</option>
        </select>
        {grupoFiltro !== 'todos' && (
          <button onClick={() => setGrupoFiltro('todos')} className="btn-secondary text-sm py-2 flex items-center gap-1">
            <X size={14}/> {grupoFiltro}
          </button>
        )}
      </div>

      {/* Grid de niños */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ninosMostrar.length === 0 ? (
          <div className="card sm:col-span-2 lg:col-span-3 text-center py-12">
            <Baby size={48} className="mx-auto text-slate-300 mb-3"/>
            <p className="text-slate-500">No hay niños en este grupo</p>
          </div>
        ) : ninosMostrar.map(nino => {
          const edad = calcularEdad(nino.fecha_nacimiento);
          const diasCumple = diasParaCumple(nino.fecha_nacimiento);
          const esCumple = diasCumple === 0;
          const grupo = getGrupo(edad);

          return (
            <div key={nino.id} className={`card transition-all ${esCumple ? 'ring-2 ring-pink-400 bg-pink-50/50' : 'hover:shadow-md'}`}>
              {/* Card header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`avatar-md ${grupo.badge} text-white flex items-center justify-center text-sm font-bold flex-shrink-0 relative`}>
                    {nino.nombre[0]}{nino.apellido[0]}
                    {esCumple && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                        <Star size={10} className="text-white fill-white"/>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{nino.nombre} {nino.apellido}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${grupo.color}`}>
                        <grupo.Icon size={11}/> {grupo.label}
                      </span>
                      <span className="text-xs text-slate-500">{edad} años</span>
                    </div>
                  </div>
                </div>
                {canEdit && (
                  <div className="flex gap-1 flex-shrink-0 ml-1">
                    <button onClick={() => handleEdit(nino)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition">
                      <Edit2 size={14}/>
                    </button>
                    <button onClick={() => handleDelete(nino.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition">
                      <Trash2 size={14}/>
                    </button>
                  </div>
                )}
              </div>

              {/* Cumpleaños */}
              <div className={`rounded-xl p-2.5 mb-3 flex items-center gap-2 ${esCumple ? 'bg-pink-100 border border-pink-300' : 'bg-amber-50 border border-amber-200'}`}>
                <Cake size={16} className={esCumple ? 'text-pink-600' : 'text-amber-600'} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-800">
                    {new Date(nino.fecha_nacimiento + 'T12:00:00').toLocaleDateString('es-ES', { day:'numeric', month:'long' })}
                  </p>
                  <p className={`text-xs font-semibold ${esCumple ? 'text-pink-700' : 'text-amber-700'}`}>
                    {esCumple ? '¡Cumpleaños Hoy! 🎉' : `En ${diasCumple} día${diasCumple>1?'s':''}`}
                  </p>
                </div>
              </div>

              {/* Tutor */}
              {(nino.tutor || nino.telefono_tutor) && (
                <div className="border-t border-slate-100 pt-2.5 text-xs text-slate-500 space-y-1">
                  {nino.tutor && <p><span className="text-slate-400">Tutor:</span> <span className="font-medium text-slate-700">{nino.tutor}</span></p>}
                  {nino.telefono_tutor && <p><span className="text-slate-400">Tel:</span> <span className="font-medium text-slate-700">{nino.telefono_tutor}</span></p>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal formulario */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Niño' : 'Nuevo Niño'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Nombre *</label>
                  <input type="text" required value={formData.nombre} onChange={e => setFormData({...formData, nombre:e.target.value})} className="input w-full"/>
                </div>
                <div>
                  <label className="label">Apellido *</label>
                  <input type="text" required value={formData.apellido} onChange={e => setFormData({...formData, apellido:e.target.value})} className="input w-full"/>
                </div>
              </div>
              <div>
                <label className="label">Fecha de Nacimiento *</label>
                <input type="date" required value={formData.fecha_nacimiento} onChange={e => setFormData({...formData, fecha_nacimiento:e.target.value})} className="input w-full"/>
                {formData.fecha_nacimiento && (
                  <p className="text-xs text-slate-500 mt-1">
                    Edad: {calcularEdad(formData.fecha_nacimiento)} años — Grupo: {getGrupo(calcularEdad(formData.fecha_nacimiento)).label}
                  </p>
                )}
              </div>
              <div>
                <label className="label">Tutor / Responsable</label>
                <input type="text" value={formData.tutor} onChange={e => setFormData({...formData, tutor:e.target.value})} placeholder="Nombre del padre/madre" className="input w-full"/>
              </div>
              <div>
                <label className="label">Teléfono del Tutor</label>
                <input type="tel" value={formData.telefono_tutor} onChange={e => setFormData({...formData, telefono_tutor:e.target.value})} placeholder="7777-1234" className="input w-full"/>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editingId ? 'Actualizar' : 'Añadir'}</button>
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
