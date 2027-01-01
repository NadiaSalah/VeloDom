import {api} from '../client.js';
export default function create(items,{signal}={}) {return api.request('orders',{method:'POST',body:{items},signal});}
