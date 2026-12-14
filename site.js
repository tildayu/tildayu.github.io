const $ = selector => document.querySelector(selector);
const theme = $('#theme');
function showTheme(mode) {
  document.documentElement.dataset.theme = mode;
  theme.setAttribute('aria-checked', mode === 'dark');
  theme.title = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
}
// Local HTML files can have independent storage in a browser.
if(location.protocol==='file:'){
  const mode = new URLSearchParams(location.search).get('theme');
  if(['dark','light'].includes(mode)) choice=mode;
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href*=".html"]');
    if(link && link.protocol==='file:' && choice) link.search='?theme='+choice;
  });
}
showTheme(choice || document.documentElement.dataset.theme);
theme.onclick = () => {
  choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  showTheme(choice);
  try { localStorage.setItem('xy-theme', choice); } catch {}
};
systemTheme.addEventListener('change', event => {
  if (!choice) showTheme(event.matches ? 'dark' : 'light');
});

// On narrow screens, keep the links visible unless the menu is ready.
const navigation = $('nav');
const compact = matchMedia('(max-width: 650px)');
const menu = document.createElement('button');
menu.type = 'button';
menu.className = 'menu-toggle';
menu.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg> Menu';
navigation.id = 'site-links';
menu.setAttribute('aria-controls',navigation.id);
navigation.before(menu);
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
}
setMenu(false);
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
compact.addEventListener('change',()=>setMenu(false));
document.addEventListener('click',event=>{
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin',event=>{
  if (!menu.contains(event.target) && !navigation.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {
    setMenu(false);
    menu.focus();
  }
});

// Home and Publications share a page. Highlight the section under the header.
const publications = $('#publications');
if (publications) {
  // Old clock bookmarks can also be opened while Home is already loaded.
  function followClockBookmark() {
    if (location.hash === '#activity-clock') {
      location.replace('research.html' + location.search + '#activity-clock');
    }
  }
  window.addEventListener('hashchange',followClockBookmark);
  followClockBookmark();
  const homeTab = $('nav a[href="#top"]');
  const papersTab = $('nav a[href="#publications"]');
  const header = $('header');
  function markSection() {
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    const inPapers = publications.getBoundingClientRect().top <= header.offsetHeight + 50 ||
      (atBottom && (window.scrollY > 0 || location.hash === '#publications'));
    const active = inPapers ? papersTab : homeTab;
    if (active.hasAttribute('aria-current')) return;
    (inPapers ? homeTab : papersTab).removeAttribute('aria-current');
    active.setAttribute('aria-current','location');
  }
  window.addEventListener('scroll',markSection,{passive:true});
  window.addEventListener('resize',markSection);
  window.addEventListener('pageshow',markSection);
  window.addEventListener('hashchange',markSection);
  markSection();
}

const example = $('#activity-clock');
if (example) {
  const questions = example.querySelector('.clock-questions');
  const choices = Array.from(questions.querySelectorAll('button'));
  const answers = Array.from(example.querySelectorAll('#clock-answer p'));
  const pair = example.querySelector('.clock-pair');
  const lateShift = $('#late-shift');
  const workContext = $('#work-context');
  const usualSchedule = workContext.textContent;
  const changedSchedule = 'P2’s past records still show a 5 pm running pattern, but P2 now works until 6 pm. Instead of sending the usual reminder, the app could ask whether a later run would fit. P1’s delivery round stays the same.';

  // Simulated workdays. Each entry gives the afternoon start hour and minutes of MVPA.
  // The clocks summarise the historical pattern. Model attributions are illustrative.
  const morningMinutes = [15,20,25,15,25, 20,25,15,20,20, 25,15,20,20,20, 15,25,20,15,25];
  const histories = [
    [[14,40],[14,35],[14,45],[15,40],[14,40],
     [14,40],[14,45],[14,35],[14,40],[14,40],
     [14,35],[15,35],[14,45],[14,40],[14,40],
     [14,40],[14,45],[14,35],[15,45],[14,40]],
    [[17,45],[18,35],[17,40],[17,35],[17,40],
     [17,40],[17,35],[17,45],[17,40],[18,45],
     [17,35],[17,45],[18,40],[17,40],[17,40],
     [18,40],[17,45],[17,35],[17,40],[17,40]]
  ];
  function summarise(records) {
    const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
    const counts = new Map();
    for (const [hour] of records) counts.set(hour, (counts.get(hour) || 0) + 1);
    const [hour, count] = [...counts].sort((a,b) => b[1]-a[1])[0];
    return {
      hour, count, days:records.length,
      matches:records.map(([h])=>h===hour),
      morning:mean(morningMinutes),
      afternoon:mean(records.filter(([h])=>h===hour).map(([,minutes])=>minutes)),
      average:mean(records.map(([,minutes],i)=>morningMinutes[i]+minutes))
    };
  }

  function drawClock(figure, pattern) {
    const dial = figure.querySelector('svg');
    const caption = figure.querySelector('figcaption');
    function add(tag, attrs, content) {
      const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
      for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
      if (content) el.textContent = content;
      dial.append(el);
      return el;
    }
    function point(hour, radius) {
      const angle = hour * Math.PI / 12;
      return [160 + radius * Math.sin(angle), 160 - radius * Math.cos(angle)];
    }
    function interval(hour, minutes) {
      const start = point(hour,103);
      const end = point(hour + minutes / 60,103);
      return add('path',{d:'M'+start+' A103 103 0 0 1 '+end, class:'interval'});
    }
    add('circle',{cx:160,cy:160,r:116,fill:'var(--face)',stroke:'var(--grid)','stroke-width':1});
    add('circle',{cx:160,cy:160,r:103,stroke:'var(--track)','stroke-width':12});
    for (let i=0; i<96; i++) {
      const [x1,y1]=point(i/4,i%4 ? 114 : 111);
      const [x2,y2]=point(i/4,i%4 ? 118 : 121);
      add('line',{x1,y1,x2,y2,stroke:i%4 ? 'var(--grid)' : 'var(--copy)','stroke-width':i%4 ? 1 : 2});
    }
    for (const [x,y,label] of [[160,20,'Midnight'],[308,160,'6am'],[160,300,'Noon'],[12,160,'6pm']]) {
      add('text',{x,y,class:'hour'},label);
    }
    const morning = interval(8,pattern.morning);
    const later = interval(pattern.hour,pattern.afternoon);
    const value = add('text',{x:160,y:149,class:'measure'});
    const description = add('text',{x:160,y:188,class:'meaning'});
    const history = document.createElement('div');
    history.className = 'workdays';
    history.setAttribute('aria-hidden','true');
    for (const match of pattern.matches) {
      const day = document.createElement('span');
      if (match) day.className = 'recorded';
      history.append(day);
    }
    caption.before(history);
    const time = (pattern.hour-12)+' pm';
    const frequency = pattern.count+' of '+pattern.days+' workdays';
    return (step, schedule) => {
      history.hidden = step!==0;
      morning.setAttribute('class',step===0 ? 'interval' : 'interval secondary');
      later.setAttribute('class',step!==2 ? 'interval' : schedule.flexible ? 'interval available' : 'interval scheduled');
      value.textContent = step===0 ? pattern.average+' min' : time;
      description.textContent = ['Avg. MVPA','Most influence',schedule.label][step];
      const lines = [
        ['Around '+time, frequency],
        ['Recurring '+time+' activity', frequency],
        [schedule.activity, schedule.constraint]
      ][step];
      caption.replaceChildren(lines[0],document.createElement('br'),lines[1]);
    };
  }

  const clocks = Array.from(pair.querySelectorAll('figure'),(figure,i)=>drawClock(figure,summarise(histories[i])));
  function showQuestion(step) {
    choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(step===i)));
    answers.forEach((answer,i)=>answer.hidden=step!==i);
    lateShift.parentElement.hidden=step!==2;
    if (step===2) workContext.textContent=lateShift.checked ? changedSchedule : usualSchedule;
    clocks[0](step,{label:'At work',activity:'Delivery round',constraint:'Fixed schedule',flexible:false});
    clocks[1](step,lateShift.checked
      ? {label:'At work',activity:'Shift ends at 6 pm',constraint:'Ask about a later run',flexible:false}
      : {label:'After work',activity:'Usual running time',constraint:'Flexible schedule',flexible:true});
  }
  choices.forEach((button,i)=>button.addEventListener('click',()=>showQuestion(i)));
  lateShift.addEventListener('change',()=>showQuestion(2));
  showQuestion(0);
  $('#history-key').hidden=false;
  questions.hidden=false;
  pair.hidden=false;
}

const viewer = document.querySelector('.viewer');
if (viewer) {
  const fullPhoto = viewer.querySelector('img');
  for (const button of document.querySelectorAll('.enlarge')) {
    button.addEventListener('click', () => {
      const photo = button.querySelector('img');
      fullPhoto.src = photo.getAttribute('src');
      fullPhoto.alt = photo.alt;
      const caption = viewer.querySelector('figcaption');
      if (caption) caption.textContent = button.dataset.caption;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    fullPhoto.removeAttribute('src');
    fullPhoto.alt = '';
  });
}
