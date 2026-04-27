# Dancefloor CRM — Grupo Almacruz

Sistema CRM + Space Management System para la unidad de Salones y Eventos.

**Versión:** 0.1.0 — MVP Fase 1 (Clientes y Oportunidades)

## Stack técnico

- **Frontend:** React 18 + TypeScript + Vite
- **Estilos:** Tailwind CSS
- **Backend:** Firebase (Firestore + Auth)
- **Routing:** React Router v6
- **Proyecto Firebase:** `dancefloor-crm`

## Alcance del MVP actual

**✅ Incluido:**
- Gestión de clientes (empresas y personas naturales)
- Pipeline de oportunidades con 6 estados y probabilidades
- Items del catálogo agregables a oportunidades con cálculo de montos
- Mantenedores de salones, items y usuarios
- Dashboard con KPIs básicos
- Selector simple de salón (sin bloqueos)

**❌ Fuera del MVP (fases siguientes):**
- Login y control de permisos por rol
- Calendario de salones con bloqueos (SMS)
- Generación de cotizaciones y contratos Word/PDF
- Informativo de operaciones
- Reportería avanzada
- Seguimiento de acciones sobre oportunidades
- Gestión de pagos

---

## Instalación (primera vez)

### Requisitos en tu computador

Verifica con TI que tengas instalado:

- **Node.js** versión 20 LTS o superior (verifica con `node -v`)
- **Git** (verifica con `git --version`)
- **Visual Studio Code** (opcional pero recomendado)

### Paso 1: Clonar el repositorio

```bash
git clone <url-del-repo>
cd dancefloor-crm
```

### Paso 2: Instalar dependencias

```bash
npm install
```

Esto descarga todas las librerías necesarias (React, Firebase, etc.) en la carpeta `node_modules`. Puede tardar 1-3 minutos la primera vez.

### Paso 3: Cargar datos iniciales (seed)

```bash
npm run seed
```

Este comando carga en tu Firebase:
- 248 items del catálogo (banquetería, AV, salones, experiencias VSC)
- 39 salones con capacidades por montaje
- Un usuario Administrador inicial

El script es **idempotente**: puede ejecutarse varias veces sin duplicar datos. Si necesitas recargar todo desde cero:

```bash
npm run seed -- --force
```

### Paso 4: Correr la app en local

```bash
npm run dev
```

Abre tu navegador en http://localhost:5173

---

## Estructura del proyecto

```
dancefloor-crm/
├── src/
│   ├── App.tsx                # Rutas principales
│   ├── main.tsx               # Entry point
│   ├── index.css              # Estilos Tailwind
│   ├── types/
│   │   └── index.ts           # Tipos TypeScript del dominio
│   ├── lib/
│   │   ├── firebase.ts        # Configuración Firebase
│   │   ├── clientes.ts        # CRUD Clientes
│   │   ├── oportunidades.ts   # CRUD Oportunidades
│   │   ├── salones.ts         # CRUD Salones
│   │   ├── items.ts           # CRUD Items catálogo
│   │   ├── usuarios.ts        # CRUD Usuarios
│   │   └── format.ts          # Formatters (CLP, RUT, fecha)
│   ├── components/
│   │   ├── Layout.tsx         # Layout con sidebar
│   │   ├── ui.tsx             # Componentes reutilizables
│   │   └── estados.ts         # Helpers de estados de oportunidad
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── ClientesLista.tsx
│   │   ├── ClienteForm.tsx
│   │   ├── ClienteDetalle.tsx
│   │   ├── OportunidadesLista.tsx
│   │   ├── OportunidadForm.tsx
│   │   ├── OportunidadDetalle.tsx
│   │   ├── SalonesLista.tsx
│   │   ├── ItemsLista.tsx
│   │   ├── UsuariosLista.tsx
│   │   └── Configuracion.tsx
│   └── data/
│       ├── seed-items.json    # 248 items del catálogo
│       └── seed-salones.json  # 39 salones
├── scripts/
│   └── seed.ts                # Script de carga inicial
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── firestore.rules            # Reglas de seguridad Firestore
```

---

## Comandos útiles

| Comando | Descripción |
|---------|-------------|
| `npm install` | Instala dependencias |
| `npm run dev` | Corre la app en modo desarrollo (http://localhost:5173) |
| `npm run build` | Compila para producción |
| `npm run preview` | Previsualiza build de producción localmente |
| `npm run seed` | Carga datos iniciales (idempotente) |
| `npm run seed -- --force` | Recarga todo desde cero |

---

## Flujo de uso típico

1. **Configurar usuarios** en `/usuarios` (crear ejecutivas, coordinadoras, etc.)
2. **Verificar salones e items** en `/salones` y `/items` (ya cargados por seed)
3. **Crear clientes** en `/clientes/nuevo`
4. **Crear oportunidades** en `/oportunidades/nueva`, seleccionando cliente, hotel, fechas, salón e items del catálogo
5. **Mover oportunidades** por el pipeline (Prospecto → Cotizado → Negociación → Confirmado → Finalizado)
6. Si se pierde una oportunidad, registrar motivo de pérdida

---

## Seguridad Firestore (importante)

Durante el MVP, las reglas de Firestore están en **modo de prueba** (vencen 30 días después de crear el proyecto). Antes de que venzan:

1. Implementar login con Firebase Auth
2. Activar las reglas de seguridad de `firestore.rules`
3. Desplegarlas con `firebase deploy --only firestore:rules`

El equipo TI coordinará este paso antes del vencimiento del modo prueba.

---

## Soporte

Ante cualquier error o duda técnica:
- **Lucas** — Product Owner (negocio, diseño funcional)
- **Equipo TI Almacruz** — Soporte técnico (deploys, Firebase, bugs)
- **Claude** — Asistente de desarrollo (nuevas funcionalidades, refactors)
