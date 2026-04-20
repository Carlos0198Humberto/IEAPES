import React, { useState, useEffect, useRef } from 'react';
import { Plus, X, Printer, TrendingUp, TrendingDown, Trash2, FileText, DollarSign, MessageCircle, Users, Search, ChevronDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { escapeHtml, safeUrl } from '../utils/html';

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const TIPO_LABEL = { diezmo:'Diezmo', ofrenda:'Ofrenda', primicia:'Primicia', especial:'Especial', gasto:'Gasto' };
const TIPO_COLOR = {
  diezmo:'bg-green-100 text-green-800',
  ofrenda:'bg-blue-100 text-blue-800',
  primicia:'bg-purple-100 text-purple-800',
  especial:'bg-amber-100 text-amber-800',
  gasto:'bg-red-100 text-red-800',
};
const INGRESOS_TIPOS = ['diezmo','ofrenda','primicia','especial','otro_ingreso'];

const numFmt = (n) => `$${Number(n||0).toLocaleString('es-ES', { minimumFractionDigits: 2 })}`;
const recNro = (id, anio) => `REC-${anio}-${String(id).padStart(4,'0')}`;

// ===== MEMBER SELECTOR COMPONENT =====
function MemberSelector({ miembros, value, onChange }) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const selected = miembros.find(m => m.id === value);

  const filtered = miembros.filter(m => {
    const q = search.toLowerCase();
    return (
      `${m.nombre} ${m.apellido}`.toLowerCase().includes(q) ||
      (m.username || '').toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="input w-full flex items-center justify-between text-left"
      >
        {selected ? (
          <span className="flex items-center gap-2">
            {selected.foto ? (
              <img src={selected.foto} alt="" className="w-6 h-6 rounded-full object-cover"/>
            ) : (
              <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">
                {selected.nombre[0]}{selected.apellido[0]}
              </div>
            )}
            {selected.nombre} {selected.apellido}
          </span>
        ) : (
          <span className="text-slate-400">Buscar y seleccionar miembro...</span>
        )}
        <ChevronDown size={16} className="text-slate-400 flex-shrink-0"/>
      </button>

      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"/>
              <input
                autoFocus
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por nombre o usuario..."
                className="input w-full pl-8 py-1.5 text-sm"
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            <button
              type="button"
              onClick={() => { onChange(null, ''); setOpen(false); setSearch(''); }}
              className="w-full px-3 py-2 text-left text-sm text-slate-400 hover:bg-slate-50 border-b border-slate-50"
            >
              — Sin seleccionar (entrada manual)
            </button>
            {filtered.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-4">Sin resultados</p>
            ) : filtered.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.id, `${m.nombre} ${m.apellido}`);
                  setOpen(false);
                  setSearch('');
                }}
                className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-primary-50 text-left transition-colors"
              >
                {m.foto ? (
                  <img src={m.foto} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0"/>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold flex-shrink-0">
                    {m.nombre[0]}{m.apellido[0]}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-slate-800">{m.nombre} {m.apellido}</p>
                  {m.username && <p className="text-xs text-slate-400">@{m.username}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Finanzas() {
  const { user } = useAuth();
  const [finanzas, setFinanzas] = useState([]);
  const [misFinanzas, setMisFinanzas] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [miembros, setMiembros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showReceipt, setShowReceipt] = useState(null);
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(Math.max(2027, new Date().getFullYear()));
  // WhatsApp modal for receipt
  const [waModal, setWaModal] = useState(null);
  const [waNumber, setWaNumber] = useState('');
  // Donor mode: 'manual' or 'member'
  const [donorMode, setDonorMode] = useState('manual');
  const [selectedMiembro, setSelectedMiembro] = useState(null);

  const [formData, setFormData] = useState({
    tipo: 'diezmo',
    monto: '',
    nombre_donante: '',
    descripcion: '',
    fecha: new Date().toISOString().split('T')[0],
  });

  const canViewFull = ['pastor','copastor','secretario','tesorero','sindico'].includes(user?.rol);
  const canDelete = ['pastor','tesorero'].includes(user?.rol);

  useEffect(() => {
    if (canViewFull) {
      fetchData();
      fetchMiembros();
    } else {
      fetchMisDonaciones();
    }
  }, [mes, anio, canViewFull]);

  const fetchData = async () => {
    try {
      const [finanzasRes, resumenRes] = await Promise.all([
        api.get('/finanzas', { params: { mes, anio } }),
        api.get('/finanzas/resumen', { params: { anio } }),
      ]);
      setFinanzas(finanzasRes.data);
      setResumen(resumenRes.data);
    } catch {
      toast.error('Error al cargar finanzas');
    } finally {
      setLoading(false);
    }
  };

  const fetchMisDonaciones = async () => {
    try {
      const res = await api.get('/finanzas/mias');
      setMisFinanzas(res.data);
    } catch {
      // endpoint might not exist yet; silently fail
    } finally {
      setLoading(false);
    }
  };

  const fetchMiembros = async () => {
    try {
      const res = await api.get('/finanzas/miembros-lista');
      setMiembros(res.data);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.monto) { toast.error('Ingresa un monto'); return; }
    try {
      const payload = {
        ...formData,
        miembro_id: donorMode === 'member' ? selectedMiembro : null,
      };
      await api.post('/finanzas', payload);
      setFormData({ tipo:'diezmo', monto:'', nombre_donante:'', descripcion:'', fecha: new Date().toISOString().split('T')[0] });
      setDonorMode('manual');
      setSelectedMiembro(null);
      setShowForm(false);
      toast.success('Registro guardado');
      fetchData();
    } catch {
      toast.error('Error al guardar');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return;
    try {
      await api.delete(`/finanzas/${id}`);
      toast.success('Registro eliminado');
      fetchData();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const buildReceiptText = (r) => {
    const nro = recNro(r.id, new Date(r.fecha).getFullYear());
    return encodeURIComponent(
      `*RECIBO DE DONACIÓN — ${nro}*\n` +
      `Iglesia Evangélica Apóstoles y Profetas de El Salvador\n\n` +
      `Donante: ${r.nombre_donante || 'Anónimo'}\n` +
      `Tipo: ${TIPO_LABEL[r.tipo] || r.tipo}\n` +
      `Fecha: ${new Date(r.fecha).toLocaleDateString('es-ES', {day:'numeric',month:'long',year:'numeric'})}\n` +
      `Monto: ${numFmt(r.monto)}\n` +
      (r.descripcion ? `Nota: ${r.descripcion}\n` : '') +
      `\n_"Dios ama al dador alegre." — 2 Corintios 9:7_`
    );
  };

  const sendReceiptWhatsApp = () => {
    if (!waNumber.trim()) { toast.error('Ingresa el número de WhatsApp'); return; }
    const num = waNumber.replace(/\D/g,'');
    window.open(`https://wa.me/${num}?text=${buildReceiptText(waModal)}`, '_blank');
    setWaModal(null);
    setWaNumber('');
  };

  const handlePrintReceipt = () => {
    const printWin = window.open('', '_blank', 'width=600,height=700');
    if (!printWin) { toast.error('El navegador bloqueó la ventana de impresión'); return; }
    const r = showReceipt;
    const nro = recNro(r.id, new Date(r.fecha).getFullYear());
    // TODOS los campos provenientes de BD pasan por escapeHtml
    // para evitar inyección de HTML/JS en el recibo impreso.
    const logoUrl = safeUrl(`${window.location.origin}/logo.jpg`);
    const html = `
      <!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>Recibo ${escapeHtml(nro)}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: Georgia, serif; padding: 40px; color: #1a2744; }
        .logo-area { display:flex; align-items:center; gap:16px; margin-bottom:6px; }
        .logo-circle { width:70px; height:70px; border-radius:50%; overflow:hidden; background:#1a3a6b; flex-shrink:0; }
        .logo-circle img { width:100%; height:100%; object-fit:cover; }
        .church-name { font-size:22px; font-weight:bold; color:#1a2744; }
        .church-sub { font-size:12px; color:#666; margin-top:2px; }
        .divider { border:none; border-top:2px solid #1a3a6b; margin:14px 0; }
        .divider-thin { border:none; border-top:1px solid #ccc; margin:10px 0; }
        .receipt-title { text-align:center; font-size:18px; letter-spacing:3px; color:#1a3a6b; font-weight:bold; margin:12px 0 4px; }
        .receipt-nro { text-align:center; font-size:13px; color:#666; margin-bottom:14px; }
        .row { display:flex; justify-content:space-between; padding:7px 0; font-size:14px; }
        .row .label { color:#555; }
        .row .value { font-weight:bold; }
        .monto-box { background:#f0f4ff; border:2px solid #1a3a6b; border-radius:8px; padding:14px; text-align:center; margin:18px 0; }
        .monto-box .monto { font-size:28px; font-weight:bold; color:#1a3a6b; }
        .monto-box .monto-label { font-size:11px; color:#666; margin-top:2px; }
        .verse { background:#fffbec; border-left:4px solid #c9a227; padding:12px 16px; margin:16px 0; font-style:italic; font-size:13px; color:#5a4000; }
        .verse .ref { text-align:right; font-size:12px; font-weight:bold; margin-top:4px; }
        .footer { text-align:center; font-size:11px; color:#aaa; margin-top:24px; }
      </style>
      </head><body>
      <div class="logo-area">
        <div class="logo-circle"><img src="${logoUrl}" alt="Logo" /></div>
        <div>
          <div class="church-name">IEAPES N1</div>
          <div class="church-sub">Iglesia Evangélica Apóstoles y Profetas de El Salvador</div>
        </div>
      </div>
      <hr class="divider">
      <div class="receipt-title">RECIBO DE DONACIÓN</div>
      <div class="receipt-nro">N° ${escapeHtml(nro)}</div>
      <hr class="divider-thin">
      <div class="row"><span class="label">Donante:</span><span class="value">${escapeHtml(r.nombre_donante || 'Anónimo')}</span></div>
      <div class="row"><span class="label">Tipo de ofrenda:</span><span class="value">${escapeHtml(TIPO_LABEL[r.tipo] || r.tipo)}</span></div>
      <div class="row"><span class="label">Fecha:</span><span class="value">${escapeHtml(new Date(r.fecha).toLocaleDateString('es-ES', {day:'numeric',month:'long',year:'numeric'}))}</span></div>
      ${r.descripcion ? `<div class="row"><span class="label">Descripción:</span><span class="value">${escapeHtml(r.descripcion)}</span></div>` : ''}
      <div class="monto-box">
        <div class="monto">${escapeHtml(numFmt(r.monto))}</div>
        <div class="monto-label">MONTO RECIBIDO</div>
      </div>
      <div class="verse">
        "Dios ama al dador alegre." <div class="ref">— 2 Corintios 9:7</div>
      </div>
      <div class="footer">
        Este recibo es válido como comprobante oficial de donación — ${new Date().getFullYear()} IEAPES N1
      </div>
      </body></html>
    `;
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => { printWin.print(); printWin.close(); }, 500);
  };

  const handlePrintReport = () => {
    const ingresos = finanzas.filter(f => INGRESOS_TIPOS.includes(f.tipo)).reduce((s,f) => s + f.monto, 0);
    const egresos = finanzas.filter(f => !INGRESOS_TIPOS.includes(f.tipo)).reduce((s,f) => s + f.monto, 0);
    const neto = ingresos - egresos;
    const ingresosRows = finanzas.filter(f => INGRESOS_TIPOS.includes(f.tipo));
    const egresosRows = finanzas.filter(f => !INGRESOS_TIPOS.includes(f.tipo));
    const printWin = window.open('', '_blank', 'width=800,height=900');
    if (!printWin) { toast.error('El navegador bloqueó la ventana de impresión'); return; }
    // TODOS los campos provenientes de BD pasan por escapeHtml
    // para evitar inyección de HTML/JS en el informe impreso.
    const logoUrl = safeUrl(`${window.location.origin}/logo.jpg`);
    const periodo = `${MESES[mes-1]} ${anio}`;
    const html = `
      <!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>Informe Financiero ${escapeHtml(periodo)}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: Arial, sans-serif; padding: 36px; color: #1a2744; font-size:13px; }
        .logo-area { display:flex; align-items:center; gap:16px; margin-bottom:8px; }
        .logo-circle { width:65px; height:65px; border-radius:50%; overflow:hidden; background:#1a3a6b; flex-shrink:0; }
        .logo-circle img { width:100%; height:100%; object-fit:cover; }
        .church-name { font-size:20px; font-weight:bold; }
        .divider { border:none; border-top:2.5px solid #1a3a6b; margin:12px 0; }
        h1 { font-size:17px; color:#1a3a6b; margin:12px 0 2px; }
        .period { font-size:13px; color:#555; margin-bottom:14px; }
        .summary-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; margin:16px 0; }
        .summary-box { border:1px solid #ddd; border-radius:8px; padding:14px; text-align:center; }
        .summary-box .amount { font-size:20px; font-weight:bold; margin-top:4px; }
        .summary-box.green { border-color:#16a34a; background:#f0fdf4; }
        .summary-box.red { border-color:#dc2626; background:#fff5f5; }
        .summary-box.blue { border-color:#1a3a6b; background:#f0f4ff; }
        .summary-box.green .amount { color:#16a34a; }
        .summary-box.red .amount { color:#dc2626; }
        .summary-box.blue .amount { color:#1a3a6b; }
        h2 { font-size:14px; font-weight:bold; color:#1a3a6b; border-bottom:1px solid #ddd; padding-bottom:6px; margin:18px 0 8px; }
        table { width:100%; border-collapse:collapse; font-size:12px; }
        th { background:#1a3a6b; color:white; padding:7px 10px; text-align:left; }
        td { padding:6px 10px; border-bottom:1px solid #eee; }
        tr:nth-child(even) td { background:#f8fafc; }
        .total-row td { font-weight:bold; background:#e8edf8 !important; border-top:2px solid #1a3a6b; }
        .footer { text-align:center; font-size:10px; color:#aaa; margin-top:28px; border-top:1px solid #eee; padding-top:10px; }
      </style>
      </head><body>
      <div class="logo-area">
        <div class="logo-circle"><img src="${logoUrl}" alt="Logo" /></div>
        <div><div class="church-name">IEAPES N1</div></div>
      </div>
      <hr class="divider">
      <h1>INFORME FINANCIERO MENSUAL</h1>
      <div class="period">${escapeHtml(periodo)}</div>
      <div class="summary-grid">
        <div class="summary-box green"><div class="label">INGRESOS</div><div class="amount">${escapeHtml(numFmt(ingresos))}</div></div>
        <div class="summary-box red"><div class="label">EGRESOS</div><div class="amount">${escapeHtml(numFmt(egresos))}</div></div>
        <div class="summary-box blue"><div class="label">BALANCE</div><div class="amount">${escapeHtml(numFmt(neto))}</div></div>
      </div>
      ${ingresosRows.length > 0 ? `
      <h2>INGRESOS</h2>
      <table><thead><tr><th>N° Recibo</th><th>Fecha</th><th>Tipo</th><th>Donante</th><th>Monto</th></tr></thead>
      <tbody>
        ${ingresosRows.map(f => `<tr>
          <td>${escapeHtml(recNro(f.id, anio))}</td>
          <td>${escapeHtml(new Date(f.fecha).toLocaleDateString('es-ES'))}</td>
          <td>${escapeHtml(TIPO_LABEL[f.tipo]||f.tipo)}</td>
          <td>${escapeHtml(f.nombre_donante||'-')}</td>
          <td><strong>${escapeHtml(numFmt(f.monto))}</strong></td>
        </tr>`).join('')}
        <tr class="total-row"><td colspan="4">TOTAL INGRESOS</td><td>${escapeHtml(numFmt(ingresos))}</td></tr>
      </tbody></table>` : ''}
      ${egresosRows.length > 0 ? `
      <h2>EGRESOS</h2>
      <table><thead><tr><th>Fecha</th><th>Descripción</th><th>Monto</th></tr></thead>
      <tbody>
        ${egresosRows.map(f => `<tr>
          <td>${escapeHtml(new Date(f.fecha).toLocaleDateString('es-ES'))}</td>
          <td>${escapeHtml(f.descripcion||'-')}</td>
          <td><strong>${escapeHtml(numFmt(f.monto))}</strong></td>
        </tr>`).join('')}
        <tr class="total-row"><td colspan="2">TOTAL EGRESOS</td><td>${escapeHtml(numFmt(egresos))}</td></tr>
      </tbody></table>` : ''}
      <div class="footer">IEAPES N1 — ${new Date().getFullYear()}</div>
      </body></html>
    `;
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => { printWin.print(); printWin.close(); }, 500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // ===== MEMBER VIEW: only sees their own donations =====
  if (!canViewFull) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-4 pb-24 space-y-5">
        <div>
          <h1 className="page-title">Mis Donaciones</h1>
          <p className="text-sm text-slate-500">Tu historial personal de ofrendas y diezmos</p>
        </div>
        {misFinanzas.length === 0 ? (
          <div className="card text-center py-14">
            <DollarSign size={44} className="mx-auto text-slate-200 mb-3"/>
            <p className="text-slate-500">No tienes donaciones registradas aún</p>
            <p className="text-xs text-slate-400 mt-1">Tus registros aparecerán aquí cuando el tesorero los ingrese</p>
          </div>
        ) : (
          <div className="space-y-3">
            {misFinanzas.map(f => (
              <div key={f.id} className="card flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${TIPO_COLOR[f.tipo]||'bg-slate-100'}`}>
                  <DollarSign size={18}/>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800">{TIPO_LABEL[f.tipo] || f.tipo}</p>
                  <p className="text-xs text-slate-400">{new Date(f.fecha).toLocaleDateString('es-ES', {day:'numeric',month:'long',year:'numeric'})}</p>
                  {f.descripcion && <p className="text-xs text-slate-500 mt-0.5">{f.descripcion}</p>}
                </div>
                <p className="font-bold text-green-600 text-lg">{numFmt(f.monto)}</p>
              </div>
            ))}
            <div className="card bg-primary-50 border-primary-200">
              <p className="text-sm text-primary-700 font-medium">Total donado</p>
              <p className="text-2xl font-bold text-primary-800">{numFmt(misFinanzas.reduce((s,f) => s+f.monto, 0))}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===== STAFF VIEW =====
  const ingresos = finanzas.filter(f => INGRESOS_TIPOS.includes(f.tipo)).reduce((s,f) => s + f.monto, 0);
  const egresos = finanzas.filter(f => !INGRESOS_TIPOS.includes(f.tipo)).reduce((s,f) => s + f.monto, 0);
  const neto = ingresos - egresos;

  const chartData = resumen?.porMes?.map(m => ({
    mes: MESES[m.mes-1].slice(0,3),
    Ingresos: m.totalIngresos,
    Egresos: m.totalEgresos,
  })) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Finanzas</h1>
          <p className="text-sm text-slate-500">Gestión financiera de la iglesia</p>
        </div>
        <button onClick={handlePrintReport} className="btn-secondary flex items-center gap-2 text-sm">
          <Printer size={16}/> <span className="hidden sm:inline">Informe</span>
        </button>
      </div>

      {/* WhatsApp Modal for receipt */}
      {waModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <MessageCircle size={18} className="text-green-500"/> Enviar por WhatsApp
              </h3>
              <button onClick={() => setWaModal(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={18}/></button>
            </div>
            <p className="text-sm text-slate-500 mb-4">Donante: <strong>{waModal.nombre_donante || 'Anónimo'}</strong> — {numFmt(waModal.monto)}</p>
            <label className="label">Número de WhatsApp</label>
            <input
              type="tel"
              value={waNumber}
              onChange={e => setWaNumber(e.target.value)}
              placeholder="Ej: 50370000000 (con código de país)"
              className="input w-full mb-2"
              autoFocus
            />
            <p className="text-xs text-slate-400 mb-4">Código de país incluido. Ej: 503 para El Salvador</p>
            <div className="flex gap-2">
              <button onClick={sendReceiptWhatsApp}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold transition-all">
                <MessageCircle size={16}/> Enviar
              </button>
              <button onClick={() => setWaModal(null)} className="btn-secondary flex-1">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl">
            <div className="bg-primary-700 px-6 py-5 text-white">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-white/20 flex-shrink-0">
                  <img src="/logo.jpg" alt="Logo" className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="font-bold text-base leading-tight">IEAPES N1</p>
                  <p className="text-white/70 text-xs">Recibo de Donación</p>
                </div>
              </div>
              <p className="text-white/50 text-xs mt-3">N° {recNro(showReceipt.id, new Date(showReceipt.fecha).getFullYear())}</p>
            </div>
            <div className="px-6 py-5 space-y-3">
              {[
                ['Donante', showReceipt.nombre_donante || 'Anónimo'],
                ['Tipo', TIPO_LABEL[showReceipt.tipo] || showReceipt.tipo],
                ['Fecha', new Date(showReceipt.fecha).toLocaleDateString('es-ES', {day:'numeric',month:'long',year:'numeric'})],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-800">{value}</span>
                </div>
              ))}
              {showReceipt.descripcion && (
                <div className="flex justify-between items-start text-sm">
                  <span className="text-slate-500">Nota</span>
                  <span className="font-medium text-slate-700 text-right max-w-[180px]">{showReceipt.descripcion}</span>
                </div>
              )}
              <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 text-center mt-2">
                <p className="text-xs text-primary-500 mb-1">MONTO</p>
                <p className="text-3xl font-bold text-primary-700">{numFmt(showReceipt.monto)}</p>
              </div>
              <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-xl px-4 py-3">
                <p className="text-xs text-amber-700 italic">"Dios ama al dador alegre."</p>
                <p className="text-xs text-amber-500 font-bold mt-0.5">— 2 Corintios 9:7</p>
              </div>
            </div>
            <div className="px-6 pb-5 flex gap-2">
              <button onClick={handlePrintReceipt} className="btn-primary flex-1 flex items-center justify-center gap-2">
                <Printer size={16}/> Imprimir
              </button>
              <button
                onClick={() => { setWaModal(showReceipt); setShowReceipt(null); setWaNumber(''); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold text-sm transition-all"
              >
                <MessageCircle size={15}/> WhatsApp
              </button>
              <button onClick={() => setShowReceipt(null)} className="btn-secondary px-3">×</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="section-title mb-0">Nuevo Registro</h2>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={20}/></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Tipo</label>
                <select value={formData.tipo} onChange={e => setFormData({...formData, tipo:e.target.value})} className="input w-full">
                  <option value="diezmo">Diezmo</option>
                  <option value="ofrenda">Ofrenda</option>
                  <option value="primicia">Primicia</option>
                  <option value="especial">Especial</option>
                  <option value="gasto">Gasto</option>
                </select>
              </div>
              <div>
                <label className="label">Monto</label>
                <input type="number" step="0.01" required value={formData.monto}
                  onChange={e => setFormData({...formData, monto:e.target.value})}
                  placeholder="0.00" className="input w-full" />
              </div>

              {/* Donor section with tabs */}
              <div>
                <label className="label">Donante</label>
                <div className="flex rounded-xl border border-slate-200 overflow-hidden mb-3">
                  <button type="button"
                    onClick={() => setDonorMode('manual')}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${donorMode==='manual' ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    Entrada manual
                  </button>
                  <button type="button"
                    onClick={() => setDonorMode('member')}
                    className={`flex-1 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${donorMode==='member' ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    <Users size={14}/> Seleccionar miembro
                  </button>
                </div>

                {donorMode === 'manual' ? (
                  <input type="text" value={formData.nombre_donante}
                    onChange={e => setFormData({...formData, nombre_donante:e.target.value})}
                    placeholder="Nombre del donante (opcional)" className="input w-full" />
                ) : (
                  <MemberSelector
                    miembros={miembros}
                    value={selectedMiembro}
                    onChange={(id, name) => {
                      setSelectedMiembro(id);
                      setFormData(f => ({...f, nombre_donante: name}));
                    }}
                  />
                )}
              </div>

              <div>
                <label className="label">Fecha</label>
                <input type="date" value={formData.fecha}
                  onChange={e => setFormData({...formData, fecha:e.target.value})}
                  className="input w-full" />
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea value={formData.descripcion}
                  onChange={e => setFormData({...formData, descripcion:e.target.value})}
                  placeholder="Notas opcionales" className="input w-full h-20 resize-none" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary flex-1">Guardar</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Month/Year Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          <select value={mes} onChange={e => setMes(parseInt(e.target.value))} className="input">
            {MESES.map((m,i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select value={anio} onChange={e => setAnio(parseInt(e.target.value))} className="input">
            {Array.from({ length: Math.max(2027, new Date().getFullYear()) - 2027 + 10 }, (_, i) => 2027 + i).map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2 ml-auto">
          <Plus size={18}/> Nuevo Registro
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card">
          <p className="text-slate-500 text-xs mb-1">Ingresos</p>
          <p className="text-xl font-bold text-green-600">{numFmt(ingresos)}</p>
          <TrendingUp size={18} className="text-green-400 mt-1" />
        </div>
        <div className="card">
          <p className="text-slate-500 text-xs mb-1">Egresos</p>
          <p className="text-xl font-bold text-red-600">{numFmt(egresos)}</p>
          <TrendingDown size={18} className="text-red-400 mt-1" />
        </div>
        <div className="card">
          <p className="text-slate-500 text-xs mb-1">Balance</p>
          <p className={`text-xl font-bold ${neto >= 0 ? 'text-primary-700' : 'text-red-600'}`}>{numFmt(neto)}</p>
          <DollarSign size={18} className={`mt-1 ${neto >= 0 ? 'text-primary-400' : 'text-red-400'}`} />
        </div>
      </div>

      {/* Annual Chart */}
      {chartData.length > 0 && (
        <div className="card">
          <h3 className="section-title mb-4">Resumen Anual {anio}</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top:0, right:0, left:0, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" tick={{ fontSize:11 }} />
              <YAxis tick={{ fontSize:11 }} />
              <Tooltip formatter={v => numFmt(v)} />
              <Legend />
              <Bar dataKey="Ingresos" fill="#16a34a" radius={[4,4,0,0]} />
              <Bar dataKey="Egresos" fill="#dc2626" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Transactions Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title mb-0">Transacciones — {MESES[mes-1]} {anio}</h3>
          <button onClick={handlePrintReport} className="btn-secondary text-xs flex items-center gap-1 py-1.5 px-3">
            <Printer size={14}/> Imprimir
          </button>
        </div>
        {finanzas.length === 0 ? (
          <div className="text-center py-10">
            <FileText size={36} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-500 text-sm">No hay transacciones en este período</p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="th text-left px-4">N° Recibo</th>
                  <th className="th text-left px-3">Fecha</th>
                  <th className="th text-left px-3">Tipo</th>
                  <th className="th text-left px-3 hidden md:table-cell">Donante</th>
                  <th className="th text-right px-3">Monto</th>
                  <th className="th text-center px-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {finanzas.map(f => {
                  const esIngreso = INGRESOS_TIPOS.includes(f.tipo);
                  return (
                    <tr key={f.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="td px-4 text-xs font-mono text-slate-500">
                        {esIngreso ? recNro(f.id, anio) : '—'}
                      </td>
                      <td className="td px-3 text-slate-600 whitespace-nowrap">
                        {new Date(f.fecha).toLocaleDateString('es-ES')}
                      </td>
                      <td className="td px-3">
                        <span className={`badge text-xs ${TIPO_COLOR[f.tipo] || 'bg-slate-100 text-slate-700'}`}>
                          {TIPO_LABEL[f.tipo] || f.tipo}
                        </span>
                      </td>
                      <td className="td px-3 text-slate-600 hidden md:table-cell">{f.nombre_donante || '—'}</td>
                      <td className="td px-3 text-right font-bold">
                        <span className={esIngreso ? 'text-green-600' : 'text-red-600'}>
                          {esIngreso ? '+' : '-'}{numFmt(f.monto)}
                        </span>
                      </td>
                      <td className="td px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {esIngreso && (
                            <button onClick={() => setShowReceipt(f)}
                              className="text-primary-600 hover:text-primary-700 text-xs font-semibold hover:underline">
                              Recibo
                            </button>
                          )}
                          {esIngreso && (
                            <button
                              onClick={() => { setWaModal(f); setWaNumber(''); }}
                              className="p-1 text-green-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition"
                              title="WhatsApp"
                            >
                              <MessageCircle size={14}/>
                            </button>
                          )}
                          {canDelete && (
                            <button onClick={() => handleDelete(f.id)}
                              className="text-red-400 hover:text-red-600 transition-colors p-1 rounded hover:bg-red-50" title="Eliminar">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Floating Add Button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed right-5 bg-primary-600 text-white rounded-full p-4 shadow-xl hover:bg-primary-700 transition-all transform hover:scale-110 active:scale-95 z-30"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          title="Nuevo registro"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
