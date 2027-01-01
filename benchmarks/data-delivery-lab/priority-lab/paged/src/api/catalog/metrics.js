import {api} from '../client.js';
export default function metrics(_params,{signal}={}){return api.request('catalog/metrics',{signal});}
