import React, { useState, useEffect } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function MensajeDiario() {
  const { user } = useAuth();
  const [mensaje, setMensaje] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [expandComments, setExpandComments] = useState(false);

  useEffect(() => {
    fetchMensaje();
  }, []);

  const fetchMensaje = async () => {
    try {
      const res = await api.get('/mensaje-diario');
      setMensaje(res.data);
    } catch (error) {
      toast.error('Error al cargar el mensaje diario');
    } finally {
      setLoading(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !mensaje) return;

    try {
      await api.post(`/mensaje-diario/${mensaje.id}/comentar`, {
        comentario: newComment,
      });
      setNewComment('');
      toast.success('Comentario añadido');
      fetchMensaje();
    } catch (error) {
      toast.error('Error al añadir comentario');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!mensaje) {
    return (
      <div className="flex items-center justify-center py-24 px-4">
        <div className="card text-center max-w-md">
          <p className="text-slate-600 mb-2">No hay mensaje para hoy</p>
          <p className="text-sm text-slate-500">Por favor, vuelve más tarde</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Main Message Section */}
      <div>
          {/* Date */}
          <div className="text-center mb-8">
            <p className="text-slate-600 text-lg">
              {new Date(mensaje.fecha).toLocaleDateString('es-ES', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          {/* Verse Card */}
          <div className="card mb-8 border-l-4 border-gold">
            {/* Verse Reference */}
            <p className="text-center text-sm text-gold font-semibold uppercase tracking-wide mb-4">
              {mensaje.referencia}
            </p>

            {/* Verse Text */}
            <div className="text-center mb-6">
              <p className="text-3xl md:text-4xl font-bold text-primary-700 leading-relaxed">
                "{mensaje.versiculo}"
              </p>
            </div>

            {/* Divider */}
            <div className="flex items-center justify-center gap-3 my-6">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent to-gold"></div>
              <div className="text-gold text-lg">✦</div>
              <div className="flex-1 h-px bg-gradient-to-l from-transparent to-gold"></div>
            </div>
          </div>

          {/* Reflection */}
          <div className="card mb-8">
            <h3 className="section-title text-center mb-6">Reflexión del Día</h3>
            <p className="text-slate-700 leading-relaxed text-lg text-center">
              {mensaje.reflexion}
            </p>
          </div>

          {/* Comments Section */}
          <div className="card">
            <div className="flex items-center gap-2 mb-6">
              <MessageCircle size={20} className="text-primary-600" />
              <h3 className="section-title mb-0">
                Comentarios ({mensaje.comentarios?.length || 0})
              </h3>
            </div>

            {/* Toggle Comments */}
            <button
              onClick={() => setExpandComments(!expandComments)}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium mb-4"
            >
              {expandComments ? 'Ocultar comentarios' : 'Ver comentarios'}
            </button>

            {/* Comments List */}
            {expandComments && (
              <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
                {mensaje.comentarios?.length > 0 ? (
                  mensaje.comentarios.map((comment) => (
                    <div key={comment.id} className="flex gap-3 bg-slate-50 rounded-lg p-4">
                      <div className="avatar-sm bg-primary-600 text-white flex items-center justify-center text-sm flex-shrink-0">
                        {`${comment.nombre?.[0] || ''}${comment.apellido?.[0] || ''}`}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 text-sm">
                          {comment.nombre} {comment.apellido}
                        </p>
                        <p className="text-slate-700 text-sm mt-1">{comment.comentario}</p>
                        <p className="text-xs text-slate-500 mt-2">
                          {new Date(comment.created_at).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 text-sm text-center py-4">
                    No hay comentarios aún. ¡Sé el primero!
                  </p>
                )}
              </div>
            )}

            {/* New Comment Form */}
            <form onSubmit={handleCommentSubmit} className="border-t border-slate-200 pt-6">
              <label className="label mb-3 block">Comparte tus pensamientos</label>
              <div className="flex gap-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Escribe tu comentario..."
                  className="input flex-1 h-20 resize-none"
                />
                <button
                  type="submit"
                  className="p-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition self-end flex-shrink-0"
                  title="Enviar comentario"
                >
                  <Send size={18} />
                </button>
              </div>
            </form>
          </div>
        </div>
    </div>
  );
}
