import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, X } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Inventario() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('all');

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    cantidad: '',
    estado: 'bueno',
    ubicacion: '',
    fecha_adquisicion: '',
    valor: '',
  });

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await api.get('/inventario');
      setItems(res.data);
    } catch (error) {
      toast.error('Error al cargar inventario');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre.trim() || !formData.cantidad) {
      toast.error('Completa los campos requeridos');
      return;
    }

    try {
      if (editingId) {
        await api.put(`/inventario/${editingId}`, formData);
        toast.success('Artículo actualizado');
      } else {
        await api.post('/inventario', formData);
        toast.success('Artículo añadido');
      }
      resetForm();
      fetchItems();
    } catch (error) {
      toast.error('Error al guardar');
    }
  };

  const handleEdit = (item) => {
    setFormData(item);
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Eliminar este artículo?')) {
      try {
        await api.delete(`/inventario/${id}`);
        toast.success('Artículo eliminado');
        fetchItems();
      } catch (error) {
        toast.error('Error al eliminar');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      cantidad: '',
      estado: 'bueno',
      ubicacion: '',
      fecha_adquisicion: '',
      valor: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const getEstadoColor = (estado) => {
    const colors = {
      bueno: 'bg-green-100 text-green-800',
      regular: 'bg-amber-100 text-amber-800',
      malo: 'bg-red-100 text-red-800',
    };
    return colors[estado] || 'bg-slate-100 text-slate-800';
  };

  const getEstadoLabel = (estado) => {
    const labels = {
      bueno: 'Bueno',
      regular: 'Regular',
      malo: 'Malo',
    };
    return labels[estado] || estado;
  };

  const filteredItems = items.filter((item) => {
    const matchSearch = item.nombre.toLowerCase().includes(search.toLowerCase());
    const matchEstado = estadoFilter === 'all' || item.estado === estadoFilter;
    return matchSearch && matchEstado;
  });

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
        <h1 className="page-title">Inventario</h1>
        <p className="text-sm text-slate-500">Control de activos y equipos</p>
      </div>

      {/* Main Content */}
      <div>
        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="section-title mb-0">
                  {editingId ? 'Editar Artículo' : 'Nuevo Artículo'}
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
                  <label className="label">Nombre</label>
                  <input
                    type="text"
                    required
                    value={formData.nombre}
                    onChange={(e) =>
                      setFormData({ ...formData, nombre: e.target.value })
                    }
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
                    className="input w-full h-20 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Cantidad</label>
                    <input
                      type="number"
                      required
                      value={formData.cantidad}
                      onChange={(e) =>
                        setFormData({ ...formData, cantidad: e.target.value })
                      }
                      className="input w-full"
                    />
                  </div>
                  <div>
                    <label className="label">Estado</label>
                    <select
                      value={formData.estado}
                      onChange={(e) =>
                        setFormData({ ...formData, estado: e.target.value })
                      }
                      className="input w-full"
                    >
                      <option value="bueno">Bueno</option>
                      <option value="regular">Regular</option>
                      <option value="malo">Malo</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Ubicación</label>
                    <input
                      type="text"
                      value={formData.ubicacion}
                      onChange={(e) =>
                        setFormData({ ...formData, ubicacion: e.target.value })
                      }
                      placeholder="Dónde se encuentra"
                      className="input w-full"
                    />
                  </div>
                  <div>
                    <label className="label">Fecha Adquisición</label>
                    <input
                      type="date"
                      value={formData.fecha_adquisicion}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          fecha_adquisicion: e.target.value,
                        })
                      }
                      className="input w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Valor</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.valor}
                    onChange={(e) =>
                      setFormData({ ...formData, valor: e.target.value })
                    }
                    placeholder="0.00"
                    className="input w-full"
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
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar artículo..."
              className="input w-full pl-10"
            />
          </div>

          {/* Filter */}
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            className="input"
          >
            <option value="all">Todos los Estados</option>
            <option value="bueno">Bueno</option>
            <option value="regular">Regular</option>
            <option value="malo">Malo</option>
          </select>

          {/* Add Button */}
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            Nuevo
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="card">
            <p className="text-slate-600 text-sm">Total de Artículos</p>
            <p className="text-3xl font-bold text-primary-700">{items.length}</p>
          </div>
          <div className="card">
            <p className="text-slate-600 text-sm">En Buen Estado</p>
            <p className="text-3xl font-bold text-green-600">
              {items.filter((i) => i.estado === 'bueno').length}
            </p>
          </div>
          <div className="card">
            <p className="text-slate-600 text-sm">En Estado Regular</p>
            <p className="text-3xl font-bold text-amber-600">
              {items.filter((i) => i.estado === 'regular').length}
            </p>
          </div>
          <div className="card">
            <p className="text-slate-600 text-sm">En Mal Estado</p>
            <p className="text-3xl font-bold text-red-600">
              {items.filter((i) => i.estado === 'malo').length}
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="card overflow-x-auto">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-600">No hay artículos que coincidan con tu búsqueda</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="th text-left">Nombre</th>
                  <th className="th text-center">Cantidad</th>
                  <th className="th text-left">Ubicación</th>
                  <th className="th text-center">Estado</th>
                  <th className="th text-right">Valor</th>
                  <th className="th text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="td">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {item.nombre}
                        </p>
                        {item.descripcion && (
                          <p className="text-sm text-slate-600">
                            {item.descripcion}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="td text-center font-semibold">
                      {item.cantidad}
                    </td>
                    <td className="td text-slate-600">
                      {item.ubicacion || '-'}
                    </td>
                    <td className="td text-center">
                      <span
                        className={`badge text-xs ${getEstadoColor(
                          item.estado
                        )}`}
                      >
                        {getEstadoLabel(item.estado)}
                      </span>
                    </td>
                    <td className="td text-right text-slate-900 font-semibold">
                      {item.valor
                        ? `$${parseFloat(item.valor).toLocaleString('es-ES', {
                            minimumFractionDigits: 2,
                          })}`
                        : '-'}
                    </td>
                    <td className="td text-center">
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-2 hover:bg-blue-50 rounded text-blue-600 transition"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 hover:bg-red-50 rounded text-red-600 transition"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Floating Add Button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30" style={{ bottom: "calc(72px + env(safe-area-inset-bottom, 0px))" }}
          title="Nuevo artículo"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
