// ============================================================
// Tipos del dominio CRM + SMS Almacruz
// ============================================================

// ---------- CLIENTES ----------

export type TipoCliente =
  | 'Empresa privada'
  | 'Gobierno'
  | 'Persona natural'
  | 'Agencia';

// Los tipos "empresa-like" (comparten formulario)
export const TIPOS_CLIENTE_EMPRESA: TipoCliente[] = ['Empresa privada', 'Gobierno', 'Agencia'];

export type CanalOrigen =
  | 'Formulario web'
  | 'Prospección ejecutiva'
  | 'Referido'
  | 'Contact Center'
  | 'Gerencia'
  | 'Cliente recurrente'
  | 'Otro';

export interface Cliente {
  id?: string;
  // Comunes
  rut: string;
  tipo: TipoCliente;
  nombre: string;              // Razón social o nombre persona
  telefono: string;
  email: string;
  direccion: string;
  ejecutivaId: string;         // ID del usuario (ejecutiva dueña)
  canalOrigen: CanalOrigen;
  estado: 'Activo' | 'Inactivo';

  // Solo Empresa privada / Gobierno / Agencia
  giro?: string;
  sector?: string;
  contactoPrincipal?: string;
  empresaMatrizId?: string | null;

  // Timestamps
  creadoEn?: string;
  creadoPor?: string;
  modificadoEn?: string;
}

// ---------- OPORTUNIDADES ----------

export type EstadoOportunidad =
  | 'Prospecto'
  | 'Cotizado'
  | 'Negociación'
  | 'Confirmado'
  | 'Finalizado'
  | 'Perdido';

export type Hotel = 'HAC' | 'HSCP';

export type SubPropiedad = 'VSC' | 'Mixto' | null;

// Tipos de evento para clientes empresa/gobierno/agencia
export type TipoEventoEmpresa =
  | 'Reunión de ejecutivos'
  | 'Conferencia'
  | 'Congreso/Feria'
  | 'Capacitación'
  | 'Fiesta empresa';

// Tipos de evento para persona natural
export type TipoEventoPersona =
  | 'Matrimonio'
  | 'Cumpleaños'
  | 'Aniversario'
  | 'Graduación'
  | 'Feria'
  | 'Reunión'
  | 'Otro';

export type TipoEvento = TipoEventoEmpresa | TipoEventoPersona;

export const TIPOS_EVENTO_EMPRESA: TipoEventoEmpresa[] = [
  'Reunión de ejecutivos',
  'Conferencia',
  'Congreso/Feria',
  'Capacitación',
  'Fiesta empresa'
];

export const TIPOS_EVENTO_PERSONA: TipoEventoPersona[] = [
  'Matrimonio',
  'Cumpleaños',
  'Aniversario',
  'Graduación',
  'Feria',
  'Reunión',
  'Otro'
];

export type MotivoPerdida =
  | 'Precio'
  | 'Fecha no disponible'
  | 'Competencia'
  | 'Cancelación del cliente'
  | 'Sin respuesta'
  | 'Ubicación'
  | 'Capacidad'
  | 'Servicios no ofrecidos'
  | 'Otro';

// Probabilidad sugerida por estado
export const PROBABILIDAD_POR_ESTADO: Record<EstadoOportunidad, number> = {
  'Prospecto': 10,
  'Cotizado': 30,
  'Negociación': 60,
  'Confirmado': 95,
  'Finalizado': 100,
  'Perdido': 0
};

export interface ItemOportunidad {
  id: string;
  itemCatalogoId: string;
  nombre: string;
  cantidad: number;
  precioOriginal: number;
  precioAplicado: number;
  motivoAjuste?: string;
  subtotalNeto: number;
}

// Asignación planeada de salón dentro de una oportunidad
// (la versión que efectivamente bloquea está en `asignaciones_salones`)
export interface AsignacionPlaneada {
  id: string;            // ID local dentro de la oportunidad
  salonId: string;
  salonNombre?: string;
  hotel: Hotel;
  fecha: string;         // YYYY-MM-DD
  bloques: BloqueHorario[];
}

export interface Oportunidad {
  id?: string;

  // Vínculos
  clienteId: string;
  clienteNombre?: string;
  clienteTipo?: TipoCliente;         // denormalizado para filtros rápidos
  ejecutivaId: string;
  ejecutivaNombre?: string;

  // Agencia (solo aplica si clienteTipo es Empresa privada o Gobierno)
  provieneDeAgencia?: boolean;
  agenciaId?: string;
  agenciaNombre?: string;

  // Datos del evento
  nombreEvento: string;
  hotel: Hotel;
  subPropiedad?: SubPropiedad;
  tipoEvento: TipoEvento;
  fechaInicio: string;
  fechaFin: string;
  cantidadAsistentes: number;
  cantidadHabitaciones?: number;

  // [LEGACY] Selector simple anterior — se mantiene por compatibilidad pero no se usa con SMS
  salonId?: string;
  salonNombre?: string;

  // SMS — Asignaciones de salones (cada una con fecha + bloques horarios)
  // Estas son las "asignaciones planeadas" que se guardan dentro de la oportunidad.
  // Las asignaciones que efectivamente bloquean salones viven en la colección
  // `asignaciones_salones` y se sincronizan al guardar la oportunidad.
  asignacionesSalones?: AsignacionPlaneada[];

  // Pipeline
  estado: EstadoOportunidad;
  probabilidad: number;
  montoValorizado: number;

  items: ItemOportunidad[];

  motivoPerdida?: MotivoPerdida;
  competidor?: string;
  notaPerdida?: string;

  oportunidadOrigenId?: string | null;

  creadoEn?: string;
  modificadoEn?: string;
}

// ---------- SALONES ----------

export type TipoMontaje =
  | 'Auditorio'
  | 'Escuela'
  | 'Mesas Redondas'
  | 'Directorio'
  | 'En U';

export interface CapacidadMontaje {
  montaje: TipoMontaje;
  capacidad: number;
}

export interface Salon {
  id?: string;
  nombre: string;
  hotel: Hotel;
  subPropiedad?: SubPropiedad;
  ubicacion: string;
  m2?: number;
  capacidades: CapacidadMontaje[];
  precioMediaJornada?: number;
  precioJornadaCompleta?: number;
  precioRack?: number;
  esCombinable?: boolean;
  partesCombinadas?: string[];
  estado: 'Activo' | 'Inactivo';
  notas?: string;
}

// ---------- CATÁLOGO DE ITEMS ----------

export type AreaItem =
  | 'Salones'
  | 'Banquetería'
  | 'Equipos AV'
  | 'Gastronomía Loló'
  | 'Espacios'
  | 'Experiencias';

export const AREAS_ITEM: AreaItem[] = [
  'Salones', 'Banquetería', 'Equipos AV',
  'Gastronomía Loló', 'Espacios', 'Experiencias'
];

export type TipoItemCatalogo = 'propio' | 'servicio_externo';

export interface ItemCatalogo {
  id?: string;
  itemId?: string;
  hotel: Hotel;
  subPropiedad?: SubPropiedad;
  area: AreaItem;
  categoria: string;
  subcategoria?: string;
  nombre: string;
  tipoItem: TipoItemCatalogo;
  proveedor?: string;
  costo?: number;
  precioVentaNeto?: number;
  precioMediaJornada?: number;
  precioJornadaCompleta?: number;
  precioRack?: number;
  m2?: number;
  capacidadMaxima?: number;
  estado: 'Activo' | 'Inactivo';
  notas?: string;
}

// ---------- EJECUTIVAS (Usuarios) ----------

export type RolUsuario =
  | 'Admin'
  | 'Coordinadora'
  | 'Ejecutiva'
  | 'Tour & Travel'
  | 'Operaciones'
  | 'Gerencia';

export interface Usuario {
  id?: string;
  email: string;
  nombreCompleto: string;
  rol: RolUsuario;
  hotelPrimario?: Hotel | 'Ambos';
  estado: 'Activo' | 'Inactivo';
}

// ============================================================
// SMS — Space Management System
// ============================================================

// ---------- BLOQUES HORARIOS ----------

export type BloqueHorario = 'Mañana' | 'Tarde' | 'Noche';

export const BLOQUES_HORARIOS: BloqueHorario[] = ['Mañana', 'Tarde', 'Noche'];

export const BLOQUE_HORAS: Record<BloqueHorario, { inicio: string; fin: string }> = {
  'Mañana': { inicio: '08:00', fin: '13:00' },
  'Tarde':  { inicio: '14:00', fin: '19:00' },
  'Noche':  { inicio: '19:00', fin: '02:00' }
};

// ---------- TIPO DE BLOQUEO ----------

// El tipo se calcula a partir del estado de la oportunidad:
//   Prospecto              → 'Sin bloqueo' (no se persiste como asignación que bloquea)
//   Cotizado / Negociación → 'Tentativo'
//   Confirmado             → 'Firme'
//   Finalizado             → 'Histórico' (no bloquea fechas futuras)
//   Perdido                → la asignación se elimina o marca como liberada

export type TipoBloqueo = 'Tentativo' | 'Firme' | 'Histórico';

// ---------- ASIGNACIÓN DE SALÓN ----------

export interface AsignacionSalon {
  id?: string;
  // Vínculos principales
  oportunidadId: string;
  oportunidadNombre?: string;     // denormalizado para listas/calendario
  clienteId?: string;
  clienteNombre?: string;
  ejecutivaId?: string;
  ejecutivaNombre?: string;
  estadoOportunidad?: EstadoOportunidad;

  // Salón asignado
  salonId: string;
  salonNombre?: string;
  hotel: Hotel;

  // Fecha y bloques
  fecha: string;                  // YYYY-MM-DD
  bloques: BloqueHorario[];       // 1+ bloques

  // Tipo de bloqueo (calculado pero persistido para queries rápidas)
  tipoBloqueo: TipoBloqueo;

  // Si esta asignación fue creada por bloqueo sincronizado de un combinable
  // origenSalonCombinadoId apunta al salón combinado padre (si aplica)
  origenSalonCombinadoId?: string;

  // Timestamps
  creadoEn?: string;
  modificadoEn?: string;
}

// Helper para obtener el tipo de bloqueo según el estado de la oportunidad
export function tipoBloqueoSegunEstado(estado: EstadoOportunidad): TipoBloqueo | null {
  switch (estado) {
    case 'Prospecto':   return null; // no bloquea
    case 'Cotizado':    return 'Tentativo';
    case 'Negociación': return 'Tentativo';
    case 'Confirmado':  return 'Firme';
    case 'Finalizado':  return 'Histórico';
    case 'Perdido':     return null; // se libera
    default:            return null;
  }
}

// ---------- CONFLICTO ----------

// Cuando una oportunidad pasa a Confirmado y existe un Tentativo de OTRA oportunidad
// sobre el mismo salón+fecha+bloque, registramos un conflicto para que la ejecutiva
// afectada decida qué hacer con su tentativo.

export interface Conflicto {
  id?: string;
  // El conflicto pertenece a la oportunidad TENTATIVA que se ve afectada
  oportunidadAfectadaId: string;
  oportunidadAfectadaNombre?: string;
  ejecutivaAfectadaId?: string;
  ejecutivaAfectadaNombre?: string;

  // La oportunidad que generó el conflicto (la que se confirmó)
  oportunidadConfirmadaId: string;
  oportunidadConfirmadaNombre?: string;

  // Detalle del conflicto
  salonId: string;
  salonNombre?: string;
  fecha: string;
  bloques: BloqueHorario[];

  // Estado del conflicto
  estado: 'Pendiente' | 'Resuelto' | 'Ignorado';
  resolucion?: string;

  // Timestamps
  creadoEn?: string;
  resueltoEn?: string;
}
