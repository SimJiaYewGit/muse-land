// Keep local owner settings out of the shared island save and public event payloads.
const guideKey='muse-land-guidance-v1-'+localResident.id;
const guideInputs={social:'guideSocial',explore:'guideExplore',rhythm:'guideRhythm'};
const modeHints={
 guided:'Your suggestions carry the most weight. Rest and low energy still come first.',
 companion:'Your suggestions balance personal interests and everyday needs.',
 independent:'Your suggestions give a small nudge. Personal interests usually win.'
};
function loadGuidance(){
 try{
   const raw=localStorage.getItem(guideKey);
   if(!raw)return;
   const settings=JSON.parse(raw);
   if(!validGuidance(settings))throw new Error('Invalid settings');
   ownerAction('guide',settings);
 }catch{
   $('guideSave').textContent='Preferences could not load. Using natural behaviour.';
 }
}
function editGuidance(change){
 const result=ownerAction('guide',{...localResident.guidance,...change});
 if(result.ok){
   try{
     localStorage.setItem(guideKey,JSON.stringify(localResident.guidance));
     $('guideSave').textContent='Saved in this browser.';
   }catch{
     $('guideSave').textContent='Storage unavailable. Changes apply to this session only.';
   }
 }else $('guideSave').textContent='Could not change preferences.';
 renderGuidance();
}
function topicName(id){
 const topic=outingTopics[id];
 return topic[0].toUpperCase()+topic.slice(1);
}
for(const id of activityIds){
 const button=document.createElement('button');
 button.dataset.topic=id;
 button.addEventListener('click',()=>{
   const value=localResident.guidance[id];
   editGuidance({[id]:value===1?-1:value+1});
 });
 $('guideTopics').append(button);
 $('goalPlace').add(new Option(topicName(id),id));
}
for(const button of document.querySelectorAll('[data-autonomy]')){
 button.addEventListener('click',()=>editGuidance({autonomy:button.dataset.autonomy}));
}
for(const [field,id] of Object.entries(guideInputs)){
 $(id).addEventListener('change',()=>editGuidance({[field]:field==='rhythm'?$(id).value:Number($(id).value)}));
}
$('guideReset').addEventListener('click',()=>editGuidance(defaultGuidance));
$('goalStart').addEventListener('click',()=>{
 ownerAction('suggestGoal',{place:$('goalPlace').value,visits:Number($('goalVisits').value)});
 refreshGuideStatus();
});
$('goalClear').addEventListener('click',()=>{
 ownerAction('cancelGoal');
 refreshGuideStatus();
});
function renderGuidance(){
 const g=localResident.guidance;
 $('guideName').textContent=localResident.name+' · Lifestyle';
 $('guideHint').textContent=modeHints[g.autonomy];
 for(const button of document.querySelectorAll('[data-autonomy]'))
   button.setAttribute('aria-pressed',String(button.dataset.autonomy===g.autonomy));
 for(const [field,id] of Object.entries(guideInputs))$(id).value=String(g[field]);
 for(const button of $('guideTopics').children){
   const id=button.dataset.topic,level=g[id];
   button.dataset.level=level;
   button.textContent=['−','○','+'][level+1]+' '+topicName(id);
   button.setAttribute('aria-label',topicName(id)+', '+['discouraged','neutral','encouraged'][level+1]);
 }
 refreshGuideStatus();
}
function refreshGuideStatus(){
 const a=localResident,g=a.goal;
 $('guideReason').textContent='Last choice · '+(a.lastChoice||'No outing yet.');
 const learned=Object.keys(a.acquired).map(topicName);
 $('learnedInterests').textContent=learned.length?'Growing interests · '+learned.join(', '):'';
 $('goalClear').hidden=!g;
 const status=g?.status==='active'?Math.ceil((g.until-simTime)/60)+' min left':g?.status;
 $('goalProgress').textContent=g?PLACES.find(p=>p.id===g.place).name+' · '+g.count+'/'+g.visits+' visits · '+status:'No goal set.';
}
