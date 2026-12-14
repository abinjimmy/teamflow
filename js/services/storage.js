export function loadArray(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { ok: true, value: [] };
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return { ok: false, error: "Stored member data is not a valid list." };
    return { ok: true, value };
  } catch (error) {
    return { ok: false, error: "Saved member data could not be loaded." };
  }
}

export function saveArray(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return { ok: true, value };
  } catch (error) {
    return { ok: false, error: "Member changes could not be saved. Browser storage may be unavailable or full." };
  }
}
