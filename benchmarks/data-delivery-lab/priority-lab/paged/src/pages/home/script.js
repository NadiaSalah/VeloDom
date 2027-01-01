import loadPage from '../../api/catalog/list.js';
import loadMeta from '../../api/catalog/meta.js';
import loadMetrics from '../../api/catalog/metrics.js';
import loadDetail from '../../api/catalog/detail.js';
import loadCart from '../../api/catalog/cart.js';
import loadOrders from '../../api/orders/list.js';
import createOrder from '../../api/orders/create.js';
const PAGE_SIZE=24;
const CART_KEY='atlas-market-velodom-cart';
const formatMoney=cents=>`$${(cents/100).toFixed(2)}`;
function readCart(){
  try {const rows=JSON.parse(localStorage.getItem(CART_KEY)||'[]');const seen=new Set();return Array.isArray(rows)?rows.filter(row=>Number.isInteger(row.id)&&row.id>0&&row.id<=1200&&Number.isInteger(row.quantity)&&row.quantity>0&&row.quantity<=1000&&!seen.has(row.id)&&seen.add(row.id)):[];}catch{return [];}
}
export const state={active:'catalog',selected:null,total:0,categories:[],search:'',category:'all',sort:'id',page:1,pageCount:1,resultCount:0,visible:[],cartRows:[],cartCount:0,subtotal:0,orders:[],receipt:null,units:0,average:0,loading:true,busy:false,error:''};
export function init({state,ctx}){
  let cart=readCart(),cartProducts=new Map(),routeController=null,pageController=null;
  state.money=formatMoney;
  state.initials=name=>name.split(' ').slice(0,2).map(word=>word[0]).join('');
  function updateCart(){
    state.cartRows=cart.flatMap(row=>{const p=cartProducts.get(row.id);return p?[{...p,quantity:row.quantity}]:[];});
    state.cartCount=cart.reduce((sum,row)=>sum+row.quantity,0);
    state.subtotal=state.cartRows.reduce((sum,row)=>sum+row.price*row.quantity,0);
  }
  function saveCart(){localStorage.setItem(CART_KEY,JSON.stringify(cart));updateCart();}
  function active(controller){return !ctx.signal.aborted&&!controller.signal.aborted;}
  function error(controller,e){if(active(controller))state.error=e.message||'Request failed';}
  async function refreshPage(){
    pageController?.abort();const controller=new AbortController();pageController=controller;
    state.loading=true;state.error='';
    const params={page:state.page,limit:PAGE_SIZE,category:state.category,sort:state.sort,search:state.search};
    try{
      const result=await loadPage(params,{signal:controller.signal});
      if(!active(controller)||pageController!==controller||state.active!=='catalog')return;
      state.visible=result.products;state.resultCount=result.count;state.pageCount=Math.max(1,Math.ceil(result.count/PAGE_SIZE));
      if(state.category==='all'&&!state.search.trim())state.total=result.count;
    }catch(e){error(controller,e);}finally{if(active(controller)&&pageController===controller)state.loading=false;}
  }
  async function refreshMeta(controller){try{const result=await loadMeta({}, {signal:controller.signal});if(active(controller)){state.categories=result.categories;state.total=result.total;}}catch(e){error(controller,e);}}
  async function refreshCart(controller){
    const ids=cart.map(row=>row.id);if(!ids.length){cartProducts.clear();updateCart();return;}
    const chunks=[];for(let i=0;i<ids.length;i+=100)chunks.push(ids.slice(i,i+100));
    // A bounded number of cart-only reads; batches are at most 100 IDs each.
    const response=await Promise.all(chunks.map(ids=>loadCart({ids},{signal:controller.signal})));
    if(!active(controller))return;
    cartProducts=new Map(response.flatMap(data=>data.products.map(p=>[p.id,p])));updateCart();
  }
  state.setSearch=value=>{state.search=value;state.page=1;void refreshPage();};
  state.setCategory=value=>{state.category=value;state.page=1;void refreshPage();};
  state.setSort=value=>{state.sort=value;state.page=1;void refreshPage();};
  state.changePage=delta=>{state.page=Math.max(1,Math.min(state.pageCount,state.page+delta));void refreshPage();};
  state.add=id=>{
    const p=state.visible.find(row=>row.id===id)||(state.selected?.id===id?state.selected:null)||cartProducts.get(id);
    if(!p||state.busy)return;const row=cart.find(r=>r.id===id);if((row?.quantity||0)>=p.stock)return;
    cartProducts.set(id,p);cart=row?cart.map(r=>r.id===id?{...r,quantity:r.quantity+1}:r):[...cart,{id,quantity:1}];state.receipt=null;saveCart();
  };
  state.quantity=(id,value)=>{const p=cartProducts.get(id);if(!p||state.busy)return;const quantity=Number(value);if(!Number.isInteger(quantity)||quantity<1)return;cart=cart.map(r=>r.id===id?{...r,quantity:Math.min(quantity,p.stock)}:r).filter(r=>r.quantity>0);if(!cart.some(r=>r.id===id))cartProducts.delete(id);state.receipt=null;saveCart();};
  state.remove=id=>{if(state.busy)return;cart=cart.filter(r=>r.id!==id);cartProducts.delete(id);saveCart();};
  async function navigate(){
    routeController?.abort();pageController?.abort();const controller=new AbortController();routeController=controller;
    const hash=location.hash.slice(1);state.active=hash.startsWith('product/')?'detail':['catalog','cart','orders','dashboard'].includes(hash)?hash:'catalog';
    state.error='';state.loading=true;
    if(state.active==='catalog'){
      // Public critical reads are independent. Do not wait for metadata to
      // initiate the first page; only render summaries, not 1,200 descriptions.
      await Promise.all([refreshPage(),refreshMeta(controller)]);return;
    }
    try{
      if(state.active==='detail'){
        state.selected=null;const id=Number(hash.split('/')[1]);const result=await loadDetail({id},{signal:controller.signal});if(active(controller))state.selected=result.product;
      }else if(state.active==='cart')await refreshCart(controller);
      else if(state.active==='orders'){const result=await loadOrders({}, {signal:controller.signal});if(active(controller))state.orders=result.orders;}
      else if(state.active==='dashboard'){const result=await loadMetrics({}, {signal:controller.signal});if(active(controller)){state.total=result.count;state.units=result.units;state.average=result.average;}}
    }catch(e){error(controller,e);}finally{if(active(controller))state.loading=false;}
  }
  state.checkout=async()=>{
    if(!cart.length||state.busy||state.loading)return;state.error='';state.busy=true;
    // Never cancel a confirmed write merely because the hash route changes.
    try{const result=await createOrder(cart,{signal:ctx.signal});if(ctx.signal.aborted)return;state.receipt=result.order.id;cart=[];cartProducts.clear();saveCart();if(state.active==='catalog')void refreshPage();else if(state.active==='dashboard'||state.active==='orders')void navigate();}
    catch(e){if(!ctx.signal.aborted)state.error=e.message;}
    finally{if(!ctx.signal.aborted)state.busy=false;}
  };
  state.load=navigate;updateCart();window.addEventListener('hashchange',navigate);
  ctx.onCleanup(()=>{window.removeEventListener('hashchange',navigate);routeController?.abort();pageController?.abort();});
}
export function mounted({state}){void state.load();}
