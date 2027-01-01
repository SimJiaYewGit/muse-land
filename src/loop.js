var lastTs=null,uiT=0,hiddenAt=null;
document.addEventListener('visibilitychange',function(){
 lastTs=null;
 if(document.hidden){
   hiddenAt=performance.now();
   keys={};resetJoystick();
 }else if(hiddenAt!==null){
   advanceControlTime(performance.now()-hiddenAt);
   hiddenAt=null;
 }
 flushEffects();
});
window.addEventListener('pagehide',()=>{
 if(mode==='takeover')changeControl('watch','leave');
 flushEffects();
});
function frame(ts){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 const elapsed=lastTs===null?0:Math.max(0,ts-lastTs);
 lastTs=ts;
 advanceWorld(elapsed,true);
 flushEffects();
 refreshControllerUI();
 const view=islandView();
 if(!paused){
   const dt=Math.min(elapsed,250)/1000;
   if(camFollow){
     const focus=view.agents.find(a=>a.id===bob.id);
     const amount=1-Math.exp(-dt*5);
     cam.x=lerp(cam.x,focus.x,amount);
     cam.y=lerp(cam.y,focus.y,amount);
     clampCamera();
   }
   uiT+=dt;
   if(uiT>0.22){
     uiT=0;refreshInspector();refreshClock();refreshPollUI();
     if(!mindAwake&&mode!=='takeover')refreshStatus();
   }
 }
 draw(view,view.time);
}
/* ---------- Init ---------- */
var hadSave=loadState();
loadGuidance();
loadJournals();
if(day2Choice){document.querySelectorAll('[data-choice]').forEach(function(b){
  if(b.dataset.choice===day2Choice)b.style.borderColor='var(--leaf)';});
 $('choiceNote').textContent='Noted ✓ — Day 2 will focus on: '+day2Choice+'. (Changeable anytime.)';}
startResidents();
logSimple('🎮','<b>Welcome to Muse-Land v0.3 — Style A pixel foundation.</b> Tile world, real walk cycles, build mode snapped to the grid. Bob and Bot (test friend) live here; Momo &amp; Pico are ambient pixel critters; Yabi’s plot waits empty. No hosted server yet — we refine with bots first.');
logSimple('👀','Watch them fish, snack, read notices and browse the shop — then take over Bob, try 🔨 Build, put Sim to sleep, and test an event with Bot.');
if(hadSave)logSimple('💾','Restored your saved island: '+placedObjects.length+' placed object(s), digest and policy as you left them.');
resizeCanvas();recenterCamera();
pushChatLine('Bob','Morning! The island is looking sparkly today 🐯',bob.color);
pushChatLine('Bot','Beep! Island chat is open. Hello, everyone!',bot.color);
chatUnread=0;refreshChatBadge();refreshChatUI();renderChatLog();
refreshStatus();refreshInspector(true);refreshClock();refreshPollUI();renderDigest();
requestAnimationFrame(frame);
