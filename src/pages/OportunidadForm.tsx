import { useEffect, useState, useMemo, FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageHeader, Button, Card, FormField, LoadingState, Badge } from '../components/ui';
import {
  crearOportunidad, actualizarOportunidad, obtenerOportunidad,
  calcularMontoValorizado
} from '../lib/oportunidades';
import { listarClientes, obtenerCliente } from '../lib/clientes';
import { listarSalones } from '../lib/salones';
import { listarItems } from '../lib/items';
import { listarUsuarios } from '../lib/usuarios';
import {
  sincronizarAsignacionesOportunidad, verificarDisponibilidad
} from '../lib/asignaciones';
import { formatCLP, formatFecha } from '../lib/format';
import { colorEstado, ESTADOS_OPORTUNIDAD } from '../components/estados';
import type {
  Oportunidad, EstadoOportunidad, Hotel, TipoEvento,
  MotivoPerdida, Cliente, Salon, ItemCatalogo, Usuario, ItemOportunidad,
  TipoCliente, AsignacionPlaneada, BloqueHorario
} from '../types';
import {
  PROBABILIDAD_POR_ESTADO, TIPOS_EVENTO_EMPRESA, TIPOS_EVENTO_PERSONA,
  TIPOS_CLIENTE_EMPRESA, BLOQUES_HORARIOS, BLOQUE_HORAS
} from '../types';
import { ArrowLeft, Save, Plus, Trash2, AlertTriangle, Calendar } from 'lucide-react';

const MOTIVOS_PERDIDA: MotivoPerdida[] = [
  'Precio', 'Fecha no disponible', 'Competencia', 'Cancelación del cliente',
  'Sin respuesta', 'Ubicación', 'Capacidad', 'Servicios no ofrecidos', 'Otro'
];

// "Proviene de agencia" solo aplica a clientes empresa privada o gobierno
const TIPOS_CON_AGENCIA: TipoCliente[] = ['Empresa privada', 'Gobierno'];

interface FormState {
  clienteId: string;
  ejecutivaId: string;
  provieneDeAgencia: boolean;
  agenciaId: string;
  nombreEvento: string;
  hotel: Hotel;
  subPropiedadVSC: boolean;
  tipoEvento: string; // Es condicional por tipo de cliente
  fechaInicio: string;
  fechaFin: string;
  cantidadAsistentes: number;
  cantidadHabitaciones: number;
  asignacionesSalones: AsignacionPlaneada[];
  estado: EstadoOportunidad;
  probabilidad: number;
  items: ItemOportunidad[];
  motivoPerdida?: MotivoPerdida;
  competidor?: string;
  notaPerdida?: string;
}

function estadoInicial(): FormState {
  const hoy = new Date().toISOString().split('T')[0];
  return {
    clienteId: '',
    ejecutivaId: '',
    provieneDeAgencia: false,
    agenciaId: '',
    nombreEvento: '',
    hotel: 'HAC',
    subPropiedadVSC: false,
    tipoEvento: TIPOS_EVENTO_EMPRESA[0],
    fechaInicio: hoy,
    fechaFin: hoy,
    cantidadAsistentes: 0,
    cantidadHabitaciones: 0,
    asignacionesSalones: [],
    estado: 'Prospecto',
    probabilidad: PROBABILIDAD_POR_ESTADO['Prospecto'],
    items: []
  };
}

export default function OportunidadForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const clienteIdQuery = searchParams.get('clienteId');
  const editando = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(estadoInicial());
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [salones, setSalones] = useState<Salon[]>([]);
  const [items, setItems] = useState<ItemCatalogo[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [itemSeleccionadoId, setItemSeleccionadoId] = useState('');
  const [cantidadItem, setCantidadItem] = useState(1);

  // Cliente seleccionado (para condicionales)
  const clienteActual = useMemo(
    () => clientes.find(c => c.id === form.clienteId) || null,
    [clientes, form.clienteId]
  );

  const esClienteEmpresaLike = clienteActual
    ? TIPOS_CLIENTE_EMPRESA.includes(clienteActual.tipo)
    : false;
  const puedeTenerAgencia = clienteActual
    ? TIPOS_CON_AGENCIA.includes(clienteActual.tipo)
    : false;

  // Agencias disponibles
  const agenciasDisponibles = useMemo(
    () => clientes.filter(c => c.tipo === 'Agencia' && c.estado === 'Activo'),
    [clientes]
  );

  // Tipos de evento según tipo de cliente
  const tiposEventoDisponibles = useMemo<string[]>(() => {
    if (!clienteActual) return [...TIPOS_EVENTO_EMPRESA];
    return esClienteEmpresaLike
      ? [...TIPOS_EVENTO_EMPRESA]
      : [...TIPOS_EVENTO_PERSONA];
  }, [clienteActual, esClienteEmpresaLike]);

  useEffect(() => {
    (async () => {
      try {
        const [cls, sls, its, us] = await Promise.all([
          listarClientes(),
          listarSalones(),
          listarItems(),
          listarUsuarios()
        ]);
        setClientes(cls.filter(c => c.estado === 'Activo'));
        setSalones(sls.filter(s => s.estado === 'Activo'));
        setItems(its.filter(i => i.estado === 'Activo'));
        setUsuarios(us.filter(u => u.estado === 'Activo'));

        if (editando && id) {
          const op = await obtenerOportunidad(id);
          if (op) {
            setForm({
              clienteId: op.clienteId,
              ejecutivaId: op.ejecutivaId,
              provieneDeAgencia: op.provieneDeAgencia || false,
              agenciaId: op.agenciaId || '',
              nombreEvento: op.nombreEvento,
              hotel: op.hotel,
              subPropiedadVSC: op.subPropiedad === 'VSC' || op.subPropiedad === 'Mixto',
              tipoEvento: op.tipoEvento,
              fechaInicio: op.fechaInicio,
              fechaFin: op.fechaFin,
              cantidadAsistentes: op.cantidadAsistentes,
              cantidadHabitaciones: op.cantidadHabitaciones || 0,
              asignacionesSalones: op.asignacionesSalones || (
                // Migración legacy: si la oportunidad tenía salonId pero no asignaciones,
                // creamos una asignación por defecto en bloque Mañana de la fecha de inicio
                op.salonId && op.salonNombre
                  ? [{
                      id: `legacy-${op.salonId}`,
                      salonId: op.salonId,
                      salonNombre: op.salonNombre,
                      hotel: op.hotel,
                      fecha: op.fechaInicio,
                      bloques: ['Mañana']
                    }]
                  : []
              ),
              estado: op.estado,
              probabilidad: op.probabilidad,
              items: op.items || [],
              motivoPerdida: op.motivoPerdida,
              competidor: op.competidor,
              notaPerdida: op.notaPerdida
            });
          }
        } else if (clienteIdQuery) {
          const cliente = await obtenerCliente(clienteIdQuery);
          if (cliente) {
            setForm(f => ({
              ...f,
              clienteId: clienteIdQuery,
              ejecutivaId: cliente.ejecutivaId,
              tipoEvento: TIPOS_CLIENTE_EMPRESA.includes(cliente.tipo)
                ? TIPOS_EVENTO_EMPRESA[0]
                : TIPOS_EVENTO_PERSONA[0]
            }));
          }
        }
      } catch (err) {
        console.error(err);
        setError('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, editando, clienteIdQuery]);

  // Cuando cambia el cliente, ajustar tipo de evento, ejecutiva, y limpiar agencia si no aplica
  function cambiarCliente(clienteId: string) {
    const cliente = clientes.find(c => c.id === clienteId);
    if (!cliente) {
      setForm(f => ({ ...f, clienteId: '' }));
      return;
    }
    const esEmpLike = TIPOS_CLIENTE_EMPRESA.includes(cliente.tipo);
    const puedeAgencia = TIPOS_CON_AGENCIA.includes(cliente.tipo);
    const tiposEvento = esEmpLike ? TIPOS_EVENTO_EMPRESA : TIPOS_EVENTO_PERSONA;

    setForm(f => ({
      ...f,
      clienteId,
      ejecutivaId: cliente.ejecutivaId || f.ejecutivaId,
      // Si el nuevo cliente no permite agencia, limpiar
      provieneDeAgencia: puedeAgencia ? f.provieneDeAgencia : false,
      agenciaId: puedeAgencia ? f.agenciaId : '',
      // Ajustar tipo de evento si no corresponde al nuevo tipo
      tipoEvento: (tiposEvento as readonly string[]).includes(f.tipoEvento)
        ? f.tipoEvento
        : tiposEvento[0]
    }));
  }

  function cambiarEstado(estado: EstadoOportunidad) {
    setForm(f => ({
      ...f,
      estado,
      probabilidad: PROBABILIDAD_POR_ESTADO[estado]
    }));
  }

  const itemsDisponibles = useMemo(() => {
    return items
      .filter(i => i.hotel === form.hotel)
      .sort((a, b) => `${a.area}·${a.nombre}`.localeCompare(`${b.area}·${b.nombre}`));
  }, [items, form.hotel]);

  const salonesDisponibles = useMemo(() => {
    return salones.filter(s => s.hotel === form.hotel);
  }, [salones, form.hotel]);

  function agregarItem() {
    if (!itemSeleccionadoId || cantidadItem <= 0) return;
    const item = items.find(i => i.id === itemSeleccionadoId);
    if (!item) return;
    const precio = item.precioVentaNeto || item.precioJornadaCompleta || item.precioRack || 0;
    const nuevoItem: ItemOportunidad = {
      id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      itemCatalogoId: item.id!,
      nombre: item.nombre,
      cantidad: cantidadItem,
      precioOriginal: precio,
      precioAplicado: precio,
      subtotalNeto: cantidadItem * precio
    };
    setForm(f => ({ ...f, items: [...f.items, nuevoItem] }));
    setItemSeleccionadoId('');
    setCantidadItem(1);
  }

  function eliminarItem(itemId: string) {
    setForm(f => ({ ...f, items: f.items.filter(i => i.id !== itemId) }));
  }

  function actualizarItemCampo(itemId: string, campo: 'cantidad' | 'precioAplicado', valor: number) {
    setForm(f => ({
      ...f,
      items: f.items.map(i => {
        if (i.id !== itemId) return i;
        const actualizado = { ...i, [campo]: valor };
        actualizado.subtotalNeto = actualizado.cantidad * actualizado.precioAplicado;
        return actualizado;
      })
    }));
  }

  const montoTotal = calcularMontoValorizado(form);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.clienteId) { setError('Debes seleccionar un cliente.'); return; }
    if (!form.nombreEvento.trim()) { setError('El nombre del evento es obligatorio.'); return; }
    if (!form.ejecutivaId) { setError('Debes asignar una ejecutiva.'); return; }
    if (form.fechaFin < form.fechaInicio) {
      setError('La fecha de fin no puede ser anterior a la fecha de inicio.');
      return;
    }
    if (form.estado === 'Perdido' && !form.motivoPerdida) {
      setError('Debes indicar el motivo de pérdida.');
      return;
    }
    if (form.provieneDeAgencia && !form.agenciaId) {
      setError('Si marcas "Proviene de agencia", debes seleccionar la agencia.');
      return;
    }

    const cliente = clientes.find(c => c.id === form.clienteId);
    const ejecutiva = usuarios.find(u => u.id === form.ejecutivaId);
    const agencia = clientes.find(c => c.id === form.agenciaId);

    const payload: Omit<Oportunidad, 'id' | 'creadoEn' | 'modificadoEn'> = {
      clienteId: form.clienteId,
      clienteNombre: cliente?.nombre,
      clienteTipo: cliente?.tipo,
      ejecutivaId: form.ejecutivaId,
      ejecutivaNombre: ejecutiva?.nombreCompleto,
      provieneDeAgencia: form.provieneDeAgencia,
      ...(form.provieneDeAgencia && agencia ? {
        agenciaId: form.agenciaId,
        agenciaNombre: agencia.nombre
      } : {
        agenciaId: undefined,
        agenciaNombre: undefined
      }),
      nombreEvento: form.nombreEvento.trim(),
      hotel: form.hotel,
      subPropiedad: form.subPropiedadVSC ? 'VSC' : null,
      tipoEvento: form.tipoEvento as TipoEvento,
      fechaInicio: form.fechaInicio,
      fechaFin: form.fechaFin,
      cantidadAsistentes: form.cantidadAsistentes,
      cantidadHabitaciones: form.cantidadHabitaciones || undefined,
      asignacionesSalones: form.asignacionesSalones.length > 0 ? form.asignacionesSalones : undefined,
      // Mantener compatibilidad legacy con salonId/salonNombre apuntando a la primera asignación
      salonId: form.asignacionesSalones[0]?.salonId,
      salonNombre: form.asignacionesSalones[0]?.salonNombre,
      estado: form.estado,
      probabilidad: form.probabilidad,
      montoValorizado: montoTotal,
      items: form.items,
      motivoPerdida: form.estado === 'Perdido' ? form.motivoPerdida : undefined,
      competidor: form.estado === 'Perdido' ? form.competidor : undefined,
      notaPerdida: form.estado === 'Perdido' ? form.notaPerdida : undefined
    };

    setGuardando(true);
    try {
      let oportunidadId: string;
      if (editando && id) {
        await actualizarOportunidad(id, payload);
        oportunidadId = id;
      } else {
        oportunidadId = await crearOportunidad(payload);
      }

      // Sincronizar asignaciones de salones (SMS)
      await sincronizarAsignacionesOportunidad(
        oportunidadId,
        form.asignacionesSalones.map(a => ({
          salonId: a.salonId,
          salonNombre: a.salonNombre,
          hotel: a.hotel,
          fecha: a.fecha,
          bloques: a.bloques
        })),
        {
          oportunidadNombre: form.nombreEvento.trim(),
          clienteId: form.clienteId,
          clienteNombre: cliente?.nombre,
          ejecutivaId: form.ejecutivaId,
          ejecutivaNombre: ejecutiva?.nombreCompleto,
          estadoOportunidad: form.estado
        }
      );

      navigate(`/oportunidades/${oportunidadId}`);
    } catch (err: any) {
      console.error('Error al guardar oportunidad:', err);
      setError(err.message || 'Error al guardar la oportunidad. Revisa la consola (F12).');
    } finally {
      setGuardando(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <>
      <PageHeader
        title={editando ? 'Editar oportunidad' : 'Nueva oportunidad'}
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Volver
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="p-8 max-w-5xl space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card title="Información del evento">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Cliente" required>
              <select
                value={form.clienteId}
                onChange={e => cambiarCliente(e.target.value)}
                className="w-full"
                disabled={editando}
              >
                <option value="">-- Seleccionar cliente --</option>
                {clientes.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre} ({c.tipo})</option>
                ))}
              </select>
            </FormField>

            <FormField label="Ejecutiva responsable" required>
              <select
                value={form.ejecutivaId}
                onChange={e => setForm({ ...form, ejecutivaId: e.target.value })}
                className="w-full"
              >
                <option value="">-- Seleccionar --</option>
                {usuarios.map(u => (
                  <option key={u.id} value={u.id}>{u.nombreCompleto}</option>
                ))}
              </select>
            </FormField>

            {/* Proviene de agencia (solo si el cliente es empresa privada o gobierno) */}
            {puedeTenerAgencia && (
              <div className="md:col-span-2 bg-yellow-50 border border-yellow-200 rounded-md p-3 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-yellow-900">
                  <input
                    type="checkbox"
                    checked={form.provieneDeAgencia}
                    onChange={e => setForm({
                      ...form,
                      provieneDeAgencia: e.target.checked,
                      agenciaId: e.target.checked ? form.agenciaId : ''
                    })}
                  />
                  Proviene de agencia
                </label>
                {form.provieneDeAgencia && (
                  <FormField label="Seleccionar agencia intermediaria" required>
                    <select
                      value={form.agenciaId}
                      onChange={e => setForm({ ...form, agenciaId: e.target.value })}
                      className="w-full"
                    >
                      <option value="">-- Seleccionar agencia --</option>
                      {agenciasDisponibles.map(a => (
                        <option key={a.id} value={a.id}>{a.nombre}</option>
                      ))}
                    </select>
                    {agenciasDisponibles.length === 0 && (
                      <p className="mt-1 text-xs text-yellow-700">
                        No hay agencias activas. Créalas primero en Clientes con tipo "Agencia".
                      </p>
                    )}
                  </FormField>
                )}
              </div>
            )}

            <FormField label="Nombre del evento" required className="md:col-span-2">
              <input
                type="text"
                value={form.nombreEvento}
                onChange={e => setForm({ ...form, nombreEvento: e.target.value })}
                className="w-full"
                placeholder="Ej: Convención Anual BCI 2026"
              />
            </FormField>

            <FormField label="Hotel" required>
              <select
                value={form.hotel}
                onChange={e => setForm({ ...form, hotel: e.target.value as Hotel, asignacionesSalones: [] })}
                className="w-full"
              >
                <option value="HAC">HAC (Santiago)</option>
                <option value="HSCP">HSCP (Colchagua)</option>
              </select>
            </FormField>

            <FormField label="Tipo de evento" required>
              <select
                value={form.tipoEvento}
                onChange={e => setForm({ ...form, tipoEvento: e.target.value })}
                className="w-full"
              >
                {tiposEventoDisponibles.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </FormField>

            <FormField label="Fecha inicio" required>
              <input
                type="date"
                value={form.fechaInicio}
                onChange={e => setForm({ ...form, fechaInicio: e.target.value })}
                className="w-full"
              />
            </FormField>

            <FormField label="Fecha fin" required>
              <input
                type="date"
                value={form.fechaFin}
                onChange={e => setForm({ ...form, fechaFin: e.target.value })}
                className="w-full"
              />
            </FormField>

            <FormField label="Cantidad de asistentes">
              <input
                type="number"
                min={0}
                value={form.cantidadAsistentes}
                onChange={e => setForm({ ...form, cantidadAsistentes: +e.target.value })}
                className="w-full"
              />
            </FormField>

            <FormField label="Habitaciones/noche" hint="Principalmente para HSCP">
              <input
                type="number"
                min={0}
                value={form.cantidadHabitaciones}
                onChange={e => setForm({ ...form, cantidadHabitaciones: +e.target.value })}
                className="w-full"
              />
            </FormField>

            {form.hotel === 'HSCP' && (
              <FormField label="Viña Santa Cruz (VSC)" className="md:col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.subPropiedadVSC}
                    onChange={e => setForm({ ...form, subPropiedadVSC: e.target.checked })}
                  />
                  Marcar si el evento usa espacios VSC (Lolol)
                </label>
              </FormField>
            )}
          </div>
        </Card>

        {/* Asignaciones de salones (SMS) */}
        <AsignacionesSalonesEditor
          asignaciones={form.asignacionesSalones}
          salonesDisponibles={salonesDisponibles}
          oportunidadId={id}
          onChange={(nuevas) => setForm({ ...form, asignacionesSalones: nuevas })}
        />

        <Card title="Estado del pipeline">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Estado" required>
              <select
                value={form.estado}
                onChange={e => cambiarEstado(e.target.value as EstadoOportunidad)}
                className="w-full"
              >
                {ESTADOS_OPORTUNIDAD.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>

            <FormField label="Probabilidad (%)" hint="Sugerida por estado, editable">
              <input
                type="number"
                min={0}
                max={100}
                value={form.probabilidad}
                onChange={e => setForm({ ...form, probabilidad: +e.target.value })}
                className="w-full"
              />
            </FormField>

            <div className="flex items-end pb-1">
              <Badge variant={colorEstado(form.estado)}>{form.estado}</Badge>
            </div>
          </div>

          {form.estado === 'Perdido' && (
            <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Motivo de pérdida" required>
                <select
                  value={form.motivoPerdida || ''}
                  onChange={e => setForm({ ...form, motivoPerdida: e.target.value as MotivoPerdida })}
                  className="w-full"
                >
                  <option value="">-- Seleccionar motivo --</option>
                  {MOTIVOS_PERDIDA.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </FormField>
              {form.motivoPerdida === 'Competencia' && (
                <FormField label="Competidor específico">
                  <input
                    type="text"
                    value={form.competidor || ''}
                    onChange={e => setForm({ ...form, competidor: e.target.value })}
                    className="w-full"
                  />
                </FormField>
              )}
              <FormField label="Nota adicional" className="md:col-span-2">
                <textarea
                  value={form.notaPerdida || ''}
                  onChange={e => setForm({ ...form, notaPerdida: e.target.value })}
                  className="w-full"
                  rows={2}
                />
              </FormField>
            </div>
          )}
        </Card>

        <Card title={`Items cotizados (${form.items.length})`}>
          <div className="flex gap-2 mb-4 p-3 bg-gray-50 rounded-md">
            <select
              value={itemSeleccionadoId}
              onChange={e => setItemSeleccionadoId(e.target.value)}
              className="flex-1"
            >
              <option value="">-- Seleccionar item del catálogo --</option>
              {itemsDisponibles.map(i => (
                <option key={i.id} value={i.id}>
                  [{i.area}] {i.nombre} — {formatCLP(i.precioVentaNeto || i.precioJornadaCompleta || i.precioRack || 0)}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={cantidadItem}
              onChange={e => setCantidadItem(+e.target.value)}
              className="w-24"
              placeholder="Cant."
            />
            <Button
              type="button"
              variant="secondary"
              onClick={agregarItem}
              disabled={!itemSeleccionadoId}
            >
              <Plus className="w-4 h-4 mr-1" />
              Agregar
            </Button>
          </div>

          {form.items.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">
              Aún no hay items en esta oportunidad.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Item</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Cantidad</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Precio orig.</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Precio aplicado</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Subtotal</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {form.items.map(it => (
                    <tr key={it.id}>
                      <td className="px-3 py-2 text-gray-900">{it.nombre}</td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={1}
                          value={it.cantidad}
                          onChange={e => actualizarItemCampo(it.id, 'cantidad', +e.target.value)}
                          className="w-20 text-right"
                        />
                      </td>
                      <td className="px-3 py-2 text-right text-gray-500">
                        {formatCLP(it.precioOriginal)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          value={it.precioAplicado}
                          onChange={e => actualizarItemCampo(it.id, 'precioAplicado', +e.target.value)}
                          className="w-28 text-right"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900">
                        {formatCLP(it.subtotalNeto)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => eliminarItem(it.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-medium">
                    <td colSpan={4} className="px-3 py-2 text-right">Monto total neto:</td>
                    <td className="px-3 py-2 text-right text-gray-900">
                      {formatCLP(montoTotal)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => navigate(-1)}>Cancelar</Button>
          <Button type="submit" disabled={guardando}>
            <Save className="w-4 h-4 mr-1.5" />
            {guardando ? 'Guardando...' : (editando ? 'Guardar cambios' : 'Crear oportunidad')}
          </Button>
        </div>
      </form>
    </>
  );
}

// ============================================================
// AsignacionesSalonesEditor — componente del SMS dentro del form
// ============================================================
interface AsignacionesEditorProps {
  asignaciones: AsignacionPlaneada[];
  salonesDisponibles: Salon[];
  oportunidadId?: string; // para excluir asignaciones propias al validar
  onChange: (nuevas: AsignacionPlaneada[]) => void;
}

interface ConflictoVisible {
  asignacionId: string;
  conflictosFirmes: Array<{ oportunidadNombre?: string; salonNombre?: string }>;
  conflictosTentativos: Array<{ oportunidadNombre?: string; salonNombre?: string }>;
}

function AsignacionesSalonesEditor({
  asignaciones, salonesDisponibles, oportunidadId, onChange
}: AsignacionesEditorProps) {
  // Estado para el form de "agregar nueva asignación"
  const hoy = new Date().toISOString().split('T')[0];
  const [nuevaSalonId, setNuevaSalonId] = useState('');
  const [nuevaFecha, setNuevaFecha] = useState(hoy);
  const [nuevosBloques, setNuevosBloques] = useState<BloqueHorario[]>(['Mañana']);
  const [validando, setValidando] = useState(false);
  const [errorAgregar, setErrorAgregar] = useState<string | null>(null);
  const [conflictos, setConflictos] = useState<ConflictoVisible[]>([]);

  // Cuando cambian las asignaciones, revalidar conflictos
  useEffect(() => {
    let cancelado = false;
    (async () => {
      const nuevosConflictos: ConflictoVisible[] = [];
      for (const a of asignaciones) {
        try {
          const result = await verificarDisponibilidad(
            a.salonId, a.fecha, a.bloques, oportunidadId
          );
          if (cancelado) return;
          if (result.conflictosFirmes.length || result.conflictosTentativos.length) {
            nuevosConflictos.push({
              asignacionId: a.id,
              conflictosFirmes: result.conflictosFirmes.map(c => ({
                oportunidadNombre: c.oportunidadNombre,
                salonNombre: c.salonNombre
              })),
              conflictosTentativos: result.conflictosTentativos.map(c => ({
                oportunidadNombre: c.oportunidadNombre,
                salonNombre: c.salonNombre
              }))
            });
          }
        } catch (err) {
          console.error('Error verificando disponibilidad:', err);
        }
      }
      if (!cancelado) setConflictos(nuevosConflictos);
    })();
    return () => { cancelado = true; };
  }, [asignaciones, oportunidadId]);

  function toggleBloqueNuevo(b: BloqueHorario) {
    setNuevosBloques(prev =>
      prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]
    );
  }

  async function handleAgregar() {
    setErrorAgregar(null);
    if (!nuevaSalonId) { setErrorAgregar('Selecciona un salón.'); return; }
    if (nuevosBloques.length === 0) { setErrorAgregar('Selecciona al menos un bloque horario.'); return; }

    const salon = salonesDisponibles.find(s => s.id === nuevaSalonId);
    if (!salon) { setErrorAgregar('Salón no encontrado.'); return; }

    // Validar conflicto firme
    setValidando(true);
    try {
      const result = await verificarDisponibilidad(
        nuevaSalonId, nuevaFecha, nuevosBloques, oportunidadId
      );

      if (result.conflictosFirmes.length > 0) {
        const nombres = result.conflictosFirmes
          .map(c => c.oportunidadNombre || 'oportunidad sin nombre')
          .filter((v, i, a) => a.indexOf(v) === i)
          .join(', ');
        setErrorAgregar(
          `No puedes asignar este salón: hay bloqueo firme por la oportunidad "${nombres}". Elige otro salón, fecha o bloque.`
        );
        return;
      }

      const nueva: AsignacionPlaneada = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        salonId: nuevaSalonId,
        salonNombre: salon.nombre,
        hotel: salon.hotel,
        fecha: nuevaFecha,
        bloques: [...nuevosBloques]
      };
      onChange([...asignaciones, nueva]);

      // Reset
      setNuevaSalonId('');
      setNuevosBloques(['Mañana']);
    } catch (err: any) {
      console.error(err);
      setErrorAgregar('Error al validar disponibilidad. Revisa la consola.');
    } finally {
      setValidando(false);
    }
  }

  function handleEliminar(id: string) {
    onChange(asignaciones.filter(a => a.id !== id));
  }

  return (
    <Card title={`Asignaciones de salones (${asignaciones.length})`}>
      <p className="text-xs text-gray-500 mb-4">
        Cada asignación reserva un salón en una fecha específica con uno o más bloques horarios
        (Mañana 08-13, Tarde 14-19, Noche 19-02). Los bloqueos se aplican automáticamente
        según el estado de la oportunidad: Cotizado/Negociación = tentativo, Confirmado = firme.
      </p>

      {/* Form de agregar */}
      <div className="bg-gray-50 rounded-md p-4 space-y-3 mb-4">
        <div className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
          Agregar nueva asignación
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <FormField label="Salón">
            <select
              value={nuevaSalonId}
              onChange={e => setNuevaSalonId(e.target.value)}
              className="w-full"
            >
              <option value="">-- Seleccionar salón --</option>
              {salonesDisponibles.map(s => (
                <option key={s.id} value={s.id}>
                  {s.nombre} {s.esCombinable ? '(combinable)' : ''} {s.m2 ? `· ${s.m2} m²` : ''}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Fecha">
            <input
              type="date"
              value={nuevaFecha}
              onChange={e => setNuevaFecha(e.target.value)}
              className="w-full"
            />
          </FormField>
          <FormField label="Bloques horarios">
            <div className="flex gap-2 flex-wrap pt-1">
              {BLOQUES_HORARIOS.map(b => (
                <label key={b} className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nuevosBloques.includes(b)}
                    onChange={() => toggleBloqueNuevo(b)}
                  />
                  <span>{b}</span>
                  <span className="text-xs text-gray-400">
                    ({BLOQUE_HORAS[b].inicio}-{BLOQUE_HORAS[b].fin})
                  </span>
                </label>
              ))}
            </div>
          </FormField>
        </div>

        {errorAgregar && (
          <div className="bg-red-50 border border-red-200 rounded-md p-2 text-sm text-red-700 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errorAgregar}</span>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={handleAgregar}
            disabled={validando}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            {validando ? 'Validando...' : 'Agregar asignación'}
          </Button>
        </div>
      </div>

      {/* Lista de asignaciones */}
      {asignaciones.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">
          No has agregado salones aún. Sin asignaciones, la oportunidad no bloquea espacios.
        </p>
      ) : (
        <div className="space-y-2">
          {asignaciones.map(a => {
            const conflicto = conflictos.find(c => c.asignacionId === a.id);
            return (
              <div
                key={a.id}
                className={`border rounded-md p-3 flex items-start justify-between gap-3 ${
                  conflicto?.conflictosFirmes.length
                    ? 'border-red-300 bg-red-50'
                    : conflicto?.conflictosTentativos.length
                      ? 'border-yellow-300 bg-yellow-50'
                      : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900">{a.salonNombre}</div>
                    <div className="text-sm text-gray-600">
                      {formatFecha(a.fecha)} · {a.bloques.join(', ')}
                    </div>
                    {conflicto?.conflictosFirmes.length ? (
                      <div className="mt-1 text-xs text-red-700 flex items-start gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                        <span>
                          Conflicto firme con: {
                            conflicto.conflictosFirmes
                              .map(c => c.oportunidadNombre || 'oportunidad')
                              .join(', ')
                          }
                        </span>
                      </div>
                    ) : null}
                    {conflicto?.conflictosTentativos.length ? (
                      <div className="mt-1 text-xs text-yellow-800 flex items-start gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                        <span>
                          Conflicto tentativo con: {
                            conflicto.conflictosTentativos
                              .map(c => c.oportunidadNombre || 'oportunidad')
                              .join(', ')
                          }
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleEliminar(a.id)}
                  className="text-red-600 hover:text-red-800 flex-shrink-0"
                  title="Eliminar asignación"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
