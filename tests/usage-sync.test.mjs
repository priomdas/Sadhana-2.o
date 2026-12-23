import {test} from 'node:test'
import assert from 'node:assert/strict'
import {payload,upload} from '../src/usage-sync.mjs'
const row={date:'2026-12-22',revision:21,zone:'Asia/Dhaka',metrics:{screen:20,complete:false,raw:'secret'},hours:[20],apps:[{id:'app.one',name:'One',minutes:10,icon:'secret'}]}
test('usage sync strips local values and requires separate app consent',()=>{
 const a=payload(row,'d',false)
 assert.deepEqual(a.apps,[])
 assert.ok(!JSON.stringify(a).includes('secret'))
 assert.ok(!('hours' in a))
 assert.deepEqual(payload(row,'d',true).apps,[{id:'app.one',name:'One',minutes:10}])
})
test('upload retries unacknowledged days, skips duplicates and stops after revocation',async()=>{
 const state={enabled:true,syncing:true,devices:[{device:'d',connected:true}]}
 const status={tracking:true,send:true,details:false,device:'d',sent:{}}
 let tries=0
 const api=async()=>{if(++tries===1)throw Error();return {updated:false}}
 const native=async(_,op,a)=>{
  if(op==='days')return {rows:[row]}
  if(op==='ack')status.sent[a.date]=a.token
  if(op==='unlink')status.send=false
  return status
 }
 const sync=()=>upload('me',api,native,state,status)
 await assert.rejects(sync())
 await sync();await sync();assert.equal(tries,2)
 state.devices[0].connected=false
 await sync();assert.equal(status.send,false)
 await sync();assert.equal(tries,2)
})
