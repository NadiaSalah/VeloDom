import assert from "node:assert/strict";
import test from "node:test";
import {createState,effect} from "../../../packages/velodom/src/reactive.ts";
test("failed initial effect registration does not leak an unreachable subscriber",()=>{
  const state=createState({counter:0});
  let calls=0;
  const fault=new Error("initial effect failed");
  assert.throws(()=>effect(state,()=>{calls++;throw fault;}),error=>error===fault);
  assert.equal(calls,1);
  assert.doesNotThrow(()=>{state.counter=1;});
  assert.equal(calls,1);
});
