window.qa??=[];window.qa.push('eval:touch');export const state={};export function init({ctx}){window.qa.push('init:touch');ctx.onCleanup(()=>window.qa.push('cleanup:touch'));}
