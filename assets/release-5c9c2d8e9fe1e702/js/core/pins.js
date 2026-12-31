// Pin IDs are stored only on this device, using the original storage key.
const KEY = 'pharmachrome_pinned';
let fallback = [];
export function getPinned() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(value)) fallback = [...new Set(value.filter(x => typeof x === 'string'))];
  } catch {}
  return [...fallback];
}
export function setPinned(list) {
  fallback = [...list];
  try { localStorage.setItem(KEY, JSON.stringify(fallback)); } catch {}
}
export function togglePin(id) {
  let pinned = getPinned();
  pinned = pinned.includes(id) ? pinned.filter(x => x !== id) : [...pinned,id];
  setPinned(pinned);
  return pinned;
}
