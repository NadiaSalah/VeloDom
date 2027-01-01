export default {path:'/',beforeEnter({to}){(globalThis.__events??=[]).push('home-guard');return to.query.blocked!=='yes';}};
