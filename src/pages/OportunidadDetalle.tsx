import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { PageHeader, Button, Card, Badge, LoadingState, LinkButton } from '../components/ui';
import { obtenerOportunidad, eliminarOportunidad, actualizarOportunidad, crearOportunidad } from '../lib/oportunidades';
import { obtenerCliente } from '../lib/clientes';
import {
  sincronizarAsignacionesOportunidad, eliminarAsignacionesOportunidad
} from '../lib/asignaciones';
import { formatCLP, formatFecha, diasEntre } from '../lib/format';
import { colorEstado, ESTADOS_OPORTUNIDAD } from '../components/estados';
import type { Oportunidad, Cliente, EstadoOportunidad } from '../types';
import { PROBABILIDAD_POR_ESTADO } from '../types';
import { ArrowLeft, Edit2, Trash2, Copy } from 'lucide-react';

export default function OportunidadDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [op, setOp] = useState<Oportunidad | null>(null);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const o = await obtenerOportunidad(id);
        setOp(o);
        if (o) {
          const c = await obtenerCliente(o.clienteId);
          setCliente(c);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleEliminar() {
    if (!id || !op) return;
    if (!confirm(`¿Eliminar la oportunidad "${op.nombreEvento}"? Esto también liberará los salones asignados.`)) return;
    try {
      // Primero liberar bloqueos de salones, después eliminar la oportunidad
      await eliminarAsignacionesOportunidad(id);
      await eliminarOportunidad(id);
      navigate('/oportunidades');
    } catch (err) {
      console.error(err);
      alert('Error al eliminar');
    }
  }

  async function cambiarEstadoRapido(nuevoEstado: EstadoOportunidad) {
    if (!id || !op) return;
    if (!confirm(`Cambiar el estado a "${nuevoEstado}"?`)) return;
    try {
      await actualizarOportunidad(id, {
        estado: nuevoEstado,
        probabilidad: PROBABILIDAD_POR_ESTADO[nuevoEstado]
      });

      // Resincronizar asignaciones: el tipoBloqueo cambia con el estado
      // Si pasa a Confirmado, se detectan conflictos con tentativos
      if (op.asignacionesSalones && op.asignacionesSalones.length > 0) {
        await sincronizarAsignacionesOportunidad(
          id,
          op.asignacionesSalones.map(a => ({
            salonId: a.salonId,
            salonNombre: a.salonNombre,
            hotel: a.hotel,
            fecha: a.fecha,
            bloques: a.bloques
          })),
          {
            oportunidadNombre: op.nombreEvento,
            clienteId: op.clienteId,
            clienteNombre: op.clienteNombre,
            ejecutivaId: op.ejecutivaId,
            ejecutivaNombre: op.ejecutivaNombre,
            estadoOportunidad: nuevoEstado
          }
        );
      }

      setOp(o => o ? { ...o, estado: nuevoEstado, probabilidad: PROBABILIDAD_POR_ESTADO[nuevoEstado] } : o);
    } catch (err) {
      console.error(err);
      alert('Error al cambiar estado');
    }
  }

  async function reactivarOportunidad() {
    if (!op) return;
    const nuevaOp: Partial<Oportunidad> = {
      clienteId: op.clienteId,
      clienteNombre: op.clienteNombre,
      ejecutivaId: op.ejecutivaId,
      ejecutivaNombre: op.ejecutivaNombre,
      nombreEvento: `${op.nombreEvento} (reactivada)`,
      hotel: op.hotel,
      tipoEvento: op.tipoEvento,
      fechaInicio: op.fechaInicio,
      fechaFin: op.fechaFin,
      cantidadAsistentes: op.cantidadAsistentes,
      cantidadHabitaciones: op.cantidadHabitaciones,
      estado: 'Prospecto',
      probabilidad: PROBABILIDAD_POR_ESTADO['Prospecto'],
      montoValorizado: 0,
      items: [],
      oportunidadOrigenId: op.id
    };
    // Ir al formulario con datos precargados vía navegación simple
    // (en Fase 1 MVP lo resolvemos creando la oportunidad directa)
    try {
      const nuevoId = await crearOportunidad(nuevaOp as any);
      navigate(`/oportunidades/${nuevoId}/editar`);
    } catch (err) {
      console.error(err);
      alert('Error al reactivar');
    }
  }

  if (loading) return <LoadingState />;
  if (!op) {
    return (
      <div className="p-8">
        <p className="text-gray-600 mb-3">Oportunidad no encontrada.</p>
        <LinkButton to="/oportunidades" variant="secondary">Volver al listado</LinkButton>
      </div>
    );
  }

  const dias = diasEntre(op.fechaInicio, op.fechaFin);
  const forecast = op.montoValorizado * (op.probabilidad / 100);

  return (
    <>
      <PageHeader
        title={op.nombreEvento}
        description={`${op.hotel} · ${formatFecha(op.fechaInicio)}${op.fechaInicio !== op.fechaFin ? ` — ${formatFecha(op.fechaFin)}` : ''} · ${op.cantidadAsistentes} pax${op.subPropiedad === 'VSC' ? ' · Viña Santa Cruz' : ''}`}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate('/oportunidades')}>
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Volver
            </Button>
            <LinkButton to={`/oportunidades/${id}/editar`} variant="secondary">
              <Edit2 className="w-4 h-4 mr-1.5" />
              Editar
            </LinkButton>
            {op.estado === 'Perdido' && (
              <Button variant="secondary" onClick={reactivarOportunidad}>
                <Copy className="w-4 h-4 mr-1.5" />
                Reactivar
              </Button>
            )}
            <Button variant="danger" onClick={handleEliminar}>
              <Trash2 className="w-4 h-4 mr-1.5" />
              Eliminar
            </Button>
          </div>
        }
      />

      <div className="p-8 space-y-6 max-w-6xl">
        {/* Barra de estado */}
        <Card>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Badge variant={colorEstado(op.estado)}>{op.estado}</Badge>
              <span className="text-sm text-gray-600">
                Probabilidad <strong>{op.probabilidad}%</strong>
              </span>
            </div>
            <div className="flex gap-1 flex-wrap">
              {ESTADOS_OPORTUNIDAD.filter(s => s !== op.estado).map(est => (
                <button
                  key={est}
                  onClick={() => cambiarEstadoRapido(est)}
                  className="text-xs px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 text-gray-700"
                >
                  → {est}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Info del evento */}
          <Card title="Información del evento" className="lg:col-span-2">
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Cliente</dt>
                <dd className="mt-1">
                  {cliente ? (
                    <Link to={`/clientes/${cliente.id}`} className="text-brand-700 hover:underline font-medium">
                      {cliente.nombre}
                    </Link>
                  ) : op.clienteNombre || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Ejecutiva</dt>
                <dd className="mt-1 text-gray-900 font-medium">{op.ejecutivaNombre || '-'}</dd>
              </div>
              {op.provieneDeAgencia && op.agenciaId && (
                <div className="md:col-span-2 bg-yellow-50 border border-yellow-200 rounded-md p-3">
                  <dt className="text-xs text-yellow-800 uppercase font-semibold tracking-wider">Proviene de agencia</dt>
                  <dd className="mt-1 text-gray-900 font-medium">
                    <Link to={`/clientes/${op.agenciaId}`} className="text-yellow-900 hover:underline">
                      {op.agenciaNombre}
                    </Link>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-gray-500">Tipo de evento</dt>
                <dd className="mt-1 text-gray-900">{op.tipoEvento}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Duración</dt>
                <dd className="mt-1 text-gray-900">{dias} día{dias !== 1 ? 's' : ''}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Asistentes</dt>
                <dd className="mt-1 text-gray-900">{op.cantidadAsistentes}</dd>
              </div>
              {op.cantidadHabitaciones ? (
                <div>
                  <dt className="text-gray-500">Habitaciones/noche</dt>
                  <dd className="mt-1 text-gray-900">{op.cantidadHabitaciones}</dd>
                </div>
              ) : null}
              <div className="md:col-span-2">
                <dt className="text-gray-500">
                  Salones asignados ({op.asignacionesSalones?.length || 0})
                </dt>
                <dd className="mt-1">
                  {op.asignacionesSalones && op.asignacionesSalones.length > 0 ? (
                    <ul className="space-y-1">
                      {op.asignacionesSalones.map(a => (
                        <li key={a.id} className="text-sm text-gray-900">
                          <span className="font-medium">{a.salonNombre}</span>
                          <span className="text-gray-500"> · {formatFecha(a.fecha)} · {a.bloques.join(', ')}</span>
                        </li>
                      ))}
                    </ul>
                  ) : op.salonNombre ? (
                    <span className="text-gray-900">{op.salonNombre} <span className="text-xs text-gray-400">(legacy)</span></span>
                  ) : (
                    <span className="text-gray-500">— Sin salones asignados —</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          {/* Resumen financiero */}
          <Card title="Monto y forecast">
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-gray-500">Monto valorizado</div>
                <div className="text-2xl font-semibold text-gray-900">{formatCLP(op.montoValorizado)}</div>
              </div>
              <div>
                <div className="text-gray-500">Forecast ponderado</div>
                <div className="text-xl font-semibold text-yellow-700">{formatCLP(forecast)}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  Monto × {op.probabilidad}%
                </div>
              </div>
              <div>
                <div className="text-gray-500">Items</div>
                <div className="text-lg font-medium text-gray-900">{op.items.length}</div>
              </div>
            </div>
          </Card>
        </div>

        {/* Items cotizados */}
        <Card title={`Items cotizados (${op.items.length})`}>
          {op.items.length === 0 ? (
            <p className="text-sm text-gray-500">No hay items agregados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Item</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Cant.</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Precio</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {op.items.map(it => (
                    <tr key={it.id}>
                      <td className="px-3 py-2 text-gray-900">
                        {it.nombre}
                        {it.precioAplicado !== it.precioOriginal && (
                          <span className="ml-2 text-xs text-yellow-700">
                            (precio ajustado desde {formatCLP(it.precioOriginal)})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-600">{it.cantidad}</td>
                      <td className="px-3 py-2 text-right text-gray-600">{formatCLP(it.precioAplicado)}</td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900">{formatCLP(it.subtotalNeto)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-medium">
                    <td colSpan={3} className="px-3 py-2 text-right">Total neto:</td>
                    <td className="px-3 py-2 text-right text-gray-900">{formatCLP(op.montoValorizado)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>

        {/* Info de pérdida si aplica */}
        {op.estado === 'Perdido' && (
          <Card title="Motivo de pérdida">
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Motivo</dt>
                <dd className="mt-1 text-gray-900 font-medium">{op.motivoPerdida || '-'}</dd>
              </div>
              {op.competidor && (
                <div>
                  <dt className="text-gray-500">Competidor</dt>
                  <dd className="mt-1 text-gray-900 font-medium">{op.competidor}</dd>
                </div>
              )}
              {op.notaPerdida && (
                <div className="md:col-span-2">
                  <dt className="text-gray-500">Nota</dt>
                  <dd className="mt-1 text-gray-700">{op.notaPerdida}</dd>
                </div>
              )}
            </dl>
          </Card>
        )}
      </div>
    </>
  );
}
