window.qaEvaluations??=[];window.qaEvaluations.push('home');
export const state={mounts:0,q:'',result:null,resultLoading:false,resultError:'',name:'',csrf:'qa-token',created:null,createdLoading:false,createdError:'',id:'1',newname:'',revision:'1',updated:null,updatedLoading:false,updatedError:'',deleted:null,deletedLoading:false,deletedError:''};
export function init({state,data}){window.qaMounts=(window.qaMounts??0)+1;state.mounts=window.qaMounts;state.result=data;}
