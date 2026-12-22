import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarEvents,onDate,upcomingEvents,special} from '../src/calendar-events.mjs';
import {dayKey} from '../src/model.mjs';
import {release,buildLabel} from '../src/release.mjs';
test('one all-day special survives city reload without repeating in 2026 or 2028',()=>{
 const original={title:'Local observance',date:'2026-02-19',category:'Festival'};
 const events=calendarEvents([original,original,{...special,date:'2027-02-20'}]);
 assert.equal(events.length,2);
 assert.equal(events[0].title,original.title);
 assert.equal(special.allDay,true);
 for(const year of [2026,2027,2028])for(const d of [18,19,20,21,22])
  assert.equal(onDate(special,year+'-02-'+d),year===2027&&d>=19&&d<=21);
 assert.equal(upcomingEvents(events,'2026-12-23').length,1);
 const at=Date.parse('2027-02-21T18:15:00Z');
 assert.equal(upcomingEvents(events,dayKey(at,'Asia/Dhaka')).length,0);
 assert.equal(upcomingEvents(events,dayKey(at,'Asia/Kolkata')).length,1);
});
test('running version is a semantic build label',()=>{
 assert.match(release.version,/^\d+\.\d+\.\d+$/);
 assert.equal(buildLabel,'SADHANA v'+release.version);
});
