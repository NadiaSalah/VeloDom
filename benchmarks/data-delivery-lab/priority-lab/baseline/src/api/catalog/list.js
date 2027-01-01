import {api} from '../client.js';
export default function list(_params, {signal}={}) {return api.request('products',{signal});}
