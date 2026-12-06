// Special values for partial updates, understood by both backends.
export const INC = (n) => ({ __op: 'inc', n });
export const DEL = { __op: 'del' };

export function isSentinel(v) {
  return !!(v && typeof v === 'object' && v.__op);
}

export function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v) && !isSentinel(v);
}

/** Deep-merge a patch into data (the local backend's version of Firestore's merge). */
export function applyMerge(data, patch) {
  const out = isPlainObject(data) ? { ...data } : {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (isSentinel(v)) {
      if (v.__op === 'del') delete out[k];
      else if (v.__op === 'inc') out[k] = (typeof out[k] === 'number' ? out[k] : 0) + v.n;
    } else if (isPlainObject(v)) {
      out[k] = applyMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/** Remove sentinels from a full document (for plain sets). */
export function stripSentinels(data) {
  return applyMerge({}, data);
}
