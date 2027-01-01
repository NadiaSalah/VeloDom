import {api} from '../client.js';
export default function meta(_params,{signal}={}){return api.request('catalog/meta',{signal});}
