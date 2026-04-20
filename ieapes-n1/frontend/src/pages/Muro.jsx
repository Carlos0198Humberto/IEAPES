import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, Trash2, Plus, Send, Image as ImageIcon, X, Handshake, Dumbbell, Cross } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const REACTIONS = [
  { key: 'orando',   icon: Handshake, label: 'Orando',  color: 'text-violet-600', bg: 'bg-violet-50 border-violet-200 text-violet-700', activeBg: 'bg-violet-100 border-violet-400 text-violet-800' },
  { key: 'animos',   icon: Dumbbell,  label: 'Ánimos',  color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', activeBg: 'bg-emerald-100 border-emerald-400 text-emerald-800' },
  { key: 'valiente', icon: Cross,     label: 'Valiente', color: 'text-amber-600',  bg: 'bg-amber-50 border-amber-200 text-amber-700',   activeBg: 'bg-amber-100 border-amber-400 text-amber-800' },
];

const ROL_COLOR = {
  pastor:'bg-red-100 text-red-800', copastor:'bg-orange-100 text-orange-800',
  secretario:'bg-blue-100 text-blue-800', tesorero:'bg-green-100 text-green-800',
  sindico:'bg-teal-100 text-teal-800', multimedia:'bg-purple-100 text-purple-800',
  miembro:'bg-gray-100 text-gray-700',
};

const STAFF_ROLES = ['pastor','copastor','secretario','tesorero','sindico','multimedia'];

export default function Muro() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [newPostImage, setNewPostImage] = useState('');
  const [expandedPost, setExpandedPost] = useState(null);
  const [newComment, setNewComment] = useState({});
  const [showPostForm, setShowPostForm] = useState(false);
  const imgRef = useRef();

  useEffect(() => { fetchPosts(); }, []);

  const fetchPosts = async () => {
    try {
      const res = await api.get('/muro');
      setPosts(res.data);
    } catch { toast.error('Error al cargar el muro'); }
    finally { setLoading(false); }
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!newPost.trim()) return;
    try {
      await api.post('/muro', { contenido: newPost, tipo: 'texto', imagen: newPostImage || null });
      setNewPost(''); setNewPostImage(''); setShowPostForm(false);
      toast.success('Publicado');
      fetchPosts();
    } catch { toast.error('Error al publicar'); }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('La imagen no puede superar 5 MB'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => setNewPostImage(ev.target?.result);
    reader.readAsDataURL(file);
  };

  const handleReaction = async (postId, key) => {
    try {
      await api.post(`/muro/${postId}/reaccion`, { tipo: key });
      fetchPosts();
    } catch { toast.error('Error'); }
  };

  const handleCommentSubmit = async (postId) => {
    const comentario = newComment[postId];
    if (!comentario?.trim()) return;
    try {
      await api.post(`/muro/${postId}/comentar`, { comentario });
      setNewComment({ ...newComment, [postId]: '' });
      fetchPosts();
    } catch { toast.error('Error al comentar'); }
  };

  const handleDelete = async (postId) => {
    if (!window.confirm('¿Eliminar esta publicación?')) return;
    try {
      await api.delete(`/muro/${postId}`);
      toast.success('Publicación eliminada');
      fetchPosts();
    } catch { toast.error('Error al eliminar'); }
  };

  const canDelete = (post) => user?.id === post.user_id || STAFF_ROLES.includes(user?.rol);

  const getInitials = (n, a) => `${n?.[0] || ''}${a?.[0] || ''}`.toUpperCase();

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 pb-28 space-y-5">
      <div>
        <h1 className="page-title">Muro de la Iglesia</h1>
        <p className="text-sm text-slate-500">Comparte mensajes con la comunidad</p>
      </div>

      {/* New Post Form */}
      {showPostForm && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">Nueva Publicación</h3>
            <button onClick={() => { setShowPostForm(false); setNewPost(''); setNewPostImage(''); }} className="p-1.5 hover:bg-slate-100 rounded-lg">
              <X size={16}/>
            </button>
          </div>
          <form onSubmit={handlePostSubmit}>
            <textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="¿Qué hay en tu corazón hoy?"
              className="input w-full h-24 resize-none mb-3"
              autoFocus
            />
            {newPostImage && (
              <div className="mb-3 relative inline-block">
                <img src={newPostImage} alt="preview" className="max-h-48 rounded-xl object-cover w-full" />
                <button type="button" onClick={() => setNewPostImage('')}
                  className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70 transition">
                  <X size={14}/>
                </button>
              </div>
            )}
            <div className="flex gap-2 mb-3">
              <label className="flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer text-slate-700 text-sm font-medium transition">
                <ImageIcon size={15}/>
                <span>Imagen</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" ref={imgRef}/>
              </label>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">Publicar</button>
              <button type="button" onClick={() => { setShowPostForm(false); setNewPost(''); setNewPostImage(''); }} className="btn-secondary flex-1">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Posts Feed */}
      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="card text-center py-14">
            <MessageCircle size={44} className="mx-auto text-slate-200 mb-3"/>
            <p className="text-slate-500 font-medium">No hay publicaciones aún</p>
            <p className="text-slate-400 text-sm mt-1">¡Sé el primero en compartir algo!</p>
          </div>
        ) : posts.map((post) => {
          let reacciones = {};
          try { reacciones = JSON.parse(post.reacciones || '{}'); } catch {}

          return (
            <div key={post.id} className="card">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3 flex-1">
                  {post.foto ? (
                    <img src={post.foto} alt="foto" className="w-10 h-10 rounded-xl object-cover flex-shrink-0"/>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {getInitials(post.nombre, post.apellido)}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900 text-sm">{post.nombre} {post.apellido}</p>
                      <span className={`badge text-xs ${ROL_COLOR[post.rol] || 'bg-gray-100 text-gray-700'}`}>{post.rol}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {new Date(post.created_at).toLocaleDateString('es-ES', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}
                    </p>
                  </div>
                </div>
                {canDelete(post) && (
                  <button onClick={() => handleDelete(post.id)} className="p-2 hover:bg-red-50 rounded-xl text-red-500 transition flex-shrink-0" title="Eliminar">
                    <Trash2 size={16}/>
                  </button>
                )}
              </div>

              {/* Content */}
              <p className="text-slate-800 leading-relaxed mb-3 text-sm">{post.contenido}</p>

              {/* Image */}
              {post.imagen && (
                <div className="mb-3 rounded-2xl overflow-hidden bg-slate-100">
                  <img src={post.imagen} alt="publicación" className="w-full max-h-96 object-cover"/>
                </div>
              )}

              {/* Reactions */}
              <div className="flex flex-wrap gap-2 py-3 border-t border-b border-slate-100">
                {REACTIONS.map(({ key, icon: Icon, label, bg, activeBg }) => {
                  const count = reacciones[key]?.length || 0;
                  const userReacted = Array.isArray(reacciones[key]) && reacciones[key].includes(user?.id);
                  return (
                    <button key={key} onClick={() => handleReaction(post.id, key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${userReacted ? activeBg : bg} hover:opacity-90`}>
                      <Icon size={13}/>
                      <span>{label}</span>
                      {count > 0 && <span className="ml-0.5 font-bold">{count}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Comments toggle */}
              <div className="pt-3">
                <button onClick={() => setExpandedPost(expandedPost === post.id ? null : post.id)}
                  className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-primary-600 transition font-medium">
                  <MessageCircle size={14}/>
                  <span>{post.comentarios?.length || 0} comentario{(post.comentarios?.length || 0) !== 1 ? 's' : ''}</span>
                </button>
              </div>

              {/* Comments section */}
              {expandedPost === post.id && (
                <div className="mt-3 border-t border-slate-100 pt-3 space-y-3">
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {post.comentarios?.map((c) => (
                      <div key={c.id} className="flex gap-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {getInitials(c.nombre, c.apellido)}
                        </div>
                        <div className="flex-1 bg-slate-50 rounded-xl px-3 py-2">
                          <p className="text-xs font-semibold text-slate-800">{c.nombre} {c.apellido}</p>
                          <p className="text-sm text-slate-700 mt-0.5">{c.comentario}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newComment[post.id] || ''}
                      onChange={(e) => setNewComment({ ...newComment, [post.id]: e.target.value })}
                      placeholder="Escribe un comentario..."
                      className="input flex-1 text-sm py-2"
                      onKeyDown={(e) => { if (e.key === 'Enter') handleCommentSubmit(post.id); }}
                    />
                    <button onClick={() => handleCommentSubmit(post.id)}
                      className="p-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition">
                      <Send size={15}/>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* FAB */}
      {!showPostForm && (
        <button onClick={() => setShowPostForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}>
          <Plus size={22}/>
        </button>
      )}
    </div>
  );
}
