export function loadArray(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { ok: true, value: [] };
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return { ok: false, error: "Saved data is not a valid list." };
    return { ok: true, value };
  } catch (error) {
    return { ok: false, error: "Saved data could not be loaded." };
  }
}

export function saveArray(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return { ok: true, value };
  } catch (error) {
    return { ok: false, error: "Changes could not be saved. Browser storage may be unavailable or full." };
  }
}

export function saveArrays(storage, updates) {
  if (!Array.isArray(updates) || updates.length === 0) {
    return { ok: false, error: "No storage changes were provided." };
  }
  const keys = updates.map((update) => update?.key);
  if (updates.some((update) =>
    !update || typeof update.key !== "string" || !update.key ||
    !Array.isArray(update.value)) || new Set(keys).size !== keys.length) {
    return { ok: false, error: "Storage changes must contain unique keys and array values." };
  }

  const snapshots = [];
  try {
    updates.forEach(({ key }) => snapshots.push({ key, value: storage.getItem(key) }));
  } catch (error) {
    return {
      ok: false,
      error: "Saved data could not be read before changes were written."
    };
  }

  const writtenKeys = [];
  for (const update of updates) {
    const saved = saveArray(storage, update.key, update.value);
    if (!saved.ok) {
      const rollbackErrors = [];
      for (const key of writtenKeys.reverse()) {
        const snapshot = snapshots.find((item) => item.key === key);
        try {
          if (snapshot.value === null) storage.removeItem(key);
          else storage.setItem(key, snapshot.value);
        } catch (error) {
          rollbackErrors.push(key);
        }
      }
      const rollbackMessage = rollbackErrors.length
        ? ` Rollback failed for: ${rollbackErrors.join(", ")}.`
        : "";
      return { ok: false, error: `${saved.error}${rollbackMessage}` };
    }
    writtenKeys.push(update.key);
  }

  return { ok: true };
}
