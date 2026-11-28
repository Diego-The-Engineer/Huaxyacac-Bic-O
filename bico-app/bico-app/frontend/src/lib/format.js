export const money = (n) =>
  n == null ? '—' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

export const fechaCorta = (iso) => {
  if (!iso) return '—';
  const fecha = iso.includes('T') ? new Date(iso) : new Date(`${iso}T00:00:00`);
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).format(fecha);
};

export const fechaHoraCorta = (iso) => {
  if (!iso) return '—';
  const fecha = new Date(aFechaHoraApi(iso));
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(fecha);
};

export const aFechaHoraApi = (valorInput) =>
  valorInput && valorInput.length === 16 ? `${valorInput}:00` : valorInput;

export function fechaHoraInputLocal(horasAdelante = 1) {
  const d = new Date(Date.now() + horasAdelante * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const DIA_1_ES_LUNES = true;
const DIAS_ISO = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DIAS_DOM = ['', 'Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const nombreDia = (n) => (DIA_1_ES_LUNES ? DIAS_ISO : DIAS_DOM)[n];


export function resumirHorarios(horarios = []) {
  const grupos = [];
  [...horarios].sort((a, b) => a.dia - b.dia).forEach((h) => {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.apertura === h.apertura && ultimo.cierre === h.cierre && ultimo.fin === h.dia - 1) {
      ultimo.fin = h.dia;
    } else {
      grupos.push({ inicio: h.dia, fin: h.dia, apertura: h.apertura, cierre: h.cierre });
    }
  });
  return grupos.map((g) => ({
    etiqueta: g.inicio === g.fin ? nombreDia(g.inicio) : `${nombreDia(g.inicio)}–${nombreDia(g.fin)}`,
    horas: `${g.apertura}–${g.cierre}`,
  }));
}