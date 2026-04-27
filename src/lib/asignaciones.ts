import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, Timestamp, writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import { limpiarUndefined } from './firestoreHelpers';
import { obtenerSalon } from './salones';
import type {
  AsignacionSalon, BloqueHorario, TipoBloqueo, EstadoOportunidad, Conflicto, Salon
} from '../types';
import { tipoBloqueoSegunEstado } from '../types';

const COL_ASIGNACIONES = 'asignaciones_salones';
const COL_CONFLICTOS = 'conflictos';

function normalizeAsignacion(docSnap: any): AsignacionSalon {
  const data = docSnap.data();
  return {
    ...data,
    id: docSnap.id,
    creadoEn: data.creadoEn instanceof Timestamp ? data.creadoEn.toDate().toISOString() : data.creadoEn,
    modificadoEn: data.modificadoEn instanceof Timestamp ? data.modificadoEn.toDate().toISOString() : data.modificadoEn
  } as AsignacionSalon;
}

function normalizeConflicto(docSnap: any): Conflicto {
  const data = docSnap.data();
  return {
    ...data,
    id: docSnap.id,
    creadoEn: data.creadoEn instanceof Timestamp ? data.creadoEn.toDate().toISOString() : data.creadoEn,
    resueltoEn: data.resueltoEn instanceof Timestamp ? data.resueltoEn.toDate().toISOString() : data.resueltoEn
  } as Conflicto;
}

// ============================================================
// LECTURAS
// ============================================================

export async function listarAsignaciones(): Promise<AsignacionSalon[]> {
  const q = query(collection(db, COL_ASIGNACIONES), orderBy('fecha'));
  const snap = await getDocs(q);
  return snap.docs.map(normalizeAsignacion);
}

export async function listarAsignacionesPorOportunidad(oportunidadId: string): Promise<AsignacionSalon[]> {
  const q = query(
    collection(db, COL_ASIGNACIONES),
    where('oportunidadId', '==', oportunidadId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(normalizeAsignacion);
}

export async function listarAsignacionesPorSalon(salonId: string): Promise<AsignacionSalon[]> {
  const q = query(
    collection(db, COL_ASIGNACIONES),
    where('salonId', '==', salonId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(normalizeAsignacion);
}

export async function listarAsignacionesPorRangoFechas(
  fechaDesde: string,
  fechaHasta: string,
  hotel?: string
): Promise<AsignacionSalon[]> {
  let q = query(
    collection(db, COL_ASIGNACIONES),
    where('fecha', '>=', fechaDesde),
    where('fecha', '<=', fechaHasta)
  );
  if (hotel) {
    q = query(q, where('hotel', '==', hotel));
  }
  const snap = await getDocs(q);
  return snap.docs.map(normalizeAsignacion);
}

// ============================================================
// CONFLICTOS / DETECCIÓN
// ============================================================

/**
 * Verifica si un salón está disponible en una fecha y bloques específicos.
 * Devuelve las asignaciones que generan conflicto (vacío = disponible).
 *
 * Considera salones combinables: si el salón solicitado es parte de un combinado,
 * o si el solicitado es combinado y sus partes están ocupadas, todo cuenta como conflicto.
 */
export async function verificarDisponibilidad(
  salonId: string,
  fecha: string,
  bloques: BloqueHorario[],
  excluirOportunidadId?: string
): Promise<{
  disponible: boolean;
  conflictosFirmes: AsignacionSalon[];
  conflictosTentativos: AsignacionSalon[];
}> {
  // Obtenemos el salón solicitado para saber si es combinable o parte de uno
  const salon = await obtenerSalon(salonId);

  // IDs de salones a verificar: el solicitado + sus partes (si es combinable) + cualquier salón
  // combinado que lo tenga como parte
  const salonesAfectados = await idsSalonesAfectadosPor(salonId, salon);

  // Buscar asignaciones existentes en la misma fecha sobre cualquier salón afectado
  const asignacionesEnFecha: AsignacionSalon[] = [];
  for (const sId of salonesAfectados) {
    const q = query(
      collection(db, COL_ASIGNACIONES),
      where('salonId', '==', sId),
      where('fecha', '==', fecha)
    );
    const snap = await getDocs(q);
    snap.docs.forEach(d => asignacionesEnFecha.push(normalizeAsignacion(d)));
  }

  // Filtrar las que comparten al menos un bloque y no son de la misma oportunidad
  const conflictos = asignacionesEnFecha.filter(a => {
    if (excluirOportunidadId && a.oportunidadId === excluirOportunidadId) return false;
    return a.bloques.some(b => bloques.includes(b));
  });

  const conflictosFirmes = conflictos.filter(c => c.tipoBloqueo === 'Firme');
  const conflictosTentativos = conflictos.filter(c => c.tipoBloqueo === 'Tentativo');

  return {
    disponible: conflictosFirmes.length === 0 && conflictosTentativos.length === 0,
    conflictosFirmes,
    conflictosTentativos
  };
}

/**
 * Devuelve la lista de salones afectados por bloquear el salón dado.
 * Ej: si se bloquea "Mapuche A", se afectan también todos los combinados que lo incluyan.
 *     si se bloquea "Mapuche A+B" (combinado), se afectan "Mapuche A" y "Mapuche B".
 */
async function idsSalonesAfectadosPor(salonId: string, salon: Salon | null): Promise<string[]> {
  const ids = new Set<string>([salonId]);

  if (!salon) return Array.from(ids);

  // Si el salón es combinable y tiene partes, agregar las partes
  if (salon.esCombinable && salon.partesCombinadas?.length) {
    salon.partesCombinadas.forEach(p => ids.add(p));
  }

  // Buscar combinados que contengan este salón como parte
  const q = query(
    collection(db, 'salones'),
    where('esCombinable', '==', true)
  );
  const snap = await getDocs(q);
  snap.docs.forEach(d => {
    const data = d.data() as Salon;
    if (data.partesCombinadas?.includes(salonId)) {
      ids.add(d.id);
    }
  });

  return Array.from(ids);
}

// ============================================================
// CREACIÓN / SINCRONIZACIÓN DE ASIGNACIONES DE UNA OPORTUNIDAD
// ============================================================

/**
 * Sincroniza las asignaciones de salón de una oportunidad.
 * Borra todas las anteriores y crea las nuevas.
 *
 * El tipoBloqueo se calcula automáticamente según el estado de la oportunidad.
 *
 * NO valida conflictos firmes acá: la validación debe hacerse antes en la UI.
 * Sí registra conflictos cuando una asignación pasa a Firme y hay tentativos en el mismo slot.
 */
export async function sincronizarAsignacionesOportunidad(
  oportunidadId: string,
  asignaciones: Array<{
    salonId: string;
    salonNombre?: string;
    hotel: string;
    fecha: string;
    bloques: BloqueHorario[];
  }>,
  meta: {
    oportunidadNombre?: string;
    clienteId?: string;
    clienteNombre?: string;
    ejecutivaId?: string;
    ejecutivaNombre?: string;
    estadoOportunidad: EstadoOportunidad;
  }
): Promise<void> {
  const tipoBloqueo = tipoBloqueoSegunEstado(meta.estadoOportunidad);

  // Obtener asignaciones existentes
  const existentes = await listarAsignacionesPorOportunidad(oportunidadId);

  // Borrar todas las existentes
  if (existentes.length > 0) {
    const batch = writeBatch(db);
    existentes.forEach(a => {
      if (a.id) batch.delete(doc(db, COL_ASIGNACIONES, a.id));
    });
    await batch.commit();
  }

  // Si la oportunidad está en estado que no bloquea (Prospecto, Perdido), no creamos nada
  if (!tipoBloqueo) return;

  // Para cada asignación, expandimos a todos los salones afectados (combinables)
  for (const a of asignaciones) {
    const salon = await obtenerSalon(a.salonId);
    const salonesAfectados = await idsSalonesAfectadosPor(a.salonId, salon);

    for (const sId of salonesAfectados) {
      let salonNombre = a.salonNombre;
      let hotel = a.hotel;

      if (sId !== a.salonId) {
        const sAfect = await obtenerSalon(sId);
        if (sAfect) {
          salonNombre = sAfect.nombre;
          hotel = sAfect.hotel;
        }
      }

      const nueva: Omit<AsignacionSalon, 'id'> = {
        oportunidadId,
        oportunidadNombre: meta.oportunidadNombre,
        clienteId: meta.clienteId,
        clienteNombre: meta.clienteNombre,
        ejecutivaId: meta.ejecutivaId,
        ejecutivaNombre: meta.ejecutivaNombre,
        estadoOportunidad: meta.estadoOportunidad,
        salonId: sId,
        salonNombre,
        hotel: hotel as any,
        fecha: a.fecha,
        bloques: a.bloques,
        tipoBloqueo,
        origenSalonCombinadoId: sId !== a.salonId ? a.salonId : undefined
      };

      await addDoc(
        collection(db, COL_ASIGNACIONES),
        limpiarUndefined({
          ...nueva,
          creadoEn: serverTimestamp(),
          modificadoEn: serverTimestamp()
        })
      );
    }

    // Si es Firme, detectar tentativos de OTRAS oportunidades y registrar conflictos
    if (tipoBloqueo === 'Firme') {
      const { conflictosTentativos } = await verificarDisponibilidad(
        a.salonId, a.fecha, a.bloques, oportunidadId
      );
      for (const tentativo of conflictosTentativos) {
        await registrarConflicto({
          oportunidadAfectadaId: tentativo.oportunidadId,
          oportunidadAfectadaNombre: tentativo.oportunidadNombre,
          ejecutivaAfectadaId: tentativo.ejecutivaId,
          ejecutivaAfectadaNombre: tentativo.ejecutivaNombre,
          oportunidadConfirmadaId: oportunidadId,
          oportunidadConfirmadaNombre: meta.oportunidadNombre,
          salonId: a.salonId,
          salonNombre: a.salonNombre,
          fecha: a.fecha,
          bloques: a.bloques.filter(b => tentativo.bloques.includes(b)),
          estado: 'Pendiente'
        });
      }
    }
  }
}

export async function eliminarAsignacionesOportunidad(oportunidadId: string): Promise<void> {
  const existentes = await listarAsignacionesPorOportunidad(oportunidadId);
  if (existentes.length === 0) return;
  const batch = writeBatch(db);
  existentes.forEach(a => {
    if (a.id) batch.delete(doc(db, COL_ASIGNACIONES, a.id));
  });
  await batch.commit();
}

// ============================================================
// CONFLICTOS
// ============================================================

export async function registrarConflicto(conflicto: Omit<Conflicto, 'id' | 'creadoEn'>): Promise<string> {
  const ref = await addDoc(
    collection(db, COL_CONFLICTOS),
    limpiarUndefined({
      ...conflicto,
      creadoEn: serverTimestamp()
    })
  );
  return ref.id;
}

export async function listarConflictosPorOportunidad(oportunidadId: string): Promise<Conflicto[]> {
  const q = query(
    collection(db, COL_CONFLICTOS),
    where('oportunidadAfectadaId', '==', oportunidadId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(normalizeConflicto);
}

export async function listarConflictosPendientes(): Promise<Conflicto[]> {
  const q = query(
    collection(db, COL_CONFLICTOS),
    where('estado', '==', 'Pendiente')
  );
  const snap = await getDocs(q);
  return snap.docs.map(normalizeConflicto);
}

export async function resolverConflicto(
  conflictoId: string,
  resolucion: string,
  estado: 'Resuelto' | 'Ignorado' = 'Resuelto'
): Promise<void> {
  await updateDoc(doc(db, COL_CONFLICTOS, conflictoId), {
    estado,
    resolucion,
    resueltoEn: serverTimestamp()
  });
}
