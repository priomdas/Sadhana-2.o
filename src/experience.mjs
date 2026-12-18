const academicKeys=/^(subjects|timetable|attendance|assignments|exams|study-log|study|study-notes|notes|grades|gpa|skills):/;

export const optionalModules=[
 ['study','Study Management','Open subjects, assignments, exams, and study tools.'],
 ['planner','Routine Planner','Plan devotional routines and time blocks.'],
 ['journal','Journal','Keep a private reflection journal.'],
 ['wellbeing','Wellbeing','Track water, movement, and private check-ins.'],
 ['achievements','Achievements','Review personal practice milestones.'],
 ['community','Community','Discover and join devotional groups.'],
];

export function experienceFor(docs) {
 const prefs=docs['prefs:main']||{};
 const explicit=['simple','advanced'].includes(prefs.interfaceMode);
 const existing=!explicit&&Object.keys(docs).length>0;
 const study=existing&&(prefs.profile==='Student Devotee'||Object.entries(docs).some(([key,value])=>academicKeys.test(key)||key.startsWith('session:')&&value.kind==='study'));
 const modules=Object.fromEntries(optionalModules.map(([key])=>[key,
  typeof prefs.modules?.[key]==='boolean'?prefs.modules[key]:key==='study'?study:existing,
 ]));
 return {mode:explicit?prefs.interfaceMode:existing?'advanced':'simple',modules,existing};
}

export const moduleForRoute=Object.fromEntries(optionalModules.map(([key,label])=>[key,label]));
