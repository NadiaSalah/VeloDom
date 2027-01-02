import {defineConfig} from 'vite';import {velodom} from 'velodom/vite-plugin';
export default defineConfig({plugins:[velodom(process.env.QA_PRELOAD==='1'?{routePreload:{routes:{'/':{page:'home',layout:false},'/private':{page:'private',layout:false}}}}:{})]});
