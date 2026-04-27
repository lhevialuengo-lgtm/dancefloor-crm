/**
 * Script de seed — carga datos iniciales en Firebase.
 *
 * Uso:
 *   npm run seed
 *
 * Carga:
 *   - 248 items del catálogo (banquetería, AV, salones, experiencias VSC)
 *   - 39 salones con capacidades por montaje
 *   - Un usuario Admin inicial
 *
 * El script es idempotente: si ya hay datos cargados, los salta.
 * Para forzar recarga completa, ejecutar: npm run seed -- --force
 */

import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, getDocs, addDoc, writeBatch, doc, query, limit
} from 'firebase/firestore';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const firebaseConfig = {
  apiKey: "AIzaSyCzjkD2-OHlLygondeLibRNncaqqhnBA4g",
  authDomain: "dancefloor-crm.firebaseapp.com",
  projectId: "dancefloor-crm",
  storageBucket: "dancefloor-crm.firebasestorage.app",
  messagingSenderId: "1019518892653",
  appId: "1:1019518892653:web:502aa24de22a578a151d64"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const forzar = process.argv.includes('--force');

// ============================================================
async function coleccionTieneDatos(nombre: string): Promise<boolean> {
  const snap = await getDocs(query(collection(db, nombre), limit(1)));
  return !snap.empty;
}

async function cargarEnLotes(nombreCol: string, registros: any[]) {
  // Firestore permite hasta 500 operaciones por batch
  const CHUNK = 450;
  let total = 0;
  for (let i = 0; i < registros.length; i += CHUNK) {
    const lote = registros.slice(i, i + CHUNK);
    const batch = writeBatch(db);
    for (const reg of lote) {
      const ref = doc(collection(db, nombreCol));
      batch.set(ref, reg);
    }
    await batch.commit();
    total += lote.length;
    console.log(`   → ${total}/${registros.length} ${nombreCol} cargados`);
  }
}

async function eliminarTodos(nombreCol: string) {
  const snap = await getDocs(collection(db, nombreCol));
  if (snap.empty) return;
  console.log(`   → Eliminando ${snap.size} registros existentes de ${nombreCol}...`);
  const CHUNK = 450;
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += CHUNK) {
    const lote = docs.slice(i, i + CHUNK);
    const batch = writeBatch(db);
    for (const d of lote) batch.delete(d.ref);
    await batch.commit();
  }
}

// ============================================================
async function seedUsuarios() {
  console.log('\n[1/3] Usuarios');
  if (!forzar && await coleccionTieneDatos('usuarios')) {
    console.log('   ✓ Ya hay usuarios cargados, se mantiene lo existente.');
    console.log('   (usar --force para recrear)');
    return;
  }

  if (forzar) await eliminarTodos('usuarios');

  const usuariosIniciales = [
    {
      email: 'admin@grupoalmacruz.cl',
      nombreCompleto: 'Administrador',
      rol: 'Admin',
      hotelPrimario: 'Ambos',
      estado: 'Activo'
    }
  ];

  await cargarEnLotes('usuarios', usuariosIniciales);
  console.log(`   ✓ ${usuariosIniciales.length} usuario(s) creado(s)`);
}

async function seedSalones() {
  console.log('\n[2/3] Salones');
  if (!forzar && await coleccionTieneDatos('salones')) {
    console.log('   ✓ Ya hay salones cargados, se mantiene lo existente.');
    return;
  }

  if (forzar) await eliminarTodos('salones');

  const jsonPath = join(__dirname, '../src/data/seed-salones.json');
  const salones = JSON.parse(readFileSync(jsonPath, 'utf-8'));

  // Firestore no acepta undefined, solo null u omitir
  const limpios = salones.map((s: any) => {
    const copia: any = {};
    for (const k in s) if (s[k] !== undefined && s[k] !== null) copia[k] = s[k];
    if (!copia.capacidades) copia.capacidades = [];
    return copia;
  });

  await cargarEnLotes('salones', limpios);
  console.log(`   ✓ ${limpios.length} salones cargados`);
}

async function seedItems() {
  console.log('\n[3/3] Catálogo de items');
  if (!forzar && await coleccionTieneDatos('items_catalogo')) {
    console.log('   ✓ Ya hay items cargados, se mantiene lo existente.');
    return;
  }

  if (forzar) await eliminarTodos('items_catalogo');

  const jsonPath = join(__dirname, '../src/data/seed-items.json');
  const items = JSON.parse(readFileSync(jsonPath, 'utf-8'));

  const limpios = items.map((i: any) => {
    const copia: any = {};
    for (const k in i) if (i[k] !== undefined && i[k] !== null) copia[k] = i[k];
    return copia;
  });

  await cargarEnLotes('items_catalogo', limpios);
  console.log(`   ✓ ${limpios.length} items cargados`);
}

// ============================================================
async function main() {
  console.log('============================================');
  console.log('  SEED — Dancefloor CRM (dancefloor-crm)');
  console.log('============================================');
  if (forzar) {
    console.log('\n⚠️  Modo --force activo: datos existentes serán ELIMINADOS y recargados.');
  }

  try {
    await seedUsuarios();
    await seedSalones();
    await seedItems();
    console.log('\n✅ Seed completado con éxito.');
    console.log('\nPróximos pasos:');
    console.log('  1. Abre la app con: npm run dev');
    console.log('  2. Verifica el catálogo en /items');
    console.log('  3. Verifica los salones en /salones');
    console.log('  4. Crea tu primer cliente en /clientes/nuevo');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Error en el seed:', err);
    process.exit(1);
  }
}

main();
