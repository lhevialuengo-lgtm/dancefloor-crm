// Formato moneda CLP
export function formatCLP(valor: number | undefined | null): string {
  if (valor === undefined || valor === null || isNaN(valor)) return '$0';
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0
  }).format(valor);
}

// Formato número sin moneda
export function formatNumero(valor: number | undefined | null): string {
  if (valor === undefined || valor === null || isNaN(valor)) return '0';
  return new Intl.NumberFormat('es-CL').format(valor);
}

// Formato fecha desde ISO string o Date
export function formatFecha(valor: string | Date | undefined | null): string {
  if (!valor) return '-';
  const d = typeof valor === 'string' ? new Date(valor) : valor;
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(d);
}

// Formato RUT chileno: 12.345.678-9
export function formatRut(rut: string): string {
  if (!rut) return '';
  const limpio = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (limpio.length < 2) return limpio;
  const dv = limpio.slice(-1);
  const numero = limpio.slice(0, -1);
  const conPuntos = numero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${conPuntos}-${dv}`;
}

// Validación básica de RUT (solo formato, no dígito verificador completo)
export function validarRutFormato(rut: string): boolean {
  const limpio = rut.replace(/[^0-9kK]/g, '');
  return limpio.length >= 7 && limpio.length <= 9;
}

// Días entre dos fechas (formato YYYY-MM-DD)
export function diasEntre(desde: string, hasta: string): number {
  const d1 = new Date(desde);
  const d2 = new Date(hasta);
  const diff = d2.getTime() - d1.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24)) + 1;
}
