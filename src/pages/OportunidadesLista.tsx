import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, LinkButton, Badge, EmptyState, LoadingState } from '../components/ui';
import { listarOportunidades } from '../lib/oportunidades';
import { formatCLP, formatFecha } from '../lib/format';
import { colorEstado, ESTADOS_OPORTUNIDAD } from '../components/estados';
import type { Oportunidad, EstadoOportunidad, Hotel } from '../types';
import { Briefcase, Plus, Search } from 'lucide-react';

export default function OportunidadesLista() {
  const [ops, setOps] = useState<Oportunidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<EstadoOportunidad | 'Todos'>('Todos');
  const [filtroHotel, setFiltroHotel] = useState<Hotel | 'Todos'>('Todos');
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const data = await listarOportunidades();
        setOps(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtrados = useMemo(() => {
    return ops.filter(o => {
      if (filtroEstado !== 'Todos' && o.estado !== filtroEstado) return false;
      if (filtroHotel !== 'Todos' && o.hotel !== filtroHotel) return false;
      if (busqueda) {
        const q = busqueda.toLowerCase();
        return (
          o.nombreEvento.toLowerCase().includes(q) ||
          (o.clienteNombre || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [ops, busqueda, filtroEstado, filtroHotel]);

  // Resumen por estado
  const contadoresPorEstado = useMemo(() => {
    const m: Record<string, { count: number; monto: number }> = {};
    for (const est of ESTADOS_OPORTUNIDAD) m[est] = { count: 0, monto: 0 };
    for (const o of ops) {
      if (m[o.estado]) {
        m[o.estado].count++;
        m[o.estado].monto += o.montoValorizado || 0;
      }
    }
    return m;
  }, [ops]);

  return (
    <>
      <PageHeader
        title="Oportunidades"
        description={`${ops.length} oportunidad${ops.length !== 1 ? 'es' : ''} en el pipeline`}
        actions={
          <LinkButton to="/oportunidades/nueva">
            <Plus className="w-4 h-4 mr-1.5" />
            Nueva oportunidad
          </LinkButton>
        }
      />

      <div className="p-8">
        {/* Pipeline por estado */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 mb-6">
          {ESTADOS_OPORTUNIDAD.map(est => (
            <button
              key={est}
              onClick={() => setFiltroEstado(filtroEstado === est ? 'Todos' : est)}
              className={`text-left p-3 rounded-lg border transition-all ${
                filtroEstado === est
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <Badge variant={colorEstado(est)}>{est}</Badge>
              <div className="text-lg font-semibold text-gray-900 mt-2">
                {contadoresPorEstado[est].count}
              </div>
              <div className="text-xs text-gray-500">
                {formatCLP(contadoresPorEstado[est].monto)}
              </div>
            </button>
          ))}
        </div>

        {/* Filtros */}
        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por evento o cliente..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="w-full pl-9"
              />
            </div>
            <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value as any)}>
              <option value="Todos">Todos los estados</option>
              {ESTADOS_OPORTUNIDAD.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filtroHotel} onChange={e => setFiltroHotel(e.target.value as any)}>
              <option value="Todos">Ambos hoteles</option>
              <option value="HAC">HAC</option>
              <option value="HSCP">HSCP</option>
            </select>
          </div>
        </div>

        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          {loading ? (
            <LoadingState />
          ) : filtrados.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-10 h-10" />}
              title={ops.length === 0 ? 'No hay oportunidades' : 'Sin resultados'}
              description={ops.length === 0 ? 'Crea tu primera oportunidad.' : 'Ajusta los filtros.'}
              action={
                ops.length === 0 && (
                  <LinkButton to="/oportunidades/nueva">
                    <Plus className="w-4 h-4 mr-1.5" />
                    Nueva oportunidad
                  </LinkButton>
                )
              }
            />
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Evento</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Cliente</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Hotel</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Fecha</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Estado</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Monto</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Prob.</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filtrados.map(op => (
                  <tr
                    key={op.id}
                    onClick={() => navigate(`/oportunidades/${op.id}`)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{op.nombreEvento}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{op.clienteNombre || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{op.hotel}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{formatFecha(op.fechaInicio)}</td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant={colorEstado(op.estado)}>{op.estado}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                      {formatCLP(op.montoValorizado)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-600">{op.probabilidad}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
