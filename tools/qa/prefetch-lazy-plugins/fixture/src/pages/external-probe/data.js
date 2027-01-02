export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:external-probe');const r=await fetch('/api/data/external-probe',{signal});return r.json();}
