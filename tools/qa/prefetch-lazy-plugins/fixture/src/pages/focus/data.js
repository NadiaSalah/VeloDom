export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:focus');const r=await fetch('/api/data/focus',{signal});return r.json();}
