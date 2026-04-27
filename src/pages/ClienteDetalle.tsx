import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { PageHeader, Button, Card, Badge, LoadingState, LinkButton } from '../components/ui';
import { obtenerCliente, eliminarCliente } from '../lib/clientes';
import { listarOportunidadesPorCliente } from '../lib/oportunidades';
import { obtenerUsuario } from '../lib/usuarios';
import { formatRut, formatCLP, formatFecha } from '../lib/format';
import { colorEstado } from '../components/estados';
import type { Cliente, Oportunidad, Usuario, TipoCliente } from '../types';
import { TIPOS_CLIENTE_EMPRESA } from '../types';
import { ArrowLeft, Edit2, Trash2, Plus, Briefcase } from 'lucide-react';

function colorTipo(tipo: TipoCliente): any {
  switch (tipo) {
    case 'Empresa privada': return 'blue';
    case 'Gobierno': return 'purple';
    case 'Persona natural': return 'green';
    case 'Agencia': return 'yellow';
  }
}

export default function ClienteDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [ejecutiva, setEjecutiva] = useState<Usuario | null>(null);
  const [oportunidades, setOportunidades] = useState<Oportunidad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const c = await obtenerCliente(id);
        setCliente(c);
        if (c) {
          const [us, ops] = await Promise.all([
            obtenerUsuario(c.ejecutivaId),
            listarOportunidadesPorCliente(id)
          ]);
          setEjecutiva(us);
          setOportunidades(ops);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleEliminar() {
    if (!id || !cliente) return;
    if (oportunidades.length > 0) {
      alert('No se puede eliminar: el cliente tiene oportunidades asociadas.');
      return;
    }
    if (!confirm(`¿Eliminar definitivamente al cliente ${cliente.nombre}?`)) return;
    try {
      await eliminarCliente(id);
      navigate('/clientes');
    } catch (err) {
      console.error(err);
      alert('Error al eliminar');
    }
  }

  if (loading) return <LoadingState />;
  if (!cliente) {
    return (
      <div className="p-8">
        <p className="text-gray-600">Cliente no encontrado.</p>
        <LinkButton to="/clientes" variant="secondary">Volver al listado</LinkButton>
      </div>
    );
  }

  const esEmpresaLike = TIPOS_CLIENTE_EMPRESA.includes(cliente.tipo);
  const totalGanado = oportunidades
    .filter(o => o.estado === 'Finalizado')
    .reduce((s, o) => s + (o.montoValorizado || 0), 0);
  const totalPerdido = oportunidades
    .filter(o => o.estado === 'Perdido')
    .reduce((s, o) => s + (o.montoValorizado || 0), 0);
  const opsActivas = oportunidades.filter(
    o => !['Finalizado', 'Perdido'].includes(o.estado)
  );

  return (
    <>
      <PageHeader
        title={cliente.nombre}
        description={`${cliente.tipo} · ${formatRut(cliente.rut)}`}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate('/clientes')}>
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Volver
            </Button>
            <LinkButton to={`/clientes/${id}/editar`} variant="secondary">
              <Edit2 className="w-4 h-4 mr-1.5" />
              Editar
            </LinkButton>
            <Button variant="danger" onClick={handleEliminar}>
              <Trash2 className="w-4 h-4 mr-1.5" />
              Eliminar
            </Button>
          </div>
        }
      />

      <div className="p-8 space-y-6 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Información" className="lg:col-span-2">
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Tipo de cliente</dt>
                <dd className="mt-1"><Badge variant={colorTipo(cliente.tipo)}>{cliente.tipo}</Badge></dd>
              </div>
              <div>
                <dt className="text-gray-500">Estado</dt>
                <dd className="mt-1">
                  <Badge variant={cliente.estado === 'Activo' ? 'green' : 'gray'}>
                    {cliente.estado}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Ejecutiva dueña</dt>
                <dd className="mt-1 font-medium text-gray-900">
                  {ejecutiva?.nombreCompleto || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Canal de origen</dt>
                <dd className="mt-1 text-gray-900">{cliente.canalOrigen}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Email</dt>
                <dd className="mt-1 text-gray-900">{cliente.email || '-'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Teléfono</dt>
                <dd className="mt-1 text-gray-900">{cliente.telefono || '-'}</dd>
              </div>
              <div className="md:col-span-2">
                <dt className="text-gray-500">Dirección</dt>
                <dd className="mt-1 text-gray-900">{cliente.direccion || '-'}</dd>
              </div>

              {esEmpresaLike && (
                <>
                  <div>
                    <dt className="text-gray-500">Giro</dt>
                    <dd className="mt-1 text-gray-900">{cliente.giro || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Sector</dt>
                    <dd className="mt-1 text-gray-900">{cliente.sector || '-'}</dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-gray-500">Contacto principal</dt>
                    <dd className="mt-1 text-gray-900">{cliente.contactoPrincipal || '-'}</dd>
                  </div>
                </>
              )}
            </dl>
          </Card>

          <Card title="Histórico">
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-gray-500">Oportunidades activas</div>
                <div className="text-xl font-semibold text-gray-900">{opsActivas.length}</div>
              </div>
              <div>
                <div className="text-gray-500">Total ganado</div>
                <div className="text-xl font-semibold text-green-700">{formatCLP(totalGanado)}</div>
              </div>
              <div>
                <div className="text-gray-500">Total perdido</div>
                <div className="text-xl font-semibold text-red-600">{formatCLP(totalPerdido)}</div>
              </div>
            </div>
          </Card>
        </div>

        <Card title="Oportunidades">
          <div className="flex justify-end mb-4">
            <LinkButton to={`/oportunidades/nueva?clienteId=${id}`} size="sm">
              <Plus className="w-4 h-4 mr-1.5" />
              Nueva oportunidad
            </LinkButton>
          </div>
          {oportunidades.length === 0 ? (
            <div className="text-center py-8 text-sm text-gray-500">
              <Briefcase className="w-8 h-8 mx-auto text-gray-300 mb-2" />
              Este cliente aún no tiene oportunidades.
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {oportunidades.map(op => (
                <Link
                  key={op.id}
                  to={`/oportunidades/${op.id}`}
                  className="flex items-center justify-between py-3 hover:bg-gray-50 -mx-3 px-3 rounded"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{op.nombreEvento}</span>
                      <Badge variant={colorEstado(op.estado)}>{op.estado}</Badge>
                      {op.provieneDeAgencia && op.agenciaNombre && (
                        <Badge variant="yellow">via {op.agenciaNombre}</Badge>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {op.hotel} · {formatFecha(op.fechaInicio)} · {op.cantidadAsistentes} pax
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="font-medium text-gray-900">{formatCLP(op.montoValorizado)}</div>
                    <div className="text-xs text-gray-500">{op.probabilidad}% prob.</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
