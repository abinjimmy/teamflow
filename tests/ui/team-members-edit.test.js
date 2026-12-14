import test from "node:test";
import assert from "node:assert/strict";
import { validateMember } from "../../js/modules/team-member-domain.js";

const members = [
  { id: "1", name: "Alex", email: "alex@example.com", role: "Admin" },
  { id: "2", name: "Jamie", email: "jamie@example.com", role: "Team Member" }
];

test("edit preserves ID and allows same email", () => {
  const result = validateMember({ id: "1", name: "Alex Updated", email: "alex@example.com", role: "Project Manager" }, members, "1");
  assert.equal(result.ok, true);
  assert.equal(result.value.id, "1");
});

test("edit rejects another member email", () => {
  const result = validateMember({ id: "1", name: "Alex", email: "jamie@example.com", role: "Admin" }, members, "1");
  assert.equal(result.ok, false);
  assert.ok(result.errors.email);
});
