import {api} from '../client.js';
export default function cart({ids},{signal}={}){return api.request('products/by-ids?'+new URLSearchParams({ids:ids.join(',')}),{signal});}
