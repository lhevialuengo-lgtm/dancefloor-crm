import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy
} from 'firebase/firestore';
import { db } from './firebase';
import { limpiarUndefined } from './firestoreHelpers';
import type { Usuario } from '../types';

const COL = 'usuarios';

export async function listarUsuarios(): Promise<Usuario[]> {
  const q = query(collection(db, COL), orderBy('nombreCompleto'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as Usuario));
}

export async function obtenerUsuario(id: string): Promise<Usuario | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return { ...snap.data(), id: snap.id } as Usuario;
}

export async function crearUsuario(usuario: Omit<Usuario, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, COL), limpiarUndefined(usuario));
  return ref.id;
}

export async function actualizarUsuario(id: string, cambios: Partial<Usuario>): Promise<void> {
  const { id: _id, ...limpio } = cambios;
  await updateDoc(doc(db, COL, id), limpiarUndefined(limpio));
}

export async function eliminarUsuario(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
