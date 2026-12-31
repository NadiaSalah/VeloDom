import assert from "node:assert/strict";
import test from "node:test";
import {
  findComponentReferences,
  findEventBindings,
  findExposeNames,
  findMissingRefUsages,
  findRefReferences,
  findStateAssignments,
  hasScriptSymbol
} from "../../../packages/velodom/src/cli/source-analysis.ts";

test("CLI source analysis preserves preferred and compatibility references", () => {
  const html = `<vd-component name="posts/post-card"></vd-component>
    <button data-vd-on-click="save()" vd-ref="saveButton"></button>
    <button vd-on:click="count++"></button>`;
  assert.deepEqual(findComponentReferences(html), ["posts/post-card"]);
  assert.deepEqual(findRefReferences(html), ["saveButton"]);
  assert.deepEqual(findMissingRefUsages("$refs.saveButton; $refs['other']"), ["other", "saveButton"]);
  assert.deepEqual(findEventBindings(html).map(binding => binding.expression).sort(), ["count++", "save()"]);
});

test("CLI source analysis ignores nested keys and respects exposed methods", () => {
  const script = `export const state = { count: 0, nested: { hidden: true }, list: ["a,b"] };
    state.ready = true;
    function save() {}
    const expose = { save, saveMethod() {}, reset: () => ({ nested: 1 }) };`;
  assert.deepEqual(findStateAssignments(script), ["count", "list", "nested", "ready"]);
  assert.deepEqual(findExposeNames(script), ["reset", "save", "saveMethod"]);
  assert.equal(hasScriptSymbol(script, "save"), true);
  assert.equal(hasScriptSymbol(script, "missing"), false);
});
