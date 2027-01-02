# Final archive retest

Final exact packed VeloDom archive SHA256 `29bb7b253b91c9e90eb3a2fc937c8d93101e407735e3f2d98e59cdb1de6603d3` (the candidate package after the documentation-only budget refinement). Production rebuilt both arms from this exact file dependency, with Vite 8.4.6. Chromium 158.0.8127.0 ran all 19 cases on both desktop and emulated mobile viewports, each in default and opt-in route preload modes.

**76/76 strict candidate cases passed; zero failures, zero skipped, exit 0.** Default 38/38; opt-in 38/38. The 19 generated JS assets' filenames and SHA256 digests are identical both between final default and opt-in, and to the earlier paired candidate archive. Main comparator was not repeated because only package documentation changed; original paired evidence remains separately preserved.

Raw final-only `final-candidate-results.json` SHA256 `a5a9f4bbbeeca46df7c886eedf69c1a451154aff098f1c37c74fe3d328b63343`; build and run logs `final-exact-build.log`, `final-exact-run.log`. No temporary QA SQLite directories remained after teardown. This is approval of the independent packed Chromium gate only; release CI and other merge gates remain independently required.
