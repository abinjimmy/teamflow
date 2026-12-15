import test from "node:test";
import assert from "node:assert/strict";
import { loadArray, saveArray, saveArrays } from "../../js/services/storage.js";

function memoryStorage(initial = null) {
  const values = new Map(initial === null ? [] : [["members", initial]]);
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    }
  };
}

test("loadArray loads an array", () => {
  const storage = memoryStorage('[{"id":"1"}]');
  assert.deepEqual(loadArray(storage, "members"), { ok: true, value: [{ id: "1" }] });
});

test("loadArray rejects malformed JSON and non-array data", () => {
  const malformed = loadArray(memoryStorage("{"), "members");
  const nonArray = loadArray(memoryStorage("{}"), "members");
  assert.equal(malformed.ok, false);
  assert.equal(nonArray.ok, false);
  assert.match(nonArray.error, /Saved data/);
});

test("saveArray serializes and stores data", () => {
  const storage = memoryStorage();
  const value = [{ id: "1", name: "Alex" }];
  assert.equal(saveArray(storage, "members", value).ok, true);
  assert.equal(loadArray(storage, "members").ok, true);
});

test("saveArray reports unavailable storage", () => {
  const storage = {
    setItem() {
      throw new Error("Unavailable");
    }
  };
  const result = saveArray(storage, "members", []);
  assert.equal(result.ok, false);
  assert.match(result.error, /Changes could not be saved/);
});

test("saveArrays writes multiple distinct array keys", () => {
  const storage = memoryStorage();
  const result = saveArrays(storage, [
    { key: "members", value: [{ id: "m1" }] },
    { key: "projects", value: [{ id: "p1" }] }
  ]);
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(loadArray(storage, "members").value, [{ id: "m1" }]);
  assert.deepEqual(loadArray(storage, "projects").value, [{ id: "p1" }]);
});

test("saveArrays rejects empty, malformed, and duplicate-key changes", () => {
  const storage = memoryStorage();
  assert.equal(saveArrays(storage, []).ok, false);
  assert.equal(saveArrays(storage, [{ key: "", value: [] }]).ok, false);
  assert.equal(saveArrays(storage, [
    { key: "members", value: [] },
    { key: "members", value: [] }
  ]).ok, false);
  assert.equal(storage.getItem("members"), null);
});

test("saveArrays restores prior values and removes keys created before a later write fails", () => {
  const values = new Map([["members", '[{"id":"old"}]']]);
  const storage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem(key, value) {
      if (key === "projects") throw new Error("quota exceeded");
      values.set(key, value);
    },
    removeItem: (key) => values.delete(key)
  };
  const result = saveArrays(storage, [
    { key: "members", value: [{ id: "new" }] },
    { key: "projects", value: [{ id: "p1" }] }
  ]);

  assert.equal(result.ok, false);
  assert.equal(storage.getItem("members"), '[{"id":"old"}]');
  assert.equal(storage.getItem("projects"), null);
});

test("saveArrays reports rollback failure in addition to the failed write", () => {
  const values = new Map([["members", "[]"]]);
  let memberWrites = 0;
  const storage = {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (key === "projects") throw new Error("quota exceeded");
      memberWrites += 1;
      if (memberWrites > 1) throw new Error("rollback blocked");
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    }
  };
  const result = saveArrays(storage, [
    { key: "members", value: [{ id: "new" }] },
    { key: "projects", value: [{ id: "p1" }] }
  ]);
  assert.equal(result.ok, false);
  assert.match(result.error, /could not be saved/i);
  assert.match(result.error, /rollback failed for: members/i);
});
