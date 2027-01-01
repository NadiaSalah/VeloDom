import {log} from '../../shared/log.js';log('js-config');export default {path:'/js',beforeEnter({to}){return to.query.blocked!=='yes';}};
