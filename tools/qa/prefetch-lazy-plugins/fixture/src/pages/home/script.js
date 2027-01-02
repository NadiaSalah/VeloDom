window.qa??=[];window.qa.push('eval:home');export const state={};export function init({ctx}){window.qa.push('init:home');ctx.onCleanup(()=>window.qa.push('cleanup:home'));}
