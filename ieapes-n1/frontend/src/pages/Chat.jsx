import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, ChevronLeft, MessageCircle, Image as ImageIcon, Mic, X, Edit2, Trash2, Check, Star, Square, WifiOff } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ROL_COLOR = {
  pastor:'bg-red-100 text-red-700', copastor:'bg-orange-100 text-orange-700',
  secretario:'bg-blue-100 text-blue-700', tesorero:'bg-emerald-100 text-emerald-700',
  sindico:'bg-teal-100 text-teal-700', multimedia:'bg-pink-100 text-pink-700',
  miembro:'bg-slate-100 text-slate-600',
};

function UserAvatar({ u, size = 40 }) {
  const initials = `${u?.nombre?.[0]||''}${u?.apellido?.[0]||''}`.toUpperCase();
  if (u?.foto) {
    return (
      <img src={u.foto} alt="" className="rounded-xl object-cover flex-shrink-0"
        style={{ width: size, height: size }}/>
    );
  }
  return (
    <div className="rounded-xl bg-primary-100 text-primary-700 font-bold flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </div>
  );
}

// Detecta el mejor formato de audio soportado por el navegador.
// Safari no soporta audio/webm — usa audio/mp4.
function getSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find(t => MediaRecorder.isTypeSupported(t)) || '';
}

function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mimeTypeRef = useRef('');

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      mimeTypeRef.current = mimeType;
      const mr = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.start(100);
      mediaRef.current = mr;
      setRecording(true); setDuration(0);
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch { toast.error('No se pudo acceder al micrófono'); }
  }, []);

  const stop = useCallback(() => new Promise(resolve => {
    if (!mediaRef.current) { resolve(null); return; }
    const usedType = mimeTypeRef.current || 'audio/webm';
    mediaRef.current.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: usedType });
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
      mediaRef.current?.stream?.getTracks().forEach(t => t.stop());
    };
    mediaRef.current.stop();
    setRecording(false);
    clearInterval(timerRef.current);
    setDuration(0);
  }), []);

  const cancel = useCallback(() => {
    mediaRef.current?.stream?.getTracks().forEach(t => t.stop());
    if (mediaRef.current?.state !== 'inactive') mediaRef.current?.stop();
    setRecording(false);
    clearInterval(timerRef.current);
    setDuration(0);
  }, []);

  return { recording, duration, start, stop, cancel };
}

function MessageBubble({ msg, user, contact, onDelete, onEdit, editingId, editText, setEditText, setEditingId }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const isMine = msg.de_user_id === user?.id;
  const isAudio = typeof msg.imagen === 'string' && msg.imagen.startsWith('data:audio');
  const isImg = !!msg.imagen && !isAudio;
  const canManage = msg.de_user_id === user?.id || ['pastor','copastor'].includes(user?.rol);
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' });

  // Texto a mostrar: si el mensaje es solo un placeholder de media, no repetirlo
  const showText = msg.mensaje && msg.mensaje !== '📷 Imagen' && msg.mensaje !== '🎤 Nota de voz';

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} gap-2 group`}>
      {!isMine && (
        <UserAvatar u={{ nombre: contact.nombre, apellido: contact.apellido, foto: contact.foto }} size={28}/>
      )}
      <div className={`max-w-[78%] flex flex-col gap-0.5 ${isMine ? 'items-end' : 'items-start'}`}>
        {editingId === msg.id ? (
          <div className="flex gap-2 items-center">
            <input value={editText} onChange={e => setEditText(e.target.value)}
              className="input text-sm py-1.5 px-3 w-48" autoFocus
              onKeyDown={e => { if (e.key==='Enter') onEdit(msg.id); if (e.key==='Escape') setEditingId(null); }}/>
            <button onClick={() => onEdit(msg.id)} className="p-1.5 bg-primary-600 text-white rounded-lg"><Check size={12}/></button>
            <button onClick={() => setEditingId(null)} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400"><X size={12}/></button>
          </div>
        ) : (
          <div className={`rounded-2xl px-3.5 py-2.5 ${isMine ? 'bg-primary-600 text-white rounded-br-sm' : 'bg-white text-slate-900 shadow-sm rounded-bl-sm'}`}>
            {isImg && (
              <div className="mb-1">
                {!imgLoaded && !imgError && (
                  <div className="w-44 h-36 bg-slate-200 rounded-xl animate-pulse"/>
                )}
                {imgError && (
                  <div className={`flex items-center gap-1.5 text-xs py-2 px-1 ${isMine ? 'text-primary-200' : 'text-slate-400'}`}>
                    <ImageIcon size={14}/> No se pudo cargar la imagen
                  </div>
                )}
                <img
                  src={msg.imagen}
                  alt="Imagen"
                  className={`max-w-full rounded-xl max-h-56 object-cover cursor-zoom-in transition-opacity ${imgLoaded ? 'opacity-100' : 'opacity-0 absolute'}`}
                  onLoad={() => setImgLoaded(true)}
                  onError={() => setImgError(true)}
                  onClick={() => {
                    const w = window.open(); w.document.write(`<img src="${msg.imagen}" style="max-width:100%">`);
                  }}
                />
              </div>
            )}
            {isAudio && (
              <div className="my-1">
                <audio
                  controls
                  src={msg.imagen}
                  className="h-9 w-full"
                  style={{ minWidth: 200, maxWidth: 280 }}
                  preload="metadata"
                >
                  Tu navegador no soporta reproducción de audio.
                </audio>
              </div>
            )}
            {showText && (
              <p className="text-sm break-words leading-relaxed">{msg.mensaje}</p>
            )}
            {/* Si es media sin texto → mostrar icono descriptivo pequeño */}
            {!showText && !isImg && !isAudio && msg.mensaje && (
              <p className={`text-sm ${isMine ? 'text-primary-200' : 'text-slate-500'}`}>{msg.mensaje}</p>
            )}
            {msg.editado ? (
              <span className={`text-xs ${isMine ? 'text-primary-200' : 'text-slate-400'}`}> (editado)</span>
            ) : null}
          </div>
        )}
        <div className={`flex items-center gap-1 px-1 ${isMine ? 'flex-row-reverse' : ''}`}>
          <span className="text-xs text-slate-400">{fmtTime(msg.created_at)}</span>
          {canManage && editingId !== msg.id && (
            <span className={`hidden group-hover:flex gap-0.5 ${isMine ? 'flex-row-reverse' : ''}`}>
              {msg.de_user_id === user?.id && (
                <button
                  onClick={() => { setEditingId(msg.id); setEditText(msg.mensaje); }}
                  className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-blue-500 transition">
                  <Edit2 size={11}/>
                </button>
              )}
              <button onClick={() => onDelete(msg.id)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-red-500 transition">
                <Trash2 size={11}/>
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ChatMessages({ contact, user, messages, onDelete, onEdit, editingId, editText, setEditText, setEditingId }) {
  const messagesEndRef = useRef(null);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-50" style={{ WebkitOverflowScrolling: 'touch' }}>
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2 pt-16">
          <MessageCircle size={38} strokeWidth={1.5}/>
          <p className="text-sm">Comenzá la conversación</p>
        </div>
      ) : messages.map(msg => (
        <MessageBubble
          key={msg.id}
          msg={msg}
          user={user}
          contact={contact}
          onDelete={onDelete}
          onEdit={onEdit}
          editingId={editingId}
          editText={editText}
          setEditText={setEditText}
          setEditingId={setEditingId}
        />
      ))}
      <div ref={messagesEndRef}/>
    </div>
  );
}

function ChatPanel({ contact, onBack, user, isMobile, isFloating = false }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const voice = useVoiceRecorder();

  useEffect(() => {
    if (!contact?.id) return;
    fetchMsgs();
    const iv = setInterval(fetchMsgs, 3000);
    return () => clearInterval(iv);
  }, [contact?.id]);

  useEffect(() => {
    if (!contact?.id) return;
    api.get('/favoritos').then(r => setIsFavorite((r.data||[]).some(f => f.id === contact.id))).catch(()=>{});
  }, [contact?.id]);

  const fetchMsgs = async () => {
    try { const r = await api.get(`/chat/${contact.id}`); setMessages(r.data); } catch {}
  };

  const sendMsg = async (payload) => {
    try { await api.post('/chat', payload); await fetchMsgs(); } catch { toast.error('Error al enviar'); }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!newMessage.trim() || sending) return;
    setSending(true);
    await sendMsg({ para_user_id: contact.id, mensaje: newMessage });
    setNewMessage('');
    setSending(false);
  };

  const handleImg = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 5e6) { toast.error('Imagen máx 5 MB'); return; }
    const r = new FileReader();
    r.onload = ev => sendMsg({ para_user_id: contact.id, mensaje: '📷 Imagen', imagen: ev.target.result });
    r.readAsDataURL(file);
    e.target.value = '';
  };

  const handleVoice = async () => {
    if (voice.recording) {
      const audio = await voice.stop();
      if (audio) sendMsg({ para_user_id: contact.id, mensaje: '🎤 Nota de voz', imagen: audio });
    } else {
      voice.start();
    }
  };

  const handleDelete = async (id) => {
    try { await api.delete(`/chat/${id}`); fetchMsgs(); } catch { toast.error('Error'); }
  };

  const handleEdit = async (id) => {
    if (!editText.trim()) return;
    try { await api.put(`/chat/${id}`, { mensaje: editText }); setEditingId(null); fetchMsgs(); } catch { toast.error('Error'); }
  };

  const toggleFav = async () => {
    try {
      await api.post(`/favoritos/${contact.id}`);
      setIsFavorite(f => !f);
      toast.success(isFavorite ? 'Removido de favoritos' : 'Añadido a favoritos');
    } catch {}
  };

  const fmtLastSeen = (ts) => {
    if (!ts) return '';
    const d = new Date(ts), now = new Date(), diff = now - d;
    if (diff < 60000) return 'hace un momento';
    if (diff < 3600000) return `hace ${Math.floor(diff/60000)} min`;
    if (diff < 86400000) return `hoy ${d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}`;
    return d.toLocaleDateString('es-ES',{day:'numeric',month:'short'});
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className={`flex items-center gap-3 px-4 py-3 border-b border-slate-100 flex-shrink-0 ${isFloating ? 'bg-primary-600 text-white' : 'bg-white'}`}>
        {(isMobile || isFloating) && (
          <button onClick={onBack} className={`p-1.5 rounded-xl transition ${isFloating ? 'hover:bg-primary-700' : 'hover:bg-slate-100'}`}>
            <ChevronLeft size={18} className={isFloating ? 'text-white' : 'text-slate-600'}/>
          </button>
        )}
        <div className="relative flex-shrink-0">
          <UserAvatar u={contact} size={36}/>
          {contact.en_linea ? (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white"/>
          ) : null}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`font-semibold text-sm truncate ${isFloating ? 'text-white' : 'text-slate-900'}`}>
            {contact.nombre} {contact.apellido}
          </p>
          <p className={`text-xs ${isFloating ? 'text-primary-200' : 'text-slate-400'}`}>
            {contact.en_linea
              ? <span className="text-emerald-500 font-medium">En línea</span>
              : contact.ultimo_acceso
                ? `Últ. vez ${fmtLastSeen(contact.ultimo_acceso)}`
                : contact.rol
            }
          </p>
        </div>
        <button onClick={toggleFav}
          className={`p-2 rounded-xl transition ${isFavorite ? 'text-amber-400' : isFloating ? 'text-primary-300 hover:text-amber-300' : 'text-slate-300 hover:text-amber-400'}`}>
          <Star size={16} className={isFavorite ? 'fill-amber-400' : ''}/>
        </button>
        {isFloating && (
          <button onClick={onBack} className="p-1.5 hover:bg-primary-700 rounded-xl transition">
            <X size={16} className="text-white"/>
          </button>
        )}
      </div>

      {/* Messages */}
      <ChatMessages
        contact={contact} user={user} messages={messages}
        onDelete={handleDelete} onEdit={handleEdit}
        editingId={editingId} editText={editText}
        setEditText={setEditText} setEditingId={setEditingId}
      />

      {/* Input area */}
      <div className="flex-shrink-0 bg-white border-t border-slate-100 px-3 py-2.5">
        {voice.recording && (
          <div className="flex items-center gap-3 mb-2 bg-red-50 rounded-xl px-3 py-2 border border-red-100">
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"/>
            <span className="text-sm text-red-600 font-medium flex-1">
              Grabando — {Math.floor(voice.duration/60).toString().padStart(2,'0')}:{(voice.duration%60).toString().padStart(2,'0')}
            </span>
            <button onClick={voice.cancel} className="text-xs text-red-500 font-medium hover:underline">
              Cancelar
            </button>
          </div>
        )}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <label className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer transition flex-shrink-0">
            <ImageIcon size={17}/>
            <input type="file" accept="image/*" onChange={handleImg} className="hidden"/>
          </label>
          <button type="button" onClick={handleVoice}
            className={`p-2.5 rounded-xl transition flex-shrink-0 ${voice.recording ? 'bg-red-500 text-white' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-600'}`}>
            {voice.recording ? <Square size={17}/> : <Mic size={17}/>}
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            placeholder={voice.recording ? 'Grabando audio…' : 'Escribe un mensaje...'}
            disabled={voice.recording}
            className="flex-1 bg-slate-100 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-300 disabled:opacity-60"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending || voice.recording}
            className="p-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition disabled:opacity-40 flex-shrink-0">
            <Send size={16}/>
          </button>
        </form>
      </div>
    </div>
  );
}

function ContactRow({ contact: c, onSelect, isFav }) {
  const fmtLastMsg = () => {
    if (!c.ultimoMensaje?.mensaje) return null;
    const t = c.ultimoMensaje.mensaje;
    if (t === '📷 Imagen') return '📷 Imagen';
    if (t === '🎤 Nota de voz') return '🎤 Nota de voz';
    return t.length > 38 ? t.slice(0, 38) + '…' : t;
  };

  const fmtLastTime = () => {
    if (!c.ultimoMensaje?.created_at) return null;
    const d = new Date(c.ultimoMensaje.created_at);
    const diff = Date.now() - d;
    if (diff < 60000) return 'ahora';
    if (diff < 3600000) return `${Math.floor(diff/60000)}m`;
    if (diff < 86400000) return d.toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' });
    return d.toLocaleDateString('es-ES', { day:'numeric', month:'short' });
  };

  const lastMsg = fmtLastMsg();
  const lastTime = fmtLastTime();

  return (
    <button
      onClick={() => onSelect(c)}
      className="w-full flex items-center gap-3 p-3 bg-white rounded-2xl border border-slate-100 hover:border-primary-200 hover:shadow-sm transition-all text-left active:scale-[0.98]">
      <div className="relative flex-shrink-0">
        <UserAvatar u={c} size={46}/>
        {c.en_linea ? (
          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white"/>
        ) : null}
      </div>
      <div className="flex-1 min-w-0">
        {/* Fila 1: nombre + tiempo */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="font-semibold text-slate-900 text-sm truncate">{c.nombre} {c.apellido}</p>
            {isFav && <Star size={11} className="text-amber-400 fill-amber-400 flex-shrink-0"/>}
          </div>
          <span className="text-xs text-slate-400 flex-shrink-0">{lastTime}</span>
        </div>
        {/* Fila 2: último mensaje o rol + badge no leídos */}
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <div className="flex items-center gap-2 min-w-0">
            {lastMsg ? (
              <p className="text-xs text-slate-500 truncate">{lastMsg}</p>
            ) : (
              <span className={`badge text-xs ${ROL_COLOR[c.rol]||'bg-slate-100 text-slate-600'}`}>{c.rol}</span>
            )}
            {!c.en_linea && c.ultimo_acceso && !lastMsg && (
              <WifiOff size={10} className="text-slate-300 flex-shrink-0"/>
            )}
          </div>
          {c.mensajes_no_leidos > 0 && (
            <span className="bg-primary-600 text-white text-xs font-bold min-w-[20px] h-5 flex items-center justify-center px-1.5 rounded-full flex-shrink-0">
              {c.mensajes_no_leidos > 99 ? '99+' : c.mensajes_no_leidos}
            </span>
          )}
        </div>
        {/* Fila 3: rol (si hay último mensaje visible arriba) */}
        {lastMsg && (
          <span className={`badge text-xs mt-1 ${ROL_COLOR[c.rol]||'bg-slate-100 text-slate-600'}`}>{c.rol}</span>
        )}
      </div>
    </button>
  );
}

export default function Chat() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [favIds, setFavIds] = useState([]);
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [mobileContact, setMobileContact] = useState(null);
  const [floatingContact, setFloatingContact] = useState(null);

  useEffect(() => {
    fetchContacts(); fetchFavs();
    const iv = setInterval(fetchContacts, 5000);
    return () => clearInterval(iv);
  }, []);

  const fetchContacts = async () => {
    try { const r = await api.get('/chat'); setContacts(r.data); }
    catch {} finally { setLoading(false); }
  };

  const fetchFavs = async () => {
    try { const r = await api.get('/favoritos'); setFavIds((r.data||[]).map(f=>f.id)); } catch {}
  };

  const handleSelect = (c) => {
    if (window.innerWidth < 768) setMobileContact(c);
    else setFloatingContact(c);
  };

  const filtered = contacts.filter(c => {
    const name = `${c.nombre} ${c.apellido}`.toLowerCase();
    return (!search || name.includes(search.toLowerCase())) && (!showFavOnly || favIds.includes(c.id));
  });

  const favs = filtered.filter(c => favIds.includes(c.id));
  const others = filtered.filter(c => !favIds.includes(c.id));

  const totalUnread = contacts.reduce((acc, c) => acc + (c.mensajes_no_leidos || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"/>
      </div>
    );
  }

  // Mobile: chat a pantalla completa — escapa el padding de content-wrap
  if (mobileContact) {
    return (
      <div
        className="-mx-4 -mt-4 flex flex-col md:hidden overflow-hidden"
        style={{ height: 'calc(100svh - 56px - 64px)', maxHeight: 'calc(100vh - 56px - 64px)' }}
      >
        <ChatPanel
          contact={mobileContact}
          onBack={() => setMobileContact(null)}
          user={user}
          isMobile={true}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <div>
        <h1 className="page-title">
          Chat
          {totalUnread > 0 && (
            <span className="ml-2 bg-primary-600 text-white text-xs font-bold px-2 py-0.5 rounded-full align-middle">
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}
        </h1>
        <p className="text-sm text-slate-500">{contacts.length} contactos</p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar contacto..."
          className="input flex-1 text-sm py-2.5"
        />
        <button
          onClick={() => setShowFavOnly(v=>!v)}
          title="Solo favoritos"
          className={`p-2.5 rounded-xl border transition ${showFavOnly ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-white border-slate-200 text-slate-400 hover:border-amber-300'}`}>
          <Star size={17} className={showFavOnly ? 'fill-amber-400' : ''}/>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-10">
          <MessageCircle size={38} className="mx-auto text-slate-200 mb-2"/>
          <p className="text-slate-500">Sin contactos</p>
        </div>
      ) : (
        <div className="space-y-4">
          {favs.length > 0 && (
            <div>
              <p className="text-xs font-bold text-amber-600 uppercase tracking-wide mb-2 px-1">Favoritos</p>
              <div className="space-y-2">
                {favs.map(c => <ContactRow key={c.id} contact={c} onSelect={handleSelect} isFav/>)}
              </div>
            </div>
          )}
          {others.length > 0 && (
            <div>
              {favs.length > 0 && (
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 px-1">Todos</p>
              )}
              <div className="space-y-2">
                {others.map(c => <ContactRow key={c.id} contact={c} onSelect={handleSelect} isFav={false}/>)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Desktop: ventana flotante */}
      {floatingContact && (
        <div className="hidden md:block fixed bottom-8 right-8 z-50" style={{ width: 370, height: 540 }}>
          <div className="flex flex-col rounded-2xl shadow-2xl border border-slate-200 overflow-hidden h-full bg-white">
            <ChatPanel
              contact={floatingContact}
              onBack={() => setFloatingContact(null)}
              user={user}
              isMobile={false}
              isFloating={true}
            />
          </div>
        </div>
      )}
    </div>
  );
}
