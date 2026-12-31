// The local demo has one owner session. Other residents never inherit its authority.
const localResident=bob;
const LEASE_MS=30000, IDLE_MS=60000, HELD_EVENT_MS=300000;
let controlTime=0, lease=null;

function isOwnerControlled(actor){
 return lease!==null && actor.id===lease.actorId;
}

function driverFor(actor){
 if(isOwnerControlled(actor))return 'owner';
 return actor===localResident && pendingEvent?.stage==='deciding'?'scripted':'ambient';
}

function controllerView(actor){
 if(isOwnerControlled(actor)){
   return {driver:'owner',presence:'owner_controlled',
     remaining:Math.ceil((lease.idleAt-controlTime)/1000)};
 }
 const watching=actor===localResident && !asleep;
 return {
   driver:driverFor(actor),
   presence:watching?'owner_present':'autonomous'
 };
}

function noteOwnerInput(){
 if(!lease)return;
 lease.expiresAt=controlTime+LEASE_MS;
 lease.idleAt=controlTime+IDLE_MS;
}

// Elapsed real time is injected by the host. A late heartbeat cannot revive a lease.
function advanceControlTime(ms,heartbeat=false){
 if(!Number.isFinite(ms)||ms<0)throw new Error('Invalid elapsed time');
 controlTime+=ms;
 if(lease){
   if(controlTime>=lease.idleAt)changeControl('watch','idle');
   else if(controlTime>=lease.expiresAt)changeControl('watch','disconnected');
   else if(heartbeat){
     lease.expiresAt=controlTime+LEASE_MS;
     if(!paused && (steering.x||steering.y))noteOwnerInput();
   }
 }
 if(pendingEvent?.stage==='held' && controlTime>=pendingEvent.expiresAt)expireHeldEvent();
}

function trackOwnerOutcome(event){
 if(!lease||event.controller!=='owner'||event.actorId!==lease.actorId)return;
 noteOwnerInput();
 if(event.action==='say'||event.action==='reply'||event.action==='greet')lease.messages++;
 if(event.action==='interact')lease.interactions++;
 lease.coins+=event.coinDelta;
}

function changeControl(next,reason='manual'){
 if(!['watch','build','takeover'].includes(next)||mode===next)return;
 const previous=mode, actor=localResident;
 mode=next;
 ownerGeneration++;
 clickMark=null;
 pendingInteract=null;
 steering={x:0,y:0,mag:0};
 if(next==='takeover'||previous==='takeover'){
   controlGeneration++;
   if(actor.chatWith)endChat(actor);
   if(actor.state==='sleep')actor.emoteT=0;
   actor.path=[];actor.targetPlace=null;actor.moving=false;actor.stuckT=0;
   actor.previousX=actor.x;actor.previousY=actor.y;
   actor.state='idle';actor.timer=1.2;actor.stateLabel='Daydreaming';
   if(next==='takeover'){
     lease={actorId:actor.id,messages:0,interactions:0,coins:0};
     noteOwnerInput();
     actor.stateLabel='Sim is playing';
     holdScenario();
   }else{
     const {messages,interactions,coins}=lease;
     lease=null;
     const summary={actorId:actor.id,reason,messages,interactions,coins};
     emitEffect('handoff',summary);
     if(messages||interactions){
       addDigest('note','Sim played as '+actor.name+' and sent '+messages+
         (messages===1?' greeting or message':' greetings or messages')+
         '. Object interactions totaled '+interactions+'. The coin balance changed by '+coins+'.');
       emitEffect('save');
     }
     resumeScenario();
   }
 }
 emitEffect('mode',next,previous,reason);
}
