import { useEffect, useState } from 'react';
import {
  PageHeader, Button, Card, Badge, LoadingState, EmptyState, FormField
} from '../components/ui';
import {
  listarSalones, crearSalon, actualizarSalon, eliminarSalon
} from '../lib/salones';
import { formatCLP, formatNumero } from '../lib/format';
import type { Salon, Hotel, TipoMontaje, CapacidadMontaje } from '../types';
import { Building2, Plus, Edit2, Trash2, X } from 'lucide-react';

const MONTAJES: TipoMontaje[] = ['Auditorio', 'Escuela', 'Mesas Redondas', 'Directorio', 'En U'];

export default function SalonesLista() {
  const [salones, setSalones] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState<Salon | null>(null);
  const [mostrandoForm, setMostrandoForm] = useState(false);
  const [filtroHotel, setFiltroHotel] = useState<Hotel | 'Todos'>('Todos');

  async function cargar() {
    const data = await listarSalones();
    setSalones(data);
  }

  useEffect(() => {
    (async () => {
      try { await cargar(); } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtrados = filtroHotel === 'Todos' ? salones : salones.filter(s => s.hotel === filtroHotel);

  async function handleGuardar(salon: Omit<Salon, 'id'>, id?: string) {
    if (id) await actualizarSalon(id, salon);
    else await crearSalon(salon);
    await cargar();
    setEditando(null);
    setMostrandoForm(false);
  }

  async function handleEliminar(salon: Salon) {
    if (!salon.id) return;
    if (!confirm(`¿Eliminar salón "${salon.nombre}"?`)) return;
    await eliminarSalon(salon.id);
    await cargar();
  }

  return (
    <>
      <PageHeader
        title="Salones"
        description={`${salones.length} salón${salones.length !== 1 ? 'es' : ''} registrado${salones.length !== 1 ? 's' : ''}`}
        actions={
          <Button onClick={() => { setEditando(null); setMostrandoForm(true); }}>
            <Plus className="w-4 h-4 mr-1.5" />
            Nuevo salón
          </Button>
        }
      />

      <div className="p-8 space-y-6">
        {mostrandoForm && (
          <SalonFormInline
            salon={editando}
            todosLosSalones={salones}
            onGuardar={handleGuardar}
            onCancelar={() => { setMostrandoForm(false); setEditando(null); }}
          />
        )}

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <select value={filtroHotel} onChange={e => setFiltroHotel(e.target.value as any)}>
            <option value="Todos">Todos los hoteles</option>
            <option value="HAC">HAC</option>
            <option value="HSCP">HSCP</option>
          </select>
        </div>

        {loading ? <LoadingState /> : filtrados.length === 0 ? (
          <EmptyState
            icon={<Building2 className="w-10 h-10" />}
            title="No hay salones"
            description="Agrega los salones de HAC y HSCP para poder cotizar."
          />
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Salón</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Hotel</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Ubicación</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">m²</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Cap. máx</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Precio jornada</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtrados.map(s => {
                  const capMax = Math.max(...s.capacidades.map(c => c.capacidad), 0);
                  const precio = s.precioJornadaCompleta || s.precioRack || 0;
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {s.nombre}
                        {s.esCombinable && (
                          <span className="ml-2 text-xs text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                            combinable
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{s.hotel}</td>
                      <td className="px-4 py-3 text-gray-600">{s.ubicacion}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.m2 ? formatNumero(s.m2) : '-'}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{capMax || '-'}</td>
                      <td className="px-4 py-3 text-right text-gray-900">{precio ? formatCLP(precio) : '-'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={s.estado === 'Activo' ? 'green' : 'gray'}>{s.estado}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex gap-1 justify-end">
                          <button
                            onClick={() => { setEditando(s); setMostrandoForm(true); }}
                            className="p-1 text-gray-500 hover:text-brand-600"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEliminar(s)}
                            className="p-1 text-gray-500 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ============================================================
// Formulario inline para crear/editar salón
// ============================================================
function SalonFormInline({
  salon, todosLosSalones, onGuardar, onCancelar
}: {
  salon: Salon | null;
  todosLosSalones: Salon[];
  onGuardar: (s: Omit<Salon, 'id'>, id?: string) => Promise<void>;
  onCancelar: () => void;
}) {
  const [form, setForm] = useState({
    nombre: salon?.nombre || '',
    hotel: salon?.hotel || 'HAC' as Hotel,
    ubicacion: salon?.ubicacion || '',
    m2: salon?.m2 || 0,
    precioMediaJornada: salon?.precioMediaJornada || 0,
    precioJornadaCompleta: salon?.precioJornadaCompleta || 0,
    precioRack: salon?.precioRack || 0,
    estado: salon?.estado || 'Activo' as 'Activo' | 'Inactivo',
    notas: salon?.notas || '',
    capacidades: salon?.capacidades || MONTAJES.map(m => ({ montaje: m, capacidad: 0 } as CapacidadMontaje)),
    esCombinable: salon?.esCombinable || false,
    partesCombinadas: salon?.partesCombinadas || [] as string[]
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function actualizarCapacidad(montaje: TipoMontaje, capacidad: number) {
    setForm(f => ({
      ...f,
      capacidades: f.capacidades.map(c => c.montaje === montaje ? { ...c, capacidad } : c)
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.nombre.trim()) {
      setError('El nombre del salón es obligatorio.');
      return;
    }
    setGuardando(true);
    const payload: Omit<Salon, 'id'> = {
      nombre: form.nombre.trim(),
      hotel: form.hotel,
      ubicacion: form.ubicacion.trim(),
      m2: form.m2 || undefined,
      capacidades: form.capacidades.filter(c => c.capacidad > 0),
      precioMediaJornada: form.hotel === 'HAC' ? form.precioMediaJornada || undefined : undefined,
      precioJornadaCompleta: form.hotel === 'HAC' ? form.precioJornadaCompleta || undefined : undefined,
      precioRack: form.hotel === 'HSCP' ? form.precioRack || undefined : undefined,
      esCombinable: form.esCombinable,
      partesCombinadas: form.esCombinable && form.partesCombinadas.length > 0 ? form.partesCombinadas : undefined,
      estado: form.estado,
      notas: form.notas.trim() || undefined
    };
    try {
      await onGuardar(payload, salon?.id);
    } catch (err: any) {
      console.error('Error al guardar salón:', err);
      setError(err.message || 'Error al guardar el salón. Abre la consola (F12) para más detalles.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card title={salon ? `Editando: ${salon.nombre}` : 'Nuevo salón'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Nombre" required>
            <input type="text" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="w-full" />
          </FormField>
          <FormField label="Hotel" required>
            <select value={form.hotel} onChange={e => setForm({ ...form, hotel: e.target.value as Hotel })} className="w-full">
              <option value="HAC">HAC</option>
              <option value="HSCP">HSCP</option>
            </select>
          </FormField>
          <FormField label="Ubicación" hint="Ej: Piso 5, Piso 13, Planta baja">
            <input type="text" value={form.ubicacion} onChange={e => setForm({ ...form, ubicacion: e.target.value })} className="w-full" />
          </FormField>
          <FormField label="m²">
            <input type="number" min={0} value={form.m2} onChange={e => setForm({ ...form, m2: +e.target.value })} className="w-full" />
          </FormField>

          {form.hotel === 'HAC' ? (
            <>
              <FormField label="Precio media jornada (CLP neto)">
                <input type="number" min={0} value={form.precioMediaJornada} onChange={e => setForm({ ...form, precioMediaJornada: +e.target.value })} className="w-full" />
              </FormField>
              <FormField label="Precio jornada completa (CLP neto)">
                <input type="number" min={0} value={form.precioJornadaCompleta} onChange={e => setForm({ ...form, precioJornadaCompleta: +e.target.value })} className="w-full" />
              </FormField>
            </>
          ) : (
            <FormField label="Precio rack (CLP neto)" className="md:col-span-2">
              <input type="number" min={0} value={form.precioRack} onChange={e => setForm({ ...form, precioRack: +e.target.value })} className="w-full" />
            </FormField>
          )}

          <FormField label="Estado">
            <select value={form.estado} onChange={e => setForm({ ...form, estado: e.target.value as any })} className="w-full">
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </FormField>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Capacidades por montaje (dejar en 0 si no aplica)
          </label>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {MONTAJES.map(m => {
              const cap = form.capacidades.find(c => c.montaje === m);
              return (
                <div key={m}>
                  <label className="block text-xs text-gray-600 mb-1">{m}</label>
                  <input
                    type="number"
                    min={0}
                    value={cap?.capacidad || 0}
                    onChange={e => actualizarCapacidad(m, +e.target.value)}
                    className="w-full"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-gray-200 pt-4">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <input
              type="checkbox"
              checked={form.esCombinable}
              onChange={e => setForm({
                ...form,
                esCombinable: e.target.checked,
                partesCombinadas: e.target.checked ? form.partesCombinadas : []
              })}
            />
            Este salón es una combinación de varios salones
          </label>
          <p className="text-xs text-gray-500 mb-3">
            Marca esto si este salón se forma uniendo otros (ej: "Mapuche A+B" combina "Mapuche A" y "Mapuche B").
            Bloquear este salón también bloqueará automáticamente sus partes, y viceversa.
          </p>

          {form.esCombinable && (
            <div className="bg-gray-50 rounded-md p-3">
              <label className="block text-xs font-medium text-gray-600 mb-2">
                Salones que componen esta combinación (selecciona 2 o más):
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1 max-h-48 overflow-y-auto">
                {todosLosSalones
                  .filter(s => s.id !== salon?.id && s.hotel === form.hotel && !s.esCombinable)
                  .map(s => (
                    <label key={s.id} className="flex items-center gap-2 text-sm py-1">
                      <input
                        type="checkbox"
                        checked={form.partesCombinadas.includes(s.id!)}
                        onChange={e => {
                          if (e.target.checked) {
                            setForm({
                              ...form,
                              partesCombinadas: [...form.partesCombinadas, s.id!]
                            });
                          } else {
                            setForm({
                              ...form,
                              partesCombinadas: form.partesCombinadas.filter(id => id !== s.id)
                            });
                          }
                        }}
                      />
                      <span className="text-gray-700">
                        {s.nombre}
                        {s.ubicacion && <span className="text-gray-400 text-xs"> · {s.ubicacion}</span>}
                      </span>
                    </label>
                  ))}
              </div>
              {todosLosSalones.filter(s => s.id !== salon?.id && s.hotel === form.hotel && !s.esCombinable).length === 0 && (
                <p className="text-xs text-gray-500">
                  No hay otros salones individuales en {form.hotel} para combinar. Crea primero los salones base.
                </p>
              )}
            </div>
          )}
        </div>

        <FormField label="Notas">
          <textarea value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} className="w-full" rows={2} />
        </FormField>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onCancelar}>
            <X className="w-4 h-4 mr-1.5" /> Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</Button>
        </div>
      </form>
    </Card>
  );
}
