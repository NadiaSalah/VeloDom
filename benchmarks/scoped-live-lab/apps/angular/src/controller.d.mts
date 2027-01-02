export interface Row{id:number;name:string;category:string;price:number;stock:number;rating:number;description?:string}
export interface View{rows:Row[];total:number;revision:number;status:string;scope:string;draft:string;rowDrafts:Record<string,string>;away:boolean}
export interface Controller{getSnapshot():View;subscribe(fn:(view:View)=>void):()=>void;attach():()=>void;setDraft(value:string):void;setRowDraft(id:number,value:string):void;navigate(event:Event,href:string):void;block(event:Event):void}
export function createController():Controller;
