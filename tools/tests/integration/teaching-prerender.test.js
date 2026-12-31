import assert from "node:assert/strict";
import test from "node:test";
import { Window } from "happy-dom";
import { readLessons, renderLessonPage } from "../../../examples/velodom-blog/tools/lesson-source.mjs";

test("the blog prerender lesson is executable and escapes untrusted text", async () => {
  const source = await renderLessonPage("features", await readLessons());
  const window = new Window();
  try {
    window.document.body.innerHTML = source;
    const code = [...window.document.querySelectorAll("pre[vd-pre] code")]
      .map(element => element.textContent)
      .find(text => text.includes('path: "/articles/:slug"') && text.includes("prerender:"));
    assert.ok(code, "expected a copyable prerender configuration");
    const { default: config } = await import(
      `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
    );
    const [entry] = await config.prerender.entries();
    assert.equal(entry.path, "/articles/html-first");
    const result = await config.prerender.render({ data: { title: '<img src=x>&' } });
    assert.equal(result.html, "<article><h1>&lt;img src=x&gt;&amp;</h1></article>");
    assert.equal(result.mode, "replace");
  } finally {
    await window.happyDOM.close();
  }
});
