import {log} from '../../shared/log.js';log('js-config');export default {prepareData:'parallel-public',path:'/js',beforeEnter({to}){return to.query.blocked!=='yes';}};
