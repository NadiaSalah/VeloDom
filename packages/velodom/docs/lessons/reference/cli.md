---
page: reference
id: cli
label: "CLI"
order: 11
eyebrow: "11 · project intelligence"
---

## Static tooling lives outside application runtime.


For Node-only integrations, `runVeloDomCli` is exported from `velodom/cli`; `createVeloDomProject` and `detectPackageManager` are exported from `velodom/scaffolder`. Browser code should use the generated application, not import these tools.


<!-- code-meta: {"title":"terminal","label":"vd CLI"} -->
```bash
vd help
vd lab --check
vd inspect
vd inspect css          # route ownership, rule and logical-property advice
vd inspect assets       # hash, usage, dimensions, responsive and LCP advice
vd doctor
vd check
vd fix                  # preview safe alias migrations
vd fix --write          # explicit guarded application
vd explain src/pages/home/index.html
vd stats
vd routes
vd graph --mermaid
vd health --min-score 80
vd benchmark
vd build-report --json
vd docs
vd docs agent-status
vd docs agent-sync
vd types
vd add i18n            # safe existing-project feature install
vd add pwa             # explicit manifest/offline build policy
vd features            # verify ownership and reversibility
vd remove tests        # only unchanged generated files
vd upgrade all         # current generators with rollback
vd preset export       # reviewed data-only feature choices
vd test unit           # run the project's real test:unit script
vd test --browser      # run test:browser or test:e2e
vd i18n check          # missing/unused keys and locale direction
vd init my-site --javascript --agent-docs
vd create page account --ts
vd version
```


Inspection detects invalid directives, dead references, unused resources, cycles, large templates, SEO gaps, accessibility signals, and bundle opportunities without adding AI or browser runtime weight. Focused CSS and asset views add static route ownership, duplicate content, dimensions, responsive markup, and possible LCP evidence while keeping dynamic findings advisory. `vd types` derives route params, request names, and statically provable component props while leaving unknown values honest. After a production build, `vd build-report` uses Rollup metadata to distinguish initial, route, component, shared, and lazy-feature chunks without guessing from minified code. `vd add i18n|pwa|tests|lab` adds an existing optional capability safely and records its generated files. `vd features/remove/upgrade` honors those hashes, while data-only presets share reviewed choices. `vd test` delegates to real application package scripts; `vd i18n extract|check` verifies statically quoted localization usage without executing app modules. Release checks build six starter/language combinations and exercise five desktop/mobile browser targets. Scaffolding and feature writes preflight conflicts, reject linked paths below the project root, and roll back owned changes on failure.


<!-- vd-html -->
<div class="mt-7 flex flex-wrap gap-3">
        <a href="/features" vd-nav="" class="btn btn-primary rounded-xl">Read guided lessons</a>
        <a href="/single-file" vd-nav="" class="btn btn-outline rounded-xl">Open the .vd example</a>
      </div>
<!-- /vd-html -->
