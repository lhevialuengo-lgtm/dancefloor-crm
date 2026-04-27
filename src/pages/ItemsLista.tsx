import { useEffect, useState, useMemo } from 'react';
import {
  PageHeader, Button, Card, Badge, LoadingState, EmptyState, FormField
} from '../components/ui';
import {
  listarItems, crearItem, actualizarItem, eliminarItem
} from '../lib/items';
import { formatCLP } from '../lib/format';
import type { ItemCatalogo, Hotel, AreaItem, TipoItemCatalogo } from '../types';
import { AREAS_ITEM } from '../types';
import { Package, Search, Plus, Edit2, Trash2, X } from 'lucide-react';

export default function ItemsLista() {
  const [items, setItems] = useState<ItemCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroHotel, setFiltroHotel] = useState<Hotel | 'Todos'>('Todos');
  const [filtroArea, setFiltroArea] = useState<AreaItem | 'Todas'>('Todas');
  const [editando, setEditando] = useState<ItemCatalogo | null>(null);
  const [mostrandoForm, setMostrandoForm] = useState(false);

  async function cargar() {
    setItems(await listarItems());
  }

  useEffect(() => {
    (async () => {
      try { await cargar(); }
      catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtrados = useMemo(() => {
    return items.filter(i => {
      if (filtroHotel !== 'Todos' && i.hotel !== filtroHotel) return false;
      if (filtroArea !== 'Todas' && i.area !== filtroArea) return false;
      if (busqueda) {
        const q = busqueda.toLowerCase();
        return (
          i.nombre.toLowerCase().includes(q) ||
          i.categoria.toLowerCase().includes(q) ||
          (i.subcategoria || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, busqueda, filtroHotel, filtroArea]);

  function precioDisplay(item: ItemCatalogo): string {
    if (item.precioVentaNeto) return formatCLP(item.precioVentaNeto);
    if (item.precioJornadaCompleta) return `${formatCLP(item.precioJornadaCompleta)} (jornada)`;
    if (item.precioRack) return `${formatCLP(item.precioRack)} (rack)`;
    return '—';
  }

  async function handleGuardar(it: Omit<ItemCatalogo, 'id'>, id?: string) {
    if (id) await actualizarItem(id, it);
    else await crearItem(it);
    await cargar();
    setEditando(null);
    setMostrandoForm(false);
  }

  async function handleEliminar(it: ItemCatalogo) {
    if (!it.id) return;
    if (!confirm(`¿Eliminar item "${it.nombre}"?`)) return;
    await eliminarItem(it.id);
    await cargar();
  }

  return (
    <>
      <PageHeader
        title="Catálogo de items"
        description={`${items.length} item${items.length !== 1 ? 's' : ''} en el catálogo`}
        actions={
          <Button onClick={() => { setEditando(null); setMostrandoForm(true); }}>
            <Plus className="w-4 h-4 mr-1.5" />
            Nuevo item
          </Button>
        }
      />

      <div className="p-8 space-y-4">
        {mostrandoForm && (
          <ItemFormInline
            item={editando}
            onGuardar={handleGuardar}
            onCancelar={() => { setMostrandoForm(false); setEditando(null); }}
          />
        )}

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar item..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="w-full pl-9"
              />
            </div>
            <select value={filtroHotel} onChange={e => setFiltroHotel(e.target.value as any)}>
              <option value="Todos">Ambos hoteles</option>
              <option value="HAC">HAC</option>
              <option value="HSCP">HSCP</option>
            </select>
            <select value={filtroArea} onChange={e => setFiltroArea(e.target.value as any)}>
              <option value="Todas">Todas las áreas</option>
              {AREAS_ITEM.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </Card>

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          {loading ? <LoadingState /> : filtrados.length === 0 ? (
            <EmptyState
              icon={<Package className="w-10 h-10" />}
              title={items.length === 0 ? 'Catálogo vacío' : 'Sin resultados'}
              description={items.length === 0 ? 'Crea items desde aquí o ejecuta el seed para cargar el catálogo inicial.' : 'Ajusta los filtros.'}
              action={
                items.length === 0 && (
                  <Button onClick={() => { setEditando(null); setMostrandoForm(true); }}>
                    <Plus className="w-4 h-4 mr-1.5" />
                    Crear primer item
                  </Button>
                )
              }
            />
          ) : (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Hotel</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Área</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Categoría</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Item</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Tipo</th>
                  <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Precio</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtrados.slice(0, 500).map(i => (
                  <tr key={i.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-600">
                      {i.hotel}
                      {i.subPropiedad === 'VSC' && <Badge variant="purple">VSC</Badge>}
                    </td>
                    <td className="px-3 py-2"><Badge variant="gray">{i.area}</Badge></td>
                    <td className="px-3 py-2 text-gray-600">
                      {i.categoria}
                      {i.subcategoria && <span className="text-gray-400"> · {i.subcategoria}</span>}
                    </td>
                    <td className="px-3 py-2 text-gray-900">{i.nombre}</td>
                    <td className="px-3 py-2">
                      {i.tipoItem === 'servicio_externo' ? (
                        <Badge variant="yellow">Externo · {i.proveedor}</Badge>
                      ) : (
                        <Badge variant="green">Propio</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right text-gray-900 font-medium">
                      {precioDisplay(i)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => { setEditando(i); setMostrandoForm(true); }}
                          className="p-1 text-gray-500 hover:text-brand-600"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEliminar(i)}
                          className="p-1 text-gray-500 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {filtrados.length > 500 && (
            <div className="p-3 text-xs text-gray-500 text-center bg-gray-50 border-t">
              Mostrando primeros 500 items de {filtrados.length}. Afina los filtros.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ============================================================
function ItemFormInline({
  item, onGuardar, onCancelar
}: {
  item: ItemCatalogo | null;
  onGuardar: (i: Omit<ItemCatalogo, 'id'>, id?: string) => Promise<void>;
  onCancelar: () => void;
}) {
  const [form, setForm] = useState({
    hotel: item?.hotel || 'HAC' as Hotel,
    subPropiedadVSC: item?.subPropiedad === 'VSC',
    area: item?.area || 'Banquetería' as AreaItem,
    categoria: item?.categoria || '',
    subcategoria: item?.subcategoria || '',
    nombre: item?.nombre || '',
    tipoItem: item?.tipoItem || 'propio' as TipoItemCatalogo,
    proveedor: item?.proveedor || '',
    costo: item?.costo || 0,
    precioVentaNeto: item?.precioVentaNeto || 0,
    precioMediaJornada: item?.precioMediaJornada || 0,
    precioJornadaCompleta: item?.precioJornadaCompleta || 0,
    precioRack: item?.precioRack || 0,
    capacidadMaxima: item?.capacidadMaxima || 0,
    m2: item?.m2 || 0,
    estado: item?.estado || 'Activo' as 'Activo' | 'Inactivo',
    notas: item?.notas || ''
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.nombre.trim() || !form.categoria.trim()) {
      setError('Nombre y categoría son obligatorios.');
      return;
    }
    setGuardando(true);
    const payload: Omit<ItemCatalogo, 'id'> = {
      hotel: form.hotel,
      subPropiedad: form.subPropiedadVSC ? 'VSC' : undefined,
      area: form.area,
      categoria: form.categoria.trim(),
      subcategoria: form.subcategoria.trim() || undefined,
      nombre: form.nombre.trim(),
      tipoItem: form.tipoItem,
      proveedor: form.tipoItem === 'servicio_externo' ? form.proveedor.trim() || undefined : undefined,
      costo: form.costo || undefined,
      precioVentaNeto: form.precioVentaNeto || undefined,
      precioMediaJornada: form.precioMediaJornada || undefined,
      precioJornadaCompleta: form.precioJornadaCompleta || undefined,
      precioRack: form.precioRack || undefined,
      capacidadMaxima: form.capacidadMaxima || undefined,
      m2: form.m2 || undefined,
      estado: form.estado,
      notas: form.notas.trim() || undefined
    };
    try {
      await onGuardar(payload, item?.id);
    } catch (err: any) {
      console.error('Error al guardar item:', err);
      setError(err.message || 'Error al guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card title={item ? `Editando: ${item.nombre}` : 'Nuevo item del catálogo'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="Hotel" required>
            <select value={form.hotel} onChange={e => setForm({ ...form, hotel: e.target.value as Hotel })} className="w-full">
              <option value="HAC">HAC</option>
              <option value="HSCP">HSCP</option>
            </select>
          </FormField>
          <FormField label="Área" required>
            <select value={form.area} onChange={e => setForm({ ...form, area: e.target.value as AreaItem })} className="w-full">
              {AREAS_ITEM.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </FormField>
          <FormField label="Estado">
            <select value={form.estado} onChange={e => setForm({ ...form, estado: e.target.value as any })} className="w-full">
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </FormField>

          <FormField label="Categoría" required>
            <input type="text" value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} className="w-full" />
          </FormField>
          <FormField label="Subcategoría">
            <input type="text" value={form.subcategoria} onChange={e => setForm({ ...form, subcategoria: e.target.value })} className="w-full" />
          </FormField>
          <FormField label="VSC (sub-propiedad HSCP)">
            <label className="flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                checked={form.subPropiedadVSC}
                onChange={e => setForm({ ...form, subPropiedadVSC: e.target.checked })}
                disabled={form.hotel !== 'HSCP'}
              />
              <span className="text-sm text-gray-700">Marcar si aplica a VSC</span>
            </label>
          </FormField>

          <FormField label="Nombre" required className="md:col-span-3">
            <input type="text" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="w-full" />
          </FormField>

          <FormField label="Tipo">
            <select value={form.tipoItem} onChange={e => setForm({ ...form, tipoItem: e.target.value as TipoItemCatalogo })} className="w-full">
              <option value="propio">Propio</option>
              <option value="servicio_externo">Servicio externo</option>
            </select>
          </FormField>
          {form.tipoItem === 'servicio_externo' && (
            <FormField label="Proveedor" className="md:col-span-2">
              <input type="text" value={form.proveedor} onChange={e => setForm({ ...form, proveedor: e.target.value })} className="w-full" placeholder="RLA / Mella / otro" />
            </FormField>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-gray-200">
          <FormField label="Costo (neto)">
            <input type="number" min={0} value={form.costo} onChange={e => setForm({ ...form, costo: +e.target.value })} className="w-full" />
          </FormField>
          <FormField label="Precio venta neto">
            <input type="number" min={0} value={form.precioVentaNeto} onChange={e => setForm({ ...form, precioVentaNeto: +e.target.value })} className="w-full" />
          </FormField>
          {form.hotel === 'HAC' ? (
            <>
              <FormField label="Media jornada">
                <input type="number" min={0} value={form.precioMediaJornada} onChange={e => setForm({ ...form, precioMediaJornada: +e.target.value })} className="w-full" />
              </FormField>
              <FormField label="Jornada completa">
                <input type="number" min={0} value={form.precioJornadaCompleta} onChange={e => setForm({ ...form, precioJornadaCompleta: +e.target.value })} className="w-full" />
              </FormField>
            </>
          ) : (
            <FormField label="Precio rack" className="col-span-2">
              <input type="number" min={0} value={form.precioRack} onChange={e => setForm({ ...form, precioRack: +e.target.value })} className="w-full" />
            </FormField>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-3 border-t border-gray-200">
          <FormField label="Capacidad máxima (pax)">
            <input type="number" min={0} value={form.capacidadMaxima} onChange={e => setForm({ ...form, capacidadMaxima: +e.target.value })} className="w-full" />
          </FormField>
          <FormField label="m²">
            <input type="number" min={0} value={form.m2} onChange={e => setForm({ ...form, m2: +e.target.value })} className="w-full" />
          </FormField>
        </div>

        <FormField label="Notas">
          <textarea value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} className="w-full" rows={2} />
        </FormField>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancelar}>
            <X className="w-4 h-4 mr-1.5" /> Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</Button>
        </div>
      </form>
    </Card>
  );
}
