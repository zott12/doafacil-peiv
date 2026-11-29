const dataFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const dataHoraFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const numFmt = new Intl.NumberFormat('pt-BR');

export const data = (d) => (d ? dataFmt.format(new Date(d)) : '—');
export const dataHora = (d) => (d ? dataHoraFmt.format(new Date(d)) : '—');
export const numero = (n) => numFmt.format(n ?? 0);

export function diasRestantes(dataFim) {
  if (!dataFim) return null;
  const dias = Math.ceil((new Date(dataFim) - Date.now()) / 86400000);
  if (dias < 0) return 'Encerrada';
  if (dias === 0) return 'Termina hoje';
  return dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`;
}

// valor para <input type="datetime-local"> (hora local)
export function paraInputDataHora(d) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
}
