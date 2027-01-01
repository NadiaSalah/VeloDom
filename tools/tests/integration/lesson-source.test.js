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

test("lesson text preserves quotes while attribute quotes remain escaped", async () => {
  const code = `const html = '<a title="hello">&</a>';`;
  const recipe = 'copy" data-unexpected="value';
  const html = renderBody([
    '<!-- code-meta: ' + JSON.stringify({ recipe }) + ' -->',
    '```js', code, '```',
    '', "Text with 'quotes' and **\"double quotes\"**."
  ].join("\n"));
  assert.match(html, /title="hello"/);
  assert.match(html, /data-recipe="copy&quot; data-unexpected=&quot;value"/);
  const window = new Window();
  try {
    const document = new window.DOMParser().parseFromString(html, "text/html");
    const pre = document.querySelector("pre");
    assert.equal(pre.getAttribute("data-recipe"), recipe);
    assert.equal(pre.hasAttribute("data-unexpected"), false);
    assert.equal(pre.querySelector("code").textContent, code);
    assert.equal(pre.querySelector("a"), null);
    assert.equal(document.querySelector("p").textContent, "Text with 'quotes' and \"double quotes\".");
  } finally {
    await window.happyDOM.close();
  }
});

test("generated educational pages expose the current security authoring contracts", async () => {
  const lessons = await readLessons();
  const window = new Window();
  try {
    for (const [page, sectionContracts] of Object.entries({
      features: {
        api: ["createHttpClient", "encodeURIComponent", "redirects"],
        requests: ["vd-request", "allowedActionOrigins", "allowedRedirectOrigins", "followHttpRedirects"],
        auth: ["no-store", "app-relative"],
        cache: ["no-store/no-cache", "Vary:*", "HttpOnly"],
        pwa: ["public responses", "Precache is anonymous"],
        directives: ["not a security sandbox", "protected keys"]
      },
      reference: {
        runtime: ["allowedActionOrigins", "allowedRedirectOrigins"],
        compiler: ["VD_SECURITY_REQUEST_ROUTE_URL", "VD_SECURITY_JAVASCRIPT_URL"],
        requests: ["createLocalStorageAuthProvider", "createHttpClient", "no-store"]
      }
    })) {
      const html = await renderLessonPage(page, lessons);
      const document = new window.DOMParser().parseFromString(html, "text/html");
      for (const [section, contracts] of Object.entries(sectionContracts)) {
        const text = document.getElementById(section)?.textContent || "";
        for (const contract of contracts) {
          assert.ok(text.includes(contract), `${page}#${section} must expose ${contract}`);
        }
      }
    }
  } finally {
    await window.happyDOM.close();
  }
});
