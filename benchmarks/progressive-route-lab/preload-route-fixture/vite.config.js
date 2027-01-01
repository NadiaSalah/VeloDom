import {defineConfig} from 'vite';
import {velodom} from 'velodom/vite-plugin';
export default defineConfig({
 base: process.env.PRELOAD_BASE || '/',
 plugins: [velodom({
   routePreload: process.env.PRELOAD === '0' ? false : {routes:{
      '/catalog':{page:'catalog',layout:'default'},
      '/admin':{page:'admin',layout:'default'},
      '/notes':{page:'notes',layout:false}
   }}
 })]
});
