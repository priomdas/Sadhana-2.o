import test from 'node:test';
import assert from 'node:assert/strict';
import {studyStats,finishSession} from '../src/academic-model.mjs';
import {exportWorkspace,summary} from '../src/model.mjs';

test('only positive study days enter the average and current goal comparison',()=>{
 assert.deepEqual(studyStats([0,undefined,30,60].map(study=>({study})),45),{total:90,days:2,average:45,met:1,goal:45});
 assert.equal(studyStats([],null).average,null);
});
test('finishing while paused uses elapsed time and preserves session visibility',()=>{
 const paused={kind:'study',started:0,elapsed:120000,trackingOnly:true};
 assert.equal(finishSession(paused,{},900000).minutes,2);
 assert.equal(finishSession(paused).trackingOnly,true);
 assert.equal(finishSession({...paused,started:5000,length:3},{},900000).minutes,3);
});
test('hidden sessions are omitted from calendar and export without erasing source data',()=>{
 const date='2026-12-22';
 const entry={kind:'study',date,minutes:20,trackingOnly:true};
 const docs={'session:a':entry,'timer:active':entry};
 const prefs={profile:'Student Devotee',enabledModules:{study:false}};
 assert.deepEqual(exportWorkspace(docs,prefs),{});
 assert.equal(summary(docs,date,prefs).recorded,false);
 docs['session:b']={kind:'study',date,minutes:10};
 prefs.enabledModules.study=true;
 assert.deepEqual(Object.keys(exportWorkspace(docs,prefs)),['session:b']);
 assert.equal(summary(docs,date,prefs).study,10);
 prefs.academicTracking=true;
 assert.equal(summary(docs,date,prefs).study,30);
 prefs.profile='Homemaker';
 assert.equal(summary(docs,date,prefs).study,10);
});
