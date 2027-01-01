// All durations here are simulation seconds. The host supplies elapsed milliseconds.
const STEP_MS = 50;
const STEP_DT = STEP_MS / 1000;
const AMBIENT_STEPS = 5;
const AMBIENT_DT = STEP_DT * AMBIENT_STEPS;
let tickNumber = 0;
let remainderMs = 0;
let effects = [];

function emitEffect(type, ...args){
 effects.push({type, args});
}
function takeEffects(){
 const ready = effects;
 effects = [];
 return ready;
}

function stepWorld(){
 tickNumber++;
 simTime = tickNumber * STEP_MS / 1000;
 clockMin = (clockMin + STEP_DT * 1.5) % 1440;
 const ambient = tickNumber % AMBIENT_STEPS === 0;
 processActions();
 for(let i=scheduleQ.length-1;i>=0;i--){
   if(scheduleQ[i].at <= simTime + 1e-9){
     const job = scheduleQ.splice(i,1)[0];
     job.fn();
   }
 }
 if(simTime >= nextPollAt)pollTick();
 if(ambient){
   autoBuildT -= AMBIENT_DT;
   if(autoBuildT<=0){
     autoBuildT=38+randomUnit()*26;
     autonomousBuild();
   }
 }
 for(const a of agents){
   a.previousX=a.x;
   a.previousY=a.y;
   updateAgent(a,STEP_DT,ambient);
 }
 for(const a of agents)if(a.outing?.pair[0]===a)updateOuting(a.outing);
}

function advanceWorld(elapsedMs,heartbeat=false){
 advanceControlTime(elapsedMs,heartbeat);
 if(paused)return;
 // Limit work after a stall. The browser driver discards hidden-tab time.
 remainderMs += clamp(elapsedMs,0,250);
 while(remainderMs >= STEP_MS-1e-7){
   remainderMs = Math.max(0,remainderMs-STEP_MS);
   stepWorld();
 }
}

// Only renderable data crosses this boundary. No paths, chat partners or policy.
function islandView(){
 const alpha = remainderMs / STEP_MS;
 return {
   mode, simTime, clockMin, clickMark:clickMark && {...clickMark},
   questionFrom:pendingEvent?.stage==='held'?pendingEvent.ev.actor:null,
   time:Math.max(0,simTime-STEP_DT+alpha*STEP_DT),
   placed:placedObjects.map(({id,type,x,y})=>({id,type,x,y})),
   agents:agents.map(a=>{
     const blend = Math.hypot(a.x-a.previousX,a.y-a.previousY)<TILE;
     return {
       id:a.id, name:a.name, color:a.color, face4:a.face4, moving:a.moving,
       control:controllerView(a),
       walkPh:a.walkPh, blinkPh:a.blinkPh, waveT:a.waveT,
       bubble:a.bubble, bubbleT:a.bubbleT, emote:a.emote, emoteT:a.emoteT,
       x:blend?lerp(a.previousX,a.x,alpha):a.x,
       y:blend?lerp(a.previousY,a.y,alpha):a.y
     };
   })
 };
}
