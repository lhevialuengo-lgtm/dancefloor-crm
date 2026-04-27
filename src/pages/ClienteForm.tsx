import { useEffect, useState, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader, Button, Card, FormField, LoadingState } from '../components/ui';
import {
  crearCliente, actualizarCliente, obtenerCliente, listarClientes
} from '../lib/clientes';
import { listarUsuarios } from '../lib/usuarios';
import { validarRutFormato } from '../lib/format';
import type {
  Cliente, TipoCliente, CanalOrigen, Usuario
} from '../types';
import { TIPOS_CLIENTE_EMPRESA } from '../types';
import { ArrowLeft, Save } from 'lucide-react';

const TIPOS_CLIENTE: TipoCliente[] = [
  'Empresa privada', 'Gobierno', 'Persona natural', 'Agencia'
];

const CANALES: CanalOrigen[] = [
  'Formulario web', 'Prospección ejecutiva', 'Referido',
  'Contact Center', 'Gerencia', 'Cliente recurrente', 'Otro'
];

interface FormState {
  tipo: TipoCliente;
  rut: string;
  nombre: string;
  telefono: string;
  email: string;
  direccion: string;
  ejecutivaId: string;
  canalOrigen: CanalOrigen;
  estado: 'Activo' | 'Inactivo';
  giro: string;
  sector: string;
  contactoPrincipal: string;
  empresaMatrizId: string;
}

const estadoInicial: FormState = {
  tipo: 'Empresa privada',
  rut: '',
  nombre: '',
  telefono: '',
  email: '',
  direccion: '',
  ejecutivaId: '',
  canalOrigen: 'Prospección ejecutiva',
  estado: 'Activo',
  giro: '',
  sector: '',
  contactoPrincipal: '',
  empresaMatrizId: ''
};

export default function ClienteForm() {
  const { id } = useParams();
  const editando = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(estadoInicial);
  const [loading, setLoading] = useState(editando);
  const [guardando, setGuardando] = useState(false);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [empresas, setEmpresas] = useState<Cliente[]>([]);
  const [error, setError] = useState<string | null>(null);

  const esEmpresaLike = TIPOS_CLIENTE_EMPRESA.includes(form.tipo);

  useEffect(() => {
    (async () => {
      try {
        const [us, cls] = await Promise.all([
          listarUsuarios(),
          listarClientes()
        ]);
        setUsuarios(us.filter(u => u.estado === 'Activo'));
        setEmpresas(cls.filter(c => TIPOS_CLIENTE_EMPRESA.includes(c.tipo)));

        if (editando && id) {
          const cliente = await obtenerCliente(id);
          if (cliente) {
            setForm({
              tipo: cliente.tipo,
              rut: cliente.rut,
              nombre: cliente.nombre,
              telefono: cliente.telefono,
              email: cliente.email,
              direccion: cliente.direccion,
              ejecutivaId: cliente.ejecutivaId,
              canalOrigen: cliente.canalOrigen,
              estado: cliente.estado,
              giro: cliente.giro || '',
              sector: cliente.sector || '',
              contactoPrincipal: cliente.contactoPrincipal || '',
              empresaMatrizId: cliente.empresaMatrizId || ''
            });
          }
        } else if (us.length > 0) {
          setForm(f => ({ ...f, ejecutivaId: us[0].id! }));
        }
      } catch (err) {
        console.error(err);
        setError('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, editando]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!validarRutFormato(form.rut)) {
      setError('RUT inválido. Debe tener entre 7 y 9 caracteres numéricos + dígito verificador.');
      return;
    }
    if (!form.nombre.trim()) {
      setError('El nombre/razón social es obligatorio.');
      return;
    }
    if (!form.ejecutivaId) {
      setError('Debe asignar una ejecutiva responsable.');
      return;
    }

    const payload: Omit<Cliente, 'id' | 'creadoEn' | 'modificadoEn'> = {
      rut: form.rut.trim(),
      tipo: form.tipo,
      nombre: form.nombre.trim(),
      telefono: form.telefono.trim(),
      email: form.email.trim(),
      direccion: form.direccion.trim(),
      ejecutivaId: form.ejecutivaId,
      canalOrigen: form.canalOrigen,
      estado: form.estado,
      ...(esEmpresaLike ? {
        giro: form.giro.trim(),
        sector: form.sector.trim(),
        contactoPrincipal: form.contactoPrincipal.trim(),
        empresaMatrizId: form.empresaMatrizId || null
      } : {})
    };

    setGuardando(true);
    try {
      if (editando && id) {
        await actualizarCliente(id, payload);
        navigate(`/clientes/${id}`);
      } else {
        const nuevoId = await crearCliente(payload);
        navigate(`/clientes/${nuevoId}`);
      }
    } catch (err: any) {
      console.error('Error al guardar cliente:', err);
      setError(err.message || 'Error al guardar el cliente. Revisa la consola del navegador (F12).');
    } finally {
      setGuardando(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <>
      <PageHeader
        title={editando ? 'Editar cliente' : 'Nuevo cliente'}
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Volver
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="p-8 max-w-4xl space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card title="Información general">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Tipo de cliente" required>
              <select
                value={form.tipo}
                onChange={e => setForm({ ...form, tipo: e.target.value as TipoCliente })}
                className="w-full"
                disabled={editando}
              >
                {TIPOS_CLIENTE.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </FormField>

            <FormField label="RUT" required hint="Sin puntos ni guion, ej: 123456789">
              <input
                type="text"
                value={form.rut}
                onChange={e => setForm({ ...form, rut: e.target.value })}
                className="w-full"
                disabled={editando}
                placeholder="12345678-9"
              />
            </FormField>

            <FormField
              label={esEmpresaLike ? 'Razón social' : 'Nombre completo'}
              required
              className="md:col-span-2"
            >
              <input
                type="text"
                value={form.nombre}
                onChange={e => setForm({ ...form, nombre: e.target.value })}
                className="w-full"
              />
            </FormField>

            <FormField label="Canal de origen" required>
              <select
                value={form.canalOrigen}
                onChange={e => setForm({ ...form, canalOrigen: e.target.value as CanalOrigen })}
                className="w-full"
              >
                {CANALES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>

            <FormField label="Ejecutiva dueña" required>
              <select
                value={form.ejecutivaId}
                onChange={e => setForm({ ...form, ejecutivaId: e.target.value })}
                className="w-full"
              >
                <option value="">-- Seleccionar --</option>
                {usuarios.map(u => (
                  <option key={u.id} value={u.id}>{u.nombreCompleto} ({u.rol})</option>
                ))}
              </select>
            </FormField>

            <FormField label="Estado" required>
              <select
                value={form.estado}
                onChange={e => setForm({ ...form, estado: e.target.value as any })}
                className="w-full"
              >
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </FormField>
          </div>
        </Card>

        <Card title="Contacto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Teléfono">
              <input
                type="text"
                value={form.telefono}
                onChange={e => setForm({ ...form, telefono: e.target.value })}
                className="w-full"
                placeholder="+56 9 XXXX XXXX"
              />
            </FormField>
            <FormField label="Email">
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full"
              />
            </FormField>
            <FormField label="Dirección" className="md:col-span-2">
              <input
                type="text"
                value={form.direccion}
                onChange={e => setForm({ ...form, direccion: e.target.value })}
                className="w-full"
              />
            </FormField>
          </div>
        </Card>

        {esEmpresaLike && (
          <Card title={`Datos de ${form.tipo.toLowerCase()}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Giro">
                <input
                  type="text"
                  value={form.giro}
                  onChange={e => setForm({ ...form, giro: e.target.value })}
                  className="w-full"
                />
              </FormField>
              <FormField label="Sector / Industria">
                <input
                  type="text"
                  value={form.sector}
                  onChange={e => setForm({ ...form, sector: e.target.value })}
                  className="w-full"
                  placeholder="Bancario, Retail, Salud..."
                />
              </FormField>
              <FormField label="Contacto principal" className="md:col-span-2">
                <input
                  type="text"
                  value={form.contactoPrincipal}
                  onChange={e => setForm({ ...form, contactoPrincipal: e.target.value })}
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Empresa matriz"
                hint="Opcional. Vincula a una empresa/gobierno/agencia padre."
                className="md:col-span-2"
              >
                <select
                  value={form.empresaMatrizId}
                  onChange={e => setForm({ ...form, empresaMatrizId: e.target.value })}
                  className="w-full"
                >
                  <option value="">-- Sin matriz --</option>
                  {empresas
                    .filter(e => e.id !== id)
                    .map(e => (
                      <option key={e.id} value={e.id}>{e.nombre} ({e.tipo})</option>
                    ))}
                </select>
              </FormField>
            </div>
          </Card>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => navigate(-1)}>Cancelar</Button>
          <Button type="submit" disabled={guardando}>
            <Save className="w-4 h-4 mr-1.5" />
            {guardando ? 'Guardando...' : (editando ? 'Guardar cambios' : 'Crear cliente')}
          </Button>
        </div>
      </form>
    </>
  );
}
