import { PageHeader, Card } from '../components/ui';
import { Info } from 'lucide-react';

export default function Configuracion() {
  return (
    <>
      <PageHeader
        title="Configuración"
        description="Información del proyecto y estado del MVP"
      />

      <div className="p-8 max-w-4xl space-y-6">
        <Card title="Estado del MVP">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-700 space-y-2">
              <p>Este es el MVP de Fase 1 del sistema. Están habilitados:</p>
              <ul className="list-disc ml-5 space-y-1">
                <li>Gestión de clientes (empresas y personas naturales)</li>
                <li>Pipeline de oportunidades con 6 estados y probabilidades sugeridas</li>
                <li>Agregar items del catálogo a oportunidades con cálculo de montos</li>
                <li>Mantenedores básicos de salones, items y usuarios</li>
              </ul>
              <p className="pt-2">Pendiente para fases siguientes:</p>
              <ul className="list-disc ml-5 space-y-1">
                <li>Login y permisos por rol (actualmente modo admin único)</li>
                <li>Calendario de salones con bloqueos tentativos y firmes (SMS)</li>
                <li>Generación de cotizaciones Word/PDF</li>
                <li>Contratos e informativos de operaciones</li>
                <li>Reportería y dashboards</li>
                <li>Acciones de seguimiento (llamadas, emails, notas)</li>
                <li>Gestión de pagos</li>
              </ul>
            </div>
          </div>
        </Card>

        <Card title="Infraestructura">
          <dl className="text-sm space-y-2">
            <div className="flex justify-between">
              <dt className="text-gray-500">Proyecto Firebase</dt>
              <dd className="font-mono text-gray-900">dancefloor-crm</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Región Firestore</dt>
              <dd className="text-gray-900">southamerica-east1 (São Paulo)</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Plan</dt>
              <dd className="text-gray-900">Spark (gratuito)</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Versión</dt>
              <dd className="text-gray-900">0.1.0 — MVP Fase 1</dd>
            </div>
          </dl>
        </Card>

        <Card title="Cómo cargar el catálogo de items">
          <div className="text-sm text-gray-700 space-y-2">
            <p>
              Para cargar los 248 items del catálogo (banquetería, AV, salones, experiencias VSC),
              ejecuta el script de seed desde la terminal del proyecto:
            </p>
            <pre className="bg-gray-900 text-green-400 p-3 rounded text-xs overflow-x-auto">
{`npm run seed`}
            </pre>
            <p>
              Esto cargará en Firebase:
            </p>
            <ul className="list-disc ml-5 space-y-1">
              <li>Los 248 items del catálogo (banquetería, AV, salones, espacios y experiencias VSC)</li>
              <li>Los salones de HAC y HSCP con sus capacidades por montaje</li>
              <li>Un usuario Admin inicial para empezar a usar el sistema</li>
            </ul>
            <p className="text-yellow-700 pt-2">
              El script es idempotente: puede ejecutarse múltiples veces sin duplicar datos.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
