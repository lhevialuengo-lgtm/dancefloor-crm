import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { limpiarUndefined } from './firestoreHelpers';
import type { Cliente } from '../types';

const COL = 'clientes';

// Convierte Timestamp de Firestore a string ISO
function normalizeDoc(docSnap: any): Cliente {
  const data = docSnap.data();
  return {
    ...data,
    id: docSnap.id,
    creadoEn: data.creadoEn instanceof Timestamp ? data.creadoEn.toDate().toISOString() : data.creadoEn,
    modificadoEn: data.modificadoEn instanceof Timestamp ? data.modificadoEn.toDate().toISOString() : data.modificadoEn
  } as Cliente;
}

export async function listarClientes(): Promise<Cliente[]> {
  const q = query(collection(db, COL), orderBy('nombre'));
  const snap = await getDocs(q);
  return snap.docs.map(normalizeDoc);
}

export async function obtenerCliente(id: string): Promise<Cliente | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return normalizeDoc(snap);
}

export async function buscarPorRut(rut: string): Promise<Cliente | null> {
  const q = query(collection(db, COL), where('rut', '==', rut));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return normalizeDoc(snap.docs[0]);
}

export async function crearCliente(cliente: Omit<Cliente, 'id' | 'creadoEn' | 'modificadoEn'>): Promise<string> {
  // Validar RUT único
  const existente = await buscarPorRut(cliente.rut);
  if (existente) {
    throw new Error(`Ya existe un cliente con RUT ${cliente.rut}: ${existente.nombre}`);
  }
  const ref = await addDoc(collection(db, COL), {
    ...limpiarUndefined(cliente),
    creadoEn: serverTimestamp(),
    modificadoEn: serverTimestamp()
  });
  return ref.id;
}

export async function actualizarCliente(id: string, cambios: Partial<Cliente>): Promise<void> {
  const { id: _id, creadoEn: _c, ...limpio } = cambios;
  await updateDoc(doc(db, COL, id), {
    ...limpiarUndefined(limpio),
    modificadoEn: serverTimestamp()
  });
}

export async function eliminarCliente(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
