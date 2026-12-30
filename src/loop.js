
/* ---------- Main loop ---------- */
var lastTs=performance.now(),uiT=0;
function frame(ts){
 requestAnimationFrame(frame);
 var dt=Math.min(0.05,(ts-lastTs)/1000);lastTs=ts;
 if(!paused){
   simTime+=dt;
   clockMin=(clockMin+dt*1.5)%(24*60);
   // scheduled callbacks
   for(var i=scheduleQ.length-1;i>=0;i--)
     if(simTime>=scheduleQ[i].at){var fn=scheduleQ[i].fn;scheduleQ.splice(i,1);fn();}
   if(simTime>=nextPollAt)pollTick();
   autoBuildT-=dt;
   if(autoBuildT<=0){autoBuildT=38+Math.random()*26;autonomousBuild();}
   agents.forEach(function(a){updateAgent(a,dt);});
   if(camFollow){
     var fk=1-Math.exp(-dt*5);
     cam.x+=(bob.x-cam.x)*fk;cam.y+=(bob.y-cam.y)*fk;clampCamera();
   }
   uiT+=dt;
   if(uiT>0.22){uiT=0;refreshInspector();refreshClock();refreshPollUI();
     if(!mindAwake&&mode!=='takeover')refreshStatus();}
 }
 draw(simTime);
}
/* ---------- Init ---------- */
var hadSave=loadState();
if(day2Choice){document.querySelectorAll('[data-choice]').forEach(function(b){
  if(b.dataset.choice===day2Choice)b.style.borderColor='var(--leaf)';});
 $('choiceNote').textContent='Noted ✓ — Day 2 will focus on: '+day2Choice+'. (Changeable anytime.)';}
goToPlace(bob,PLACES[2]);goToPlace(bot,PLACES[0]);
goToPlace(momo,PLACES[10]);goToPlace(pico,PLACES[7]);
logSimple('🎮','<b>Welcome to Muse-Land v0.3 — Style A pixel foundation.</b> Tile world, real walk cycles, build mode snapped to the grid. Bob and Bot (test friend) live here; Momo &amp; Pico are ambient pixel critters; Yabi’s plot waits empty. No hosted server yet — we refine with bots first.');
logSimple('👀','Watch them fish, snack, read notices and browse the shop — then take over Bob, try 🔨 Build, put Sim to sleep, and test an event with Bot.');
if(hadSave)logSimple('💾','Restored your saved island: '+placedObjects.length+' placed object(s), digest and policy as you left them.');
resizeCanvas();recenterCamera();
pushChatLine('Bob','Morning! The island is looking sparkly today 🐯',bob.color);
pushChatLine('Bot','Beep! Island chat is open. Hello, everyone!',bot.color);
chatUnread=0;refreshChatBadge();refreshChatUI();renderChatLog();
refreshStatus();refreshInspector(true);refreshClock();refreshPollUI();renderDigest();
requestAnimationFrame(frame);
