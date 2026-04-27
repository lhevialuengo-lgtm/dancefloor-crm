import { useEffect, useState } from 'react';
import { PageHeader, Card, Badge, LoadingState } from '../components/ui';
import { listarClientes } from '../lib/clientes';
import { listarOportunidades } from '../lib/oportunidades';
import { formatCLP, formatFecha } from '../lib/format';
import { colorEstado } from '../components/estados';
import type { Cliente, Oportunidad } from '../types';
import { Link } from 'react-router-dom';
import { Users, Briefcase, DollarSign, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [oportunidades, setOportunidades] = useState<Oportunidad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [cls, ops] = await Promise.all([
          listarClientes(),
          listarOportunidades()
        ]);
        setClientes(cls);
        setOportunidades(ops);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState />;

  // KPIs
  const totalClientes = clientes.length;
  const totalOps = oportunidades.length;
  const opsAbiertas = oportunidades.filter(
    o => !['Finalizado', 'Perdido'].includes(o.estado)
  );
  const montoAbierto = opsAbiertas.reduce((sum, o) => sum + (o.montoValorizado || 0), 0);
  const forecast = opsAbiertas.reduce(
    (sum, o) => sum + (o.montoValorizado || 0) * (o.probabilidad / 100), 0
  );

  const opsRecientes = [...oportunidades]
    .sort((a, b) => (b.creadoEn || '').localeCompare(a.creadoEn || ''))
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Vista general del pipeline comercial"
      />

      <div className="p-8 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <KpiCard
            icon={<Users className="w-5 h-5" />}
            label="Clientes"
            value={totalClientes.toString()}
            color="text-blue-600 bg-blue-50"
          />
          <KpiCard
            icon={<Briefcase className="w-5 h-5" />}
            label="Oportunidades activas"
            value={opsAbiertas.length.toString()}
            sublabel={`${totalOps} totales`}
            color="text-purple-600 bg-purple-50"
          />
          <KpiCard
            icon={<DollarSign className="w-5 h-5" />}
            label="Pipeline abierto"
            value={formatCLP(montoAbierto)}
            color="text-green-600 bg-green-50"
          />
          <KpiCard
            icon={<TrendingUp className="w-5 h-5" />}
            label="Forecast ponderado"
            value={formatCLP(forecast)}
            color="text-yellow-600 bg-yellow-50"
          />
        </div>

        {/* Oportunidades recientes */}
        <Card title="Oportunidades recientes">
          {opsRecientes.length === 0 ? (
            <p className="text-sm text-gray-500">Aún no hay oportunidades registradas.</p>
          ) : (
            <div className="space-y-2">
              {opsRecientes.map(op => (
                <Link
                  key={op.id}
                  to={`/oportunidades/${op.id}`}
                  className="flex items-center justify-between py-3 px-2 rounded hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 truncate">{op.nombreEvento}</span>
                      <Badge variant={colorEstado(op.estado)}>{op.estado}</Badge>
                    </div>
                    <div className="text-sm text-gray-500 truncate">
                      {op.clienteNombre} · {op.hotel} · {formatFecha(op.fechaInicio)}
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

function KpiCard({ icon, label, value, sublabel, color }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel?: string;
  color: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="text-sm text-gray-600">{label}</div>
          <div className="text-2xl font-semibold text-gray-900 mt-1">{value}</div>
          {sublabel && <div className="text-xs text-gray-400 mt-0.5">{sublabel}</div>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
