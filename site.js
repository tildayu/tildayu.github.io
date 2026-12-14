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
    const counts = new Map();
    const totals = Array(24).fill(0);
    records.forEach(([hour,minutes],i) => {
      totals[8] += morningMinutes[i];
      totals[hour] += minutes;
      counts.set(hour,(counts.get(hour) || 0) + 1);
    });
    const [hour,count] = [...counts].sort((a,b) => b[1]-a[1])[0];
    // Include zero-activity days in each hourly mean so the bars sum to the daily average.
    const hourly = totals.map(minutes => minutes / records.length);
    return {
      hour, count, hourly, days:records.length,
      matches:records.map(([h])=>h===hour),
      average:hourly.reduce((sum,minutes)=>sum+minutes,0)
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
    // Join the 24 hourly means with a smooth radial curve. The cosine blend
    // passes through each reading without adding peaks between observations.
    const base=103;
    const scale=1.15;
    const ridge=[];
    pattern.hourly.forEach((minutes,hour)=>{
      const next=pattern.hourly[(hour+1)%24];
      for(let i=0;i<24;i++) {
        const t=i/24;
        const blend=(1-Math.cos(Math.PI*t))/2;
        const height=minutes+(next-minutes)*blend;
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
      if (!minutes) return;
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
    const time = (pattern.hour-12)+' pm';
    const frequency = pattern.count+' of '+pattern.days+' workdays';
    return (step, schedule) => {
      history.hidden = step!==0;
      for(const {group,hour} of markers) {
        const focus=hour===pattern.hour;
        group.classList.toggle('secondary',step!==0 && !focus);
        group.classList.toggle('model-focus',step===1 && focus);
        group.classList.toggle('scheduled',step===2 && focus && !schedule.flexible);
        group.classList.toggle('available',step===2 && focus && schedule.flexible);
      }
      value.textContent = step===0 ? pattern.average+' min' : time;
      description.textContent = ['Avg. MVPA','Contributes most',schedule.label][step];
      if (step===1) description.setAttribute('textLength','168');
      else description.removeAttribute('textLength');
      dial.setAttribute('aria-label',value.textContent+' '+description.textContent+
        '. Average MVPA by hour across '+pattern.days+' workdays. '+readings.join(', ')+'.');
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
