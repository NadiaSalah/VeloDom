export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:likely');const r=await fetch('/api/data/likely',{signal});return r.json();}
