/* ---------- Simulation update ---------- */
function moveAlongPath(a,dt,speedMul){
 if(!a.path.length){a.moving=false;return true;}
 var target=a.path[0],dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy);
 if(d<=a.speed*(speedMul||1)*dt&&walkable(target.x,target.y)){
   a.x=target.x;a.y=target.y;a.path.shift();return a.path.length===0;
 }
 var sp=a.speed*(speedMul||1),vx=dx/d*sp*dt,vy=dy/d*sp*dt;
 var nx=a.x+vx,ny=a.y+vy,moved=false;
 if(walkable(nx,ny)){a.x=nx;a.y=ny;moved=true;}
 else if(walkable(nx,a.y)){a.x=nx;moved=true;}
 else if(walkable(a.x,ny)){a.y=ny;moved=true;}
 else{
   // slide around the obstacle; give up on this waypoint if truly stuck
   a.stuckT=(a.stuckT||0)+dt;
   var px=-dy/d*sp*dt,py=dx/d*sp*dt;
   if(walkable(a.x+px,a.y+py)){a.x+=px;a.y+=py;moved=true;}
   else if(walkable(a.x-px,a.y-py)){a.x-=px;a.y-=py;moved=true;}
   if(a.stuckT>2.2){a.path.shift();a.stuckT=0;return a.path.length===0;}
 }
 if(moved){a.stuckT=0;a.dir=dirFromVec(dx,dy);a.face4=face4FromVec(dx,dy);a.walkPh+=dt*9;a.moving=true;}
 else a.moving=false;
 return false;
}
function nearestOther(a){
 var best=null,bd=1e9;
 agents.forEach(function(o){if(o!==a){var d=dist(a,o);if(d<bd){bd=d;best=o;}}});
 return{agent:best,d:bd};
}
function updateAgent(a,dt,ambient){
 if(a.goal?.status==='active'&&simTime>=a.goal.until)a.goal.status='expired';
 if(a.bubbleT>0){a.bubbleT-=dt;if(a.bubbleT<=0)a.bubble=null;}
 if(a.emoteT>0)a.emoteT-=dt;
 if(a.waveT>0)a.waveT-=dt;
 const resting=a.state==='sleep'||a.state==='home';
 if(!resting)a.needs.social=clamp(a.needs.social-dt*(0.26+0.4*effectiveTrait(a,'sociability')),0,100);
 a.needs.energy=clamp(a.needs.energy-dt*(a.moving?0.28:0.16),0,100);
 if(!resting)a.needs.fun=clamp(a.needs.fun-dt*0.3,0,100);
 if(a.socialCd>0)a.socialCd-=dt;
 if(isOwnerControlled(a)){updateBobTakeover(dt);return;}
 if(driverFor(a)==='scripted'){a.moving=false;return;}
 if(a.eventLock){
   if(a.state==='event'){
     var done=moveAlongPath(a,dt,1.75);
     if(pendingEvent&&pendingEvent.kind==='walkpast'){
       const visit=pendingEvent;
       if(visit.stage==='approach'){
         visit.stageT+=dt;
         if(dist(pico,bob)<78)walkPastNear(visit);
         else if(done||visit.stageT>=14){
           emitEffect('stage','Pico stayed out of greeting range. No question or wake-up.');
           finishWalkPast();
         }
       }
     }else if(pendingEvent&&pendingEvent.stage==='approach'){
       pendingEvent.stageT+=dt;
       // keep heading for Bob if he moved (takeover)
       if(pendingEvent.stageT>0.8&&dist(bot,bob)>70&&!bot.path.length)
         approachResident(bot,bob,52,6);
       if(dist(bot,bob)<72||pendingEvent.stageT>14){
         if(dist(bot,bob)>=72){
           emitEffect('stage','Bot could not reach Bob. No question sent.');
           bot.path=[];bot.moving=false;
           finishScenario();
           return;
         }
         bot.path=[];bot.moving=false;arriveEvent(pendingEvent);
       }
     }
   }else a.moving=false;
   return;
 }
 // The current period takes effect after a conversation, event or takeover ends.
 if(a.state!=='chat'&&a.period!==islandPeriod(a)){
   beginRoutine(a);
   return;
 }
 switch(a.state){
  case 'home':
  case 'sleep':
   a.needs.energy=clamp(a.needs.energy+dt*(a.state==='sleep'?1.5:0.6),0,100);
   if(a.state==='sleep'&&a.emoteT<=0)emote(a,'💤',5);
   break;
  case 'idle':
   a.moving=false;a.timer-=dt;
   if(!ambient)break;
   if(!homeTime(a.period)&&a.needs.energy>=38&&a.needs.social<companyThreshold(a)&&a.socialCd<=0){
     const friend=socialTarget(a);
     if(friend){
       a.state='seek';a.seekTarget=friend;a.seekTimer=0;
       a.lastChoice='Seeking '+friend.name+' for company because social needs are low.';
       a.stateLabel='Feeling social — seeking '+friend.name;
       break;
     }
   }
   if(a.timer<=0)beginRoutine(a);
   break;
  case 'walk':
   if(moveAlongPath(a,dt,1)){
     if(a.targetPlace?.id===a.routine.home&&homeTime(a.period)){
       restAtHome(a);
       break;
     }
     if(a.targetPlace){
       a.recentPlaces.unshift(a.targetPlace.id);
       a.recentPlaces.length=Math.min(3,a.recentPlaces.length);
     }
     a.state='activity';a.timer=4+randomUnit()*6;
     const funBefore=a.needs.fun;
     if(a.targetPlace&&a.targetPlace.interact){
       if(residentAction(a,'interact',{target:a.targetPlace.interact}).ok)
         recordVisit(a,a.targetPlace,funBefore);
     }else if(a.targetPlace){a.stateLabel=a.targetPlace.act;emote(a,a.targetPlace.emote,2.6);
       a.needs.fun=clamp(a.needs.fun+16,0,100);
       recordVisit(a,a.targetPlace,funBefore);
     }
     else a.stateLabel='Enjoying the view';
   }
   break;
  case 'activity':
   a.moving=false;a.timer-=dt;
   a.needs.fun=clamp(a.needs.fun+dt*1.6,0,100);
   a.needs.energy=clamp(a.needs.energy+dt*0.12,0,100);
   if(ambient&&randomUnit()<AMBIENT_DT*0.05)residentAction(a,'emote',{symbol:pick(['♪','✦','♥','~'])});
   if(a.needs.social<companyThreshold(a)-4&&a.socialCd<=0){a.timer=0;}
   if(a.timer<=0){a.state='idle';a.timer=0.6+randomUnit()*1.6;a.stateLabel='Daydreaming';}
   break;
  case 'seek':{
   var tgt=a.seekTarget;
   if(!tgt||tgt.outing||driverFor(tgt)==='scripted'||tgt.eventLock||homeTime(islandPeriod(tgt))||tgt.state==='sleep'||(tgt.state==='chat'&&tgt.chatWith!==a)){
     a.state='idle';a.timer=2;a.socialCd=8;a.stateLabel='Daydreaming';break;}
   a.seekTimer-=dt;
   if(a.seekTimer<=0){a.seekTimer=0.6;
     var ang=Math.atan2(a.y-tgt.y,a.x-tgt.x);
     approachResident(a,tgt,Math.cos(ang)*54,Math.sin(ang)*30+8);}
   moveAlongPath(a,dt,1.12);
   if(dist(a,tgt)<66){
     a.path=[];a.moving=false;
     if(isOwnerControlled(tgt)){
       faceToward(a,bob.x,bob.y);say(a,GREETS[a.id]+' '+pick(LINES[a.id]),4);
       a.needs.social=clamp(a.needs.social+42,0,100);a.socialCd=socialBreak(a);
       a.state='idle';a.timer=3.5;a.stateLabel='Visiting Bob (Sim is driving)';
       emitEffect('log','💬',a.name+' came to chat with Bob while Sim is in control.');
     }else if(tgt.state!=='chat'&&!tgt.eventLock){startChat(a,tgt);}
     else{a.state='idle';a.timer=2.5;a.stateLabel='Waiting for '+tgt.name;}
   }
   break;}
  case 'chat':{
   a.moving=false;
   if(a.chatLines.length){
     a.chatTimer-=dt;
     if(a.chatTimer<=0){
       var line=a.chatLines.shift();
       residentAction(line.who,'say',{text:line.text});
       faceToward(line.who,(line.who===a?a.chatWith:a).x,(line.who===a?a.chatWith:a).y);
       if(randomUnit()<0.4)emote(line.who,pick(['♥','♪','✦']),1.8);
       a.chatTimer=3.2;
       if(!a.chatLines.length){
         const conversation=a.chatLines,partner=a.chatWith,topics=a.chatTopics;
         schedule(3.4,function(){
           if(a.state==='chat'&&a.chatLines===conversation&&a.chatWith===partner&&partner.chatWith===a)
             finishSocialChat(a,partner,topics);
         });
       }
     }
   }
   break;}
  default:a.state='idle';a.timer=1;
 }
 // spontaneous greeting when passing close
 if(ambient&&a.state==='walk'&&randomUnit()<AMBIENT_DT*0.25){
   var near=nearestOther(a);
   if(near.d<58&&near.agent.state!=='chat'&&!near.agent.eventLock&&a.socialCd<=0){
     a.waveT=1.4;emote(a,'👋',1.8);a.socialCd=20;
   }
 }
}
function updateBobTakeover(dt){
 var dx=steering.x,dy=steering.y,joyMag=steering.mag;
 if(dx||dy){
   clickMark=null;bob.path=[];pendingInteract=null;
   var m=Math.hypot(dx,dy),sp=joyMag?118*(0.45+0.55*joyMag):118;
   var nx=bob.x+dx/m*sp*dt,ny=bob.y+dy/m*sp*dt;
   if(walkable(nx,ny)){bob.x=nx;bob.y=ny;}
   else if(walkable(nx,bob.y))bob.x=nx;
   else if(walkable(bob.x,ny))bob.y=ny;
   bob.dir=dirFromVec(dx,dy);bob.face4=face4FromVec(dx,dy);
   bob.walkPh+=dt*10*(joyMag?0.55+0.45*joyMag:1);bob.moving=true;
   bob.stateLabel='Exploring (Sim in control)';
 }else if(bob.path.length){
   if(moveAlongPath(bob,dt,1.9)){clickMark=null;
     if(pendingInteract){var pi=pendingInteract;pendingInteract=null;dispatchAction(pi.source,'interact',{target:pi.target});}
     else bob.stateLabel='Looking around (Sim in control)';}
   else bob.stateLabel='Waddling there (Sim in control)';
 }else{bob.moving=false;bob.stateLabel='Looking around (Sim in control)';}
}
