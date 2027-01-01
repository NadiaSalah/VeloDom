import {defineConfig} from 'vite';
import {velodom} from 'velodom/vite-plugin';
export default defineConfig({plugins:[velodom()],build:{outDir:'dist-profile-single',rolldownOptions:{output:{codeSplitting:false}}}});
