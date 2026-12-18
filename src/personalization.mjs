import { initialRoutine, list, minutesAt, timeAt } from './model.mjs';

export const profileDetails = {
  'Student Devotee': {
    description: 'Bring classes, study, rest, and daily practice into one routine.',
    practice: ['japa', 'arati', 'reading', 'journal'],
    routine: [['japa', 'morning', 15, 35], ['reading', 'evening', 75, 20], ['journal', 'evening', 25, 10]],
    shortcuts: ['study', 'planner', 'wellbeing'],
    metric: 'study',
  },
  'Temple Devotee': {
    description: 'Make space for worship, service, and devotional study.',
    practice: ['japa', 'arati', 'reading', 'seva', 'hearing'],
    routine: [['arati', 'morning', 0, 25], ['japa', 'morning', 30, 45], ['hearing', 'morning', 80, 25], ['seva', 'evening', 100, 30]],
    shortcuts: ['seva', 'planner', 'community'],
    metric: 'seva',
  },
  'Working Professional': {
    description: 'Find reliable practice windows around your working day.',
    practice: ['japa', 'reading', 'hearing', 'journal'],
    routine: [['japa', 'morning', 10, 30], ['hearing', 'evening', 100, 20], ['reading', 'evening', 55, 20]],
    shortcuts: ['planner', 'library', 'journal'],
    metric: 'reading',
  },
  'Household Devotee': {
    description: 'Build a practice around shared time, worship at home, and service.',
    practice: ['japa', 'arati', 'seva', 'kirtan'],
    routine: [['arati', 'morning', 10, 20], ['japa', 'morning', 35, 30], ['kirtan', 'evening', 70, 20], ['seva', 'evening', 40, 20]],
    shortcuts: ['planner', 'seva', 'calendar'],
    metric: 'arati',
  },
  'Beginner Devotee': {
    description: 'Begin where you are. Make a little space for devotion today.',
    practice: ['japa', 'arati', 'reading', 'seva'],
    routine: [['japa', 'morning', 15, 20], ['reading', 'evening', 50, 15], ['journal', 'evening', 25, 10]],
    shortcuts: ['japa', 'library', 'resources'],
    metric: 'count',
  },
  'Custom Profile': {
    description: 'Keep the practices you value and build a schedule of your own.',
    practice: ['japa', 'reading', 'journal'],
    routine: [['japa', 'morning', 15, 25], ['reading', 'evening', 65, 20], ['journal', 'evening', 30, 10]],
    shortcuts: ['daily', 'planner', 'analytics'],
    metric: 'count',
  },
};

export const practices = {
  japa: { label: 'Japa Chanting', category: 'Japa' },
  arati: { label: 'Mangal Arati', category: 'Arati' },
  reading: { label: 'Grantha Adhyayan', category: 'Reading' },
  seva: { label: 'Seva', category: 'Seva' },
  hearing: { label: 'Spiritual lecture hearing', category: 'Hearing' },
  kirtan: { label: 'Kirtan', category: 'Other' },
  journal: { label: 'Daily reflection', category: 'Other' },
};

export const widgetLabels = {
  activities: 'Today’s Sadhana', timeline: 'Today’s routine', weekly: 'Weekly rhythm', verse: 'Verse of the day',
};

export const activityMetrics = {
  count: 'Chanting rounds',
  study: 'Study minutes',
  seva: 'Seva minutes',
  reading: 'Reading minutes',
  arati: 'Mangal Arati attendance',
};

export function detailsFor(profile) {
  return profileDetails[profile] || profileDetails['Beginner Devotee'];
}

export function practiceGoals(prefs) {
  const selected = Array.isArray(prefs.practiceActivities) ? prefs.practiceActivities : detailsFor(prefs.profile).practice;
  return [...new Set(['japa', ...selected.filter(key => Object.hasOwn(practices, key))])];
}

function overlaps(a, b) {
  return minutesAt(a.time) < minutesAt(b.time) + Number(b.duration) &&
    minutesAt(b.time) < minutesAt(a.time) + Number(a.duration);
}

export function starterBlocks(profile, prefs, selected) {
  const wake = minutesAt(prefs.wake);
  const sleep = minutesAt(prefs.sleep);
  const end = sleep <= wake ? 1440 : sleep;
  const blocks = [];
  for (const [activity, part, offset, length] of detailsFor(profile).routine) {
    if (!selected.includes(activity)) continue;
    const start = part === 'morning' ? wake + offset : end - offset;
    const duration = activity === 'reading' ? Math.min(Math.max(1, Number(prefs.reading) || length), 60) : length;
    if (start < wake || start + duration > end) continue;
    const block = {
      id: 'routine-' + activity, title: practices[activity].label, time: timeAt(start),
      duration, activity, category: activity === 'seva' ? 'Seva' : 'Devotion', recurring: true,
    };
    if (!blocks.some(other => overlaps(block, other))) blocks.push(block);
  }
  return blocks.sort((a, b) => a.time.localeCompare(b.time));
}

export function scheduledEvents(docs, date, includeStudy=true) {
  const prefs = docs['prefs:main'];
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  const fixed = [
    ...list(docs, 'event').filter(event => event.recurring || event.date === date),
    ...(includeStudy?list(docs,'timetable'):[]).filter(event => Number(event.weekday) === weekday)
      .map(event => ({ ...event, category: 'Study', class: true })),
  ];
  const template = list(docs, 'routine-template').filter(record => record.date <= date && Array.isArray(record.blocks))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const starter = prefs?.useStarter === false ? [] :
    template ? template.blocks.filter(block => !fixed.some(event => overlaps(block, event))) : initialRoutine;
  return [...starter, ...fixed].sort((a, b) => a.time.localeCompare(b.time));
}

export function nextScheduledClass(docs,today,time) {
  const weekday = new Date(today+'T12:00:00Z').getUTCDay();
  const classes=list(docs,'timetable');
  for(let offset=0;offset<=7;offset++){
    const next=classes.filter(entry=>Number(entry.weekday)===(weekday+offset)%7&&(offset>0||entry.time>=time))
      .sort((a,b)=>a.time.localeCompare(b.time))[0];
    if(next)return {...next,daysAway:offset};
  }
}

export function starterReminderChanges(docs, blocks, selected, date) {
  const changes = {};
  for (const block of blocks) {
    if (!selected.includes(block.activity)) continue;
    const key = 'reminder:starter-' + block.activity;
    if (docs[key]) continue;
    changes[key] = {
      title: block.title, category: practices[block.activity].category,
      date, time: block.time, repeat: 'Daily', read: false,
    };
  }
  return changes;
}
