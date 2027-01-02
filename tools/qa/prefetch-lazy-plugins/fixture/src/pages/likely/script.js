window.qa??=[];window.qa.push('eval:likely');export const state={};export function init({ctx}){window.qa.push('init:likely');ctx.onCleanup(()=>window.qa.push('cleanup:likely'));}
