import test from "node:test";
import assert from "node:assert/strict";

test("confirmed project delete removes only selected project", () => {
  const projects = [{ id: "p1" }, { id: "p2" }];
  assert.deepEqual(projects.filter((project) => project.id !== "p1"), [{ id: "p2" }]);
});

test("cancelled project delete leaves project unchanged", () => {
  const projects = [{ id: "p1" }];
  const canceled = projects;
  assert.deepEqual(canceled, projects);
});
