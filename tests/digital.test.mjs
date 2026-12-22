import test from 'node:test';
import assert from 'node:assert/strict';
import {aggregate,platform} from '../src/digital-model.mjs';
test('web platforms never imply native usage access',()=>{
 assert.equal(platform({}), 'Unsupported platform');
 assert.equal(platform({navigator:{}}),'Web browser');
 assert.equal(platform({navigator:{standalone:true}}),'Installed web app');
 assert.equal(platform({navigator:{},SadhanaNative:{version:1,platform:'android',usageAccess:true}}),'Android companion');
});
test('missing and partial usage do not dilute averages or goal consistency',()=>{
 const rows=[{metrics:{complete:true,screen:0},apps:[]},{metrics:{complete:false,screen:56},apps:[]},{metrics:{complete:true},apps:[]}];
 const a=aggregate(rows,{limit:20});
 assert.deepEqual([a.screen,a.average,a.days,a.met,a.unlocks],[56,0,1,1,null]);
 assert.equal(aggregate([]).screen,null);
});