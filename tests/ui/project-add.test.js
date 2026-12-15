import test from "node:test";
import assert from "node:assert/strict";
import { validateProject } from "../../js/modules/project-domain.js";

const members = [{ id: "m1", name: "Alex", email: "alex@example.com", role: "Project Manager" }];

test("project add rejects duplicate name and invalid date", () => {
  const projects = [{ id: "p1", name: "Website" }];
  const result = validateProject({
    id: "p2", name: " website ", description: "", startDate: "2026-12-20",
    deadline: "2026-12-10", status: "Active", projectManagerId: "m1", memberIds: [], updatedAt: "2026-12-14T10:00:00Z"
  }, projects, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.deadline);
});

test("project add accepts valid member references", () => {
  const result = validateProject({
    id: "p2", name: "Mobile", description: "App", startDate: "2026-12-10",
    deadline: "2026-12-20", status: "Planned", projectManagerId: "m1", memberIds: ["m1"], updatedAt: "2026-12-14T10:00:00Z"
  }, [], members);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value.memberIds, ["m1"]);
});
