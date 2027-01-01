export default {path:'/other',beforeEnter(){(globalThis.__events??=[]).push('other-guard');return true;}};
