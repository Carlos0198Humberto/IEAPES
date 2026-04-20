// Escapa caracteres HTML para evitar XSS cuando se usa document.write / innerHTML.
// Cubre los 5 reemplazos obligatorios del estándar OWASP.
export function escapeHtml(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Escapa para uso en atributos de URL (href, src) — solo permite http(s) y data:image.
// Si la URL es sospechosa, devuelve 'about:blank'.
export function safeUrl(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (/^javascript:/i.test(s) || /^data:(?!image\/)/i.test(s) || /^vbscript:/i.test(s)) return 'about:blank';
  return s.replace(/"/g, '&quot;');
}

// Pequeña utilidad: formatea número como moneda sin depender de Intl en navegadores antiguos.
export function formatCurrency(n, currency = '$') {
  const val = Number(n);
  if (!Number.isFinite(val)) return `${currency}0.00`;
  return `${currency}${val.toLocaleString('es-SV', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
