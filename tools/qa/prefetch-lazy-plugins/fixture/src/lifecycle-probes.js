import { createApp } from 'velodom';
const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};
const adapter = (load) => ({ pages: { html: { home: async () => { load(); return '<h1>Probe</h1>'; } } } });
export async function lifecycleProbes() {
  // Each probe uses the public packed browser entry, no private runtime imports.
  await window.app.destroy();
  const race = { cleanups: 0, mounts: 0, trace: [] };
  const gate = deferred(), entered = deferred();
  let app = createApp({
    adapter: adapter(() => race.mounts++),
    plugins: [async () => {
      race.trace.push('setup:start'); entered.resolve(); await gate.promise;
      return () => { race.trace.push('cleanup'); race.cleanups++; };
    }]
  });
  const mount = app.mount();
  await entered.promise;
  const destroy = app.destroy();
  // Give cancellation a turn, but never make the setup gate depend on destroy completing.
  await new Promise(done => setTimeout(done, 25));
  gate.resolve();
  await Promise.allSettled([mount, destroy]);
  race.trace.push('settled');
  const result = { race: { ...race, trace: [...race.trace] } };
  await app.destroy().catch(() => {});

  const order = [];
  app = createApp({
    adapter: adapter(() => {}),
    plugins: [
      () => () => order.push('first'),
      () => () => { order.push('second'); throw Error('probe cleanup failure'); }
    ]
  });
  await app.mount();
  let error;
  try { await app.destroy(); } catch (e) { error = String(e); }
  result.cleanup = { order, error };

  const rollback = [];
  app = createApp({
    adapter: adapter(() => rollback.push('mount')),
    plugins: [
      () => { rollback.push('setup:a'); return () => rollback.push('cleanup:a'); },
      () => { rollback.push('setup:b'); throw Error('probe setup failure'); }
    ]
  });
  try { await app.mount(); } catch (e) { rollback.push(String(e)); }
  result.rollback = [...rollback];
  await app.destroy().catch(() => {});
  return result;
}
