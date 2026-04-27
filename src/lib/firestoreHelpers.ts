/**
 * Firestore no acepta `undefined` en valores. Este helper limpia recursivamente
 * todos los `undefined` de un objeto antes de enviarlo.
 */
export function limpiarUndefined<T extends Record<string, any>>(obj: T): T {
  const limpio: any = {};
  for (const key in obj) {
    const val: any = obj[key];
    if (val === undefined) continue;
    if (val === null) {
      limpio[key] = null;
    } else if (Array.isArray(val)) {
      limpio[key] = val.map((item: any) =>
        item && typeof item === 'object' && !Array.isArray(item)
          ? limpiarUndefined(item)
          : item
      );
    } else if (val && typeof val === 'object' && !(val instanceof Date)) {
      limpio[key] = limpiarUndefined(val);
    } else {
      limpio[key] = val;
    }
  }
  return limpio as T;
}
