window.qa??=[];window.qa.push('eval:card');export function init({ctx}){window.qa.push('init:card');ctx.onCleanup(()=>window.qa.push('cleanup:card'));}
