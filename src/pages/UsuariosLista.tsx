import { useEffect, useState } from 'react';
import {
  PageHeader, Button, Card, Badge, LoadingState, EmptyState, FormField
} from '../components/ui';
import {
  listarUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario
} from '../lib/usuarios';
import type { Usuario, RolUsuario, Hotel } from '../types';
import { UserCog, Plus, Edit2, Trash2, X } from 'lucide-react';

const ROLES: RolUsuario[] = [
  'Admin', 'Coordinadora', 'Ejecutiva', 'Tour & Travel', 'Operaciones', 'Gerencia'
];

export default function UsuariosLista() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [mostrandoForm, setMostrandoForm] = useState(false);

  async function cargar() {
    setUsuarios(await listarUsuarios());
  }

  useEffect(() => {
    (async () => {
      try { await cargar(); } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  async function handleGuardar(u: Omit<Usuario, 'id'>, id?: string) {
    if (id) await actualizarUsuario(id, u);
    else await crearUsuario(u);
    await cargar();
    setEditando(null);
    setMostrandoForm(false);
  }

  async function handleEliminar(u: Usuario) {
    if (!u.id) return;
    if (!confirm(`¿Eliminar usuario "${u.nombreCompleto}"?`)) return;
    await eliminarUsuario(u.id);
    await cargar();
  }

  return (
    <>
      <PageHeader
        title="Usuarios"
        description={`${usuarios.length} usuario${usuarios.length !== 1 ? 's' : ''} registrado${usuarios.length !== 1 ? 's' : ''}`}
        actions={
          <Button onClick={() => { setEditando(null); setMostrandoForm(true); }}>
            <Plus className="w-4 h-4 mr-1.5" />
            Nuevo usuario
          </Button>
        }
      />

      <div className="p-8 space-y-6">
        {mostrandoForm && (
          <UsuarioFormInline
            usuario={editando}
            onGuardar={handleGuardar}
            onCancelar={() => { setMostrandoForm(false); setEditando(null); }}
          />
        )}

        {loading ? <LoadingState /> : usuarios.length === 0 ? (
          <EmptyState
            icon={<UserCog className="w-10 h-10" />}
            title="No hay usuarios"
            description="Crea al menos un usuario para poder asignar clientes y oportunidades."
          />
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Rol</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Hotel</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {usuarios.map(u => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-gray-900">{u.nombreCompleto}</td>
                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                    <td className="px-4 py-3"><Badge variant="blue">{u.rol}</Badge></td>
                    <td className="px-4 py-3 text-gray-600">{u.hotelPrimario || '-'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={u.estado === 'Activo' ? 'green' : 'gray'}>{u.estado}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => { setEditando(u); setMostrandoForm(true); }}
                          className="p-1 text-gray-500 hover:text-brand-600"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEliminar(u)}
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
          </div>
        )}
      </div>
    </>
  );
}

function UsuarioFormInline({
  usuario, onGuardar, onCancelar
}: {
  usuario: Usuario | null;
  onGuardar: (u: Omit<Usuario, 'id'>, id?: string) => Promise<void>;
  onCancelar: () => void;
}) {
  const [form, setForm] = useState({
    email: usuario?.email || '',
    nombreCompleto: usuario?.nombreCompleto || '',
    rol: usuario?.rol || 'Ejecutiva' as RolUsuario,
    hotelPrimario: usuario?.hotelPrimario || 'Ambos' as Hotel | 'Ambos',
    estado: usuario?.estado || 'Activo' as 'Activo' | 'Inactivo'
  });
  const [guardando, setGuardando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nombreCompleto.trim() || !form.email.trim()) return;
    setGuardando(true);
    try {
      await onGuardar({
        email: form.email.trim(),
        nombreCompleto: form.nombreCompleto.trim(),
        rol: form.rol,
        hotelPrimario: form.hotelPrimario,
        estado: form.estado
      }, usuario?.id);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card title={usuario ? `Editando: ${usuario.nombreCompleto}` : 'Nuevo usuario'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Nombre completo" required>
            <input type="text" value={form.nombreCompleto} onChange={e => setForm({ ...form, nombreCompleto: e.target.value })} className="w-full" />
          </FormField>
          <FormField label="Email" required>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full" />
          </FormField>
          <FormField label="Rol" required>
            <select value={form.rol} onChange={e => setForm({ ...form, rol: e.target.value as RolUsuario })} className="w-full">
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </FormField>
          <FormField label="Hotel primario">
            <select value={form.hotelPrimario} onChange={e => setForm({ ...form, hotelPrimario: e.target.value as any })} className="w-full">
              <option value="Ambos">Ambos</option>
              <option value="HAC">HAC</option>
              <option value="HSCP">HSCP</option>
            </select>
          </FormField>
          <FormField label="Estado">
            <select value={form.estado} onChange={e => setForm({ ...form, estado: e.target.value as any })} className="w-full">
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </FormField>
        </div>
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
