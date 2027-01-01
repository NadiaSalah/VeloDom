export const state={draft:''};
export function init({ctx}){(globalThis.__events??=[]).push('home-init');const handler=e=>globalThis.__events.push('hash:'+location.hash);window.addEventListener('hashchange',handler);ctx.onCleanup(()=>{window.removeEventListener('hashchange',handler);globalThis.__events.push('home-cleanup')});}
export function mounted(){(globalThis.__events??=[]).push('home-mounted');}
