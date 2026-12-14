import test from "node:test";
import assert from "node:assert/strict";
import {
  filterMembers,
  normalizeMember,
  validateMember
} from "../../js/modules/team-member-domain.js";

const members = [
  { id: "1", name: "Alex Morgan", email: "alex@example.com", role: "Project Manager" },
  { id: "2", name: "Jamie Smith", email: "jamie@example.com", role: "Team Member" }
];

test("member name and role are required", () => {
  const result = validateMember({ id: "3", name: " ", email: "new@example.com", role: "Invalid" }, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.role);
});

test("email is normalized and duplicate emails are rejected case-insensitively", () => {
  const result = validateMember({ id: "3", name: "New", email: "  ALEX@EXAMPLE.COM ", role: "Admin" }, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.email);
});

test("editing can retain the member email but not another member email", () => {
  assert.equal(validateMember({ id: "1", name: "Alex", email: "alex@example.com", role: "Admin" }, members, "1").ok, true);
  assert.equal(validateMember({ id: "1", name: "Alex", email: "jamie@example.com", role: "Admin" }, members, "1").ok, false);
});

test("valid member is normalized", () => {
  assert.deepEqual(normalizeMember({ id: " 3 ", name: " Taylor ", email: " TAYLOR@example.com ", role: "Admin" }),
    { id: "3", name: "Taylor", email: "taylor@example.com", role: "Admin" });
});

test("search and role filter are combined", () => {
  assert.deepEqual(filterMembers(members, "alex", "Project Manager").map((item) => item.id), ["1"]);
  assert.deepEqual(filterMembers(members, "", "Team Member").map((item) => item.id), ["2"]);
  assert.deepEqual(filterMembers(members, "missing", "All"), []);
});
