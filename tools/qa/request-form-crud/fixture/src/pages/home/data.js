export async function load({mode,query,signal}){
  if(mode!=='client')return {items:[]};
  const resp=await fetch('/api/items?'+new URLSearchParams({q:query?.q??''}),{signal});
  return resp.ok?resp.json():{items:[]};
}
