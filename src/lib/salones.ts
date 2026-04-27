import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy
} from 'firebase/firestore';
import { db } from './firebase';
import { limpiarUndefined } from './firestoreHelpers';
import type { Salon } from '../types';

const COL = 'salones';

export async function listarSalones(): Promise<Salon[]> {
  const q = query(collection(db, COL), orderBy('nombre'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as Salon));
}

export async function obtenerSalon(id: string): Promise<Salon | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return { ...snap.data(), id: snap.id } as Salon;
}

export async function crearSalon(salon: Omit<Salon, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, COL), limpiarUndefined(salon));
  return ref.id;
}

export async function actualizarSalon(id: string, cambios: Partial<Salon>): Promise<void> {
  const { id: _id, ...limpio } = cambios;
  await updateDoc(doc(db, COL, id), limpiarUndefined(limpio));
}

export async function eliminarSalon(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
