import test from "node:test";
import assert from "node:assert/strict";
import { loadArray, saveArray } from "../../js/services/storage.js";

function storage(initial) {
  const values = new Map(initial === undefined ? [] : [["projects", initial]]);
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, value); }
  };
}

test("project array loads and saves", () => {
  const local = storage();
  const saved = saveArray(local, "projects", [{ id: "p1", name: "Website" }]);
  assert.equal(saved.ok, true);
  assert.equal(loadArray(local, "projects").value[0].name, "Website");
});

test("malformed project JSON is reported", () => {
  assert.equal(loadArray(storage("{"), "projects").ok, false);
  assert.equal(loadArray(storage("{}"), "projects").ok, false);
});

test("project persistence failure is reported", () => {
  const local = { setItem() { throw new Error("full"); } };
  assert.equal(saveArray(local, "projects", []).ok, false);
});
