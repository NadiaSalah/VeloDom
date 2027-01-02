export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:private');const r=await fetch('/api/data/private',{signal});return r.json();}
