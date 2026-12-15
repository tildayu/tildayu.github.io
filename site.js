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
  const intensityPanel = example.querySelector('.intensity-panel');
  const filters = intensityPanel.querySelectorAll('button');
  const summary = $('#activity-summary');
  const summaries = {
    MVPA:summary.textContent,
    LPA:'Light activity, such as a slow walk, peaks around 3 pm for P1 and 6 pm for P2. P1 averages 110 more minutes of light activity per workday.',
    SED:'Sedentary time includes sitting at a desk. From 2 to 3 pm, P2 averages about 52 sedentary minutes, compared with 14 for P1.'
  };
  let selected = 'all';
  const pair = example.querySelector('.clock-pair');
  const lateShift = $('#late-shift');
  const workContext = $('#work-context');
  const usualSchedule = workContext.textContent;
  const changedSchedule = 'P2’s past records still show a 5 pm running pattern, but P2 now works until 6 pm. Instead of sending the usual reminder, the app could ask whether a later run would fit. P1’s delivery round stays the same.';

  // Each row is one simulated workday. Columns contain minutes of MVPA
  // per hour from 06:00 to 21:59. Light activity is simulated as an hourly
  // mean over the same period. Overnight hours are outside the example.
  const firstHour = 6;
  const histories = [
    {
      // P1. Illustrative model contribution, specified separately from activity volume.
      focusHour:14,
      lpa:[18,31,22,29,21,24,18,28,26,33,25,17,23,16,11,8],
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
      lpa:[12,24,20,13,7,10,25,11,7,12,15,13,27,19,16,9],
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
  function summarise({days,focusHour,lpa}) {
    // Count zero-MVPA days in each mean. The three means add to 60 minutes
    // per observed hour. Sedentary time excludes the unobserved night.
    const mvpa = lpa.map((_,i)=>days.reduce((sum,day)=>sum+day[i],0)/days.length);
    const sed = mvpa.map((minutes,i)=>60-minutes-lpa[i]);
    const series = {MVPA:mvpa,LPA:lpa,SED:sed};
    const metrics = {};
    for(const [name,hourly] of Object.entries(series)) {
      const peaks=hourly.map((_,i)=>i).sort((a,b)=>hourly[b]-hourly[a]).slice(0,2);
      const average=Math.round(hourly.reduce((sum,minutes)=>sum+minutes,0));
      metrics[name]={hourly,peaks,average};
    }
    const matches=days.map(day=>day[metrics.MVPA.peaks[0]]>0);
    return {metrics,focusHour,matches,days:days.length,count:matches.filter(Boolean).length};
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
    // One radial scale for both adults and all three intensities. The plot
    // stops at 22:00 rather than connecting across the unobserved night.
    const base=90;
    const scale=(145-base)/60;
    ring(base,'var(--grid)');
    const curves={};
    for(const name of ['SED','LPA','MVPA']) {
      const {hourly}=pattern.metrics[name];
      const group=add('g',{'data-series':name,class:'activity-series'});
      curves[name]=group;
      const ridge=[];
      // Use the same smooth interpolation across all series so intermediate
      // values also sum to one hour. The last observation covers 21:00–22:00.
      hourly.forEach((minutes,i)=>{
        const next=hourly[i+1] ?? minutes;
        for(let k=0;k<24;k++) {
          const t=k/24;
          const height=minutes+(next-minutes)*t*t*(3-2*t);
          ridge.push(point(firstHour+i+t,base+scale*height).map(x=>x.toFixed(2)));
        }
      });
      const end=firstHour+hourly.length;
      ridge.push(point(end,base+scale*hourly.at(-1)));
      const line='M'+ridge.join('L');
      const area=line+'L'+point(end,base)+'A'+base+' '+base+' 0 1 0 '+point(firstHour,base)+'Z';
      const shade='shade-'+name+'-'+index;
      const gradient=add('radialGradient',{id:shade,gradientUnits:'userSpaceOnUse',cx:200,cy:200,r:145},null,group);
      add('stop',{offset:base/145,'stop-color':'var(--series)','stop-opacity':.18},null,gradient);
      add('stop',{offset:1,'stop-color':'var(--series)','stop-opacity':.85},null,gradient);
      add('path',{d:area,class:'curve-area',stroke:'none',fill:'url(#'+shade+')'},null,group);
      add('path',{d:line,class:'activity-curve'},null,group);
    }
    const timeLabel = hour => (hour%12 || 12)+(hour<12?' am':' pm');
    const roundMinutes = n => Math.round(n*10)/10;
    const markerLayer=add('g',{class:'markers'});
    const pulse=add('path',{d:'M178 148h10l4-7 6 15 6-18 5 10h13',stroke:'var(--accent)','stroke-width':3});
    const value = add('text',{x:200,y:197,class:'measure',lengthAdjust:'spacingAndGlyphs'});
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
    const frequency = pattern.count+' of '+pattern.days+' workdays';
    return (step, schedule, view) => {
      const name = view==='all' ? 'MVPA' : view;
      const {hourly,peaks,average}=pattern.metrics[name];
      const mainHour = step===1 ? pattern.focusHour : firstHour+peaks[0];
      const time = timeLabel(mainHour);
      history.hidden=step!==0 || name!=='MVPA';
      dial.classList.toggle('combined',view==='all');
      for(const [series,group] of Object.entries(curves)) {
        group.style.display=view==='all' || series===name ? '' : 'none';
      }
      pulse.setAttribute('data-series',name);
      markerLayer.replaceChildren();
      const marked = step===0 ? peaks.map(i=>firstHour+i) : [mainHour];
      for(const hour of marked) {
        const [cx,cy]=point(hour,153);
        const group=add('g',{'data-hour':hour},null,markerLayer);
        const minutes=roundMinutes(hourly[hour-firstHour]);
        add('title',{},timeLabel(hour)+' · '+minutes+' min '+name,group);
        if(step===1) {
          add('path',{d:'M0 -10L10 0L0 10L-10 0Z',transform:'translate('+cx+' '+cy+')',class:'focus-marker'},null,group);
        } else if(step===2 && !schedule.flexible) {
          add('rect',{x:cx-7,y:cy-7,width:14,height:14,rx:2,class:'work-marker'},null,group);
        } else {
          add('circle',{cx,cy,r:7,class:step===2?'free-marker':'hour-dot'},null,group);
        }
      }
      value.textContent = step===0 ? average+' min' : time;
      if (step===0 && average>=100) value.setAttribute('textLength','148');
      else value.removeAttribute('textLength');
      description.textContent = ['Avg. '+name,'Contributes most',schedule.label][step];
      if (step===1) description.setAttribute('textLength','148');
      else description.removeAttribute('textLength');
      const shown=view==='all' ? Object.keys(pattern.metrics) : [name];
      const readings=shown.map(type=>{
        const data=pattern.metrics[type];
        return type+' averages '+data.average+' minutes per workday. Highest hourly averages at '+
          data.peaks.map(i=>timeLabel(firstHour+i)+' ('+roundMinutes(data.hourly[i])+' minutes)').join(' and ')+'.';
      });
      dial.setAttribute('aria-label',value.textContent+' '+description.textContent+'. '+readings.join(' '));
      const lines = [
        name==='MVPA' ? ['Around '+time,frequency] :
          ['Peak at '+time,roundMinutes(hourly[peaks[0]])+' min that hour'],
        ['Recurring '+time+' activity',frequency],
        [schedule.activity,schedule.constraint]
      ][step];
      caption.replaceChildren(lines[0],document.createElement('br'),lines[1]);
    };
  }

  const clocks = Array.from(pair.querySelectorAll('figure'),(figure,i)=>drawClock(figure,summarise(histories[i]),i));
  function showQuestion(step) {
    choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(step===i)));
    answers.forEach((answer,i)=>answer.hidden=step!==i);
    const view=step===0 ? selected : 'MVPA';
    const name=view==='all' ? 'MVPA' : view;
    intensityPanel.hidden=step!==0;
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.series===selected)));
    summary.textContent=summaries[name];
    $('#history-key').hidden=name!=='MVPA';
    $('#height-key').textContent=view==='all' ? 'Height = average minutes per hour' : 'Height = average '+name+' (min/hour)';
    key.dataset.series=name;
    key.querySelector('.key-hours').textContent='Two highest '+name+' averages';
    key.querySelector('.key-hours').hidden=step!==0;
    key.querySelector('.key-focus').hidden=step!==1;
    key.querySelector('.key-work').hidden=step!==2;
    key.querySelector('.key-free').hidden=step!==2 || lateShift.checked;
    lateShift.parentElement.hidden=step!==2;
    if (step===2) workContext.textContent=lateShift.checked ? changedSchedule : usualSchedule;
    clocks[0](step,{label:'At work',activity:'Delivery round',constraint:'Fixed schedule',flexible:false},view);
    clocks[1](step,lateShift.checked
      ? {label:'At work',activity:'Shift ends at 6 pm',constraint:'Ask about a later run',flexible:false}
      : {label:'After work',activity:'Usual running time',constraint:'Flexible schedule',flexible:true},view);
  }
  choices.forEach((button,i)=>button.addEventListener('click',()=>showQuestion(i)));
  filters.forEach(button=>button.addEventListener('click',()=>{
    selected=button.dataset.series;
    showQuestion(0);
  }));
  lateShift.addEventListener('change',()=>showQuestion(2));
  showQuestion(0);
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
