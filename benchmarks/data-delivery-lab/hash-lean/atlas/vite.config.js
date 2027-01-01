import {defineConfig} from 'vite';
import {velodom} from 'velodom/vite-plugin';
export default defineConfig({plugins:[velodom({routePreload:{routes:{'/':{page:'home'}}}})]});
