'use strict';
const main = document.querySelector('#main');
const dialog = document.querySelector('#viewer');
const roster = new Map(season.cast.map(player => [player.name, player]));
const categories = ['Episodes','Confessionals','Production & calls','Tribal','Podcast','Ponderosa','Auditions'];
const allWeeks = 'All weeks';
const weeks = [allWeeks,...season.weeks];
const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const hash = (week, player='') => '#' + new URLSearchParams(player ? {week,player} : {week}).toString();
const option = (name,selected) => '<option'+(name===selected?' selected':'')+'>'+escapeHTML(name)+'</option>';
season.media.forEach((entry,index) => entry.id=index);
function mediaRow(entry,showWeek){
  const person=roster.get(entry.player);
  const image=person ? '<img loading="lazy" alt="" src="'+person.photo+'">' : '<span class="disc" aria-hidden="true">'+({Episodes:'EP',Tribal:'TC',Podcast:'♫',Ponderosa:'P','Production & calls':'◉'}[entry.kind] || '▶')+'</span>';
  const detail=[showWeek?entry.week:'',entry.caption,entry.day?'Day '+entry.day:'',entry.date].filter(Boolean).join(' · ');
  return '<button type="button" class="item" data-media="'+entry.id+'">'+image+'<span class="copy"><strong>'+escapeHTML(entry.title)+'</strong>'+(detail?'<span class="meta">'+escapeHTML(detail)+'</span>':'')+'</span><span class="play" aria-hidden="true">▶</span></button>';
}
function cast(){
  return '<h2>Season 4 cast</h2><p class="window">Select a player to see their confessionals across the season.</p><div class="cards">'+season.cast.map(p=>'<a class="card" href="'+hash(allWeeks,p.name)+'"><img loading="lazy" src="'+p.photo+'" alt=""><div><h3>'+escapeHTML(p.name)+'</h3><p>'+escapeHTML(p.words)+'</p></div></a>').join('')+'</div>';
}
function results(){
  return '<h2>Season results</h2><div class="results">'+Object.entries(season.boots).map(([week,person])=>'<p><a href="'+hash(week)+'">'+week+'</a><strong>'+escapeHTML(person)+'</strong></p>').join('')+'<p><a href="'+hash('Day 90')+'">Final vote</a><strong>Will 7 · Kel 1 · Joseph 0</strong></p></div>';
}
function weekly(week,player){
  const combined=week===allWeeks;
  const archive=season.media.filter(m=>combined||m.week===week);
  const timing=season.ranges[week];
  const people=[...roster.keys()].sort();
  const filter='<label>Player <select id="player">'+option('All players',player || 'All players')+people.map(p=>option(p,player)).join('')+'</select></label>';
  const links=weeks.map(w=>'<a '+(w===week?'aria-current="page" ':'')+'href="'+hash(w,player)+'">'+w+'</a>').join('');
  let content='<div class="layout"><aside class="side"><p class="eyebrow">Week guide</p><div class="weeklinks">'+links+'</div></aside><section><label class="mobileweek">Week guide <select id="week">'+weeks.map(w=>option(w,week)).join('')+'</select></label><h2>'+week+'</h2>';
  if(timing)content+='<p class="window">Recorded from '+escapeHTML(timing[0])+' through '+escapeHTML(timing[1])+'.</p>';
  if(season.boots[week] || week==='Day 90')content+='<details class="spoiler"><summary>'+(week==='Day 90'?'Reveal final vote':'Reveal week result')+'</summary><p>'+escapeHTML(season.boots[week]||'Will 7 · Kel 1 · Joseph 0')+'</p></details>';
  const visibleKinds=combined ? ['Confessionals'] : categories;
  const available=visibleKinds.filter(kind=>archive.some(m=>m.kind===kind));
  if(available.length>1)content+='<div class="jump" aria-label="Media sections">'+available.map(kind=>'<button type="button" data-section="'+categories.indexOf(kind)+'">'+kind+'</button>').join('')+'</div>';
  for(const kind of available){
    const entries=archive.filter(m=>m.kind===kind);
    if(!entries.length)continue;
    const isPersonal=kind==='Confessionals'||kind==='Auditions';
    const filtered=entries.filter(m=>!isPersonal || !player || m.player===player);
    content+='<section class="group" tabindex="-1" id="section-'+categories.indexOf(kind)+'"><div class="grouphead"><h3>'+kind+' <small>'+filtered.length+'</small></h3>'+(isPersonal?filter:'')+'</div>';
    if(!filtered.length)content+='<p class="empty">No '+kind.toLowerCase()+' for '+escapeHTML(player)+' in this week.</p>';
    content+='<div class="list">'+filtered.map(m=>mediaRow(m,combined)).join('')+'</div></section>';
  }
  return content+'</section></div>';
}
function render(){
  if(dialog.open)dialog.close();
  const params=new URLSearchParams(location.hash.slice(1));
  const view=params.get('view');
  const week=weeks.includes(params.get('week'))?params.get('week'):'Preseason';
  const player=roster.has(params.get('player'))?params.get('player'):'';
  main.innerHTML=view==='cast'?cast():view==='results'?results():weekly(week,player);
  for(const [id,active] of [['castnav',view==='cast'],['resultnav',view==='results'],['weekly',view!=='cast'&&view!=='results']]){
    const link=document.getElementById(id);
    if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  const select=main.querySelector('#player');
  if(select)select.onchange=()=>{location.hash=hash(week,select.value==='All players'?'':select.value)};
  const selector=main.querySelector('#week');
  if(selector)selector.onchange=()=>{location.hash=hash(selector.value,player)};
}
main.addEventListener('click',event=>{
  const jump=event.target.closest('[data-section]');
  if(jump){document.getElementById('section-'+jump.dataset.section).focus();return;}
  const button=event.target.closest('[data-media]');
  if(!button)return;
  const entry=season.media[Number(button.dataset.media)];
  document.querySelector('#mediatype').textContent=entry.week+' / '+entry.kind;
  document.querySelector('#medianame').textContent=entry.title;
  document.querySelector('#original').href=entry.url;
  const frame=document.createElement('iframe');
  frame.src=entry.embed;frame.title=entry.title+' media player';frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
  if(entry.kind==='Podcast')frame.className='audio';
  document.querySelector('#screen').replaceChildren(frame);dialog.showModal();
});
dialog.addEventListener('close',()=>document.querySelector('#screen').replaceChildren());
document.querySelector('#close').onclick=()=>dialog.close();
window.addEventListener('hashchange',render);
render();
