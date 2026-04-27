import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp, Timestamp, where
} from 'firebase/firestore';
import { db } from './firebase';
import { limpiarUndefined } from './firestoreHelpers';
import type { Oportunidad, EstadoOportunidad } from '../types';

const COL = 'oportunidades';

function normalizeDoc(docSnap: any): Oportunidad {
  const data = docSnap.data();
  return {
    ...data,
    id: docSnap.id,
    creadoEn: data.creadoEn instanceof Timestamp ? data.creadoEn.toDate().toISOString() : data.creadoEn,
    modificadoEn: data.modificadoEn instanceof Timestamp ? data.modificadoEn.toDate().toISOString() : data.modificadoEn
  } as Oportunidad;
}

export async function listarOportunidades(): Promise<Oportunidad[]> {
  const q = query(collection(db, COL), orderBy('creadoEn', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(normalizeDoc);
}

export async function listarOportunidadesPorCliente(clienteId: string): Promise<Oportunidad[]> {
  const q = query(collection(db, COL), where('clienteId', '==', clienteId));
  const snap = await getDocs(q);
  return snap.docs.map(normalizeDoc);
}

export async function listarOportunidadesPorEstado(estado: EstadoOportunidad): Promise<Oportunidad[]> {
  const q = query(collection(db, COL), where('estado', '==', estado));
  const snap = await getDocs(q);
  return snap.docs.map(normalizeDoc);
}

export async function obtenerOportunidad(id: string): Promise<Oportunidad | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return normalizeDoc(snap);
}

export async function crearOportunidad(op: Omit<Oportunidad, 'id' | 'creadoEn' | 'modificadoEn'>): Promise<string> {
  const ref = await addDoc(collection(db, COL), {
    ...limpiarUndefined(op),
    creadoEn: serverTimestamp(),
    modificadoEn: serverTimestamp()
  });
  return ref.id;
}

export async function actualizarOportunidad(id: string, cambios: Partial<Oportunidad>): Promise<void> {
  const { id: _id, creadoEn: _c, ...limpio } = cambios;
  await updateDoc(doc(db, COL, id), {
    ...limpiarUndefined(limpio),
    modificadoEn: serverTimestamp()
  });
}

export async function eliminarOportunidad(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}

// Calcula el monto valorizado sumando los subtotales de items
export function calcularMontoValorizado(oportunidad: Pick<Oportunidad, 'items'>): number {
  return oportunidad.items.reduce((sum, item) => sum + item.subtotalNeto, 0);
}
