window.qa??=[];window.qa.push('eval:private');export const state={};export function init({ctx}){window.qa.push('init:private');ctx.onCleanup(()=>window.qa.push('cleanup:private'));}
