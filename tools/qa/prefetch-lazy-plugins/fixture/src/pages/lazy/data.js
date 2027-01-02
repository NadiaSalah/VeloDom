export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:lazy');const r=await fetch('/api/data/lazy',{signal});return r.json();}
