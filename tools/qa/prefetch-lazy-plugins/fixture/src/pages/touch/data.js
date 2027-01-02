export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:touch');const r=await fetch('/api/data/touch',{signal});return r.json();}
