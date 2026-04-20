import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, FileText, Printer, X, Eye, MessageCircle } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { escapeHtml, safeUrl } from '../utils/html';

const TIPO_LABEL = {
  comunicado:'Comunicado',
  invitacion:'Invitación',
  evento:'Evento',
  pastoral:'Pastoral',
  acta_matrimonio:'Acta de Matrimonio',
  registro_15:'Registro de 15 Años',
  deceso:'Acta de Defunción',
  otro:'Otro',
};
const TIPO_COLOR = {
  comunicado:'bg-slate-100 text-slate-800',
  invitacion:'bg-blue-100 text-blue-800',
  evento:'bg-purple-100 text-purple-800',
  pastoral:'bg-amber-100 text-amber-800',
  acta_matrimonio:'bg-rose-100 text-rose-800',
  registro_15:'bg-fuchsia-100 text-fuchsia-800',
  deceso:'bg-gray-200 text-gray-700',
  otro:'bg-green-100 text-green-800',
};

const TEMPLATES = {
  invitacion: `Estimados Hermanos y Hermanas,

Con mucho gozo y gratitud a Dios, le invitamos cordialmente a participar en:

[NOMBRE DEL EVENTO]

Fecha: [FECHA]
Hora: [HORA]
Lugar: [LUGAR]

Esperamos contar con su presencia. Sera una gran bendicion!

"Porque donde dos o tres se reunen en mi nombre, alli estoy yo en medio de ellos." — Mateo 18:20

En Cristo,`,

  evento: `Estimado/a Hermano/a:

Es un honor anunciarle que se llevara a cabo:

[NOMBRE DEL EVENTO]

Fecha: [FECHA]
Hora: [HORA]
Lugar: [LUGAR]

Le invitamos a ser parte de esta bendicion especial para nuestra congregacion.

"Todo lo puedo en Cristo que me fortalece." — Filipenses 4:13

Atentamente,`,

  comunicado: `A toda la Congregacion:

Estimados Hermanos y Hermanas,

Nos es grato comunicarles lo siguiente:

[CONTENIDO DEL COMUNICADO]

Gracias por su atencion y fidelidad a nuestra comunidad de fe.

"Andad como es digno del Senor, agradandole en todo." — Colosenses 1:10

Bendiciones en Cristo,`,

  pastoral: `Amados en Cristo:

Que la paz y la gracia de nuestro Senor Jesucristo sea con cada uno de ustedes.

[MENSAJE PASTORAL]

Que Dios les bendiga abundantemente en cada area de su vida. Son amados y valorados como parte de esta familia de fe.

"El Senor te bendiga y te guarde; el Senor haga resplandecer su rostro sobre ti." — Numeros 6:24-25

Su Pastor en Cristo,`,

  acta_matrimonio: `ACTA DE MATRIMONIO

La iglesia Evangelica Apostoles y Profetas de El Salvador hace constar que:

El hermano: [NOMBRE DEL NOVIO]
La hermana: [NOMBRE DE LA NOVIA]

Contrajeron matrimonio ante Dios y ante la congregacion el dia [FECHA DE MATRIMONIO] en las instalaciones de esta iglesia, ante la presencia de los testigos:

Testigo 1: [NOMBRE TESTIGO 1]
Testigo 2: [NOMBRE TESTIGO 2]

El enlace fue oficializado por: [NOMBRE DEL PASTOR/MINISTRO]

Rogamos a Dios que bendiga este hogar y que sea un matrimonio que glorifique Su nombre.

"El que hallo esposa hallo el bien, y alcanzo la benevolencia del Senor." — Proverbios 18:22`,

  registro_15: `REGISTRO DE QUINCEAÑERA

La iglesia Evangelica Apostoles y Profetas de El Salvador certifica la celebracion de los quince anos de:

Nombre: [NOMBRE DE LA JOVEN]
Fecha de nacimiento: [FECHA DE NACIMIENTO]
Fecha de celebracion: [FECHA DE LA CELEBRACION]

En este dia tan especial, la congregacion elevo oraciones al Senor por su vida, salud y proposito.

Padres: [NOMBRE DEL PADRE] y [NOMBRE DE LA MADRE]

Que Dios guie sus pasos y la llene de sabiduria para esta nueva etapa de su vida.

"Pon en manos del Senor todas tus obras, y tus proyectos se cumpliran." — Proverbios 16:3`,

  deceso: `CONSTANCIA DE DECESO

La iglesia Evangelica Apostoles y Profetas de El Salvador hace constar que:

El hermano/hermana: [NOMBRE DEL FALLECIDO/A]
Miembro de esta congregacion desde el ano: [AÑO]
Fallecio el dia: [FECHA DE FALLECIMIENTO]

Durante su vida fue un/a fiel miembro de esta comunidad de fe, sirviendo al Senor con dedicacion y amor.

En su memoria, la congregacion eleva oraciones de consuelo para toda la familia.

"Yo soy la resurreccion y la vida; el que cree en mi, aunque muera, vivira." — Juan 11:25`,
};

// Helper to generate WhatsApp share link
function getWhatsAppText(carta) {
  return encodeURIComponent(
    `*${carta.titulo}*\n` +
    `Fecha: ${new Date(carta.fecha_creacion).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' })}\n\n` +
    carta.contenido
  );
}

function printCarta(carta, config) {
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) { toast.error('El navegador bloqueó la ventana de impresión'); return; }
  const fecha = new Date(carta.fecha_creacion).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' });
  const tipoLabel = TIPO_LABEL[carta.tipo] || carta.tipo;
  const iglesiaNombre = config?.nombre_iglesia || 'IEAPES N1';
  const iglesiaLema = config?.lema || '';
  const iglesiaDireccion = config?.direccion || '';
  const logoUrl = safeUrl(`${window.location.origin}/logo.jpg`);

  // Para el cuerpo mantenemos los saltos de línea como <br>, pero primero
  // escapamos TODO el contenido para evitar inyección de HTML/JS.
  const contenidoHtml = escapeHtml(carta.contenido || '').replace(/\n/g, '<br>');

  // TODOS los campos provenientes de BD/config pasan por escapeHtml.
  const html = `<!DOCTYPE html><html><head>
  <meta charset="utf-8">
  <title>${escapeHtml(carta.titulo || 'Carta')}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    @page { size: letter; margin: 0; }
    body { font-family: 'Times New Roman', Georgia, serif; background:#fff; color:#1a2744; }
    .page { width:100%; min-height:100vh; display:flex; flex-direction:column; padding: 0 0 40px; }
    .header { background: #0f2347; padding: 28px 48px 22px; display:flex; align-items:center; gap:20px; }
    .logo-wrap { width:72px; height:72px; border-radius:50%; overflow:hidden; background:#1a3a6b; border:3px solid rgba(255,255,255,0.3); flex-shrink:0; }
    .logo-wrap img { width:100%; height:100%; object-fit:cover; }
    .header-text { flex:1; }
    .header-name { font-size:22px; font-weight:bold; color:#fff; letter-spacing:1px; }
    .header-sub { font-size:11px; color:rgba(255,255,255,0.7); margin-top:3px; }
    .header-lema { font-size:12px; color:#f0c040; font-style:italic; margin-top:5px; }
    .gold-stripe { height:6px; background: linear-gradient(90deg, #c9a227, #f0c040, #c9a227); }
    .body { flex:1; padding: 36px 48px; }
    .doc-meta { display:flex; justify-content:space-between; align-items:center; margin-bottom:28px; }
    .doc-tipo { display:inline-block; background:#e8edf8; color:#1a3a6b; font-size:11px; font-weight:bold; letter-spacing:2px; padding:4px 12px; border-radius:20px; text-transform:uppercase; }
    .doc-fecha { font-size:12px; color:#666; }
    h1.carta-titulo { font-size:22px; color:#0f2347; font-weight:bold; margin-bottom:20px; border-bottom:2px solid #c9a227; padding-bottom:10px; }
    .carta-body { font-size:14px; line-height:1.85; color:#1a2744; white-space:pre-wrap; }
    .footer { background:#f8f9fa; border-top: 3px solid #0f2347; padding:14px 48px; display:flex; justify-content:space-between; align-items:center; }
    .footer-left { font-size:11px; color:#555; }
    .footer-right { font-size:10px; color:#aaa; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .header { background: #0f2347 !important; }
      .gold-stripe { background: linear-gradient(90deg, #c9a227, #f0c040, #c9a227) !important; }
    }
  </style>
  </head><body>
  <div class="page">
    <div class="header">
      <div class="logo-wrap">
        <img src="${logoUrl}" alt="Logo IEAPES" />
      </div>
      <div class="header-text">
        <div class="header-name">${escapeHtml(iglesiaNombre)}</div>
        <div class="header-sub">Iglesia Evangelica Apostoles y Profetas de El Salvador</div>
        ${iglesiaLema ? `<div class="header-lema">"${escapeHtml(iglesiaLema)}"</div>` : ''}
      </div>
    </div>
    <div class="gold-stripe"></div>
    <div class="body">
      <div class="doc-meta">
        <span class="doc-tipo">${escapeHtml(tipoLabel)}</span>
        <span class="doc-fecha">${iglesiaDireccion ? escapeHtml(iglesiaDireccion) + ' · ' : ''}${escapeHtml(fecha)}</span>
      </div>
      <h1 class="carta-titulo">${escapeHtml(carta.titulo || '')}</h1>
      <div class="carta-body">${contenidoHtml}</div>
    </div>
    <div class="footer">
      <div class="footer-left">
        ${escapeHtml(iglesiaDireccion || iglesiaNombre)}<br>
        Documento oficial de comunicacion de la iglesia
      </div>
      <div class="footer-right">Generado ${escapeHtml(new Date().toLocaleDateString('es-ES'))}</div>
    </div>
  </div>
  </body></html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 600);
}

export default function Cartas() {
  const { user } = useAuth();
  const [cartas, setCartas] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    titulo: '',
    tipo: 'comunicado',
    contenido: '',
    fecha_creacion: new Date().toISOString().split('T')[0],
  });
  // WhatsApp modal
  const [waModal, setWaModal] = useState(null); // carta object
  const [waNumber, setWaNumber] = useState('');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [cartasRes, configRes] = await Promise.all([
        api.get('/cartas'),
        api.get('/config'),
      ]);
      setCartas(cartasRes.data);
      setConfig(configRes.data);
    } catch {
      toast.error('Error al cargar cartas');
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
      if (editingId) {
        await api.put(`/cartas/${editingId}`, formData);
        toast.success('Carta actualizada');
      } else {
        await api.post('/cartas', formData);
        toast.success('Carta creada');
      }
      resetForm();
      fetchAll();
    } catch {
      toast.error('Error al guardar');
    }
  };

  const handleEdit = (carta) => {
    setFormData({ titulo:carta.titulo, tipo:carta.tipo, contenido:carta.contenido, fecha_creacion:carta.fecha_creacion });
    setEditingId(carta.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Eliminar esta carta?')) {
      try {
        await api.delete(`/cartas/${id}`);
        toast.success('Carta eliminada');
        fetchAll();
      } catch {
        toast.error('Error al eliminar');
      }
    }
  };

  const sendWhatsApp = () => {
    if (!waNumber.trim()) { toast.error('Ingresa el número de WhatsApp'); return; }
    const num = waNumber.replace(/\D/g,'');
    const text = getWhatsAppText(waModal);
    window.open(`https://wa.me/${num}?text=${text}`, '_blank');
    setWaModal(null);
    setWaNumber('');
  };

  const resetForm = () => {
    setFormData({ titulo:'', tipo:'comunicado', contenido:'', fecha_creacion: new Date().toISOString().split('T')[0] });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Ordered list of template keys
  const TEMPLATE_KEYS = ['comunicado','invitacion','evento','pastoral','acta_matrimonio','registro_15','deceso'];

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Cartas y Documentos</h1>
          <p className="text-sm text-slate-500">Documentos oficiales de la iglesia</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Nueva Carta
        </button>
      </div>

      {/* WhatsApp Modal */}
      {waModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <MessageCircle size={18} className="text-green-500"/> Compartir por WhatsApp
              </h3>
              <button onClick={() => setWaModal(null)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X size={18}/>
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-4">"{waModal.titulo}"</p>
            <label className="label">Número de WhatsApp</label>
            <input
              type="tel"
              value={waNumber}
              onChange={e => setWaNumber(e.target.value)}
              placeholder="Ej: 50370000000 (con código de país)"
              className="input w-full mb-4"
              autoFocus
            />
            <p className="text-xs text-slate-400 mb-4">Incluye el código de país. Ej: 503 para El Salvador</p>
            <div className="flex gap-2">
              <button onClick={sendWhatsApp}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold transition-all">
                <MessageCircle size={16}/> Enviar
              </button>
              <button onClick={() => setWaModal(null)} className="btn-secondary flex-1">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-primary-900 px-6 py-5 flex items-center gap-4 flex-shrink-0">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white/30 flex-shrink-0">
                <img src="/logo.jpg" alt="Logo" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1">
                <p className="text-white font-bold text-lg leading-tight">{config?.nombre_iglesia || 'IEAPES N1'}</p>
                <p className="text-white/60 text-xs">Iglesia Evangélica Apóstoles y Profetas de El Salvador</p>
                {config?.lema && <p className="text-amber-300 text-xs italic mt-1">"{config.lema}"</p>}
              </div>
              <button onClick={() => setShowPreview(null)} className="text-white/60 hover:text-white ml-2 flex-shrink-0">
                <X size={20} />
              </button>
            </div>
            <div className="h-1.5 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 flex-shrink-0" />

            <div className="flex-1 overflow-y-auto px-8 py-6">
              <div className="flex items-center justify-between mb-5">
                <span className={`badge text-xs font-bold uppercase tracking-wider ${TIPO_COLOR[showPreview.tipo] || 'bg-slate-100 text-slate-700'}`}>
                  {TIPO_LABEL[showPreview.tipo] || showPreview.tipo}
                </span>
                <span className="text-xs text-slate-400">
                  {config?.direccion ? config.direccion + ' · ' : ''}
                  {new Date(showPreview.fecha_creacion).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' })}
                </span>
              </div>
              <h2 className="text-xl font-bold text-primary-900 mb-1 border-b-2 border-amber-400 pb-3">
                {showPreview.titulo}
              </h2>
              <div className="mt-5 font-serif text-slate-800 leading-relaxed text-sm whitespace-pre-wrap">
                {showPreview.contenido}
              </div>
            </div>

            <div className="bg-slate-50 border-t-2 border-primary-700 px-6 py-3 flex justify-between items-center text-xs text-slate-400 flex-shrink-0">
              <span>{config?.direccion || config?.nombre_iglesia || 'IEAPES N1'}</span>
              <span>Documento oficial</span>
            </div>

            <div className="px-6 py-4 border-t flex gap-2 bg-white flex-shrink-0">
              <button
                onClick={() => printCarta(showPreview, config)}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                <Printer size={16} /> Imprimir / PDF
              </button>
              <button
                onClick={() => { setWaModal(showPreview); setShowPreview(null); }}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold text-sm transition-all"
              >
                <MessageCircle size={15}/> WhatsApp
              </button>
              <button onClick={() => setShowPreview(null)} className="btn-secondary">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl z-10">
              <h2 className="section-title mb-0">{editingId ? 'Editar Carta' : 'Nueva Carta'}</h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={20} /></button>
            </div>

            <div className="px-6 py-5">
              {/* Templates */}
              {!editingId && (
                <div className="mb-5 pb-5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Cargar Plantilla:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {TEMPLATE_KEYS.map((key) => (
                      <button key={key} type="button"
                        onClick={() => setFormData(fd => ({...fd, tipo:key, contenido:TEMPLATES[key]}))}
                        className="px-3 py-2 rounded-xl border border-primary-200 text-primary-700 hover:bg-primary-50 text-sm font-medium transition-all flex items-center justify-center gap-1.5">
                        {TIPO_LABEL[key]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Título de la Carta</label>
                  <input type="text" required value={formData.titulo}
                    onChange={e => setFormData({...formData, titulo:e.target.value})}
                    placeholder="Ej: Convocatoria para Retiro Espiritual 2026"
                    className="input w-full" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Tipo</label>
                    <select value={formData.tipo} onChange={e => setFormData({...formData, tipo:e.target.value})} className="input w-full">
                      <option value="comunicado">Comunicado</option>
                      <option value="invitacion">Invitación</option>
                      <option value="evento">Evento</option>
                      <option value="pastoral">Pastoral</option>
                      <option value="acta_matrimonio">Acta de Matrimonio</option>
                      <option value="registro_15">Registro de 15 Años</option>
                      <option value="deceso">Acta de Defunción</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Fecha</label>
                    <input type="date" value={formData.fecha_creacion}
                      onChange={e => setFormData({...formData, fecha_creacion:e.target.value})}
                      className="input w-full" />
                  </div>
                </div>
                <div>
                  <label className="label">Contenido</label>
                  <textarea required value={formData.contenido}
                    onChange={e => setFormData({...formData, contenido:e.target.value})}
                    placeholder="Escribe el cuerpo de la carta..."
                    className="input w-full h-64 resize-none font-serif text-sm leading-relaxed" />
                </div>

                <div className="flex gap-2 pt-1">
                  <button type="submit" className="btn-primary flex-1">
                    {editingId ? 'Actualizar Carta' : 'Crear Carta'}
                  </button>
                  <button type="button" onClick={resetForm} className="btn-secondary flex-1">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Letters Grid */}
      {cartas.length === 0 ? (
        <div className="card text-center py-14">
          <FileText size={44} className="mx-auto text-slate-200 mb-3" />
          <p className="text-slate-500 font-medium">No hay cartas guardadas</p>
          <p className="text-sm text-slate-400 mt-1">Crea tu primera carta oficial</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cartas.map(carta => (
            <div key={carta.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col group">
              <div className="bg-primary-800 px-4 py-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full overflow-hidden border border-white/30 flex-shrink-0">
                  <img src="/logo.jpg" alt="Logo" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-bold truncate">{config?.nombre_iglesia || 'IEAPES N1'}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${TIPO_COLOR[carta.tipo] || 'bg-slate-100 text-slate-700'}`}>
                  {TIPO_LABEL[carta.tipo] || carta.tipo}
                </span>
              </div>
              <div className="h-1 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />

              <div className="px-4 py-4 flex-1 flex flex-col">
                <h3 className="font-bold text-slate-900 mb-2 line-clamp-2 leading-tight">{carta.titulo}</h3>
                <p className="text-xs text-slate-400 mb-3">
                  {new Date(carta.fecha_creacion).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' })}
                </p>
                <p className="text-xs text-slate-500 line-clamp-3 flex-1 font-serif leading-relaxed">
                  {carta.contenido}
                </p>
              </div>

              <div className="px-4 pb-4 flex gap-2 border-t border-slate-50 pt-3">
                <button onClick={() => setShowPreview(carta)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary-50 text-primary-700 hover:bg-primary-100 text-xs font-semibold transition-all">
                  <Eye size={14} /> Ver
                </button>
                <button onClick={() => printCarta(carta, config)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all">
                  <Printer size={14} /> Imprimir
                </button>
                <button onClick={() => { setWaModal(carta); setWaNumber(''); }}
                  className="p-2 rounded-xl bg-green-50 text-green-600 hover:bg-green-100 transition-all" title="WhatsApp">
                  <MessageCircle size={14} />
                </button>
                <button onClick={() => handleEdit(carta)}
                  className="p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all" title="Editar">
                  <Edit2 size={14} />
                </button>
                <button onClick={() => handleDelete(carta.id)}
                  className="p-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-all" title="Eliminar">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          title="Nueva carta"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
