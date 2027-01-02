window.qa??=[];window.qa.push('eval:focus');export const state={};export function init({ctx}){window.qa.push('init:focus');ctx.onCleanup(()=>window.qa.push('cleanup:focus'));}
