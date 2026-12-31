/**
 * ----------------------------------------
 * Module: Educational Source Contract
 * ----------------------------------------
 *
 * Verifies stable section links, safe code rendering and the shared lesson
 * pipeline used by the site and documentation checks.
 * ----------------------------------------
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Window } from "happy-dom";
import { readLessons, renderBody, renderLessonPage } from "../../../examples/velodom-blog/tools/lesson-source.mjs";

test("lesson pages retain their navigation anchors and literal code", async () => {
  const lessons = await readLessons();
  const window = new Window();
  try {
    for (const page of ["features", "reference"]) {
      const html = await renderLessonPage(page, lessons);
      const document = new window.DOMParser().parseFromString(html, "text/html");
      const sections = [...document.querySelectorAll(".doc-section")];
      const links = [...document.querySelectorAll(".docs-sidebar-link")];
      assert.deepEqual(sections.map(section => section.id), lessons[page].map(item => item.id));
      assert.deepEqual(links.map(link => link.getAttribute("href")), sections.map(section =>
        `/${page}#${section.id}`
      ));
      assert.ok(sections.every(section => section.querySelector("h2")));
      assert.ok([...document.querySelectorAll("pre code")].every(code =>
        code.parentElement.hasAttribute("vd-pre")
      ));
    }
  } finally {
    await window.happyDOM.close();
  }
});

test("lesson rendering escapes code and rejects incomplete blocks", () => {
  const html = renderBody("```html\n<p>{{ value }}</p>\n```");
  assert.match(html, /&lt;p&gt;{{ value }}&lt;\/p&gt;/);
  assert.match(html, /vd-pre/);
  assert.throws(() => renderBody("```js\nunfinished"), /Unclosed code fence/);
  assert.throws(() => renderBody("<!-- vd-html -->\n<p>unfinished</p>"), /Unclosed vd-html/);
});
