// Steps, scoring and resume wording. No personal data belongs in this file: the site is public.
(function (root) {
  'use strict';

  const STEPS = [
    { id: 'basics', title: 'Set your availability', time: '5 min', adds: 'Availability, languages and home office',
      help: 'Nearly every VA posting asks for these.',
      fields: [
        { id: 'hours', label: 'Hours per week', type: 'number', min: 1, max: 60, required: true },
        { id: 'zone', label: 'Time zone', type: 'select', options: ['Central Time', 'Eastern Time', 'Mountain Time', 'Pacific Time'], required: true },
        { id: 'languages', label: 'Languages you can work in', type: 'text', placeholder: 'English, ...' },
        { id: 'office', label: 'Home setup', type: 'checks', options: ['Quiet dedicated workspace', 'Reliable high-speed internet', 'Headset and webcam'] }
      ] },
    { id: 'tools', title: 'Tick the tools and tasks you know', time: '5 min', adds: 'Tools and admin experience',
      help: 'Only tick what you have really used and could show in an interview.',
      fields: [
        { id: 'tools', label: 'Tools', type: 'checks', options: ['Gmail', 'Google Calendar', 'Google Docs', 'Google Sheets', 'Outlook', 'Microsoft Word', 'PowerPoint', 'Microsoft Teams', 'Zoom', 'Slack', 'Trello', 'Asana', 'Canva', 'Zendesk'] },
        { id: 'admin', label: 'Tasks you have done at work', type: 'checks', options: ['Calendar management', 'Inbox management', 'Meeting scheduling', 'Meeting notes', 'Travel booking', 'Data entry', 'Expense tracking'] }
      ], needsOne: ['tools', 'admin'] },
    { id: 'typing', title: 'Take the typing test', time: '1 min a try', adds: 'Typing speed, once you reach 40 wpm at 92% accuracy',
      help: 'Press Start, then type the passage below. Press Finish when you are done, or let the 60 seconds run out. Your best passing score is kept.', widget: 'typing' },
    { id: 'linkedin', title: 'Update your LinkedIn headline', time: '10 min', adds: 'Nothing, but recruiters will check it',
      help: 'Suggested headline: Virtual Assistant | Operations, Reporting and Data Support',
      fields: [{ id: 'ok', label: 'Confirm', type: 'checks', options: ['My LinkedIn headline matches my resume'], required: true }] },
    { id: 'inbox', title: 'Practice: sort an inbox', time: '10 min', adds: 'Inbox triage practice',
      help: 'You support a busy executive. It is Tuesday, 9 AM. Get 7 of 8 right to pass.', widget: 'quiz', pass: 7,
      choices: ['Handle today', 'This week', 'Archive', 'Report as suspicious'],
      questions: [
        { q: 'Client: "Our 11 AM call today has no meeting link. Can you send it?"', a: 0 },
        { q: 'Newsletter: "10 productivity trends to watch"', a: 2 },
        { q: '"CEO" from an unknown address: "Buy 5 gift cards now and send me the codes."', a: 3 },
        { q: 'Colleague: "Please review the attached agenda before Friday\'s meeting."', a: 1 },
        { q: 'Airline: "Your boss\'s flight tonight is canceled. Choose a new flight."', a: 0 },
        { q: 'Vendor: "Receipt for your payment. No action needed."', a: 2 },
        { q: '"IT Support" from a strange domain: "Confirm your password or lose access."', a: 3 },
        { q: 'HR: "Please confirm your team\'s vacation dates by Thursday."', a: 1 }
      ] },
    { id: 'zones', title: 'Practice: schedule across time zones', time: '10 min', adds: 'Time-zone scheduling practice',
      help: 'Get all 4 right to pass. Assume it is January, so no daylight saving time.', widget: 'quiz', pass: 4,
      questions: [
        { q: 'A meeting is at 3 PM Eastern. What time is it in Kansas City?', choices: ['1 PM', '2 PM', '4 PM', '3 PM'], a: 1 },
        { q: 'A client in London wants 4 PM their time. What time is that in Kansas City?', choices: ['9 AM', '11 AM', '10 AM', '10 PM'], a: 2 },
        { q: 'It is 9 AM Monday in Singapore. When is that in Kansas City?', choices: ['7 PM Sunday', '7 PM Monday', '9 PM Sunday', '11 PM Sunday'], a: 0 },
        { q: 'Book 45 minutes. New York is free 1 to 4 PM Eastern, Chicago 11 AM to 1:30 PM Central, Los Angeles 10 AM to 12 PM Pacific. Which start works?', choices: ['11:00 AM Central', '12:30 PM Central', '1:00 PM Central', '2:00 PM Central'], a: 1 }
      ] },
    { id: 'chat', title: 'Practice: answer an upset customer', time: '15 min', adds: 'Customer chat practice',
      help: 'Customer: "My order is a week late and nobody is helping me!!" Write your reply, then check it.',
      fields: [
        { id: 'reply', label: 'Your reply', type: 'textarea', minLength: 80, required: true },
        { id: 'check', label: 'My reply', type: 'checks', options: ['Apologizes', 'Asks for the order number', 'Says what happens next', 'Has no spelling mistakes'], all: true }
      ] },
    { id: 'sample', title: 'Build one work sample', time: '1 to 2 hours', adds: 'A project you can show employers',
      help: 'Make a travel plan, expense tracker or weekly calendar in Google Sheets with invented data. Share it as view-only.',
      fields: [
        { id: 'name', label: 'What is it?', type: 'text', placeholder: 'Expense tracker with monthly summary', required: true },
        { id: 'tool', label: 'Built with', type: 'select', options: ['Google Sheets', 'Excel', 'Google Docs', 'Trello', 'Canva'], required: true },
        { id: 'url', label: 'Link (optional)', type: 'url' }
      ] },
    { id: 'course', title: 'Finish one free course', time: 'a few hours', adds: 'A certification',
      help: 'Pick a course that gives a certificate, such as customer service or email skills.',
      links: [['HubSpot Academy', 'https://academy.hubspot.com/'], ['Microsoft Learn', 'https://learn.microsoft.com/en-us/training/']],
      fields: [
        { id: 'name', label: 'Course or certificate name', type: 'text', required: true },
        { id: 'by', label: 'Provider', type: 'text', required: true },
        { id: 'year', label: 'Year completed', type: 'number', min: 2020, max: 2040, required: true }
      ] },
    { id: 'cloud', title: 'Put a one-page website online', time: 'a weekend', adds: 'A technical project',
      help: 'A simple page about your services, hosted on Azure or AWS. Set a budget alert first.',
      fields: [
        { id: 'host', label: 'Hosted on', type: 'select', options: ['Azure Static Web Apps', 'AWS S3 and CloudFront', 'GitHub Pages'], required: true },
        { id: 'url', label: 'Website link', type: 'url', required: true }
      ] },
    { id: 'client', title: 'Complete your first paid job', time: 'when it comes', adds: 'Real VA experience',
      help: 'Describe the client by type. Only name them if they agreed.',
      fields: [
        { id: 'who', label: 'Type of client', type: 'text', placeholder: 'Small law firm', required: true },
        { id: 'what', label: 'What you did', type: 'text', placeholder: 'Organized inbox and weekly schedule', required: true },
        { id: 'year', label: 'Year', type: 'number', min: 2026, max: 2040, required: true }
      ] }
  ];

  const clean = v => String(v == null ? '' : v).replace(/[<>`\[\]*_|\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const safeUrl = v => /^https:\/\/[^\s<>()"'`\[\]\\]+$/.test(String(v || '')) ? String(v) : '';
  const list = v => (Array.isArray(v) ? v : []).map(clean).filter(Boolean);
  const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const typingPass = r => !!r && r.wpm >= 40 && r.accuracy >= 92;

  // Counts mistakes by lining the text up with the passage, so one missed letter costs one mistake.
  function typingScore(target, typed, seconds) {
    typed = typed.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
    if (!typed) return { wpm: 0, accuracy: 0 };
    let row = Array.from({ length: target.length + 1 }, (_, j) => j);
    for (let i = 1; i <= typed.length; i++) {
      const cur = [i];
      for (let j = 1; j <= target.length; j++) {
        cur[j] = Math.min(row[j] + 1, cur[j - 1] + 1, row[j - 1] + (typed[i - 1] === target[j - 1] ? 0 : 1));
      }
      row = cur;
    }
    const correct = Math.max(0, typed.length - Math.min(...row));
    // Stopping early counts as at least 30 seconds, unless the passage is finished.
    const secs = typed.length >= target.length * 0.97 ? Math.max(seconds, 1) : Math.max(seconds, 30);
    return { wpm: Math.round(correct / 5 / (secs / 60)), accuracy: Math.floor(100 * correct / typed.length) };
  }

  // Returns a message if the step isn't ready, or '' if it can be marked done.
  function problem(step, data) {
    data = data || {};
    if (step.widget === 'typing') return typingPass(data) ? '' : 'Reach 40 wpm at 92% accuracy first.';
    if (step.widget === 'quiz') return data.score >= step.pass ? '' : 'Pass the exercise first.';
    for (const f of step.fields) {
      const v = data[f.id];
      if (f.type === 'checks') {
        const n = list(v).length;
        if (f.required && !n) return 'Tick the box under "' + f.label + '".';
        if (f.all && n < f.options.length) return 'Tick every box under "' + f.label + '".';
        continue;
      }
      if (!String(v == null ? '' : v).trim()) { if (f.required) return 'Fill in "' + f.label + '".'; continue; }
      if (f.type === 'number' && !(Number.isInteger(Number(v)) && v >= f.min && v <= f.max)) return '"' + f.label + '" must be a whole number from ' + f.min + ' to ' + f.max + '.';
      if (f.type === 'url' && !safeUrl(v)) return '"' + f.label + '" must be a full https:// link.';
      if (f.minLength && v.trim().length < f.minLength) return 'Write at least ' + f.minLength + ' characters.';
    }
    if (step.needsOne && !step.needsOne.some(id => list(data[id]).length)) return 'Tick at least one box.';
    return '';
  }

  function resumeLines(tasks) {
    const d = id => tasks[id] && tasks[id].done ? tasks[id].data || {} : null;
    const skills = [], projects = [], certs = [];
    let t = d('basics');
    if (t) {
      skills.push('**Availability:** ' + Number(t.hours) + ' hours a week, ' + clean(t.zone));
      if (clean(t.languages)) skills.push('**Languages:** ' + clean(t.languages));
      if (list(t.office).length) skills.push('**Home office:** ' + list(t.office).map(s => s.toLowerCase()).join(', '));
    }
    if ((t = d('tools'))) {
      if (list(t.admin).length) skills.push('**Admin experience:** ' + list(t.admin).map(s => s.toLowerCase()).join(', '));
      if (list(t.tools).length) skills.push('**VA tools:** ' + list(t.tools).join(', '));
    }
    if ((t = d('typing')) && typingPass(t)) skills.push('**Typing speed:** ' + t.wpm + ' wpm at ' + t.accuracy + '% accuracy');
    if ((t = d('client'))) projects.push('Virtual assistant for ' + clean(t.who) + ' (' + Number(t.year) + '): ' + clean(t.what));
    if ((t = d('sample'))) projects.push('Work sample: ' + clean(t.name) + ', built with ' + clean(t.tool) + (safeUrl(t.url) ? ' (' + safeUrl(t.url) + ')' : ''));
    if ((t = d('cloud'))) projects.push('Published a website with ' + clean(t.host) + ' (' + safeUrl(t.url) + ')');
    const done = [['inbox', 'inbox triage'], ['zones', 'time-zone scheduling'], ['chat', 'customer chat']].filter(x => d(x[0])).map(x => x[1]);
    if (done.length) projects.push('Completed practice exercises in ' + join(done));
    if ((t = d('course'))) certs.push(clean(t.name) + ', ' + clean(t.by) + ', ' + Number(t.year));
    return { skills, projects, certs };
  }

  // Newest change to each step wins.
  function merge(a, b) {
    const out = Object.assign({}, a);
    for (const id in b) if (!out[id] || String(b[id].updatedAt) > String(out[id].updatedAt)) out[id] = b[id];
    return out;
  }

  root.VA = { STEPS, problem, resumeLines, merge, typingScore, typingPass };
})(typeof module === 'object' ? module.exports : window);
