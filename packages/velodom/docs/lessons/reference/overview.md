---
page: reference
id: overview
label: "Package map"
order: 1
eyebrow: "01 · package map"
---

## Import only the capability you need.

The main entry contains browser runtime and authoring helpers. Compiler, content, assets, localization, Node, testing, and tool integrations use explicit subpaths so optional build-time code never enters the browser accidentally.


<!-- vd-html -->
<div class="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-950 text-white"><tr><th class="p-4">Import</th><th class="p-4">Responsibility</th><th class="p-4">Browser runtime?</th></tr></thead>
          <tbody class="divide-y divide-slate-200">
            <tr><td class="p-4"><code>velodom</code></td><td class="p-4">App, state, plugins, requests, auth</td><td class="p-4">When imported</td></tr>
            <tr><td class="p-4"><code>velodom/vite</code></td><td class="p-4">Convention-first application bootstrap</td><td class="p-4">Creates runtime</td></tr>
            <tr><td class="p-4"><code>velodom/compiler</code></td><td class="p-4">Template compilation and editor analysis</td><td class="p-4">Build/tooling</td></tr>
            <tr><td class="p-4"><code>velodom/content</code></td><td class="p-4">Markdown, indexes, SEO, sitemap, RSS</td><td class="p-4">Node/build</td></tr>
            <tr><td class="p-4"><code>velodom/localization</code></td><td class="p-4">Typed dictionaries, locale routes, Intl</td><td class="p-4">Build or app choice</td></tr>
            <tr><td class="p-4"><code>velodom/assets</code></td><td class="p-4">Image inspection and responsive attributes</td><td class="p-4">Node/build</td></tr>
            <tr><td class="p-4"><code>velodom/pwa</code></td><td class="p-4">Manifest diagnostics and opt-in service-worker generation</td><td class="p-4">Build only</td></tr>
            <tr><td class="p-4"><code>velodom/node</code></td><td class="p-4">Fetch-style application response bridge</td><td class="p-4">Server only</td></tr>
            <tr><td class="p-4"><code>velodom/testing</code></td><td class="p-4">Page and component mount helpers</td><td class="p-4">Tests only</td></tr>
            <tr><td class="p-4"><code>velodom/vite-plugin</code></td><td class="p-4">Compiler integration and runtime manifests</td><td class="p-4">Build only</td></tr>
            <tr><td class="p-4"><code>velodom/devtools</code></td><td class="p-4">Optional read-only ownership, state-diff, request, route, and source Lab</td><td class="p-4">Development only</td></tr>
            <tr><td class="p-4"><code>velodom/cli</code></td><td class="p-4">Project intelligence command runner</td><td class="p-4">Node/tooling</td></tr>
            <tr><td class="p-4"><code>velodom/scaffolder</code></td><td class="p-4">Starter and feature scaffolding API</td><td class="p-4">Node/tooling</td></tr>
            <tr><td class="p-4"><code>velodom/package.json</code></td><td class="p-4">Package metadata for compatible tooling</td><td class="p-4">Metadata only</td></tr>
          </tbody>
        </table>
      </div>
<!-- /vd-html -->
