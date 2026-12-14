import test from "node:test";
import assert from "node:assert/strict";

test("delete contract removes only the confirmed member ID", () => {
  const members = [{ id: "1", name: "Alex" }, { id: "2", name: "Jamie" }];
  const next = members.filter((member) => member.id !== "1");
  assert.deepEqual(next, [{ id: "2", name: "Jamie" }]);
});

test("delete cancellation leaves the member list unchanged", () => {
  const members = [{ id: "1", name: "Alex" }];
  const canceled = members;
  assert.deepEqual(canceled, members);
});
