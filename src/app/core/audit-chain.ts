import { AuditEntry } from './models';

/**
 * In-memory demo of a hash-chained audit list. The hash is 32-bit FNV-1a: it shows
 * the chaining idea but is not cryptographic. Entries live only in this tab, and
 * removing entries from the end of the list cannot be detected.
 */
export function chainHash(entry: Omit<AuditEntry, 'hash'>): string {
  const input = [entry.prevHash, entry.seq, entry.ts, entry.runId, entry.action].join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** True when every entry is in order, linked to the one before it and unaltered. */
export function verifyAuditChain(entries: readonly AuditEntry[]): boolean {
  return entries.every(
    (e, i) =>
      e.seq === i + 1 &&
      e.prevHash === (i === 0 ? 'GENESIS' : entries[i - 1].hash) &&
      e.hash === chainHash(e),
  );
}
