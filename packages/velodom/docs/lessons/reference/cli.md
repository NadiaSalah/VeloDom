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


`vd inspect` and `vd doctor` flag invalid directives, references, cycles, SEO, accessibility and bundle issues. CSS/assets views attribute route ownership and report advisory duplicates, dimensions and LCP hints. `vd types` derives route params, request names and static props; `vd build-report` attributes emitted chunks using Rollup metadata. Feature installers preflight paths and roll back owned writes; `vd features/remove/upgrade` honor file hashes. Presets are data-only: export refuses unrelated files; apply preflights test modes. `vd add tests` retains an installed mode; an explicit different mode requires safe removal before adding it. Unknown command options and extra arguments fail before writing. `vd test` runs actual project scripts, and `vd i18n extract|check` checks static keys without executing app modules. Release gates build all supported starter/language choices and exercise desktop/mobile browser targets.


<!-- vd-html -->
<div class="mt-7 flex flex-wrap gap-3">
        <a href="/features" vd-nav="" class="btn btn-primary rounded-xl">Read guided lessons</a>
        <a href="/single-file" vd-nav="" class="btn btn-outline rounded-xl">Open the .vd example</a>
      </div>
<!-- /vd-html -->
