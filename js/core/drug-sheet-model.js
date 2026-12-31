// Manual pharmacology study sheets; never fetch or infer pharmaceutical facts.
export const STORAGE_KEY = 'pharmacologyDrugSheets_v1';
export const MAX_SHEETS = 200;
export const FIELDS = [
  { id: 'drug-class', label: 'Drug class', limit: 250, short: true },
  { id: 'generic-name', label: 'Generic name', limit: 250, short: true, required: true },
  { id: 'brand-name', label: 'Brand name', limit: 250, short: true },
  { id: 'dosage', label: 'Dosage and indications', limit: 3000, full: true },
  { id: 'method', label: 'Mechanism of action', limit: 3000 },
  { id: 'adverse', label: 'Adverse effects', limit: 3000 },
  { id: 'contra', label: 'Contraindications', limit: 3000 },
  { id: 'interactions', label: 'Interactions', limit: 3000 },
  { id: 'education', label: 'Patient education', limit: 3000 },
  { id: 'notes', label: 'Notes', limit: 3000 },
];
export const makeId = () => globalThis.crypto?.randomUUID?.() || 'sheet-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
export function emptySheet() {
  return Object.fromEntries(FIELDS.map(f => [f.id, '']));
}
export function validateSheet(value, requireName = true) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid drug sheet.');
  const result = {};
  for (const f of FIELDS) {
    const input = value[f.id] ?? '';
    if (typeof input !== 'string' || input.length > f.limit) throw Error(f.label + ' must be text of at most ' + f.limit + ' characters.');
    result[f.id] = input.trim();
  }
  if (requireName && !result['generic-name']) throw Error('Please enter a generic name.');
  if (typeof value.id === 'string' && value.id.length > 0 && value.id.length <= 120) result.id = value.id;
  return result;
}
export function normalizeSheets(raw) {
  if (!Array.isArray(raw) || raw.length > MAX_SHEETS) throw Error('Backup must contain an array of up to ' + MAX_SHEETS + ' drug sheets.');
  const seen = new Set();
  return raw.map(entry => {
    const d = validateSheet(entry);
    if (!d.id || seen.has(d.id)) d.id = makeId();
    seen.add(d.id);
    return d;
  });
}
export function decodeBackup(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw Error('This file is not a valid JSON backup.'); }
  if (Array.isArray(parsed)) return normalizeSheets(parsed);
  if (parsed?.format !== 'pharmachrome-drug-sheets' || parsed?.version !== 1) throw Error('Unsupported drug sheet backup format.');
  return normalizeSheets(parsed.sheets);
}
export function encodeBackup(sheets) {
  return JSON.stringify({format:'pharmachrome-drug-sheets', version:1, sheets:normalizeSheets(sheets)},null,2);
}
export function mergeBackup(current, incoming) {
  const ids = new Set(current.map(d => d.id));
  const added = incoming.filter(d => !ids.has(d.id));
  if (current.length + added.length > MAX_SHEETS) throw Error('Maximum of ' + MAX_SHEETS + ' saved sheets would be exceeded.');
  return { sheets: [...current, ...added], added: added.length };
}
