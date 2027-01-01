import {defineConfig} from 'vite';
import {velodom} from 'velodom/vite-plugin';
export default defineConfig({base:'/shop/',plugins:[velodom()],build:{manifest:true,outDir:process.env.FIXTURE_OUT||'dist-standard'}});
