import test from 'node:test'
import assert from 'node:assert/strict'
import {makePlan,times,words} from '../src/gentle.mjs'
import {messageFor,sendOne} from '../src/push-send.mjs'
const d='2027-02-18',now=Date.parse(d+'T00:00Z')
const p={language:'en',zone:'Asia/Dhaka',goal:9,reading:15,hearingGoal:10,deadline:'07:30'}
function plan(docs={},prefs={},s={}){
 return makePlan(docs,{...p,...prefs},d,now,{on:true,enabled:Object.keys(times),...s},true).events.filter(x=>x.date===d)
}
const find=(events,key)=>events.find(e=>e.key===key+'@'+d)
test('missing, explicit zero, disabled, partial and complete Japa',()=>{
 assert.equal(find(plan(),'japa').text,words('en').japaMissing)
 const partial=n=>({'round:1':{date:d,count:n}})
 assert.match(find(plan(partial(0)),'japa').text,/9 rounds/)
 assert.equal(find(plan(partial(5)),'japa').time,'07:00')
 assert.match(find(plan(partial(5)),'japa').text,/4 rounds/)
 assert.doesNotMatch(find(plan(partial(5)),'japa').neutral,/4/)
 assert(!find(plan(partial(9)),'japa'))
 assert(!find(plan(partial(1),{hidden:['japa']}),'japa'))
 assert(find(plan(partial(10),{},{completion:true}),'done'))
 assert.equal(plan({},{},{on:false}).length,0)
})
test('recorded missed attendance and zero minutes are entries, yesterday opens yesterday',()=>{
 const docs={['day:'+d]:{reading:0,hearing:0,arati:'Missed'},'round:r':{date:d,count:0}}
 assert(!find(plan(docs),'missing'))
 assert.equal(find(plan(docs),'yesterday').target,'2027-02-17')
 assert(!find(plan({}, {hidden:['arati','reading','hearing','japa']}),'missing'))
})
test('study eligibility, goal, no duplicated sessions',()=>{
 const docs={'session:a':{date:d,kind:'study',minutes:15,trackingOnly:true},'assignments:one':{date:d}}
 const prefs={profile:'Student Devotee',academicGoal:60,academicTracking:true,enabledModules:{study:false}}
 assert.match(find(plan(docs,prefs),'academic').text,/45 min/)
 assert(!find(plan(docs,prefs),'tasks'))
 assert(!plan(docs,{...prefs,profile:'Working Devotee',enabledModules:{study:true}}).some(x=>x.cat==='academic'))
 assert(find(plan(docs,{...prefs,academicTracking:false,enabledModules:{study:true}}),'tasks'))
})
test('calendar uses one local window, fallback without an invented time and confirmed festival dates',()=>{
 const entry={date:d,title:'Break fast',category:'Parana',time:'06:52',end:'08:32'}
 const docs={'vaishnava:active':{city:'Dhaka',zone:'Asia/Dhaka',events:[entry,entry,{date:'2027-02-19',title:'Ekadashi',category:'Ekadashi'}]}}
 const events=plan(docs)
 assert.equal(find(events,'parana').time,'06:52')
 assert.equal(find(events,'parana').zone,'Asia/Dhaka')
 assert.equal(events.filter(e=>e.key.startsWith('parana@')).length,1)
 assert.match(find(events,'calendar').text,/Tomorrow.*Ekadashi/)
 entry.time=''
 assert.doesNotMatch(find(plan(docs),'parana').text,/\d\d:/)
 const festival=makePlan({},p,d,now,{on:true,enabled:['calendar']}).events.filter(x=>x.text.includes('Narottama'))
 assert.deepEqual(festival.map(x=>x.date),[d,'2027-02-19','2027-02-20','2027-02-21'])
})
test('FCM allowlist, TTL, retry and invalid registration',async()=>{
 const job={device:'d',event:2,category:'mentor',token:'tok',expires:Date.now()+100000,text:'sensitive',url:'bad'}
 const payload=messageFor(job,Date.now())
 assert.deepEqual(Object.keys(payload.message.data).sort(),['category','device','event','expires'])
 assert(!messageFor(job,job.expires+1))
 for(const [status,outcome] of [[200,'accepted'],[429,'retry'],[503,'retry'],[404,'invalid']]){
  const result=await sendOne(job,'p','fake',async()=>Response.json(status===404?{error:{details:[{errorCode:'UNREGISTERED'}]}}:{},{status}))
  assert.equal(result,outcome)
 }
})
