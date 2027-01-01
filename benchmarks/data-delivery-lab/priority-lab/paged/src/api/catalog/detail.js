import {api} from '../client.js';
export default function detail({id},{signal}={}){if(!Number.isSafeInteger(id)||id<1)throw new Error('Invalid product ID');return api.request(`products/${id}`,{signal});}
