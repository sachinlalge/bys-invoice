import { getStoredCounters, saveStoredCounters } from './storage.js';

/**
 * Prefix map for document types
 */
const PREFIXES = {
  invoice: 'BYS-INV',
  receipt: 'BYS-REC',
  booking: 'BYS-BKG',
};

/**
 * Returns the current year as string (e.g. '2026')
 */
export function getCurrentYear() {
  return new Date().getFullYear().toString();
}

/**
 * Returns what the next document number will be without consuming the sequence.
 */
export function peekNextDocumentNumber(type, year = getCurrentYear()) {
  const counters = getStoredCounters();
  const typeCounters = counters[type] || {};
  const currentVal = typeCounters[year] || 0;
  const nextVal = currentVal + 1;
  const prefix = PREFIXES[type] || `BYS-${type.toUpperCase()}`;
  return `${prefix}-${year}-${String(nextVal).padStart(3, '0')}`;
}

/**
 * Atomically consumes and increments the next document number.
 * Sequential numbers are NEVER decremented, even if a document is deleted.
 */
export function consumeNextDocumentNumber(type, year = getCurrentYear()) {
  const counters = getStoredCounters();
  if (!counters[type]) {
    counters[type] = {};
  }
  const currentVal = counters[type][year] || 0;
  const nextVal = currentVal + 1;
  counters[type][year] = nextVal;
  saveStoredCounters(counters);

  const prefix = PREFIXES[type] || `BYS-${type.toUpperCase()}`;
  return `${prefix}-${year}-${String(nextVal).padStart(3, '0')}`;
}

/**
 * Checks if a document number exists or sets the counter higher if an imported document has a higher sequence.
 */
export function syncCounterWithDocumentNumber(type, docNumber) {
  if (!docNumber || typeof docNumber !== 'string') return;
  const match = docNumber.match(/BYS-[A-Z]+-(\d{4})-(\d+)/);
  if (!match) return;

  const year = match[1];
  const seq = parseInt(match[2], 10);
  if (isNaN(seq)) return;

  const counters = getStoredCounters();
  if (!counters[type]) counters[type] = {};
  const currentVal = counters[type][year] || 0;
  if (seq > currentVal) {
    counters[type][year] = seq;
    saveStoredCounters(counters);
  }
}
