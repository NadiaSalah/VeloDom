import {mountVeloDom} from 'velodom/vite';
import {createProgressiveFormsPlugin,createDirectionPlugin,createValidationPlugin,createDevtoolsPlugin} from 'velodom';
window.qa??=[];
const custom=name=>({setup(){window.qa.push('setup:'+name);const f=()=>window.qa.push('event:'+name);window.addEventListener('qa-event',f);return()=>{window.removeEventListener('qa-event',f);window.qa.push('cleanup:'+name);};}});
window.app=await mountVeloDom({plugins:[custom('a'),createValidationPlugin(),createProgressiveFormsPlugin(),createDevtoolsPlugin({globalName:"__qaDevtools"}),createDirectionPlugin({defaultLocale:'en',locales:{en:{lang:'en',direction:'ltr'},ar:{lang:'ar',direction:'rtl'}}}),custom('b')]});
window.qa.push('app:ready');
window.qaLifecycleProbes=async()=> (await import('./lifecycle-probes.js')).lifecycleProbes();
