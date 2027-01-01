# Cold-start diagnosis experiment

Retain the original exact benchmark package and lock in the baseline velodom
application. From its directory, copy this directory's single.config.mjs there
(as profile-single.config.mjs), then run `npx --no-install vite build --config
profile-single.config.mjs`: only Vite 8 Rolldown code splitting is disabled,
and the output directory is dist-profile-single.

Build and pack the current framework checkout without publishing (see parent
README). Place candidate archive at artifacts/profile-runtime/velodom-1.0.1.tgz.
Copy baseline velodom src, package.json, package-lock.json, index.html, and
vite.config.js into a sibling velodom-preload directory. Change package.json
dependency velodom to file:../artifacts/profile-runtime/velodom-1.0.1.tgz,
run npm install to refresh lock, then npm run build. The app source must be
identical for the core-only runtime comparison.

Copy that candidate app's source/config into sibling velodom-early and
velodom-stable; apply early-load.patch or stable-layout.patch respectively in
those directories (patch -p1). Install the same candidate archive and build.
For the stable single-bundle experiment, copy single.config.mjs into
velodom-stable and build with it as above.

From shared/, run:
```sh
PROFILE_OUTPUT=profile-initial-repeat.json node profile.mjs velodom velodom-single vue svelte
PROFILE_OUTPUT=profile-preload-repeat.json node profile.mjs velodom velodom-preload velodom-early
PROFILE_OUTPUT=profile-stability-repeat.json node profile.mjs velodom-preload velodom-stable
PROFILE_OUTPUT=profile-stable-single-repeat.json node profile.mjs velodom-stable-single
```

Record exact package digests and tool versions. Keep baseline and experimental
app sources separate and compare equivalent acceptance behavior. See
[diagnosis and limitations](../../../docs/PERFORMANCE_DIAGNOSIS.md).

To recheck variants with the common functional runner (no timing samples):

```sh
BENCH_PROFILE_VARIANTS=1 BENCH_SKIP_BUILD=1 BENCH_SAMPLES=0 BENCH_OUTPUT=profile-functional-repeat.json node benchmark.mjs velodom-preload velodom-early velodom-stable
BENCH_PROFILE_VARIANTS=1 BENCH_SINGLE_BUNDLE=1 BENCH_SKIP_BUILD=1 BENCH_SAMPLES=0 BENCH_OUTPUT=profile-single-functional-repeat.json node benchmark.mjs velodom-stable
```

The detail assertion waits for the requested product text, not only the container. Historical raw first-run race and retry remain in the evidence.
