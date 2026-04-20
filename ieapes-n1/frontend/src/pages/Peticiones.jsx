import React, { useState, useEffect } from 'react';
import { Plus, Check, BookOpen, Trash2, Edit2, X } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// Versículos Reina-Valera relacionados con oración y peticiones
const VERSICULOS = [
  { texto: 'Clama a mí, y yo te responderé, y te enseñaré cosas grandes y ocultas que tú no conoces.', ref: 'Jeremías 33:3' },
  { texto: 'Pedid, y se os dará; buscad, y hallaréis; llamad, y se os abrirá.', ref: 'Mateo 7:7' },
  { texto: 'El Señor está cerca de todos los que le invocan, de todos los que le invocan de verdad.', ref: 'Salmo 145:18' },
  { texto: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego.', ref: 'Filipenses 4:6' },
  { texto: 'Y esta es la confianza que tenemos en él, que si pedimos alguna cosa conforme a su voluntad, él nos oye.', ref: '1 Juan 5:14' },
  { texto: 'Orad sin cesar.', ref: '1 Tesalonicenses 5:17' },
  { texto: 'Echad toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.', ref: '1 Pedro 5:7' },
  { texto: 'Si se humillare mi pueblo, sobre el cual mi nombre es invocado, y oraren, y buscaren mi rostro, y se convirtieren de sus malos caminos; entonces yo oiré desde los cielos.', ref: '2 Crónicas 7:14' },
  { texto: 'No os ha sobrevenido ninguna tentación que no sea humana; pero fiel es Dios, que no os dejará ser tentados más de lo que podéis resistir.', ref: '1 Corintios 10:13' },
  { texto: 'Y yo os digo: Pedid, y se os dará; buscad, y hallaréis; llamad, y se os abrirá.', ref: 'Lucas 11:9' },
  { texto: 'El SEÑOR es mi pastor; nada me faltará.', ref: 'Salmo 23:1' },
  { texto: 'Confía en el SEÑOR con todo tu corazón, y no te apoyes en tu propio entendimiento.', ref: 'Proverbios 3:5' },
  { texto: 'Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas.', ref: 'Mateo 6:33' },
  { texto: 'Porque donde dos o tres se reúnen en mi nombre, allí estoy yo en medio de ellos.', ref: 'Mateo 18:20' },
  { texto: 'Todo lo puedo en Cristo que me fortalece.', ref: 'Filipenses 4:13' },
  { texto: 'El que habita al abrigo del Altísimo morará bajo la sombra del Omnipotente.', ref: 'Salmo 91:1' },
  { texto: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.', ref: 'Mateo 11:28' },
  { texto: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo.', ref: 'Isaías 41:10' },
  { texto: 'El SEÑOR peleará por vosotros, y vosotros estaréis tranquilos.', ref: 'Éxodo 14:14' },
  { texto: 'Sean gratos los dichos de mi boca y la meditación de mi corazón delante de ti, oh SEÑOR.', ref: 'Salmo 19:14' },
];

function getVersiculo(id) {
  const idx = (id || 0) % VERSICULOS.length;
  return VERSICULOS[idx];
}

export default function Peticiones() {
  const { user } = useAuth();
  const [peticiones, setPeticiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPeticion, setNewPeticion] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const isPastor = ['pastor', 'copastor'].includes(user?.rol);

  useEffect(() => {
    fetchPeticiones();
  }, []);

  const fetchPeticiones = async () => {
    try {
      const res = await api.get('/peticiones');
      setPeticiones(res.data);
    } catch (error) {
      toast.error('Error al cargar las peticiones');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPeticion = async (e) => {
    e.preventDefault();
    if (!newPeticion.trim()) {
      toast.error('La petición no puede estar vacía');
      return;
    }
    try {
      await api.post('/peticiones', { peticion: newPeticion });
      setNewPeticion('');
      setShowForm(false);
      toast.success('Petición de oración registrada');
      fetchPeticiones();
    } catch (error) {
      toast.error('Error al registrar la petición');
    }
  };

  const handleResponder = async (peticionId) => {
    try {
      await api.put(`/peticiones/${peticionId}/responder`);
      toast.success('Petición marcada como respondida');
      fetchPeticiones();
    } catch (error) {
      toast.error('Error al actualizar la petición');
    }
  };

  const handleEdit = async (id, newText) => {
    if (!newText.trim()) {
      toast.error('La petición no puede estar vacía');
      return;
    }
    try {
      await api.put(`/peticiones/${id}`, { peticion: newText });
      toast.success('Petición actualizada');
      setEditingId(null);
      setEditText('');
      fetchPeticiones();
    } catch (error) {
      toast.error('Error al actualizar');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro que deseas eliminar esta petición?')) return;
    try {
      await api.delete(`/peticiones/${id}`);
      toast.success('Petición eliminada');
      fetchPeticiones();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  const canEdit = (peticion) => peticion.user_id === user?.id;
  const canDelete = (peticion) => peticion.user_id === user?.id || isPastor;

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
      <div>
        <h1 className="page-title">Peticiones de Oración</h1>
        <p className="text-sm text-slate-500">Llevemos juntos nuestras cargas al Señor</p>
      </div>

      {/* New Request Form */}
      {showForm && (
        <div className="card mb-6">
          <h3 className="section-title mb-4">Nueva Petición de Oración</h3>
          <form onSubmit={handleSubmitPeticion}>
            <textarea
              value={newPeticion}
              onChange={(e) => setNewPeticion(e.target.value)}
              placeholder="¿Por qué quieres que oremos? Sé específico..."
              className="input w-full h-24 resize-none mb-4"
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">
                Enviar Petición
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
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-2">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-xs mb-1">Total Peticiones</p>
              <p className="text-3xl font-bold text-primary-700">{peticiones.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
              <BookOpen size={22} className="text-primary-600" />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-xs mb-1">Respondidas</p>
              <p className="text-3xl font-bold text-green-600">
                {peticiones.filter((p) => p.respondida).length}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <Check size={22} className="text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        {peticiones.map((peticion) => {
          const versiculo = getVersiculo(peticion.id);
          return (
            <div
              key={peticion.id}
              className={`card transition ${
                peticion.respondida
                  ? 'bg-green-50 border-l-4 border-green-500'
                  : 'border-l-4 border-primary-200'
              }`}
            >
              <div className="flex gap-4">
                {/* Bible Icon */}
                <div className="flex-shrink-0 pt-1">
                  <div className="w-11 h-11 rounded-xl bg-primary-100 flex items-center justify-center">
                    <BookOpen size={20} className="text-primary-600" />
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <p className="font-semibold text-slate-900">{peticion.nombre}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(peticion.created_at).toLocaleDateString('es-ES', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    {peticion.respondida && (
                      <span className="badge bg-green-100 text-green-800 text-xs flex items-center gap-1 flex-shrink-0">
                        <Check size={12} />
                        Respondida
                      </span>
                    )}
                  </div>

                  {/* Request Text or Edit Mode */}
                  {editingId === peticion.id ? (
                    <div className="mb-3">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="input w-full h-20 resize-none text-sm mb-2"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleEdit(peticion.id, editText)} className="btn-primary flex-1 text-xs py-1">
                          Guardar
                        </button>
                        <button onClick={() => setEditingId(null)} className="btn-secondary flex-1 text-xs py-1">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-700 mb-3 leading-relaxed">{peticion.peticion}</p>
                  )}

                  {/* Bible verse auto-comment */}
                  <div className="bg-primary-50 border border-primary-100 rounded-xl px-3 py-2.5 mb-3">
                    <p className="text-xs text-primary-700 italic leading-relaxed">
                      "{versiculo.texto}"
                    </p>
                    <p className="text-xs text-primary-500 font-semibold mt-1 text-right">
                      — {versiculo.ref}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 items-center">
                    {isPastor && !peticion.respondida && (
                      <button
                        onClick={() => handleResponder(peticion.id)}
                        className="text-xs font-semibold text-green-600 hover:text-green-700 hover:underline transition flex items-center gap-1"
                      >
                        <Check size={13} />
                        Marcar como Respondida
                      </button>
                    )}
                    {canEdit(peticion) && editingId !== peticion.id && (
                      <button
                        onClick={() => { setEditingId(peticion.id); setEditText(peticion.peticion); }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline transition flex items-center gap-1"
                      >
                        <Edit2 size={13} />
                        Editar
                      </button>
                    )}
                    {canDelete(peticion) && editingId !== peticion.id && (
                      <button
                        onClick={() => handleDelete(peticion.id)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 transition p-1 hover:bg-red-50 rounded"
                        title="Eliminar"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {peticiones.length === 0 && (
        <div className="card text-center py-12">
          <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <BookOpen size={32} className="text-primary-600" />
          </div>
          <p className="text-slate-600 mb-1 font-medium">No hay peticiones esta semana</p>
          <p className="text-sm text-slate-400 mb-4">¡Sé el primero en compartir una petición!</p>
          <p className="text-xs text-primary-600 italic">
            "Pedid, y se os dará" — Mateo 7:7
          </p>
        </div>
      )}

      {/* Floating Add Button — above bottom nav */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          title="Nueva petición"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
