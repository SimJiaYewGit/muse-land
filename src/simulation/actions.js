// Local action boundary. The host binds identity separately from action data.
// Bindings are in-process references, never credentials for a remote client.
const bindings = new WeakSet();
const pendingActions = [];
const receipts = new Map();
const facts = [];
let requestSerial = 0, actionSequence = 0, controlGeneration = 0, ownerGeneration = 0;
let steering = {x:0,y:0,mag:0};

function generationFor(actor,kind){
 return kind==='owner'?ownerGeneration:actor===localResident?controlGeneration:0;
}
function bindController(actor, kind){
 if(!agents.includes(actor) || !['owner','ambient','scripted','muse'].includes(kind))
   throw new Error('Unknown local controller');
 if(kind==='owner' && actor!==localResident)throw new Error('No owner session for this resident');
 const source=Object.freeze({actorId:actor.id,kind,generation:generationFor(actor,kind)});
 bindings.add(source);
 return source;
}

// Commands use flat scalar fields. Copy at ingress so the sender cannot edit queued work.
function enqueueAction(source,action,args={},requestId='local-'+(++requestSerial)){
 if(!bindings.has(source))throw new Error('Unbound controller');
 if(typeof requestId!=='string'||!requestId.trim()||requestId.length>100)
   throw new Error('Invalid request ID');
 if(typeof action!=='string'||!args||typeof args!=='object'||Array.isArray(args))
   throw new Error('Invalid command');
 const fields=Object.keys(args).sort();
 const data=Object.freeze(Object.fromEntries(fields.map(key=>[key,args[key]])));
 const key=JSON.stringify([source.kind,source.actorId,requestId]);
 const prior=receipts.get(key);
 if(prior){
   const same=action===prior.action && fields.length===Object.keys(prior.args).length &&
     fields.every(k=>Object.hasOwn(prior.args,k)&&Object.is(data[k],prior.args[k]));
   return same?prior.handle:{result:{ok:false,reason:'request-conflict'}};
 }
 const ticket={source,action,args:data,requestId,sequence:++actionSequence,result:null};
 ticket.handle=Object.freeze({get result(){return ticket.result;}});
 pendingActions.push(ticket);
 receipts.set(key,ticket);
 return ticket.handle;
}

function processActions(){
 const batch=pendingActions.splice(0);
 for(const ticket of batch){
   const {source,action,args,requestId,sequence}=ticket;
   const actor=agents.find(a=>a.id===source.actorId);
   const before=coins;
   const outcome=applyAction(source,actor,action,args);
   if(typeof outcome==='string'){
     ticket.result=Object.freeze({ok:false,reason:outcome});
     continue;
   }
   const event=Object.freeze({
     version:1,id:'event-'+sequence,sequence,tick:tickNumber,requestId,action,
     actorId:actor.id,controller:source.kind,generation:source.generation,
     coinDelta:coins-before,...outcome
   });
   trackOwnerOutcome(event);
   facts.push(event);
   publishOutcome(event);
   if(facts.length>256)facts.shift();
   ticket.result=Object.freeze({ok:true,event});
 }
 // Bounded retry window in this local session. No personal chat in public views.
 while(receipts.size>1024)receipts.delete(receipts.keys().next().value);
}

// Project accepted outcomes once. Retries only read the receipt.
function publishOutcome(event){
 switch(event.type){
   case 'ObjectPlaced':
   case 'ObjectRemoved':
     emitEffect('buildEvent',event);
     emitEffect('save');
     break;
   case 'ObjectInteracted':
   case 'ScenarioResolved':
     emitEffect('status');
     emitEffect('save');
     break;
 }
}

function recentEvents(){return facts.slice();}

// Local inputs can be applied between ticks for immediate UI feedback, in FIFO order.
function dispatchAction(source,action,args,requestId){
 const ticket=enqueueAction(source,action,args,requestId);
 processActions();
 return ticket.result;
}

function residentAction(actor,action,args){
 return dispatchAction(bindController(actor,'ambient'),action,args);
}

function ownerAction(action,args){
 const result=dispatchAction(bindController(localResident,'owner'),action,args);
 if(!result.ok){
   const messages={
     occupied:'That tile is already occupied.',
     blocked:'Choose open grass away from water, buildings and the fountain.',
     access:'Leave room for residents, entrances and activity routes.',
     full:'The island is full. Erase an object first.',
     missing:'There is nothing here to erase.',
     range:'Move a little closer first.',
     forbidden:'Switch modes to use this action.'
   };
   emitEffect('log','⚠️',messages[result.reason]||'That action is unavailable.');
 }
 return result;
}

const fieldsByAction={
 visit:['peer'],guide:Object.keys(defaultGuidance),suggestGoal:['place','visits'],cancelGoal:[],
 place:['type','column','row'], erase:['id'], move:['x','y','placeId','target'],
 steer:['x','y','mag'], interact:['target'], say:['text'], greet:[], reply:['scenarioId','text'],
 emote:['symbol'], decide:['scenarioId']
};
function applyAction(source,actor,action,args){
 if(!actor)return 'unknown-actor';
 if(source.generation!==generationFor(actor,source.kind))return 'stale';
 const owner=source.kind==='owner';
 if(action==='visit'){
   if(!owner||actor!==localResident||mode!=='watch')return 'forbidden';
   if(Object.keys(args).some(k=>k!=='peer'))return 'invalid';
   return requestVisit(actor,args.peer);
 }
 if(['guide','suggestGoal','cancelGoal'].includes(action)){
   if(!owner||actor!==localResident)return 'forbidden';
   if(Object.keys(args).some(key=>!fieldsByAction[action].includes(key)))return 'invalid';
   return guidanceAction(actor,action,args);
 }
 const building=action==='place'||action==='erase';
 if(owner && mode!==(building?'build':'takeover'))return 'forbidden';
 if(!owner && isOwnerControlled(actor))return 'controlled';
 if(source.kind==='ambient'&&actor.state==='sleep'&&islandPeriod(actor)==='night')return 'busy';
 if(!owner && driverFor(actor)==='scripted' && action!=='decide')return 'busy';
 if(actor.eventLock)return 'busy';
 if(!Object.hasOwn(fieldsByAction,action) ||
    Object.keys(args).some(k=>!fieldsByAction[action].includes(k)))return 'invalid';
 if(building)return applyBuild(actor,owner,action,args);
 switch(action){
   case 'steer': {
     const {x,y,mag}=args;
     if(!owner)return 'forbidden';
     if(![x,y,mag].every(Number.isFinite)||Math.abs(x)>1||Math.abs(y)>1||mag<0||mag>1)return 'invalid';
     steering={x,y,mag};
     return {type:'SteeringChanged',x,y,mag};
   }
   case 'move': {
     const {x,y,target,placeId}=args;
     if(!Number.isFinite(x)||!Number.isFinite(y)||!inMap(x,y))return 'invalid';
     if(!walkable(x,y))return 'blocked';
     const place=PLACES.find(p=>p.id===placeId);
     if(placeId!==undefined && (!place||owner||Math.hypot(x-place.x,y-place.y)>TILE))return 'invalid';
     if(target!==undefined && (!owner||!interactableById(target)))return 'invalid';
     const path=routeTo(actor,{x,y});
     if(!path)return 'blocked';
     if(actor.chatWith)endChat(actor);
     actor.path=path;
     if(owner){
       clickMark={x,y};
       pendingInteract=target?{source,target}:null;
     }else{
       actor.targetPlace=place||null;
       actor.state='walk';
       actor.stateLabel=place?'Wandering to '+place.name:'Wandering the island';
     }
     return {type:'MovementStarted',x,y};
   }
   case 'interact': {
     const obj=interactableById(args.target);
     if(!obj)return 'invalid';
     // The pond is reachable from the shore. Other objects use the E-key radius.
     if(Math.hypot(actor.x-obj.cx,actor.y-obj.cy)>Math.max(118,obj.r+65))return 'range';
     if(owner){clickMark=null;pendingInteract=null;}
     performInteract(actor,obj,owner);
     return {type:'ObjectInteracted',target:obj.id};
   }
   case 'reply': {
     if(!owner)return 'forbidden';
     if(!pendingEvent || pendingEvent.stage!=='held' || pendingEvent.id!==args.scenarioId)return 'expired';
     if(typeof args.text!=='string'||!args.text.trim()||args.text.length>90)return 'invalid';
     speakAsOwner(args.text.trim());
     emitEffect('stage','Sim replied as Bob. No automatic reply or gift transfer.');
     finishScenario();
     return {type:'OwnerReplied',scenarioId:args.scenarioId};
   }
   case 'say': {
     if(typeof args.text!=='string'||!args.text.trim()||args.text.length>90)return 'invalid';
     if(owner)speakAsOwner(args.text.trim());
     else say(actor,args.text.trim(),3.2);
     return {type:'ResidentSpoke'};
   }
   case 'greet':
     if(!owner)return 'forbidden';
     greetNearest();
     return {type:'GreetingAttempted'};
   case 'emote':
     if(typeof args.symbol!=='string'||!args.symbol.trim()||args.symbol.length>12)return 'invalid';
     emote(actor,args.symbol,2);
     return {type:'ResidentEmoted',symbol:args.symbol};
   case 'decide':
     if(source.kind!=='scripted'||actor!==localResident)return 'forbidden';
     if(!pendingEvent||pendingEvent.id!==args.scenarioId||pendingEvent.stage!=='deciding')return 'expired';
     pendingEvent.stage='resolved';
     decideEvent(pendingEvent);
     return {type:'ScenarioResolved',scenarioId:args.scenarioId,kind:pendingEvent.kind};
 }
}
