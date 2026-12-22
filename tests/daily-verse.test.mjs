import test from 'node:test';
import assert from 'node:assert/strict';
import {dayKey,dailyVerse,scripture,shift} from '../src/model.mjs';
test('seven stable references with matching paths and translation anchors',()=>{
 const refs=['2.47','9.26','6.26','12.15','10.10','5.18','18.65'];
 assert.deepEqual(scripture.map(v=>v.ref),refs);
 const start='2026-12-29';
 const cycle=refs.map((_,i)=>dailyVerse(shift(start,i)));
 assert.equal(new Set(cycle).size,refs.length);
 assert.equal(cycle[0],dailyVerse(shift(start,7)));
 for(const v of cycle){
  assert.equal(v.url,'https://vedabase.io/en/library/bg/'+v.ref.replace('.','/')+'/');
  assert.match(v.sanskrit.hi,/^[०-९अ-ह].*॥$/su);
  assert.match(v.sanskrit.bn,/^[অ-হ].*॥$/su);
  assert.doesNotMatch(v.sanskrit.bn,/[ऀ-ॣ०-९]/u);
  assert.match(v.sanskrit.en,/^[a-zāś]/u);
  assert.equal(v.sanskrit.en.split('\n').length,4);
  assert.ok(v.translation.bn.endsWith('।'));
  assert.match(v.translationId,/^bb[0-9]+$/);
 }
 const moment=Date.parse('2026-12-22T18:15:00Z');
 assert.notEqual(dailyVerse(dayKey(moment,'Asia/Dhaka')),dailyVerse(dayKey(moment,'Asia/Kolkata')));
});
