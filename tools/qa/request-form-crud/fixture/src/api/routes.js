async function request(path,method,params,ctx) {
  const headers={};
  if(method!=='GET'){headers['content-type']='application/json';headers['x-csrf-token']=params.csrf??'qa-token';}
  const res=await fetch(path,{method,headers,signal:ctx.signal,body:method==='GET'?undefined:JSON.stringify(method==='DELETE'?{expectedRevision:Number(params.expectedRevision)}:method==='PATCH'?{name:params.name,quantity:Number(params.quantity),expectedRevision:Number(params.expectedRevision)}:{name:params.name,quantity:Number(params.quantity)})});
  const data=await res.json();
  if(!res.ok)throw new Error(data.message??data.error);
  return data;
}
export default {
  'items.read':(p,c)=>request('/api/items?'+new URLSearchParams({q:p.q??''}),'GET',p,c),
  'items.create':(p,c)=>request('/api/items','POST',p,c),
  'items.update':(p,c)=>request('/api/items/'+encodeURIComponent(p.id),'PATCH',p,c),
  'items.delete':(p,c)=>request('/api/items/'+encodeURIComponent(p.id),'DELETE',p,c)
};
