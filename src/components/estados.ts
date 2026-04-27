import type { EstadoOportunidad } from '../types';

export function colorEstado(estado: EstadoOportunidad): 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'gray' {
  switch (estado) {
    case 'Prospecto': return 'gray';
    case 'Cotizado': return 'blue';
    case 'Negociación': return 'yellow';
    case 'Confirmado': return 'green';
    case 'Finalizado': return 'purple';
    case 'Perdido': return 'red';
  }
}

export const ESTADOS_OPORTUNIDAD: EstadoOportunidad[] = [
  'Prospecto',
  'Cotizado',
  'Negociación',
  'Confirmado',
  'Finalizado',
  'Perdido'
];
