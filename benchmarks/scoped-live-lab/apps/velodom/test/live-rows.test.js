import test from "node:test";
import assert from "node:assert/strict";
import {applyChange,emptyLive,scopeForHash,modeForQuery} from "../src/live-rows.js";
const row=(id,price=100)=>({id,name:`Item ${id}`,category:"home",price,stock:2,rating:4});
const snapshot=(revision,items)=>({type:"snapshot",revision,items,total:items.length});
test("snapshot and delta preserve stable identity including changed record and local draft",()=>{
  const drafts=new Map([[1,"Unsent draft"]]);
  let state=applyChange(emptyLive(),snapshot(1,[row(1),row(2)]),drafts);
  const [first,second]=state.rows;
  state=applyChange(state,{type:"delta",baseRevision:1,revision:2,upserts:[row(1,200),row(3)],removals:[],total:3,order:[1,2,3]},drafts);
  assert.equal(state.rows[0],first);assert.equal(state.rows[1],second);
  assert.equal(first.price,200);assert.equal(first.draft,"Unsent draft");
  state=applyChange(state,snapshot(3,[row(1,300),row(3)]),drafts);
  assert.equal(state.rows[0],first);assert.equal(first.price,300);assert.equal(first.draft,"Unsent draft");
});
test("wrong base or invalid order fails before editing retained records",()=>{
  const drafts=new Map();let state=applyChange(emptyLive(),snapshot(4,[row(1)]),drafts);
  const change={type:"delta",baseRevision:3,revision:5,upserts:[row(1,200)],removals:[],total:1,order:[1]};
  assert.throws(()=>applyChange(state,change,drafts));assert.equal(state.rows[0].price,100);
  assert.throws(()=>applyChange(state,{...change,baseRevision:4,order:[2]},drafts));assert.equal(state.rows[0].price,100);
});
test("scope is an explicit allowlist",()=>{
  assert.equal(scopeForHash(""),"catalog-home");assert.equal(scopeForHash("#office"),"catalog-office");
  assert.equal(scopeForHash("#all"),"catalog");assert.equal(scopeForHash("#detail"),"detail-1");
  assert.equal(scopeForHash("#__proto__"),"inactive");assert.equal(scopeForHash("#inactive"),"inactive");
});

test("adaptive delivery is explicitly selected without changing existing controls",()=>{
  assert.equal(modeForQuery("adaptive"),"adaptive");
  assert.equal(modeForQuery("snapshot"),"snapshot");
  for(const invalid of [undefined,"delta","auto","Adaptive",["adaptive","snapshot"]]) assert.equal(modeForQuery(invalid),"delta");
});
