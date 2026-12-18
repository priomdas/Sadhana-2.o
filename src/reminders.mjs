import { clock, list } from './model.mjs';

const examCategories = new Set(['Japa', 'Class', 'Exam', 'Study', 'Assignment', 'Sleep', 'Wake-up']);
const moduleCategories={Class:'study',Exam:'study',Study:'study',Assignment:'study',Achievement:'achievements',Journal:'journal',Community:'community',Planner:'planner',Wellbeing:'wellbeing'};

export function reminderState(reminder, date, time, now) {
  const daily = reminder.repeat === 'Daily';
  const due = daily ? reminder.date <= date && reminder.time <= time :
    reminder.date < date || reminder.date === date && reminder.time <= time;
  const occurrence = daily ? date : reminder.date;
  const snooze = daily && reminder.snoozeOn !== occurrence ? 0 : reminder.snooze || 0;
  const read = daily ? reminder.readOn === occurrence : Boolean(reminder.read);
  const sent = daily && reminder.sentOn !== occurrence ? 0 : reminder.sent || 0;
  return { due: Boolean(due), occurrence, read, snoozed: snooze > now, canNotify: !sent || sent < snooze };
}

export function visibleReminders(docs, date, now, prefs) {
  const time = clock(now, prefs.zone);
  return list(docs, 'reminder').filter(reminder => prefs.enabledModules?.[moduleCategories[reminder.category]]!==false)
    .filter(reminder => prefs.mode !== 'Exam Emergency' || examCategories.has(reminder.category))
    .map(reminder => ({ reminder, ...reminderState(reminder, date, time, now) }))
    .filter(item => item.due && !item.snoozed);
}

export function quietHours(time, from, to) {
  return from > to ? time >= from || time < to : time >= from && time < to;
}

export function reminderRead(reminder, occurrence, read) {
  return reminder.repeat === 'Daily' ? { ...reminder, readOn: read ? occurrence : null } : { ...reminder, read };
}
