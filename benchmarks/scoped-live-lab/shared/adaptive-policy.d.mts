export type AdaptiveHints={saveData?:boolean;effectiveType?:string;deviceMemory?:number;rtt?:number;downlink?:number};
export type AdaptiveDecision={tier:'fast'|'balanced'|'constrained';delayMs:number;urgent:boolean;reason:'neutral-or-hysteresis'|'measured-low-cost'|'measured-pressure'};
export declare function createAdaptivePolicy(options?:{getHints?:()=>AdaptiveHints;baseBatchMs?:number}):{observe(sample:{readMs:number;commitMs?:number;changes?:number}):void;decision(context?:{urgent?:boolean;changes?:number}):AdaptiveDecision};
