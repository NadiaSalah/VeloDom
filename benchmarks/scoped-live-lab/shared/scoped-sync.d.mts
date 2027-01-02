import type {AdaptiveHints,AdaptiveDecision} from './adaptive-policy.mjs';
export type LiveScope='catalog'|'catalog-home'|'catalog-office'|'detail-1';
export type LiveRow={id:number;name:string;category:string;price:number;stock:number;rating:number;description?:string};
export type LiveChange=
 | {type:'snapshot';revision:number;items:LiveRow[];total:number}
 | {type:'delta';baseRevision:number;revision:number;upserts:LiveRow[];removals:number[];total:number;order:number[]};
export type LiveStatus={state:'connecting'|'fresh'|'stale'|'error'|'stopped';revision:number;clear?:boolean;clearDrafts?:boolean};
export type SyncOptions={scope:LiveScope;mode?:'snapshot'|'delta'|'adaptive';signal?:AbortSignal;isCurrent?:()=>boolean;
 onCommit:(change:LiveChange)=>void|false;onStatus?:(status:LiveStatus)=>void;fetchImpl?:typeof fetch;
 adaptiveGetHints?:()=>AdaptiveHints;onDecision?:(decision:AdaptiveDecision)=>void;clearOnPause?:boolean;clearOnFailure?:boolean;batchMs?:number;retryMs?:number;requestTimeoutMs?:number;idleMs?:number};
export type ScopedSync={start():void;resume():void;pause():void;stop():void;refresh():void};
export declare function createScopedSync(options:SyncOptions):ScopedSync;
export declare function readInvalidationStream(body:ReadableStream<Uint8Array>,scope:LiveScope,signal:AbortSignal,onEvent:(event:{kind:'invalidate'|'reset';revision:number})=>void,idleMs?:number):Promise<void>;
