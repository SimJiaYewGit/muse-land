
/* ---------- Controls ---------- */
function setMode(m){
 if(m===mode)return;
 var prevMode=mode;mode=m;
 $('modeWatch').classList.toggle('on',m==='watch');
 $('modeTake').classList.toggle('on',m==='takeover');
 $('modeBuild').classList.toggle('on',m==='build');
 $('buildBar').classList.toggle('show',m==='build');
 $('joystick').classList.toggle('show',m==='takeover');
 document.querySelector('.stage').classList.toggle('takeover',m==='takeover');
 if(m!=='takeover')resetJoystick();
 if(m==='takeover')setFollow(true);
 if(m==='watch'&&prevMode==='takeover')setFollow(false);
 refreshChatUI();
 if(window.__mlModeChanged)window.__mlModeChanged(m);
 $('sayInput').placeholder='Say something as Bob…';
 if(m==='build'){
   clickMark=null;pendingInteract=null;
   logSimple('🔨','<b>Build mode.</b> Pick a tool, click grass to place it. Bob &amp; Bot keep living — and may build alongside you.');
   $('hint').innerHTML='<b>Build mode:</b> choose 🌼 🌳 🪧 🏮 🎁, then <b>click grass</b> to place. '+
     'Placements <b>snap to the tile grid</b>. <b>Right-click</b> a placed object (or use 🧽 Erase) to remove it. Everything you place is saved in this browser.';
 }else if(m==='takeover'){
   if(bob.chatWith)endChat(bob);
   bob.path=[];selected=bob;
   if(asleep)setAsleep(false,true);
   logSimple('🎮','<b>Presence: Sim took over Bob.</b> Bob’s body is owner-controlled; his mind can rest.');
   say(bob,'Oh! Sim’s driving. Hi everyone! 🐯',3.4);
   $('hint').innerHTML='<b>Takeover:</b> drag the <b>joystick</b> (bottom left) or use <b>WASD / arrows</b> to waddle, <b>tap</b> to move there, '+
     '<b>tap the pond / picnic / signpost / shop</b> (or press <b>E</b> near one) to interact, <b>E</b> elsewhere talks to the nearest Muse. '+
     'Tap <b>💬 top right</b> to chat as Bob. The camera follows Bob — pinch or ＋/－ to zoom. Release back to <b>Watch</b> and Bob resumes his own life.';
 }else{
   clickMark=null;bob.state='idle';bob.timer=1.2;bob.stateLabel='Daydreaming';
   if(prevMode==='takeover'){logSimple('👀','<b>Presence: Sim released Bob.</b> Autonomy resumed — body layer back in charge.');
   say(bob,'And… I’m me again. Snack time?',3.2);}
   else logSimple('👀','<b>Watch mode.</b> The island carries on by itself.');
   $('hint').innerHTML='<b>Watch mode:</b> Bob &amp; Bot live their own lives — wandering, chatting, fishing, snacking, '+
     'reading notices, browsing the shop, occasionally planting flowers. <b>Drag</b> to pan, <b>pinch / scroll</b> to zoom, '+
     '<b>double-tap</b> to recenter, 🎯 to follow Bob. <b>Tap any Muse</b> to inspect them, or an object to see what it does. '+
     '<b>Take over Bob</b> to walk him yourself, or open <b>🔨 Build</b> to shape the island.';
 }
 refreshStatus();
}
$('modeWatch').addEventListener('click',function(){setMode('watch');});
$('modeTake').addEventListener('click',function(){setMode('takeover');canvas.focus();});
$('modeBuild').addEventListener('click',function(){setMode('build');});
document.querySelectorAll('[data-tool]').forEach(function(btn){
 btn.addEventListener('click',function(){
   document.querySelectorAll('[data-tool]').forEach(function(b){b.classList.remove('on');});
   btn.classList.add('on');buildTool=btn.dataset.tool;
 });
});
$('saveBtn').addEventListener('click',function(){saveState();
 logSimple('💾','Island saved in this browser: '+placedObjects.length+' placed object(s), digest, policy toggles'+(day2Choice?', Day-2 choice':'')+'.');});
$('resetBtn').addEventListener('click',function(){
 try{localStorage.removeItem(SAVE_KEY);}catch(e){}
 placedObjects=[];digestItems=[];coins=30;day2Choice=null;
 $('polGift').checked=true;$('polAvail').checked=false;
 document.querySelectorAll('[data-choice]').forEach(function(b){b.style.borderColor='';});
 $('choiceNote').textContent='Tap one — Bob will note it for tomorrow’s batch.';
 renderDigest();refreshStatus();
 logSimple('↺','<b>Island reset.</b> Placed objects, digest and policy are back to defaults.');
});
document.querySelectorAll('[data-choice]').forEach(function(btn){
 btn.addEventListener('click',function(){
   day2Choice=btn.dataset.choice;
   document.querySelectorAll('[data-choice]').forEach(function(b){
     b.style.borderColor=b===btn?'var(--leaf)':'';});
   $('choiceNote').textContent='Noted ✓ — Day 2 will focus on: '+btn.textContent.trim().split('  ')[0]+'. (Changeable anytime.)';
   logSimple('🗓️','Sim chose Day-2 focus: <b>'+btn.dataset.choice+'</b>. Bob has noted it for tomorrow’s batch.');
   saveState();
 });
});
function setAsleep(v,silent){
 asleep=v;
 $('asleepBtn').innerHTML=v?'😴<span class="btnlabel"> Asleep</span>':'☀️<span class="btnlabel"> Awake</span>';
 $('asleepBtn').classList.toggle('on',v);
 $('asleepBtn').setAttribute('aria-pressed',v?'true':'false');
 if(!silent){
   if(v)logSimple('😴','Sim went to sleep. Bob’s body keeps living; his mind wakes only for meaningful events; the rest queues for morning.');
   else{
     logSimple('☀️','Sim woke up.'+(digestItems.length?' The morning digest has '+digestItems.length+' item(s) waiting.':' Nothing queued overnight.'));
     if(digestItems.length){$('digestCard').classList.add('flash');
       schedule(2.4,function(){$('digestCard').classList.remove('flash');});}
   }
 }
 refreshStatus();
}
$('asleepBtn').addEventListener('click',function(){setAsleep(!asleep);});
$('pauseBtn').addEventListener('click',function(){
 paused=!paused;
 $('pauseBtn').textContent=paused?'▶':'⏸';
 $('pauseBtn').setAttribute('aria-label',paused?'Resume':'Pause');
 $('pauseBtn').setAttribute('aria-pressed',paused?'true':'false');
 $('pausedTag').classList.toggle('show',paused);
});
$('dayBtn').addEventListener('click',function(){clockMin=10*60;logSimple('☀️','Island clock set to morning.');});
$('nightBtn').addEventListener('click',function(){clockMin=21*60+30;logSimple('🌙','Island clock set to night — lamps on, Bot’s antenna glowing.');});
$('polGift').addEventListener('change',function(){
 logSimple('🛡️','Policy updated: accept small gifts '+(this.checked?'<b>ON</b>':'<b>OFF</b>')+'.');saveState();});
$('polAvail').addEventListener('change',function(){
 logSimple('🛡️','Policy updated: share Sim’s availability '+(this.checked?'<b>ON</b>':'<b>OFF</b>')+'.');saveState();});

var KEYMAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
document.addEventListener('keydown',function(e){
 if(e.code==='Escape'&&chatOpen){setChatOpen(false);if(document.activeElement)document.activeElement.blur();return;}
 if(e.target&&e.target.tagName==='INPUT')return;
 if(e.code==='Enter'&&mode==='takeover'&&!chatOpen){e.preventDefault();setChatOpen(true,true);return;}
 if(KEYMAP[e.code]){keys[KEYMAP[e.code]]=true;if(mode==='takeover')e.preventDefault();}
 if(e.code==='KeyE'&&mode==='takeover')talkNearest();
 if(e.code==='KeyP')$('pauseBtn').click();
});
document.addEventListener('keyup',function(e){if(KEYMAP[e.code])keys[KEYMAP[e.code]]=false;});
/* --- Joystick --- */
function resetJoystick(){
 joy.x=0;joy.y=0;joy.mag=0;joy.active=false;
 var j=$('joystick'),k=$('joyKnob');
 if(j)j.classList.remove('active');
 if(k)k.style.transform='translate(-50%,-50%)';
}
(function(){
 var joyEl=$('joystick'),knob=$('joyKnob'),joyPointer=null;
 function joyMove(e){
   var r=joyEl.getBoundingClientRect();
   var dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
   var max=r.width/2-8,d=Math.hypot(dx,dy);
   if(d>max){dx=dx/d*max;dy=dy/d*max;d=max;}
   joy.x=max?dx/max:0;joy.y=max?dy/max:0;joy.mag=max?d/max:0;joy.active=true;
   knob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
 }
 joyEl.addEventListener('pointerdown',function(e){
   e.preventDefault();joyPointer=e.pointerId;
   try{joyEl.setPointerCapture(e.pointerId);}catch(err){}
   joyEl.classList.add('active');joyMove(e);
 });
 joyEl.addEventListener('pointermove',function(e){
   if(e.pointerId===joyPointer)joyMove(e);
 });
 function joyEnd(e){if(e.pointerId===joyPointer){joyPointer=null;resetJoystick();}}
 joyEl.addEventListener('pointerup',joyEnd);
 joyEl.addEventListener('pointercancel',joyEnd);
 joyEl.addEventListener('contextmenu',function(e){e.preventDefault();});
})();

/* --- Chat popup controls --- */
$('chatBtn').addEventListener('click',function(){setChatOpen(!chatOpen,true);});
$('chatClose').addEventListener('click',function(){setChatOpen(false);});
$('chatTakeBtn').addEventListener('click',function(){
 setMode('takeover');refreshChatUI();
 setTimeout(function(){$('sayInput').focus();},60);
});

/* --- Camera controls --- */
function setFollow(on){
 camFollow=on;
 $('followBtn').classList.toggle('on',on);
 $('followBtn').setAttribute('aria-pressed',on?'true':'false');
}
$('followBtn').addEventListener('click',function(){setFollow(!camFollow);});
$('recenterBtn').addEventListener('click',function(){recenterCamera();});
$('zoomInBtn').addEventListener('click',function(){
 var r=canvas.getBoundingClientRect();zoomAt(1.3,r.left+viewW/2,r.top+viewH/2);});
$('zoomOutBtn').addEventListener('click',function(){
 var r=canvas.getBoundingClientRect();zoomAt(1/1.3,r.left+viewW/2,r.top+viewH/2);});
canvas.addEventListener('wheel',function(e){
 e.preventDefault();
 zoomAt(Math.exp(-e.deltaY*0.0016),e.clientX,e.clientY);
},{passive:false});

/* --- Canvas tap / drag-pan / pinch --- */
var canvasPointers={},dragState=null,pinchState=null,lastTap={t:0,x:0,y:0};
function canvasTap(x,y){
 if(mode==='build'){tryPlaceAt(x,y);return;}
 var hit=null,hd=1e9;
 agents.forEach(function(a){var d=Math.hypot(a.x-x,(a.y-30)-y);if(d<hd){hd=d;hit=a;}});
 if(hit&&hd<52){selected=hit;refreshInspector(true);if(window.__mlShowInspector)window.__mlShowInspector();return;}
 var obj=nearestInteractable(x,y,1e9);
 if(obj&&Math.hypot(obj.cx-x,obj.cy-y)<obj.r){
   objectFlash={obj:obj,until:simTime+2.6};
   if(window.__mlShowObject)window.__mlShowObject(obj);
   if(mode==='takeover'){
     if(Math.hypot(bob.x-obj.cx,bob.y-obj.cy)<obj.r+34)performInteract(bob,obj,true);
     else{pendingInteract=obj;clickMark={x:obj.stand.x,y:obj.stand.y};setPath(bob,obj.stand.x,obj.stand.y);
       bob.stateLabel='Heading to '+obj.name+' (Sim in control)';}
   }else logSimple(obj.icon,'<b>'+obj.name+'</b> — '+obj.desc);
   return;
 }
 if(mode==='takeover'&&walkable(x,y)){pendingInteract=null;clickMark={x:x,y:y};setPath(bob,x,y);}
}
canvas.addEventListener('pointerdown',function(e){
 canvasPointers[e.pointerId]={x:e.clientX,y:e.clientY};
 try{canvas.setPointerCapture(e.pointerId);}catch(err){}
 var ids=Object.keys(canvasPointers);
 if(ids.length===2){
   var a=canvasPointers[ids[0]],b=canvasPointers[ids[1]];
   pinchState={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};
   dragState=null;
 }else if(ids.length===1){
   dragState={id:e.pointerId,sx:e.clientX,sy:e.clientY,camX:cam.x,camY:cam.y,moved:false,t:performance.now()};
 }
});
canvas.addEventListener('pointermove',function(e){
 var w=screenToWorld(e.clientX,e.clientY);
 if(e.pointerType==='mouse')hoverPos=w;
 if(!canvasPointers[e.pointerId])return;
 canvasPointers[e.pointerId]={x:e.clientX,y:e.clientY};
 var ids=Object.keys(canvasPointers);
 if(pinchState&&ids.length>=2){
   var a=canvasPointers[ids[0]],b=canvasPointers[ids[1]];
   var d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
   if(pinchState.d>0)zoomAt(d/pinchState.d,mx,my);
   cam.x-=(mx-pinchState.mx)/cam.zoom;cam.y-=(my-pinchState.my)/cam.zoom;clampCamera();
   pinchState={d:d,mx:mx,my:my};
   if(camFollow)setFollow(false);
   return;
 }
 if(dragState&&e.pointerId===dragState.id){
   var dx=e.clientX-dragState.sx,dy=e.clientY-dragState.sy;
   if(Math.hypot(dx,dy)>7)dragState.moved=true;
   if(dragState.moved){
     cam.x=dragState.camX-dx/cam.zoom;cam.y=dragState.camY-dy/cam.zoom;clampCamera();
     if(camFollow)setFollow(false);
   }
 }
});
function canvasPointerEnd(e,cancelled){
 delete canvasPointers[e.pointerId];
 if(Object.keys(canvasPointers).length<2)pinchState=null;
 if(dragState&&e.pointerId===dragState.id){
   var wasDrag=dragState.moved;dragState=null;
   if(!cancelled&&!wasDrag){
     var now=performance.now();
     if(now-lastTap.t<360&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<44){
       lastTap={t:0,x:0,y:0};recenterCamera();return;
     }
     lastTap={t:now,x:e.clientX,y:e.clientY};
     var w=screenToWorld(e.clientX,e.clientY);
     canvasTap(w.x,w.y);
   }
 }
}
canvas.addEventListener('pointerup',function(e){canvasPointerEnd(e,false);});
canvas.addEventListener('pointercancel',function(e){canvasPointerEnd(e,true);});
canvas.addEventListener('pointerleave',function(){hoverPos=null;});
canvas.addEventListener('dblclick',function(e){e.preventDefault();recenterCamera();});
canvas.addEventListener('contextmenu',function(e){
 e.preventDefault();
 var w=screenToWorld(e.clientX,e.clientY);
 eraseAt(w.x,w.y);
});
function talkNearest(){
 var obj=nearestInteractable(bob.x,bob.y,118);
 if(obj){objectFlash={obj:obj,until:simTime+2.6};performInteract(bob,obj,true);return;}
 var n=nearestOther(bob);
 if(n.d>150){say(bob,'Nobody close enough to chat… waddle closer!',2.6);return;}
 var o=n.agent;
 faceToward(bob,o.x,o.y);faceToward(o,bob.x,bob.y);
 say(bob,'Hi '+o.name+'! 🐯',2.8);
 if(!o.eventLock&&o.state!=='chat'){
   o.state='idle';o.timer=4;o.stateLabel='Chatting with Bob (Sim)';
   schedule(1.5,function(){say(o,GREETS[o.id]+' '+pick(LINES[o.id]),3.6);
     o.needs.social=clamp(o.needs.social+30,0,100);});
 }
 logSimple('💬','Sim (as Bob) talked to '+o.name+'.');
}
$('sayForm').addEventListener('submit',function(e){
 e.preventDefault();
 var text=$('sayInput').value.trim();
 if(!text||mode!=='takeover')return;
 $('sayInput').value='';
 say(bob,text,4);
 logSimple('💬','Sim (as Bob): “'+text.replace(/</g,'&lt;')+'”');
 var n=nearestOther(bob);
 if(n.d<170&&!n.agent.eventLock&&n.agent.state!=='chat'){
   var o=n.agent;faceToward(o,bob.x,bob.y);
   schedule(1.6,function(){say(o,pick(REPLIES),3.2);
     o.needs.social=clamp(o.needs.social+24,0,100);});
 }
 $('sayInput').focus();
});

/* ---------- Inspector & clock ---------- */
function moodOf(a){
 if(a.needs.social<30)return'Lonely — wants company';
 if(a.needs.energy<35)return'Sleepy';
 if(a.needs.fun>75&&a.needs.social>60)return'Content & sparkly ✨';
 if(a.needs.fun<35)return'A bit bored';
 return'Cozy';
}
function refreshInspector(force){
 var a=selected;
 $('inspName').textContent=a.name;
 $('inspOwner').textContent=a.owner;
 $('inspState').textContent=a.stateLabel;
 $('inspFacing').textContent=DIRNAME[a.face4||'down'];
 $('inspMood').textContent=moodOf(a);
 $('inspPers').textContent=a.pers;
 var face=$('inspFace');
 if(a.id==='bob')face.innerHTML='<img src="{{bob-portrait}}" alt="Bob — exact Muse portrait">';
 else if(a.id==='bot')face.innerHTML='<img src="{{bot-portrait}}" alt="Bot portrait">';
 else face.textContent=a.face;
 var rows=[['Social',a.needs.social,'#e56b9b'],['Energy',a.needs.energy,'#f2b33d'],['Fun',a.needs.fun,'#3e9b4f']];
 $('inspNeeds').innerHTML=rows.map(function(r){
   return '<div class="need"><span>'+r[0]+'</span><span class="needbar"><i style="width:'+
     Math.round(r[1])+'%;background:'+r[2]+'"></i></span><span>'+Math.round(r[1])+'</span></div>';
 }).join('');
}
function refreshClock(){
 var h=clockMin/60;
 $('clockTime').textContent=fmtClock(clockMin);
 $('clockIcon').textContent=(h>=6&&h<18.5)?'☀️':'🌙';
 $('clockPhase').textContent=h<5?'Deep night':h<7?'Dawn':h<11?'Morning':h<14?'Midday':
   h<17?'Afternoon':h<19.5?'Golden hour':h<22?'Evening':'Night';
}
