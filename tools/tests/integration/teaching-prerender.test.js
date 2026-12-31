import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Window } from "happy-dom";

test("the blog prerender lesson is executable and escapes untrusted text", async () => {
  const source = await readFile(
    new URL("../../../examples/velodom-blog/src/pages/features/index.html", import.meta.url),
    "utf8"
  );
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
