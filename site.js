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
  const key = example.querySelector('.clock-key');
  const pair = example.querySelector('.clock-pair');
  const lateShift = $('#late-shift');
  const workContext = $('#work-context');
  const usualSchedule = workContext.textContent;
  const changedSchedule = 'P2’s past records still show a 5 pm running pattern, but P2 now works until 6 pm. Instead of sending the usual reminder, the app could ask whether a later run would fit. P1’s delivery round stays the same.';

  // Each row is one simulated workday. Columns contain minutes of MVPA
  // per hour from 06:00 to 21:59. The remaining hours are zero.
  const firstHour = 6;
  const histories = [
    {
      // P1. Illustrative model contribution, specified separately from activity volume.
      focusHour:14,
      days:[
        //6   7   8   9  10  11  12  13  14  15  16  17  18  19  20  21
        [ 0,  7, 11,  3,  0,  0,  7,  0, 23,  6,  0,  0,  8,  6,  3,  4],
        [ 0,  2,  0,  0,  0,  0,  8,  7, 20,  8,  0,  0,  2,  0,  0,  0],
        [ 0,  6, 11,  4,  0,  6,  2,  0, 19,  0,  0,  0,  4,  3,  0,  0],
        [ 0,  5,  9,  6,  3,  0,  2,  0,  0, 18,  0,  0,  3,  7,  0,  0],
        [ 0,  0,  8,  7,  0,  0,  0,  0, 29,  6,  0,  0,  4,  0,  4,  0],
        [ 0,  0, 10,  0,  0,  0,  3,  0, 21,  6,  0,  0, 12,  6,  0,  0],
        [ 6, 10, 12,  0,  4,  0,  3,  0, 24,  4,  0,  0,  4,  9,  0,  0],
        [ 0,  2,  8,  4,  0,  0, 10,  0, 26,  0,  0,  0,  0,  0,  0,  0],
        [ 0,  2, 10,  5,  0,  0,  4,  0, 20,  5,  0,  0,  4,  0,  0,  0],
        [ 0,  3,  8,  0,  0,  4,  5,  4, 24,  0,  1,  4,  4,  0,  0,  0],
        [ 0,  0,  6,  0,  0,  0,  7,  5, 25,  7,  0,  0,  7,  0,  0,  0],
        [ 3,  7, 12,  0,  6,  2,  7,  0,  0, 22,  5,  4,  6,  4,  0,  0],
        [ 0,  0, 13,  4,  0,  5,  3,  0, 21,  0,  4,  0,  1,  0,  0,  0],
        [ 0,  5, 16,  0,  0,  5,  6,  4, 22,  0,  0,  0,  0,  0,  0,  0],
        [ 0,  4, 15,  0,  0,  0,  7,  5, 23,  7,  8,  0,  4,  2,  0,  0],
        [ 0,  4, 13,  0,  0,  0,  7,  0, 27,  1,  5,  0,  5,  0,  0,  0],
        [ 0,  0, 21,  0,  0,  0,  6,  3, 25,  8,  0,  0,  4,  0,  6,  0],
        [ 0,  0, 12,  0,  0,  0,  5,  4, 25,  0,  0,  0,  8,  0,  4,  0],
        [ 3,  5,  0,  0,  0,  7,  8,  5,  0, 21,  0,  8,  5,  1,  0,  0],
        [ 0,  0,  5,  0,  0,  0,  0,  0, 26,  0,  4,  0,  3,  5,  0,  0]
      ]
    },
    {
      // P2. Illustrative model contribution, specified separately from activity volume.
      focusHour:17,
      days:[
        //6   7   8   9  10  11  12  13  14  15  16  17  18  19  20  21
        [ 0,  0,  8,  5,  0,  0,  5,  8,  0,  0,  0, 28,  1,  5,  7,  0],
        [ 0,  0, 10,  0,  0,  4,  6,  0,  0,  5,  0,  0, 19,  0,  2,  0],
        [ 0,  0,  9,  5,  0,  0,  7,  0,  0,  0,  0, 32,  2,  0,  0,  0],
        [ 0,  0,  6,  5,  0,  4,  9,  2,  0,  5,  0, 25,  0,  0,  5,  0],
        [ 0,  3,  6,  5,  0,  0,  7,  7,  0,  0,  5, 23,  3,  0,  5,  0],
        [ 0,  0, 15,  6,  0,  7,  6,  0,  0,  0,  5, 33,  0,  3,  2,  0],
        [ 0,  7, 11,  6,  0,  0,  5,  2,  0,  0,  0, 27,  0,  0,  3,  0],
        [ 4,  0,  0,  7,  0,  0,  9,  2,  0,  0,  0, 21,  2,  0,  0,  7],
        [ 3,  6,  0,  4,  0,  0,  3,  0,  0,  0,  6, 28,  3,  0,  2,  0],
        [ 0,  0, 13,  6,  0,  0,  5,  0,  0,  0,  0,  0, 25,  7,  6,  0],
        [ 0,  5,  9,  1,  0,  0, 14,  5,  0,  0,  0, 28,  2,  4,  7,  0],
        [ 0,  3, 10,  2,  4,  0,  8,  0,  6,  0,  0, 28,  0,  0,  3,  0],
        [ 0,  0, 14,  0,  0,  0,  8,  5,  0,  0,  0,  0, 20,  0,  0,  0],
        [ 5,  0,  8,  0,  5,  0,  8,  0,  0,  0,  0, 32,  2,  7,  0,  0],
        [ 0,  7, 15,  0,  0,  0,  7,  0,  3,  0,  0, 26,  2,  4,  8,  0],
        [ 0,  0, 11,  4,  0,  0,  0,  0,  0,  0,  5,  0, 23,  0,  0,  0],
        [ 7,  0,  8,  5,  0,  0,  5,  3,  4,  0,  4, 27,  0,  0,  5,  0],
        [ 0,  0, 11,  0,  0,  0,  0,  3,  0,  0,  0, 28,  1,  0,  4,  0],
        [ 0,  2, 11,  0,  0,  0, 10,  0,  0,  0,  0, 29,  2,  0,  4,  3],
        [ 0,  0,  5,  0,  0,  0,  8,  9,  0,  0,  0, 25,  0,  0,  6,  3]
      ]
    }
  ];
  function summarise({days,focusHour}) {
    const totals = Array(24).fill(0);
    for (const day of days) {
      day.forEach((minutes,i) => { totals[firstHour+i] += minutes; });
    }
    // Include days with zero minutes at a given hour in its mean.
    const hourly = totals.map(minutes => minutes / days.length);
    const peaks = hourly.map((_,h)=>h).sort((a,b)=>hourly[b]-hourly[a]).slice(0,2);
    const hour = peaks[0];
    const matches = days.map(day => day[hour-firstHour] > 0);
    return {
      hourly, peaks, hour, focusHour, matches, days:days.length,
      count:matches.filter(Boolean).length,
      average:totals.reduce((sum,minutes)=>sum+minutes,0)/days.length
    };
  }

  function drawClock(figure, pattern, index) {
    const dial = figure.querySelector('svg');
    const caption = figure.querySelector('figcaption');
    function add(tag, attrs, content, parent=dial) {
      const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
      for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
      if (content) el.textContent = content;
      parent.append(el);
      return el;
    }
    function point(hour, radius) {
      const angle = hour * Math.PI / 12;
      return [200 + radius * Math.sin(angle), 200 - radius * Math.cos(angle)];
    }
    function ring(radius,stroke,fill='none') {
      add('circle',{cx:200,cy:200,r:radius,stroke,fill,'stroke-width':1});
    }
    function spoke(hour,inner,outer) {
      return 'M'+point(hour,inner)+'L'+point(hour,outer);
    }
    ring(160,'var(--grid)','var(--face)');
    ring(147,'var(--track)');
    let ticks='', hours='';
    for(let h=0;h<24;h++) {
      hours+=spoke(h,149,160);
      for(let i=1;i<6;i++) ticks+=spoke(h+i/6,155,160);
    }
    add('path',{d:ticks,stroke:'var(--grid)','stroke-width':1.4});
    add('path',{d:hours,stroke:'var(--copy)','stroke-width':2});
    for (const [x,y,label] of [[200,20,'Midnight'],[389,200,'6am'],[200,380,'Noon'],[11,200,'6pm']]) {
      add('text',{x,y,class:'hour'},label);
    }
    // Use one scale for both people. Monotone cubic interpolation follows
    // each rise and fall without creating peaks between hourly observations.
    const base=103;
    const scale=1.8;
    const ridge=[];
    const slopes=pattern.hourly.map((value,h,levels)=>{
      const left=value-levels[(h+23)%24];
      const right=levels[(h+1)%24]-value;
      return left*right>0 ? 2*left*right/(left+right) : 0;
    });
    pattern.hourly.forEach((minutes,hour)=>{
      const next=(hour+1)%24;
      for(let i=0;i<24;i++) {
        const t=i/24;
        const blend=t*t*(3-2*t);
        const height=minutes+(pattern.hourly[next]-minutes)*blend+
          t*(1-t)*((1-t)*slopes[hour]-t*slopes[next]);
        ridge.push(point(hour+t,base+scale*height).map(x=>x.toFixed(2)));
      }
    });
    const shade='peak-shade-'+index;
    const gradient=add('radialGradient',{id:shade,gradientUnits:'userSpaceOnUse',cx:200,cy:200,r:145});
    add('stop',{offset:base/145,'stop-color':'var(--accent)','stop-opacity':.18},null,gradient);
    add('stop',{offset:1,'stop-color':'var(--accent)','stop-opacity':.85},null,gradient);
    add('path',{d:'M'+ridge.join('L')+'Z',class:'activity-curve',fill:'url(#'+shade+')'});
    ring(base-1,'var(--accent)','var(--face)');

    const markers=[];
    const readings=[];
    pattern.hourly.forEach((minutes,hour)=>{
      if (!pattern.peaks.includes(hour) && hour!==pattern.focusHour) return;
      const group=add('g',{'data-hour':hour,'data-minutes':minutes});
      const reading=(hour%12 || 12)+(hour<12?' am':' pm')+' · '+minutes+' min';
      readings.push(reading);
      add('title',{},reading,group);
      const [cx,cy]=point(hour,151);
      add('circle',{cx,cy,r:7,class:'hour-dot'},null,group);
      add('rect',{x:cx-7,y:cy-7,width:14,height:14,rx:2,class:'work-marker'},null,group);
      add('path',{d:'M0 -10L10 0L0 10L-10 0Z',transform:'translate('+cx+' '+cy+')',class:'focus-marker'},null,group);
      markers.push({group,hour});
    });
    add('path',{d:'M178 148h10l4-7 6 15 6-18 5 10h13',stroke:'var(--accent)','stroke-width':3});
    const value = add('text',{x:200,y:197,class:'measure'});
    const description = add('text',{x:200,y:237,class:'meaning',lengthAdjust:'spacingAndGlyphs'});
    const history = document.createElement('div');
    history.className = 'workdays';
    history.setAttribute('aria-hidden','true');
    for (const match of pattern.matches) {
      const day = document.createElement('span');
      if (match) day.className = 'recorded';
      history.append(day);
    }
    caption.before(history);
    const timeLabel = hour => (hour%12 || 12)+(hour<12?' am':' pm');
    const frequency = pattern.count+' of '+pattern.days+' workdays';
    return (step, schedule) => {
      history.hidden = step!==0;
      const selectedHour = step===1 ? pattern.focusHour : pattern.hour;
      const time = timeLabel(selectedHour);
      for(const {group,hour} of markers) {
        const focus=hour===selectedHour;
        group.classList.toggle('secondary',step===0 ? !pattern.peaks.includes(hour) : !focus);
        group.classList.toggle('model-focus',step===1 && focus);
        group.classList.toggle('scheduled',step===2 && focus && !schedule.flexible);
        group.classList.toggle('available',step===2 && focus && schedule.flexible);
      }
      value.textContent = step===0 ? pattern.average+' min' : time;
      description.textContent = ['Avg. MVPA','Contributes most',schedule.label][step];
      if (step===1) description.setAttribute('textLength','168');
      else description.removeAttribute('textLength');
      dial.setAttribute('aria-label',value.textContent+' '+description.textContent+
        '. Two highest hourly averages across '+pattern.days+' workdays. '+readings.join(', ')+'.');
      const lines = [
        ['Around '+time, frequency],
        ['Recurring '+time+' activity', frequency],
        [schedule.activity, schedule.constraint]
      ][step];
      caption.replaceChildren(lines[0],document.createElement('br'),lines[1]);
    };
  }

  const clocks = Array.from(pair.querySelectorAll('figure'),(figure,i)=>drawClock(figure,summarise(histories[i]),i));
  function showQuestion(step) {
    choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(step===i)));
    answers.forEach((answer,i)=>answer.hidden=step!==i);
    key.querySelector('.key-hours').hidden=step!==0;
    key.querySelector('.key-focus').hidden=step!==1;
    key.querySelector('.key-work').hidden=step!==2;
    key.querySelector('.key-free').hidden=step!==2 || lateShift.checked;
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
  key.hidden=false;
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
