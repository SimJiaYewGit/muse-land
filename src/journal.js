// Browser adapter. Preserve unreadable or newer records until explicit island reset.
const journalKey='muse-land-social-v1';
let journalWarning='',journalResident=localResident;
function loadJournals(){
 try{
   const raw=localStorage.getItem(journalKey);
   if(raw!==null&&!restoreJournals(JSON.parse(raw)))throw Error('Invalid journal');
 }catch{
   journalWarning='Saved journal unavailable. New memories stay in this session only.';
 }
}
function resetJournals(){
 clearJournals();
 journalWarning='';
 try{localStorage.removeItem(journalKey);}
 catch{journalWarning='Could not remove the saved journal.';}
}
function saveJournals(){
 if(!journalWarning){
   try{localStorage.setItem(journalKey,JSON.stringify(journalSnapshot()));}
   catch{journalWarning='Storage unavailable. New memories stay in this session only.';}
 }
 if($('journalPanel').classList.contains('show'))renderJournal(journalResident);
}
function renderJournal(a){
 journalResident=a;
 $('journalTabs').replaceChildren(...agents.map(resident=>{
   const tab=document.createElement('button');
   tab.className='pillbtn';
   tab.textContent=resident.name;
   tab.setAttribute('aria-pressed',String(resident===a));
   tab.onclick=()=>renderJournal(resident);
   return tab;
 }));
 $('journalNote').textContent=journalWarning||'Finished chats and shared picnics grow friendships. Memories stay on this device.';
 const {bonds,discoveries}=a.journal;
 const meter=(n,label)=>'<progress max="100" value="'+n+'" aria-label="'+label+'"></progress>';
 $('journalBonds').innerHTML=agents.filter(b=>b!==a).map(b=>{
   const row=bonds.find(r=>r.peer===b.id);
   const points=row?.points||0;
   const visit=a===localResident?'<button class="pillbtn" data-visit="'+b.id+'">Visit '+escHtml(b.name)+'</button>':'';
   const history=row?row.chats+' chat'+(row.chats===1?'':'s')+' · '+row.outings+' picnic'+(row.outings===1?'':'s')+'<br>Last topic · '+escHtml(row.topic):'Yet to meet';
   return '<article>'+visit+'<strong>'+escHtml(b.name)+' · '+points+'/100</strong><div>'+history+'</div>'+meter(points,'Friendship')+'</article>';
 }).join('');
 $('journalTopics').innerHTML=discoveries.map(d=>{
   const source=agents.find(b=>b.id===d.source);
   const place=PLACES.find(p=>outingTopics[p.id]===d.topic);
   return '<article><strong>'+escHtml(d.topic)+' · '+d.passion+'/100</strong><div>From '+escHtml(source.name)+' · '+(place?escHtml(place.name):'No island activity yet')+'</div>'+meter(d.passion,'Interest')+'</article>';
 }).join('')||'<p>Chat with a neighbour to discover what they love.</p>';
}
