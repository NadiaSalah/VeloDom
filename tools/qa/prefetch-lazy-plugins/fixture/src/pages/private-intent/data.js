export async function load({mode,signal}){if(mode!=='client')return {value:'build'};window.qa.push('load:private-intent');const r=await fetch('/api/data/private-intent',{signal});return r.json();}
