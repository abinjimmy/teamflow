import test from "node:test";
import assert from "node:assert/strict";
import { loadArray, saveArray } from "../../js/services/storage.js";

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
  assert.equal(loadArray(memoryStorage("{"), "members").ok, false);
  assert.equal(loadArray(memoryStorage("{}"), "members").ok, false);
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
  assert.equal(saveArray(storage, "members", []).ok, false);
});
