import {defineConfig} from 'vite';
import {velodom} from 'velodom/vite-plugin';
const kind=process.env.GROUP_MODE||'standard';
const names={};
function group(id){
 const m=id.replaceAll('\\','/').match(/\/src\/pages\/(.+)\/(index\.html\?raw|[^/]+\.css\?inline|script\.[jt]s|data\.[jt]s|config\.[jt]s)$/);
 if(!m)return null;
 if(kind==='aggressive'||['scripts','naive'].includes(kind)&&!m[2].includes('config')&&!m[2].includes('data')||kind==='safe'&&(m[2].endsWith('?raw')||m[2].endsWith('?inline')))return `page-${m[1].replaceAll('/','-')}`;
 return null;
}
const output=kind==='single'?{codeSplitting:false}:['safe','aggressive','scripts','naive'].includes(kind)?{strictExecutionOrder:kind!=='naive',codeSplitting:{groups:[{name:group,includeDependenciesRecursively:false}]}}:undefined;
export default defineConfig({base:'/shop/',plugins:[velodom({seo:false,experimentalRouteStyleGrouping:kind==='style-group'})],build:{outDir:`dist-${kind}${process.env.CSS_PROBE ? "-css" : ""}`,assetsInlineLimit:0,manifest:true,rolldownOptions:{output}}});
