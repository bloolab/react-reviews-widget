import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
import { createElement as h, StrictMode, act } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, createRoot } from "react-dom/client";
import BlooTrueWidget, { parseWidget, BlooTrueWidget as Named } from "react-reviews-widget";

const PLATFORM = "https://api.blootrue.com/api/widgets/platform.js";
const SNIPPET = '<div class="blootrue-widget-AbCdEfGhIjKl"></div>\n<script src="https://api.blootrue.com/api/widgets/platform.js" async></script>';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
const open = (url) => {
  const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>', { url });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  root = undefined;
};
beforeEach(() => open("http://localhost:3000/"));
const app = () => document.getElementById("app");
const scripts = () => [...document.querySelectorAll("script")].map((s) => s.src);
const show = (el) => act(() => (root ??= createRoot(app())).render(el));

test("the server prints exactly the embed's div, and no script", () => {
  assert.equal(renderToString(h(BlooTrueWidget, { id: "AbCdEfGhIjKl" })), '<div><div class="blootrue-widget-AbCdEfGhIjKl"></div></div>');
  assert.equal(renderToString(h(BlooTrueWidget, { id: SNIPPET, className: "reviews" })), '<div class="reviews"><div class="blootrue-widget-AbCdEfGhIjKl"></div></div>');
});

test("an ID, an embed code and a loader address are read; anything else is refused", () => {
  assert.deepEqual(parseWidget("AbCdEfGhIjKl"), { type: "reviews", id: "AbCdEfGhIjKl" });
  assert.deepEqual(parseWidget("AbCdEfGhIjKl", "showcase"), { type: "showcase", id: "AbCdEfGhIjKl" });
  assert.deepEqual(parseWidget(SNIPPET, "showcase"), { type: "reviews", id: "AbCdEfGhIjKl" });
  assert.deepEqual(parseWidget('<script src="https://api.blootrue.com/api/photo-quote/embed/PhOtOqUoTe12/loader.js"></script>'), { type: "photo-quote", id: "PhOtOqUoTe12" });
  for (const bad of ["", "abc", '"><img src=x onerror=alert(1)>', "two words", undefined]) assert.equal(parseWidget(bad), null);
  assert.equal(renderToString(h(BlooTrueWidget, { id: '"><img src=x>' })), "");
});

test("hydration: no mismatch, the script comes after it and once for any number of widgets", async () => {
  const errors = [];
  const tree = h(StrictMode, null, h(BlooTrueWidget, { id: "AbCdEfGhIjKl" }), h(Named, { id: "ZyXwVuTsRqPo" }));
  app().innerHTML = renderToString(tree);
  // BlooTrue's script may already have drawn a widget that another part of the page loaded.
  app().querySelector(".blootrue-widget-AbCdEfGhIjKl").innerHTML = "<bt-inline-widget></bt-inline-widget>";
  const log = console.error;
  console.error = (...a) => errors.push(a.join(" "));
  await act(async () => { hydrateRoot(app(), tree, { onRecoverableError: (e) => errors.push(String(e)) }); });
  console.error = log;
  assert.deepEqual(errors, []);
  assert.ok(app().querySelector("bt-inline-widget"), "the drawn widget is still there");
  assert.deepEqual(scripts(), [PLATFORM]);
});

test("a re-render keeps what the script drew; a new id gives a fresh div", () => {
  show(h(BlooTrueWidget, { id: "AbCdEfGhIjKl", className: "a" }));
  app().querySelector(".blootrue-widget-AbCdEfGhIjKl").innerHTML = "<iframe></iframe>";
  show(h(BlooTrueWidget, { id: "AbCdEfGhIjKl", className: "b" }));
  assert.ok(app().querySelector(".b iframe"));
  show(h(BlooTrueWidget, { id: "ZyXwVuTsRqPo", className: "b" }));
  assert.equal(app().querySelector(".b").innerHTML, '<div class="blootrue-widget-ZyXwVuTsRqPo"></div>');
  assert.deepEqual(scripts(), [PLATFORM]);
});

test("a script that is already on the page is not added again", () => {
  const s = document.createElement("script");
  s.src = PLATFORM;
  document.head.appendChild(s);
  show(h(BlooTrueWidget, { id: "AbCdEfGhIjKl" }));
  assert.deepEqual(scripts(), [PLATFORM]);
});

test("the other kinds: their own script, run again after the visitor comes back to the page", () => {
  const src = "https://api.blootrue.com/api/showcase/embed/ShOwCaSe1234/loader.js";
  show(h(StrictMode, null, h(BlooTrueWidget, { id: "ShOwCaSe1234", type: "showcase" })));
  assert.deepEqual(scripts(), [src]);
  const first = document.querySelector("script");
  window.__btShowcase = { ShOwCaSe1234: 1, OtHeR1234567: 1 };
  app().querySelector(".blootrue-showcase-ShOwCaSe1234").innerHTML = "<iframe></iframe>";
  show(null);
  show(h(BlooTrueWidget, { id: "ShOwCaSe1234", type: "showcase" }));
  assert.deepEqual(scripts(), [src]);
  assert.notEqual(document.querySelector("script"), first, "the script tag is a new one, so it runs");
  assert.deepEqual(window.__btShowcase, { OtHeR1234567: 1 });
});

test("on a real website one empty script per widget says it was placed with this package; on a developer's machine none", () => {
  const placed = (w) => `https://api.blootrue.com/api/widgets/placed.js?app=react&w=${w}`;
  open("https://shop.example/");
  show(h("div", null, h(BlooTrueWidget, { id: "AbCdEfGhIjKl" }), h(BlooTrueWidget, { id: "AbCdEfGhIjKl" }), h(BlooTrueWidget, { id: "ShOwCaSe1234", type: "showcase" })));
  assert.deepEqual(scripts().filter((s) => s.includes("placed.js")), [placed("blootrue-widget-AbCdEfGhIjKl"), placed("blootrue-showcase-ShOwCaSe1234")]);
  for (const url of ["http://localhost:3000/", "http://127.0.0.1:5173/", "http://shop.test/", "http://mac.local:3000/"]) {
    open(url);
    show(h(BlooTrueWidget, { id: "AbCdEfGhIjKl" }));
    assert.deepEqual(scripts(), [PLATFORM], url);
  }
});

test("a wrong id shows nothing and says why in the console", () => {
  const said = [];
  const warn = console.warn;
  console.warn = (m) => said.push(m);
  show(h(BlooTrueWidget, { id: "nope" }));
  console.warn = warn;
  assert.equal(app().innerHTML, "");
  assert.match(said[0], /not a BlooTrue widget ID/);
  assert.deepEqual(scripts(), []);
});

test("CommonJS gets the same component, and both copies start with 'use client'", async () => {
  const require = createRequire(import.meta.url);
  const cjs = require("react-reviews-widget");
  assert.equal(renderToString(h(cjs.BlooTrueWidget, { id: "AbCdEfGhIjKl" })), renderToString(h(BlooTrueWidget, { id: "AbCdEfGhIjKl" })));
  assert.equal(cjs.default, cjs.BlooTrueWidget);
  const { readFileSync } = await import("node:fs");
  for (const f of ["index.js", "cjs/index.js"]) assert.match(readFileSync(new URL(`../dist/${f}`, import.meta.url), "utf8"), /^("use strict";\s*)?"use client";/);
});
