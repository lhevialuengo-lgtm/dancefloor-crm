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

  salonId?: string;
  salonNombre?: string;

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
