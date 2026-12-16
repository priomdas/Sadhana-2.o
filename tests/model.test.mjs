import assert from 'node:assert/strict';
import test from 'node:test';
import { attendanceStats, availableWindows, clock, dayKey, defaultPrefs, interval, shift, summary, totalDates, weightedGpa } from '../src/model.mjs';

test('time zone, midnight, leap day and range boundaries', () => {
 const iso='2024-02-29T19:00:00Z';
 assert.equal(dayKey(iso,'Asia/Dhaka'),'2024-03-01');
 assert.equal(clock(iso,'Asia/Dhaka'),'01:00');
 assert.equal(shift('2024-03-01',-1),'2024-02-29');
 assert.equal(totalDates('2024-01-01','2024-12-31').length,366);
 assert.equal(totalDates('2024-07-01','2024-06-30').length,0);
});
test('daily charts combine saved sessions without replacing history or counting scheduled seva',()=>{
 const date='2026-12-16';
 const docs={
  ['day:'+date]:{target:8,reading:12,seva:10,arati:'Attended at home'},
  'round:test':{date,count:9,at:1},
  'session:reading':{date,kind:'reading',minutes:18},
  'session:study':{date,kind:'study',minutes:35},
  'seva:future':{date,minutes:120,scheduled:true},
 };
 const data=summary(docs,date,{...defaultPrefs,goal:24});
 assert.equal(data.count,9);assert.equal(data.target,8);assert.equal(data.completed,true);
 assert.equal(data.reading,30);assert.equal(data.study,35);assert.equal(data.seva,10);
 assert.equal(summary({},date,defaultPrefs).recorded,false);
});
test('timer uses elapsed time and the start timestamp',()=>{
 assert.equal(interval({elapsed:1000,started:10000},12500),3500);
 assert.equal(interval({elapsed:2300,started:0},40000),2300);
});
test('available windows consolidate overlapping events',()=>{
 const events=[{time:'07:15',duration:60},{time:'08:00',duration:60},{time:'10:00',duration:30}];
 assert.deepEqual(availableWindows(events,420,720,30),[{start:540,end:600},{start:630,end:720}]);
});
test('credits weight GPA, canceled and excused classes do not affect attendance',()=>{
 assert.equal(weightedGpa([{points:4,credits:3},{points:2,credits:1}]),3.5);
 assert.equal(weightedGpa([]),null);
 assert.deepEqual(attendanceStats(['Present','Absent','Excused','Cancelled'].map(status=>({status})),75),{present:1,total:2,percent:50,recovery:2});
});
import { timetableSuggestions } from '../src/timetable-model.mjs';
test('timetable suggestions recognize English headings and time ranges',()=>{
 assert.deepEqual(timetableSuggestions('Monday\n09:00–10:00 Mathematics\nTue 2:00 pm - 3:30 pm History'),[
  {title:'Mathematics',weekday:'1',time:'09:00',duration:60},
  {title:'History',weekday:'2',time:'14:00',duration:90},
 ]);
 assert.deepEqual(timetableSuggestions('Unknown class 09:00–10:00\nTuesday 12:00–10:00 incorrect'),[]);
});

