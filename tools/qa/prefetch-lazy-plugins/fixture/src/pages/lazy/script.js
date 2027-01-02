window.qa??=[];window.qa.push('eval:lazy');export const state={};export function init({ctx}){window.qa.push('init:lazy');ctx.onCleanup(()=>window.qa.push('cleanup:lazy'));}
