import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, where
} from 'firebase/firestore';
import { db } from './firebase';
import { limpiarUndefined } from './firestoreHelpers';
import type { ItemCatalogo, Hotel, AreaItem } from '../types';

const COL = 'items_catalogo';

export async function listarItems(): Promise<ItemCatalogo[]> {
  const q = query(collection(db, COL), orderBy('area'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as ItemCatalogo));
}

export async function listarItemsPorHotel(hotel: Hotel): Promise<ItemCatalogo[]> {
  const q = query(
    collection(db, COL),
    where('hotel', '==', hotel),
    where('estado', '==', 'Activo')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as ItemCatalogo));
}

export async function listarItemsPorArea(area: AreaItem): Promise<ItemCatalogo[]> {
  const q = query(collection(db, COL), where('area', '==', area));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as ItemCatalogo));
}

export async function obtenerItem(id: string): Promise<ItemCatalogo | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return { ...snap.data(), id: snap.id } as ItemCatalogo;
}

export async function crearItem(item: Omit<ItemCatalogo, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, COL), limpiarUndefined(item));
  return ref.id;
}

export async function actualizarItem(id: string, cambios: Partial<ItemCatalogo>): Promise<void> {
  const { id: _id, ...limpio } = cambios;
  await updateDoc(doc(db, COL, id), limpiarUndefined(limpio));
}

export async function eliminarItem(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
