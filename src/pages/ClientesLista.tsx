import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, LinkButton, Badge, EmptyState, LoadingState } from '../components/ui';
import { listarClientes } from '../lib/clientes';
import { formatRut } from '../lib/format';
import type { Cliente, TipoCliente } from '../types';
import { Users, Plus, Search } from 'lucide-react';

const TIPOS_FILTRO: (TipoCliente | 'Todos')[] = [
  'Todos', 'Empresa privada', 'Gobierno', 'Persona natural', 'Agencia'
];

export default function ClientesLista() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<TipoCliente | 'Todos'>('Todos');
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const data = await listarClientes();
        setClientes(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtrados = useMemo(() => {
    return clientes.filter(c => {
      if (filtroTipo !== 'Todos' && c.tipo !== filtroTipo) return false;
      if (busqueda) {
        const q = busqueda.toLowerCase();
        return (
          c.nombre.toLowerCase().includes(q) ||
          c.rut.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [clientes, busqueda, filtroTipo]);

  function colorTipo(tipo: TipoCliente): any {
    switch (tipo) {
      case 'Empresa privada': return 'blue';
      case 'Gobierno': return 'purple';
      case 'Persona natural': return 'green';
      case 'Agencia': return 'yellow';
    }
  }

  return (
    <>
      <PageHeader
        title="Clientes"
        description={`${clientes.length} cliente${clientes.length !== 1 ? 's' : ''} registrado${clientes.length !== 1 ? 's' : ''}`}
        actions={
          <LinkButton to="/clientes/nuevo">
            <Plus className="w-4 h-4 mr-1.5" />
            Nuevo cliente
          </LinkButton>
        }
      />

      <div className="p-8">
        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, RUT o email..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="w-full pl-9"
              />
            </div>
            <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value as any)}>
              {TIPOS_FILTRO.map(t => (
                <option key={t} value={t}>{t === 'Todos' ? 'Todos los tipos' : t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          {loading ? (
            <LoadingState />
          ) : filtrados.length === 0 ? (
            <EmptyState
              icon={<Users className="w-10 h-10" />}
              title={clientes.length === 0 ? 'No hay clientes registrados' : 'Sin resultados'}
              description={clientes.length === 0 ? 'Crea tu primer cliente para empezar.' : 'Prueba ajustando los filtros.'}
              action={
                clientes.length === 0 && (
                  <LinkButton to="/clientes/nuevo">
                    <Plus className="w-4 h-4 mr-1.5" />
                    Crear primer cliente
                  </LinkButton>
                )
              }
            />
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Nombre</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">RUT</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Estado</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filtrados.map(c => (
                  <tr
                    key={c.id}
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => navigate(`/clientes/${c.id}`)}
                  >
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{c.nombre}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{formatRut(c.rut)}</td>
                    <td className="px-6 py-3 text-sm">
                      <Badge variant={colorTipo(c.tipo)}>{c.tipo}</Badge>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-600">{c.email}</td>
                    <td className="px-6 py-3 text-sm">
                      <Badge variant={c.estado === 'Activo' ? 'green' : 'gray'}>
                        {c.estado}
                      </Badge>
                    </td>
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
