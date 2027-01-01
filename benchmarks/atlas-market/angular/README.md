# Atlas Market — Angular

Atlas Market is a client-rendered, standalone Angular application implementing the common benchmark specification in `../shared/SPEC.md`. It uses Angular signals and computed signals, OnPush change detection, typed state and strict template checking, Angular template control flow (`@if`, `@switch`, `@for` with stable keys), and native browser fetch/localStorage/hash navigation. The standard hash route contract is handled by Angular's event binding and a window hash-change listener; no separate routing, UI library, SSR, or payment integration is used. The CSS is an exact copy of the shared stylesheet.

## Reproduce

From this directory:

```sh
npm ci --no-audit --no-fund
npm run build
node ../shared/server.mjs dist/browser
```

Open http://127.0.0.1:4500. The common server supplies the frontend, 1,200 products, orders, and SQLite-backed checkout. The app itself only submits product IDs and quantities. Alternatively, the benchmark's common server can point at this directory's `dist/browser` output.

The production build is the Angular CLI's `@angular/build:application` builder with standard production optimization and content hashing. Exact dependencies are in `package.json` and `package-lock.json` (Angular 22.3.4; CLI/application builder 22.3.2; TypeScript 6.0.3).

The helper smoke test uses the common server and its Playwright/Chromium installation. Once shared dependencies are installed:

```sh
npm run test:smoke
```

All app flows from the common functional contract passed the developer smoke test, including responsive 390px/1440px viewports and persistent cart. Test timing waits for expected DOM state rather than assuming a synchronous Angular change detection cycle. The independent QA benchmark is responsible for comparable performance metrics.

See `evaluation.json` for source size, exact versions, local build observations, test results, and qualitative implementation notes. Local build wall time is diagnostic only; agents were developing concurrently.
