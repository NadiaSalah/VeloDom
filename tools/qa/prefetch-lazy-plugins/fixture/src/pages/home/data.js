export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:home');const r=await fetch('/api/data/home',{signal});return r.json();}
