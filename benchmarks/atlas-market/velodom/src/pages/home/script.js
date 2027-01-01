import loadProducts from '../../api/catalog/list.js';
import loadOrders from '../../api/orders/list.js';
import createOrder from '../../api/orders/create.js';
const PAGE_SIZE=24;
const CART_KEY='atlas-market-velodom-cart';
const formatMoney=cents=>`$${(cents/100).toFixed(2)}`;
function readCart(){
  try {const rows=JSON.parse(localStorage.getItem(CART_KEY)||'[]');return Array.isArray(rows)?rows.filter(row=>Number.isInteger(row.id)&&Number.isInteger(row.quantity)&&row.quantity>0):[];}catch{return [];}
}
export const state={
  active:'catalog',selected:null,products:[],categories:[],search:'',category:'all',sort:'id',page:1,pageCount:1,resultCount:0,visible:[],cartRows:[],cartCount:0,subtotal:0,orders:[],receipt:null,units:0,average:0,loading:true,busy:false,error:''
};
export function init({state,ctx}){
  let productsById=new Map(),cart=readCart();
  state.money=formatMoney;
  state.initials=name=>name.split(' ').slice(0,2).map(word=>word[0]).join('');
  function updateCatalog(){
    const q=state.search.trim().toLowerCase();
    const matching=state.products.filter(p=>(state.category==='all'||p.category===state.category)&&p.name.toLowerCase().includes(q));
    if(state.sort==='price-asc')matching.sort((a,b)=>a.price-b.price||a.id-b.id);
    else if(state.sort==='price-desc')matching.sort((a,b)=>b.price-a.price||a.id-b.id);
    else matching.sort((a,b)=>a.id-b.id);
    state.resultCount=matching.length;state.pageCount=Math.max(1,Math.ceil(matching.length/PAGE_SIZE));state.page=Math.min(state.page,state.pageCount);
    state.visible=matching.slice((state.page-1)*PAGE_SIZE,state.page*PAGE_SIZE);
  }
  function updateCart(){
    state.cartRows=cart.flatMap(row=>{const p=productsById.get(row.id);return p?[{...p,quantity:row.quantity}]:[];});
    state.cartCount=cart.reduce((sum,row)=>sum+row.quantity,0);
    state.subtotal=state.cartRows.reduce((sum,row)=>sum+row.price*row.quantity,0);
  }
  function saveCart(){localStorage.setItem(CART_KEY,JSON.stringify(cart));updateCart();}
  state.setSearch=value=>{state.search=value;state.page=1;updateCatalog();};
  state.setCategory=value=>{state.category=value;state.page=1;updateCatalog();};
  state.setSort=value=>{state.sort=value;state.page=1;updateCatalog();};
  state.changePage=delta=>{state.page=Math.max(1,Math.min(state.pageCount,state.page+delta));updateCatalog();};
  state.add=id=>{const product=productsById.get(id);if(!product||state.busy)return;const row=cart.find(r=>r.id===id);if((row?.quantity||0)>=product.stock)return;if(row)cart=cart.map(r=>r.id===id?{...r,quantity:r.quantity+1}:r);else cart=[...cart,{id,quantity:1}];state.receipt=null;saveCart();};
  state.quantity=(id,value)=>{const p=productsById.get(id);if(!p||state.busy)return;const quantity=Number(value);if(!Number.isInteger(quantity)||quantity<1)return;cart=cart.map(r=>r.id===id?{...r,quantity:Math.min(quantity,p.stock)}:r).filter(r=>r.quantity>0);state.receipt=null;saveCart();};
  state.remove=id=>{if(state.busy)return;cart=cart.filter(r=>r.id!==id);saveCart();};
  async function refreshProducts(){
    const result=await loadProducts({}, {signal:ctx.signal});if(ctx.signal.aborted)return;
    state.products=result.products;productsById=new Map(state.products.map(p=>[p.id,p]));state.categories=[...new Set(state.products.map(p=>p.category))].sort();
    state.units=state.products.reduce((sum,p)=>sum+p.stock,0);state.average=state.products.length?state.products.reduce((sum,p)=>sum+p.price,0)/state.products.length:0;
    updateCatalog();updateCart();updateSelected();
  }
  async function refreshOrders(){try{const result=await loadOrders({}, {signal:ctx.signal});if(!ctx.signal.aborted)state.orders=result.orders;}catch(e){if(!ctx.signal.aborted)state.error=e.message;}}
  function updateSelected(){state.selected=productsById.get(Number(location.hash.split('/')[1]))||null;}
  function navigate(){const hash=location.hash.slice(1);state.active=hash.startsWith('product/')?'detail':['catalog','cart','orders','dashboard'].includes(hash)?hash:'catalog';state.error='';updateSelected();if(state.active==='orders')void refreshOrders();}
  state.checkout=async()=>{
    if(!cart.length||state.busy)return;state.error='';state.busy=true;
    try{const result=await createOrder(cart,{signal:ctx.signal});if(ctx.signal.aborted)return;state.receipt=result.order.id;cart=[];saveCart();try{await refreshProducts();}catch(e){if(!ctx.signal.aborted)state.error='Order placed; inventory refresh failed: '+e.message;}}
    catch(e){if(!ctx.signal.aborted)state.error=e.message;}
    finally{if(!ctx.signal.aborted)state.busy=false;}
  };
  state.load=async()=>{navigate();try{await refreshProducts();}catch(e){if(!ctx.signal.aborted)state.error=e.message;}finally{if(!ctx.signal.aborted)state.loading=false;}};
  window.addEventListener('hashchange',navigate);ctx.onCleanup(()=>window.removeEventListener('hashchange',navigate));
}
export function mounted({state}){void state.load();}
