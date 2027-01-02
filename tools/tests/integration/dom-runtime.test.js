import assert from "node:assert/strict";
import test from "node:test";
import { compileTemplate } from "../../../packages/velodom/src/compiler/index.ts";
import { applyDirectives } from "../../../packages/velodom/src/directives.ts";
import { createPageEventHub } from "../../../packages/velodom/src/events.ts";
import { getRefs } from "../../../packages/velodom/src/refs.ts";
import { mount } from "../../../packages/velodom/src/mount.ts";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { createState } from "../../../packages/velodom/src/reactive.ts";
import { createDevtoolsRuntimeSession } from "../../../packages/velodom/src/devtools/runtime.ts";
import {
  connectDevtoolsState,
  disconnectDevtoolsState
} from "../../../packages/velodom/src/devtools/hook.ts";
import {
  renderPageDataTransfer
} from "../../../packages/velodom/src/page-data.ts";
import {
  configureRequestRuntime
} from "../../../packages/velodom/src/requests/request-router.ts";
import {
  installDom,
  waitFor
} from "../../test-support/dom.js";

const removeDom = installDom();

test.after(() => {
  removeDom();
});

test.beforeEach(() => {
  document.body.innerHTML = "";
  history.replaceState({}, "", "/");
  configureRequestRuntime();
});

test("compiled bindings serialize ARIA booleans without changing HTML presence flags", async () => {
  const root = document.createElement("main");
  root.innerHTML = compileTemplate(`<button vd-attr="attributes">Save</button>`).html;
  const state = createState({ attributes: { "aria-busy": true, disabled: true } });
  const cleanup = await applyDirectives(root, state);
  const button = root.querySelector("button");
  try {
    assert.equal(button.getAttribute("aria-busy"), "true");
    assert.equal(button.getAttribute("disabled"), "");
    state.attributes = { "aria-busy": false, disabled: false };
    assert.equal(button.getAttribute("aria-busy"), "false");
    assert.equal(button.hasAttribute("disabled"), false);
    state.attributes = { "aria-busy": null };
    assert.equal(button.hasAttribute("aria-busy"), false);
  } finally { cleanup(); }
});

test("dynamic URL bindings reject active schemes on initial mount and reactive updates", async () => {
  const root = document.createElement("main");
  root.innerHTML = compileTemplate(`
    <a id="preferred" vd-bind:href="url">Link</a>
    <a id="shorthand" vd-href="url">Link</a>
    <a id="legacy" data-vd-href="url">Link</a>
    <a id="map" vd-attr="{ href: url }">Link</a>
    <img vd-src="imageUrl" alt="Preview">
    <iframe vd-attr="{ src: imageUrl }" title="Preview"></iframe>
  `).html;
  const state = createState({ url: "javascript:void(0)", imageUrl: "data:text/html,preview" });
  const cleanup = await applyDirectives(root, state);
  const links = [...root.querySelectorAll("a")];
  const image = root.querySelector("img");
  const frame = root.querySelector("iframe");
  try {
    assert.ok(links.every(link => !link.hasAttribute("href")));
    assert.equal(image.hasAttribute("src"), false);
    assert.equal(frame.hasAttribute("src"), false);

    for (const url of ["/docs", "#section", "../page", "//example.test/page", "https://example.test/page", "mailto:user@example.test", "tel:123", "sms:123"]) {
      state.url = url;
      assert.ok(links.every(link => link.getAttribute("href") === url));
    }

    state.imageUrl = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E";
    assert.equal(image.getAttribute("src"), state.imageUrl);
    assert.equal(frame.hasAttribute("src"), false);
    state.imageUrl = "/asset.png";
    assert.equal(image.getAttribute("src"), "/asset.png");
    assert.equal(frame.getAttribute("src"), "/asset.png");

    for (const url of [" JaVaScRiPt:void(0)", "java\nscript:void(0)", "\tjavascript:void(0)", "\u0000javascript:void(0)", "vbscript:void(0)", "data:text/html,preview", "https://user:pass@example.test/page"]) {
      state.url = "/prior";
      state.url = url;
      assert.ok(links.every(link => !link.hasAttribute("href")));
    }
    state.imageUrl = "javascript:void(0)";
    assert.equal(image.hasAttribute("src"), false);
    assert.equal(frame.hasAttribute("src"), false);
  } finally { cleanup(); }
});

test("generic attributes reject executable attributes and keep normal binding semantics", async () => {
  const root = document.createElement("main");
  root.innerHTML = compileTemplate(`
    <button vd-attr="attributes">Save</button>
    <iframe vd-attr="frameAttributes" title="Preview"></iframe>
    <form vd-attr="formAttributes"></form>
    <svg><a vd-attr="svgAttributes">Link</a></svg>
  `).html;
  const state = createState({
    attributes: { OnClIcK: "void(0)", onfocus: "void(0)", title: "Save", "aria-busy": false, disabled: true, "data-test": "ok" },
    frameAttributes: { srcdoc: "<p>Preview</p>" },
    formAttributes: { action: "/submit" },
    svgAttributes: { "xlink:href": "javascript:void(0)" }
  });
  const cleanup = await applyDirectives(root, state);
  const button = root.querySelector("button");
  const frame = root.querySelector("iframe");
  const form = root.querySelector("form");
  const svg = root.querySelector("svg a");
  try {
    assert.equal(button.hasAttribute("onclick"), false);
    assert.equal(button.hasAttribute("onfocus"), false);
    assert.equal(frame.hasAttribute("srcdoc"), false);
    assert.equal(svg.hasAttribute("xlink:href"), false);
    assert.equal(button.getAttribute("title"), "Save");
    assert.equal(button.getAttribute("aria-busy"), "false");
    assert.equal(button.hasAttribute("disabled"), true);
    assert.equal(button.getAttribute("data-test"), "ok");
    assert.equal(form.getAttribute("action"), "/submit");
    state.formAttributes = { action: "javascript:void(0)" };
    assert.equal(form.hasAttribute("action"), false);
    state.attributes = { title: "Updated", disabled: false, "data-vd-attr": "ignored" };
    assert.equal(button.getAttribute("data-vd-attr"), "attributes");
    assert.equal(button.getAttribute("title"), "Updated");
    assert.equal(button.hasAttribute("disabled"), false);
    assert.equal(button.hasAttribute("data-test"), false);
    state.attributes = {};
    assert.equal(button.getAttribute("data-vd-attr"), "attributes");
  } finally { cleanup(); }
});

test("bound URLs preserve image and download blobs without loading executable elements", async () => {
  const root = document.createElement("main");
  root.innerHTML = `
    <img data-vd-src="url" alt="Preview">
    <a download data-vd-href="url">Download</a>
    <a id="navigation" data-vd-href="url">Navigate</a>
    <script data-vd-src="url"></script>
    <object data-vd-attr="{ data: url }"></object>
    <embed data-vd-src="url">
    <base data-vd-href="url">
  `;
  const state = createState({ url: "blob:https://example.test/preview" });
  const cleanup = await applyDirectives(root, state);
  const image = root.querySelector("img");
  const download = root.querySelector("a[download]");
  const navigation = root.querySelector("#navigation");
  const blocked = [["script", "src"], ["object", "data"], ["embed", "src"], ["base", "href"]];
  const assertBlocked = () => {
    for (const [tag, attribute] of blocked) {
      assert.equal(root.querySelector(tag).hasAttribute(attribute), false);
    }
  };
  try {
    assert.equal(image.getAttribute("src"), state.url);
    assert.equal(download.getAttribute("href"), state.url);
    assert.equal(navigation.hasAttribute("href"), false);
    assertBlocked();
    state.url = "/preview";
    assert.equal(navigation.getAttribute("href"), "/preview");
    assertBlocked();
  } finally { cleanup(); }
});

test("style bindings remove stale strings and preserve case-sensitive CSS variables", async () => {
  const root = document.createElement("main");
  root.innerHTML = compileTemplate(`<p vd-style="styles">Preview</p>`).html;
  const state = createState({ styles: "color: red; font-size: 12px; --BrandColor: blue;" });
  const cleanup = await applyDirectives(root, state);
  const style = root.querySelector("p").style;
  try {
    state.styles = { backgroundColor: "black", "--BrandColor": "green" };
    assert.equal(style.color, "");
    assert.equal(style.fontSize, "");
    assert.equal(style.backgroundColor, "black");
    assert.equal(style.getPropertyValue("--BrandColor"), "green");
    assert.equal(style.getPropertyValue("--brand-color"), "");
    state.styles = { color: "blue" };
    assert.equal(style.backgroundColor, "");
    assert.equal(style.getPropertyValue("--BrandColor"), "");
    state.styles = null;
    assert.equal(root.querySelector("p").hasAttribute("style"), false);
  } finally { cleanup(); }
});

test("directives react through a real DOM tree", async () => {
  const root = document.createElement("main");
  root.innerHTML = `
    <p id="if" data-vd-if="mode === 'ready'" data-vd-text="message"></p>
    <p id="elseif" data-vd-elseif="mode === 'waiting'">Waiting</p>
    <p id="else" data-vd-else>Fallback</p>
    <div id="show" data-vd-show="visible">Shown</div>
    <input
      id="bound"
      data-vd-value="inputValue"
      data-vd-disabled="disabled"
    >
    <input id="checked" type="checkbox" data-vd-checked="checked">
    <a
      id="link"
      data-vd-href="href"
      data-vd-class="{ active: enabled, muted: !enabled }"
      data-vd-style="{ color: color, fontSize: size }"
      data-vd-attr="{ title: title, 'data-kind': kind }"
    >Link</a>
    <img id="image" data-vd-src="src" data-vd-alt="alt">
  `;
  document.body.append(root);
  const state = createState({
    alt: "Cover",
    checked: true,
    color: "red",
    disabled: true,
    enabled: true,
    href: "/posts/1",
    inputValue: "draft",
    kind: "featured",
    message: "Ready",
    mode: "ready",
    size: "12px",
    src: "/cover.jpg",
    title: "Post",
    visible: false
  });
  const cleanup = await applyDirectives(root, state);

  assert.equal(root.querySelector("#if").textContent, "Ready");
  assert.equal(root.querySelector("#if").style.display, "");
  assert.equal(root.querySelector("#elseif").style.display, "none");
  assert.equal(root.querySelector("#else").style.display, "none");
  assert.equal(root.querySelector("#show").style.visibility, "hidden");
  assert.equal(root.querySelector("#bound").value, "draft");
  assert.equal(root.querySelector("#bound").disabled, true);
  assert.equal(root.querySelector("#checked").checked, true);
  assert.equal(root.querySelector("#link").getAttribute("href"), "/posts/1");
  assert.equal(root.querySelector("#link").classList.contains("active"), true);
  assert.equal(root.querySelector("#link").style.color, "red");
  assert.equal(root.querySelector("#link").style.fontSize, "12px");
  assert.equal(root.querySelector("#link").getAttribute("title"), "Post");
  assert.equal(root.querySelector("#link").dataset.kind, "featured");
  assert.equal(root.querySelector("#image").getAttribute("src"), "/cover.jpg");
  assert.equal(root.querySelector("#image").getAttribute("alt"), "Cover");

  state.mode = "waiting";
  state.visible = true;
  state.enabled = false;
  state.color = "blue";
  state.disabled = false;
  state.checked = false;
  state.href = null;

  assert.equal(root.querySelector("#if").style.display, "none");
  assert.equal(root.querySelector("#elseif").style.display, "");
  assert.equal(root.querySelector("#else").style.display, "none");
  assert.equal(root.querySelector("#show").style.visibility, "");
  assert.equal(root.querySelector("#link").classList.contains("active"), false);
  assert.equal(root.querySelector("#link").classList.contains("muted"), true);
  assert.equal(root.querySelector("#link").style.color, "blue");
  assert.equal(root.querySelector("#bound").disabled, false);
  assert.equal(root.querySelector("#checked").checked, false);
  assert.equal(root.querySelector("#link").hasAttribute("href"), false);

  state.mode = "unknown";

  assert.equal(root.querySelector("#elseif").style.display, "none");
  assert.equal(root.querySelector("#else").style.display, "");

  cleanup();
});

test("compiled text interpolations react through text directives", async () => {
  const root = document.createElement("main");
  const compiled = compileTemplate(
    "<p>Hello {{ name }} — {{ age }}</p>"
  );

  root.innerHTML = compiled.html;
  document.body.append(root);

  const state = createState({
    name: "Nadia",
    age: 32
  });
  const cleanup = await applyDirectives(root, state, {
    features: compiled.manifest.features
  });

  assert.equal(root.textContent.trim(), "Hello Nadia — 32");

  state.name = "VeloDom";
  state.age = 1;

  await waitFor(() => {
    assert.equal(root.textContent.trim(), "Hello VeloDom — 1");
  });

  cleanup();
});

test("model and event modifiers synchronize state and remove listeners", async () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <input id="name" data-vd-model="name">
    <input id="enabled" type="checkbox" data-vd-model="enabled">
    <button id="once" data-vd-on-click.prevent.once="increment()">Once</button>
    <input id="key" data-vd-on-keydown.enter="submit()">
  `;
  document.body.append(root);
  const state = createState({
    count: 0,
    enabled: false,
    name: "Nadia",
    submitted: 0
  });
  state.increment = () => {
    state.count += 1;
  };
  state.submit = () => {
    state.submitted += 1;
  };
  const cleanup = await applyDirectives(root, state);
  const name = root.querySelector("#name");
  const enabled = root.querySelector("#enabled");
  const once = root.querySelector("#once");
  const key = root.querySelector("#key");

  assert.equal(name.value, "Nadia");
  name.value = "VeloDom";
  name.dispatchEvent(new Event("input", {
    bubbles: true
  }));
  assert.equal(state.name, "VeloDom");

  enabled.checked = true;
  enabled.dispatchEvent(new Event("input", {
    bubbles: true
  }));
  assert.equal(state.enabled, true);

  const firstClick = new MouseEvent("click", {
    bubbles: true,
    cancelable: true
  });
  once.dispatchEvent(firstClick);
  once.dispatchEvent(new MouseEvent("click", {
    bubbles: true,
    cancelable: true
  }));
  assert.equal(firstClick.defaultPrevented, true);
  assert.equal(state.count, 1);

  key.dispatchEvent(new KeyboardEvent("keydown", {
    bubbles: true,
    key: "Escape"
  }));
  key.dispatchEvent(new KeyboardEvent("keydown", {
    bubbles: true,
    key: "Enter"
  }));
  assert.equal(state.submitted, 1);

  cleanup();
  key.dispatchEvent(new KeyboardEvent("keydown", {
    bubbles: true,
    key: "Enter"
  }));
  assert.equal(state.submitted, 1);
});

test("compiled event directives pass the current DOM event through $event", async () => {
  const root = document.createElement("div");
  root.innerHTML = compileTemplate('<input vd-on:input="remember($event.target.value)">').html;
  const state = createState({ value: "" });
  state.remember = value => { state.value = value; };
  const cleanup = await applyDirectives(root, state);
  try {
    const input = root.querySelector("input");
    input.value = "reader";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    assert.equal(state.value, "reader");
  } finally {
    cleanup();
  }
});

test("runtime manifests activate only selected directive features", async () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <p data-vd-text="message"></p>
    <a data-vd-href="url">Link</a>
    <button data-vd-on-click="increment()">Increment</button>
  `;
  document.body.append(root);
  const state = createState({
    count: 0,
    message: "Manifest text",
    url: "/hidden-binding"
  });
  state.increment = () => {
    state.count += 1;
  };
  const cleanup = await applyDirectives(root, state, {
    features: [
      "text"
    ]
  });

  assert.equal(root.querySelector("p").textContent, "Manifest text");
  assert.equal(root.querySelector("a").hasAttribute("href"), false);
  root.querySelector("button").click();
  assert.equal(state.count, 0);

  cleanup();
});

test("loops render scoped state and clean detached event handlers", async () => {
  const root = document.createElement("ul");
  root.innerHTML = `
    <li data-vd-for="(item, index) in items">
      <button
        data-vd-text="index + ': ' + item.name"
        data-vd-on-click="select(item.id)"
      ></button>
    </li>
  `;
  document.body.append(root);
  const state = createState({
    items: [
      {
        id: 1,
        name: "First"
      },
      {
        id: 2,
        name: "Second"
      }
    ],
    selected: 0
  });
  state.select = id => {
    state.selected = id;
  };
  const cleanup = await applyDirectives(root, state);
  const oldButton = root.querySelector("button");

  assert.deepEqual(
    [...root.querySelectorAll("button")].map(node => node.textContent),
    ["0: First", "1: Second"]
  );

  oldButton.click();
  assert.equal(state.selected, 1);

  state.items = [
    {
      id: 3,
      name: "Third"
    }
  ];
  state.selected = 0;

  assert.deepEqual(
    [...root.querySelectorAll("button")].map(node => node.textContent),
    ["0: Third"]
  );
  oldButton.click();
  assert.equal(state.selected, 0);

  cleanup();
});

test("loops skip structural rerender when item identity is unchanged", async () => {
  const root = document.createElement("ul");
  const first = {
    id: 1,
    name: "First"
  };
  const second = {
    id: 2,
    name: "Second"
  };

  root.innerHTML = `
    <li data-vd-for="item in items">
      <span data-vd-text="theme + ': ' + item.name"></span>
    </li>
  `;
  document.body.append(root);

  const state = createState({
    items: [
      first,
      second
    ],
    theme: "Light"
  });
  const cleanup = await applyDirectives(root, state);
  const firstNode = root.querySelector("li");

  assert.deepEqual(
    [...root.querySelectorAll("span")].map(node => node.textContent),
    ["Light: First", "Light: Second"]
  );

  state.theme = "Dark";
  first.name = "Updated";
  state._notify();

  assert.equal(root.querySelector("li"), firstNode);
  assert.deepEqual(
    [...root.querySelectorAll("span")].map(node => node.textContent),
    ["Dark: Updated", "Dark: Second"]
  );

  state.items = [
    first,
    second,
    {
      id: 3,
      name: "Third"
    }
  ];

  assert.notEqual(root.querySelector("li"), firstNode);
  assert.deepEqual(
    [...root.querySelectorAll("span")].map(node => node.textContent),
    ["Dark: Updated", "Dark: Second", "Dark: Third"]
  );

  cleanup();
});

test("keyed loops move stable DOM ranges without losing focus or input state", async () => {
  const root = document.createElement("ul");
  const first = { id: "first", name: "First" };
  const second = { id: "second", name: "Second" };
  const third = { id: "third", name: "Third" };

  root.innerHTML = `
    <li data-vd-for="(item, index) in items" data-vd-key="item.id">
      <span data-vd-text="index + ': ' + item.name"></span>
      <input value="draft">
    </li>
  `;
  document.body.append(root);

  const state = createState({
    items: [first, second]
  });
  const cleanup = await applyDirectives(root, state);
  const firstNode = root.querySelector('[data-vd-key="first"]');
  const secondNode = root.querySelector('[data-vd-key="second"]');
  const firstInput = firstNode.querySelector("input");

  firstInput.value = "unsaved edit";
  firstInput.focus();
  state.items = [second, first];

  assert.deepEqual(
    [...root.querySelectorAll("span")].map(node => node.textContent),
    ["0: Second", "1: First"]
  );
  assert.equal(root.querySelectorAll("li")[0], secondNode);
  assert.equal(root.querySelectorAll("li")[1], firstNode);
  assert.equal(firstInput.value, "unsaved edit");
  assert.equal(document.activeElement, firstInput);

  state.items = [third, first];

  assert.deepEqual(
    [...root.querySelectorAll("span")].map(node => node.textContent),
    ["0: Third", "1: First"]
  );
  assert.equal(root.querySelectorAll("li")[1], firstNode);
  assert.equal(root.contains(secondNode), false);
  assert.equal(firstInput.value, "unsaved edit");

  state.items = [
    third,
    { id: "first", name: "Replacement" }
  ];

  assert.notEqual(root.querySelectorAll("li")[1], firstNode);
  assert.equal(
    root.querySelectorAll("span")[1].textContent,
    "1: Replacement"
  );

  cleanup();
});

test("ambiguous loop keys use the conservative rebuild path", async () => {
  const root = document.createElement("ul");
  const first = { id: "duplicate", name: "First" };

  root.innerHTML = `
    <li data-vd-for="item in items" data-vd-key="item.id">
      <span data-vd-text="item.name"></span>
    </li>
  `;
  document.body.append(root);

  const state = createState({
    items: [first]
  });
  const cleanup = await applyDirectives(root, state);
  const originalNode = root.querySelector("li");
  const originalWarn = console.warn;
  const warnings = [];

  console.warn = (...args) => {
    warnings.push(args.join(" "));
  };

  try {
    state.items = [
      first,
      { id: "duplicate", name: "Second" }
    ];
  } finally {
    console.warn = originalWarn;
  }

  assert.notEqual(root.querySelector("li"), originalNode);
  assert.equal(
    warnings.some(message => message.includes("Ambiguous Loop Keys")),
    true
  );
  assert.deepEqual(
    [...root.querySelectorAll("span")].map(node => node.textContent),
    ["First", "Second"]
  );

  cleanup();
});

test("looped components receive nested scopes, dynamic keys, updates, and cleanup", async () => {
  const root = document.createElement("main");

  root.innerHTML = `
    <section data-vd-for="group in groups">
      <vd-component
        name="loop-card"
        data-vd-for="item in group.items"
        data-vd-key="item.id"
        data-vd-ref="loopCards"
        data-vd-props="{ groupName: group.name, item }"
      ></vd-component>
    </section>
  `;
  document.body.append(root);

  const destroyed = [];
  const firstItem = { id: "one", title: "First" };
  const secondItem = { id: "two", title: "Second" };
  const group = {
    id: "news",
    name: "News",
    items: [firstItem, secondItem]
  };
  const state = createState({
    components: {},
    groups: [group]
  });
  const resources = {
    html: {
      "loop-card": async () => `
        <article>
          <strong data-vd-text="groupName"></strong>
          <span data-vd-text="item.title"></span>
          <button data-vd-on-click="increment()" data-vd-text="'Count: ' + count"></button>
        </article>
      `
    },
    modules: {
      "loop-card": async () => ({
        init({ props }) {
          return {
            state: {
              count: 0,
              groupName: props.groupName,
              item: props.item,
              increment() {
                this.count += 1;
              }
            },
            expose: {
              readCount() {
                return this.count;
              },
              readTitle() {
                return this.item.title;
              }
            }
          };
        },
        destroy({ props }) {
          destroyed.push(`${props.groupName}:${props.item.id}`);
        }
      })
    },
    manifests: {
      "loop-card": async () => ({
        directives: ["data-vd-onclick", "data-vd-text"],
        features: ["events", "text"]
      })
    },
    styles: {}
  };
  const mountLoopComponents = (loopRoot, scopedState) => mount(
    loopRoot,
    scopedState,
    [],
    null,
    resources
  );
  const directiveCleanup = await applyDirectives(root, state, {
    mountComponents: mountLoopComponents
  });
  const componentCleanup = await mount(
    root,
    state,
    [],
    null,
    resources
  );

  assert.deepEqual(
    [...root.querySelectorAll("article")].map(node => (
      node.textContent.replace(/\s+/g, " ").trim()
    )),
    ["News First Count: 0", "News Second Count: 0"]
  );
  assert.equal(state.components.loopCards.length, 2);
  assert.deepEqual(
    Object.keys(state.components.loopCards.byKey).sort(),
    ["one", "two"]
  );
  assert.equal(
    state.components.loopCards.byKey.two.readTitle(),
    "Second"
  );

  const firstArticle = root.querySelectorAll("article")[0];
  const secondArticle = root.querySelectorAll("article")[1];

  firstArticle.querySelector("button").click();
  assert.equal(
    state.components.loopCards.byKey.one.readCount(),
    1
  );

  group.items = [secondItem, firstItem];
  state._notify();

  await waitFor(() => {
    const articles = [...root.querySelectorAll("article")];

    assert.equal(articles[0], secondArticle);
    assert.equal(articles[1], firstArticle);
    assert.equal(
      articles[1].querySelector("button").textContent,
      "Count: 1"
    );
    assert.equal(
      state.components.loopCards.byKey.one.readCount(),
      1
    );
    assert.deepEqual(destroyed, []);
  });

  state.groups = [
    {
      id: "guides",
      name: "Guides",
      items: [
        { id: "three", title: "Third" }
      ]
    }
  ];

  await waitFor(() => {
    assert.deepEqual(
      [...root.querySelectorAll("article")].map(node => (
        node.textContent.replace(/\s+/g, " ").trim()
      )),
      ["Guides Third Count: 0"]
    );
    assert.deepEqual(destroyed.sort(), ["News:one", "News:two"]);
    assert.equal(state.components.loopCards.length, 1);
    assert.equal(
      state.components.loopCards.byKey.three.readTitle(),
      "Third"
    );
  });

  await componentCleanup();
  await directiveCleanup();

  assert.equal(state.components.loopCards, undefined);
  assert.deepEqual(
    destroyed.sort(),
    ["Guides:three", "News:one", "News:two"]
  );
});

test("components integrate props, slots, refs, expose, and cleanup", async () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <section
      data-vd-component="profile-card"
      data-vd-ref="cards"
      data-vd-key="primary"
      data-vd-props="{ name: userName }"
    >
      <p data-vd-child="body">Slotted biography</p>
    </section>
  `;
  document.body.append(root);
  const order = [];
  const parentState = createState({
    components: {},
    greeting: "Parent greeting",
    theme: "light",
    userName: "Nadia"
  });
  let titleRef = null;
  const resources = {
    html: {
      "profile-card": async () => `
        <article>
          <h2 data-vd-ref="title" data-vd-text="greeting"></h2>
          <small data-vd-text="theme"></small>
          <div data-vd-get-child="body"></div>
          <button data-vd-on-click="rename()">Rename</button>
        </article>
      `
    },
    modules: {
      "profile-card": async () => ({
        init({
          props,
          refs,
          ctx
        }) {
          order.push("init");
          titleRef = refs.title;
          ctx.onCleanup(() => {
            order.push("cleanup");
          });

          return {
            state: {
              greeting: `Hello ${props.name}`
            },
            expose: {
              rename() {
                this.greeting = "Renamed";
              },
              readGreeting() {
                return this.greeting;
              }
            }
          };
        },
        mounted() {
          order.push("mounted");
        },
        destroy() {
          order.push("destroy");
        }
      })
    },
    manifests: {
      "profile-card": async () => ({
        directives: [
          "data-vd-onclick",
          "data-vd-text"
        ],
        features: [
          "events",
          "slots",
          "text"
        ]
      })
    },
    styles: {}
  };
  const cleanup = await mount(root, parentState, [], null, resources);
  const heading = root.querySelector("h2");

  assert.equal(titleRef, heading);
  assert.equal(heading.textContent, "Hello Nadia");
  assert.equal(root.querySelector("small").textContent, "light");
  assert.equal(root.querySelector("[data-vd-get-child]").textContent.trim(), "Slotted biography");
  assert.equal(parentState.components.cards.length, 1);
  assert.equal(
    parentState.components.cards.byKey.primary.readGreeting(),
    "Hello Nadia"
  );

  parentState.theme = "dark";
  parentState.greeting = "Changed parent greeting";
  assert.equal(root.querySelector("small").textContent, "dark");
  assert.equal(heading.textContent, "Hello Nadia");

  root.querySelector("button").click();
  assert.equal(heading.textContent, "Renamed");

  await cleanup();

  assert.equal(parentState.components.cards, undefined);
  assert.deepEqual(order, [
    "init",
    "mounted",
    "destroy",
    "cleanup"
  ]);
});

test("grouped component refs expose all instances and keyed instances", async () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <div
      data-vd-component="badge"
      data-vd-ref="badges"
      data-vd-key="first"
      data-vd-prop-label="one"
    ></div>
    <div
      data-vd-component="badge"
      data-vd-ref="badges"
      data-vd-key="second"
      data-vd-prop-label="two"
    ></div>
  `;
  document.body.append(root);
  const state = createState({
    components: {}
  });
  const resources = {
    html: {
      badge: async () => "<span data-vd-text=\"label\"></span>"
    },
    modules: {
      badge: async () => ({
        init({
          props
        }) {
          return {
            state: {
              label: props.label
            },
            expose: {
              read() {
                return this.label;
              }
            }
          };
        }
      })
    },
    manifests: {
      badge: async () => ({
        directives: [
          "data-vd-text"
        ],
        features: [
          "text"
        ]
      })
    },
    styles: {}
  };
  const cleanup = await mount(root, state, [], null, resources);

  assert.equal(state.components.badges.length, 2);
  assert.deepEqual(
    [...state.components.badges.read()].sort(),
    ["one", "two"]
  );
  assert.equal(state.components.badges.byKey.first.read(), "one");
  assert.equal(state.components.badges.byKey.second.read(), "two");

  await cleanup();
  assert.equal(state.components.badges, undefined);
});

test("component ref registries preserve prototype-named data keys without prototype mutation", async () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <vd-component
      name="badge"
      data-vd-for="item in items"
      data-vd-ref="__proto__"
      data-vd-key="item.id"
      data-vd-props="{ label: item.id }"
    ></vd-component>
  `;
  document.body.append(root);

  const entries = ["__proto__", "constructor", "prototype", "regular"]
    .map(id => ({ id }));
  const state = createState({ components: {}, items: entries });
  const registry = state.components;
  const resources = {
    html: { badge: async () => '<span data-vd-text="label"></span>' },
    modules: {
      badge: async () => ({
        init({ props }) {
          return { state: { label: props.label }, expose: {
            read() { return this.label; }
          } };
        }
      })
    }
  };
  const mountComponents = (loopRoot, scopedState) => mount(
    loopRoot, scopedState, [], null, resources
  );
  const cleanup = await applyDirectives(root, state, { mountComponents });

  try {
    assert.equal(state.components, registry);
    assert.equal(Object.getPrototypeOf(registry), Object.prototype);
    assert.equal(Object.hasOwn(registry, "__proto__"), true);
    const group = registry["__proto__"];
    assert.equal(group.length, 4);
    assert.equal(Object.getPrototypeOf(group.byKey), null);
    assert.deepEqual(Object.keys(group.byKey).sort(), entries.map(item => item.id).sort());
    for (const { id } of entries) {
      assert.equal(Object.hasOwn(group.byKey, id), true);
      assert.equal(group.byKey[id].read(), id);
    }

    state.items = [entries[3]];
    await waitFor(() => {
      assert.deepEqual(Object.keys(group.byKey), ["regular"]);
      assert.equal(group.byKey["__proto__"], undefined);
      assert.equal(group.byKey.constructor, undefined);
      assert.equal(group.byKey.regular.read(), "regular");
    });
  } finally {
    await cleanup();
  }
  assert.equal(Object.hasOwn(registry, "__proto__"), false);
  assert.equal(Object.getPrototypeOf(registry), Object.prototype);
});

test("page router drives navigation, route context, persistence, and teardown", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  const lifecycle = [];
  const adapter = {
    pages: {
      html: {
        "404": async () => "<h1>Missing</h1>",
        home: async () => `
          <button data-vd-on-click="increment()" data-vd-text="count"></button>
          <a href="/posts/42?tag=a&tag=b" data-vd-nav>Open post</a>
        `,
        "posts/[id]": async () => `
          <h1 data-vd-text="'Post ' + postId"></h1>
          <p data-vd-text="tags.join(',')"></p>
        `
      },
      modules: {
        home: async () => ({
          init({
            state,
            ctx
          }) {
            lifecycle.push("home:init");
            ctx.onCleanup(() => {
              lifecycle.push("home:cleanup");
            });

            return {
              state: {
                count: state.count ?? 1,
                increment() {
                  this.count += 1;
                }
              }
            };
          },
          destroy() {
            lifecycle.push("home:destroy");
          }
        }),
        "posts/[id]": async () => ({
          init({
            ctx
          }) {
            return {
              state: {
                postId: ctx.params.id,
                tags: ctx.query.tag
              }
            };
          }
        })
      },
      configs: {
        home: {},
        "posts/[id]": {
          meta: {
            section: "blog"
          }
        }
      },
      manifests: {
        home: async () => ({
          directives: [
            "data-vd-onclick",
            "data-vd-text",
            "data-vd-nav"
          ],
          features: [
            "events",
            "navigation",
            "text"
          ]
        }),
        "posts/[id]": async () => ({
          directives: [
            "data-vd-text"
          ],
          features: [
            "text"
          ]
        })
      },
      styles: {}
    },
    components: {
      html: {},
      modules: {},
      styles: {}
    }
  };
  const router = createPageRouter(adapter);

  await router.init();
  document.querySelector("button").click();
  assert.equal(document.querySelector("button").textContent, "2");

  document.querySelector("a").click();
  await waitFor(() => {
    assert.equal(document.querySelector("h1")?.textContent, "Post 42");
  });
  assert.equal(document.querySelector("p").textContent, "a,b");
  assert.deepEqual(lifecycle.slice(-2), [
    "home:destroy",
    "home:cleanup"
  ]);

  await router.navigate("/");
  assert.equal(document.querySelector("button").textContent, "2");

  await router.destroy();
});

test("page router exposes conventional data modules before page init", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState({}, "", "/articles/html-first?preview=1");
  let receivedData;
  const router = createPageRouter({
    pages: {
      data: {
        "articles/[slug]": async () => ({
          load: ({ mode, params, query }) => ({
            mode,
            preview: query.preview,
            title: params.slug
          })
        })
      },
      html: {
        "articles/[slug]": async () => (
          '<h1 data-vd-text="data.title"></h1>'
        )
      },
      manifests: {
        "articles/[slug]": async () => ({
          directives: ["data-vd-text"],
          features: ["text"]
        })
      },
      modules: {
        "articles/[slug]": async () => ({
          init({ data }) {
            receivedData = data;
          }
        })
      }
    }
  });

  await router.init();

  assert.equal(document.querySelector("h1")?.textContent, "html-first");
  assert.deepEqual(receivedData, {
    mode: "client",
    preview: "1",
    title: "html-first"
  });

  await router.destroy();
});

test("page state exports initialize bindings before init", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  let initialCount;
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => (
          '<button data-vd-on-click="count++" data-vd-text="count"></button>'
        )
      },
      manifests: {
        home: async () => ({
          directives: ["data-vd-onclick", "data-vd-text"],
          features: ["events", "text"]
        })
      },
      modules: {
        home: async () => ({
          state: {
            count: 1
          },
          init({ state }) {
            initialCount = state.count;
          }
        })
      }
    }
  });

  await router.init();
  const button = document.querySelector("button");

  assert.equal(initialCount, 1);
  assert.equal(button.textContent, "1");
  button.click();
  assert.equal(button.textContent, "2");

  await router.destroy();
});

test("component state exports initialize local bindings before init", async () => {
  const root = document.createElement("div");
  root.innerHTML = '<section data-vd-component="counter"></section>';
  document.body.append(root);
  let initialCount;
  const cleanup = await mount(root, createState({ components: {} }), [], null, {
    html: {
      counter: async () => (
        '<button data-vd-on-click="count++" data-vd-text="count"></button>'
      )
    },
    manifests: {
      counter: async () => ({
        directives: ["data-vd-onclick", "data-vd-text"],
        features: ["events", "text"]
      })
    },
    modules: {
      counter: async () => ({
        state: {
          count: 1
        },
        init({ state }) {
          initialCount = state.count;
        }
      })
    },
    styles: {}
  });
  const button = root.querySelector("button");

  assert.equal(initialCount, 1);
  assert.equal(button.textContent, "1");
  button.click();
  assert.equal(button.textContent, "2");

  cleanup();
});

test("page router consumes matching static page data before loading again", async () => {
  document.body.innerHTML = [
    '<div id="app">',
    renderPageDataTransfer("articles/[slug]", "/articles/html-first", {
      title: "Static HTML First"
    }),
    "</div>"
  ].join("");
  history.replaceState({}, "", "/articles/html-first");
  let loads = 0;
  const router = createPageRouter({
    pages: {
      data: {
        "articles/[slug]": async () => ({
          load: () => {
            loads += 1;
            return {
              title: "Client HTML First"
            };
          }
        })
      },
      html: {
        "articles/[slug]": async () => (
          '<h1 data-vd-text="data.title"></h1>'
        )
      },
      manifests: {
        "articles/[slug]": async () => ({
          directives: ["data-vd-text"],
          features: ["text"]
        })
      }
    }
  });

  await router.init();

  assert.equal(loads, 0);
  assert.equal(document.querySelector("h1")?.textContent, "Static HTML First");

  await router.destroy();
});

test("page router wraps pages with default, named, and disabled layouts", async () => {
  document.body.innerHTML = '<main id="app"></main>';
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => '<h1 data-vd-text="title"></h1>',
        about: async () => '<h1 data-vd-text="title"></h1>',
        login: async () => '<h1>Login</h1>'
      },
      modules: {
        home: async () => ({
          init() {
            return {
              state: {
                navLabel: "Main navigation",
                title: "Home"
              }
            };
          }
        }),
        about: async () => ({
          init() {
            return {
              state: {
                title: "About"
              }
            };
          }
        })
      },
      configs: {
        about: {
          layout: "marketing"
        },
        login: {
          layout: false
        }
      },
      manifests: {
        home: async () => ({
          directives: [
            "data-vd-text"
          ],
          features: [
            "text"
          ]
        }),
        about: async () => ({
          directives: [
            "data-vd-text"
          ],
          features: [
            "text"
          ]
        })
      },
      styles: {}
    },
    components: {
      html: {
        nav: async () => '<nav data-vd-text="navLabel"></nav>'
      },
      manifests: {
        nav: async () => ({
          directives: [
            "data-vd-text"
          ],
          features: [
            "text"
          ]
        })
      },
      styles: {}
    },
    layouts: {
      html: {
        default: async () => `
          <section id="default-layout">
            <vd-component name="nav"></vd-component>
            <main><vd-page></vd-page></main>
            <footer>Default footer</footer>
          </section>
        `,
        marketing: async () => `
          <section id="marketing-layout">
            <aside>Marketing bar</aside>
            <vd-page></vd-page>
          </section>
        `
      },
      manifests: {
        default: async () => ({
          directives: [
            "data-vd-component"
          ],
          features: [
            "components"
          ]
        }),
        marketing: async () => ({
          directives: [],
          features: []
        })
      },
      styles: {}
    }
  });

  await router.init();
  assert.equal(document.querySelector("#default-layout h1")?.textContent, "Home");
  assert.equal(document.querySelector("nav")?.textContent, "Main navigation");
  assert.equal(document.querySelector("footer")?.textContent, "Default footer");

  await router.navigate("/about");
  assert.equal(document.querySelector("#marketing-layout h1")?.textContent, "About");
  assert.equal(document.querySelector("aside")?.textContent, "Marketing bar");
  assert.equal(document.querySelector("#default-layout"), null);

  await router.navigate("/login");
  assert.equal(document.querySelector("#default-layout"), null);
  assert.equal(document.querySelector("#marketing-layout"), null);
  assert.equal(document.querySelector("h1")?.textContent, "Login");

  await router.destroy();
});

test("page router prefetches opt-in routes on link intent without mounting", async () => {
  document.body.innerHTML = '<main id="app"></main>';
  let aboutHtmlLoads = 0;
  let aboutModuleLoads = 0;
  let aboutInitCount = 0;
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => `
          <h1>Home</h1>
          <a href="/about" data-vd-nav data-vd-prefetch>About</a>
        `,
        about: async () => {
          aboutHtmlLoads += 1;
          return "<h1>About</h1>";
        }
      },
      modules: {
        about: async () => {
          aboutModuleLoads += 1;

          return {
            init() {
              aboutInitCount += 1;
            }
          };
        }
      },
      styles: {}
    },
    components: {
      html: {},
      modules: {},
      styles: {}
    }
  });

  await router.init();
  assert.equal(aboutHtmlLoads, 0);
  assert.equal(aboutModuleLoads, 0);

  document.querySelector("a").dispatchEvent(new Event("mouseover", {
    bubbles: true
  }));

  await waitFor(() => {
    assert.equal(aboutHtmlLoads, 1);
  });
  assert.equal(aboutModuleLoads, 1);
  assert.equal(aboutInitCount, 0);
  assert.equal(document.querySelector("h1")?.textContent, "Home");

  document.querySelector("a").dispatchEvent(new Event("focusin", {
    bubbles: true
  }));
  assert.equal(aboutHtmlLoads, 1);
  assert.equal(aboutModuleLoads, 1);

  await router.navigate("/about");
  assert.equal(aboutInitCount, 1);

  await router.destroy();
});

test("page router moves focus to the page focus target after navigation", async () => {
  document.body.innerHTML = '<main id="app"></main>';
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => "<h1>Home</h1>",
        about: async () => `
          <main>
            <h1 id="about-title" data-vd-focus>About</h1>
          </main>
        `
      },
      modules: {},
      styles: {}
    },
    components: {
      html: {},
      modules: {},
      styles: {}
    }
  });

  await router.init();
  assert.notEqual(document.activeElement?.id, "about-title");

  await router.navigate("/about");

  assert.equal(document.activeElement?.id, "about-title");
  assert.equal(
    document.getElementById("about-title")?.getAttribute("tabindex"),
    "-1"
  );
  assert.equal(
    document.getElementById("about-title")?.getAttribute("data-vd-focus-managed"),
    "true"
  );

  await router.destroy();
});

test("page router scrolls to hash fragments after navigation", async () => {
  document.body.innerHTML = '<main id="app"></main>';
  const calls = [];
  const hashChanges = [];
  let initCount = 0;
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => `
          <h1>Home</h1>
          <section id="details">Details</section>
        `
      },
      modules: {
        home: async () => ({
          init() {
            initCount += 1;
          }
        })
      },
      styles: {}
    },
    components: {
      html: {},
      modules: {},
      styles: {}
    }
  });
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const onHashChange = event => {
    hashChanges.push({
      newURL: event.newURL,
      oldURL: event.oldURL
    });
  };

  Element.prototype.scrollIntoView = function scrollIntoView() {
    calls.push(this.id);
  };
  window.addEventListener("hashchange", onHashChange);

  try {
    await router.init();
    assert.equal(initCount, 1);

    await router.navigate("/#details");

    assert.deepEqual(calls, [
      "details"
    ]);
    assert.equal(document.activeElement?.id, "details");
    assert.equal(
      document.getElementById("details")?.getAttribute("tabindex"),
      "-1"
    );
    assert.equal(hashChanges.length, 1);
    assert.equal(hashChanges[0].newURL.endsWith("/#details"), true);
    assert.equal(hashChanges[0].oldURL.endsWith("/#details"), false);
    assert.equal(initCount, 1);
  } finally {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    window.removeEventListener("hashchange", onHashChange);
    await router.destroy();
  }
});

test("page router restores saved scroll positions on popstate", async () => {
  document.body.innerHTML = '<main id="app"></main>';
  const scrollCalls = [];
  const originalScrollTo = window.scrollTo;
  const router = createPageRouter({
    pages: {
      html: {
        home: async () => "<h1>Home</h1>",
        features: async () => "<h1>Features</h1>"
      },
      styles: {}
    },
    components: {
      html: {},
      modules: {},
      styles: {}
    }
  });

  window.scrollTo = (x, y) => {
    scrollCalls.push([x, y]);
  };

  Object.defineProperty(window, "scrollX", {
    configurable: true,
    value: 4
  });
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    value: 120
  });

  try {
    await router.init();
    await router.navigate("/features");
    history.pushState({}, "", "/");
    window.dispatchEvent(new Event("popstate"));

    await waitFor(() => {
      assert.deepEqual(scrollCalls.at(-1), [
        4,
        120
      ]);
    });
  } finally {
    window.scrollTo = originalScrollTo;
    await router.destroy();
  }
});

test("request directives update state, emit success, and abort on cleanup", async () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <button
      data-vd-request="posts.load"
      data-vd-params="{ id: postId }"
      data-vd-target="result"
      data-vd-loading="loading"
      data-vd-error="error"
    >Load</button>
  `;
  document.body.append(root);
  let resolveRequest;
  let requestSignal;
  configureRequestRuntime({
    routes: {
      "posts.load": async (params, context) => {
        requestSignal = context.signal;

        return new Promise(resolve => {
          resolveRequest = () => resolve({
            id: params.id
          });
        });
      }
    }
  });
  const events = createPageEventHub();
  const successes = [];
  events.on("vd:request:success", event => {
    successes.push(event);
  });
  const state = createState({
    emit: events.emit,
    error: "",
    loading: false,
    postId: 7,
    result: null
  });
  const devtoolsApp = {};
  const devtools = createDevtoolsRuntimeSession(devtoolsApp);
  connectDevtoolsState(state, devtools);
  const cleanup = await applyDirectives(root, state);

  root.querySelector("button").click();
  await waitFor(() => {
    assert.equal(state.loading, true);
    assert.ok(requestSignal);
  });

  resolveRequest();
  await waitFor(() => {
    assert.deepEqual(state.result, {
      id: 7
    });
  });
  assert.equal(state.loading, false);
  assert.equal(successes.length, 1);
  const requestEvents = devtools.inspect().events.filter(event => (
    event.type.startsWith("request:")
  ));
  assert.deepEqual(requestEvents.map(event => event.type), [
    "request:start",
    "request:end"
  ]);
  assert.equal(requestEvents[0].payload.requestId, requestEvents[1].payload.requestId);
  assert.equal(typeof requestEvents[0].payload.requestId, "number");

  const firstSignal = requestSignal;
  state.result = null;
  root.querySelector("button").click();
  await waitFor(() => {
    assert.notEqual(requestSignal, firstSignal);
    assert.equal(requestSignal.aborted, false);
  });
  cleanup();

  assert.equal(requestSignal.aborted, true);
  resolveRequest();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(state.result, null);
  disconnectDevtoolsState(state, devtools);
  devtools.destroy();
});


test("native DOM ref names are own values without prototype mutation", () => {
  const root = document.createElement("div");
  root.innerHTML = '<span data-vd-ref="__proto__"></span><span data-vd-ref="__proto__"></span><b data-vd-ref="constructor"></b>';
  const refs = getRefs(root);
  assert.equal(Object.getPrototypeOf(refs), Object.prototype);
  assert.deepEqual(refs["__proto__"], [...root.querySelectorAll("span")]);
  assert.equal(refs.constructor, root.querySelector("b"));
});

test("shared binding lifecycle keeps applied keys and conditional updates isolated per element", async () => {
  const root = document.createElement("main");
  root.innerHTML = `
    <a id="one" class="static" data-vd-if="shown" data-vd-href="first.href"
      data-vd-class="first.classes" data-vd-style="first.styles" data-vd-attr="first.attrs"></a>
    <a id="two" class="static" data-vd-href="second.href"
      data-vd-class="second.classes" data-vd-style="second.styles" data-vd-attr="second.attrs"></a>
  `;
  document.body.append(root);
  const state = createState({
    shown: false,
    first: { href: "/a", classes: "first", styles: { color: "red" }, attrs: { title: "A" } },
    second: { href: "/b", classes: "second", styles: { fontSize: "12px" }, attrs: { "data-kind": "B" } }
  });
  const cleanup = await applyDirectives(root, state, { features: ["conditionals", "bindings"] });
  const one = root.querySelector("#one");
  const two = root.querySelector("#two");
  try {
    assert.equal(one.hasAttribute("href"), false);
    assert.equal(two.getAttribute("href"), "/b");
    state.shown = true;
    assert.equal(one.getAttribute("href"), "/a");
    assert.equal(one.classList.contains("first"), true);
    state.first = { href: "javascript:alert(1)", classes: "replacement", styles: { backgroundColor: "blue" }, attrs: { "aria-hidden": false, onclick: "bad()" } };
    assert.equal(one.hasAttribute("href"), false);
    assert.equal(one.classList.contains("first"), false);
    assert.equal(one.classList.contains("replacement"), true);
    assert.equal(one.classList.contains("static"), true);
    assert.equal(one.style.color, "");
    assert.equal(one.style.backgroundColor, "blue");
    assert.equal(one.hasAttribute("title"), false);
    assert.equal(one.getAttribute("aria-hidden"), "false");
    assert.equal(one.hasAttribute("onclick"), false);
    assert.equal(two.classList.contains("second"), true);
    assert.equal(two.style.fontSize, "12px");
    assert.equal(two.dataset.kind, "B");
    state.shown = false;
    state.first = { href: "/later", classes: null, styles: null, attrs: null };
    assert.equal(one.classList.contains("replacement"), true);
    state.shown = true;
    assert.equal(one.getAttribute("href"), "/later");
    assert.equal(one.classList.contains("replacement"), false);
    assert.equal(one.hasAttribute("style"), false);
    assert.equal(one.hasAttribute("aria-hidden"), false);
  } finally {
    await cleanup();
  }
  state.second = { href: "/after-cleanup", classes: null, styles: null, attrs: null };
  assert.equal(two.getAttribute("href"), "/b");
  assert.equal(two.classList.contains("second"), true);
  root.remove();
});
