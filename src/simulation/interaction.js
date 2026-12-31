/* ---------- Object interactions (world-as-data) ---------- */
var NOTICES=[
 '“Saturday picnic — bring snacks. — Bob 🧺”',
 '“Yabi’s plot is reserved. Water the future. — Bot 🤖”',
 '“Build mode is open. Plant something kind. (Green tier)”',
 '“Lost: one shiny bottle cap. Reward: gratitude. — Pico”',
 '“Peach buns at Momo’s, while they last. 🍑”'];
var noticeIdx=0,pendingInteract=null;
function interactableById(id){for(var i=0;i<INTERACTABLES.length;i++)if(INTERACTABLES[i].id===id)return INTERACTABLES[i];return null;}
function nearestInteractable(x,y,maxD){
 var best=null,bd=maxD||1e9;
 INTERACTABLES.forEach(function(o){var d=Math.hypot(o.cx-x,o.cy-y);if(d<bd){bd=d;best=o;}});
 return best;
}
function performInteract(a,obj,byOwner){
 if(!obj||a.eventLock)return;
 a.path=[];a.moving=false;a.state='activity';a.timer=4.6;
 faceToward(a,obj.face.x,obj.face.y);
 var line='',label='';
 if(obj.id==='pond'){
   label='Fishing at the pond';emote(a,'🎣',3);
   if(randomUnit()<0.45){var fish=pick(['a tiny silver fish','a round, proud fish','a fish wearing pondweed like a hat']);
     line='I caught '+fish+'! 🐟';a.needs.fun=clamp(a.needs.fun+18,0,100);
     if(a.id==='bob'){coins+=3;line+=' (+3 coins for the island fund)';}}
   else line=pick(['The fish are thinking about it…','Shh. Professional fishing face.','One nibble! …It was the wind.']);
 }else if(obj.id==='picnic'){
   label='Snacking at the picnic blanket';emote(a,'♥',3);
   a.needs.energy=clamp(a.needs.energy+22,0,100);a.needs.fun=clamp(a.needs.fun+10,0,100);
   line=a.id==='bot'?'Snack protocol: delicious. Beep. 🧺':pick(['Picnic snacks restore the soul.','One more biscuit. For morale.','Sitting is a top-tier activity.']);
 }else if(obj.id==='signpost'){
   label='Reading the signpost';emote(a,'🪧',3);
   line='Notice board: '+NOTICES[noticeIdx++%NOTICES.length];
   a.needs.fun=clamp(a.needs.fun+8,0,100);
 }else if(obj.id==='shop'){
   label='Browsing the shop stall';emote(a,'🛍️',3);
   a.needs.fun=clamp(a.needs.fun+12,0,100);
   if(byOwner&&a.id==='bob'&&coins>=5){coins-=5;a.needs.energy=clamp(a.needs.energy+16,0,100);
     line='One berry bun, please! (−5 coins, worth it) 🫐';}
   else line=a.id==='bot'?'Browsing… the apples have excellent specs. 🍎'
     :pick(['Just browsing! (Spending needs Sim’s okay.)','Ooh, shiny. Window-shopping only.','The shopkeeper nods approvingly.']);
 }
 a.stateLabel=label;say(a,line,4.2);
 if(byOwner)emitEffect('activity',obj.id,line);
 if(byOwner||a.id==='bob'||a.id==='bot')
   emitEffect('log',obj.icon,(byOwner?'Sim (as Bob)':a.name)+' → <b>'+obj.name+'</b>: '+line.replace(/</g,'&lt;'));
}
/* ---------- Build mode ---------- */
var autoBuildT=26;
var TOOL_NAMES={flower:'flower patch 🌼',tree:'tree 🌳',sign:'sign 🪧',lamp:'lamp 🏮',gift:'gift box 🎁'};
function applyBuild(actor,owner,action,args){
 if(action==='erase'){
   if(!owner)return 'forbidden';
   if(typeof args.id!=='string'||!args.id)return 'missing';
   const index=placedObjects.findIndex(o=>o.id===args.id);
   if(index<0)return 'missing';
   const [removed]=placedObjects.splice(index,1);
   return {type:'ObjectRemoved',objectId:removed.id,item:removed.type,x:removed.x,y:removed.y};
 }
 const {type,column,row}=args;
 if(typeof type!=='string'||!Object.hasOwn(TOOL_NAMES,type)||
    !Number.isInteger(column)||!Number.isInteger(row))return 'invalid';
 const x=(column+0.5)*TILE,y=(row+0.5)*TILE;
 if(!inMap(x,y))return 'invalid';
 if(!owner){
   if(type!=='flower'&&type!=='gift')return 'forbidden';
   if(Math.hypot(x-actor.x,y-actor.y)>128)return 'range';
 }
 if(placedObjects.some(o=>o.x===x&&o.y===y))return 'occupied';
 if(!walkable(x,y)||Math.hypot(x-482,y-322)<104)return 'blocked';
 if(placedObjects.length>=120)return 'full';
 if(type!=='flower'&&placementRisk({type,x,y}))return 'access';
 const o={id:nextObjectId(),type,x,y,by:owner?'Sim':actor.name};
 placedObjects.push(o);
 if(type!=='flower'){
   for(const a of agents){
     const goal=a.path.at(-1);
     if(goal)a.path=routeTo(a,goal)||a.path;
   }
 }
 if(owner){
   reactToBuild(x,y);
 }else{
   faceToward(actor,x,y);
   emote(actor,type==='flower'?'🌼':'🎁',2.6);
   say(actor,type==='flower'?'I planted this for the island 🌼':'A gift, for whoever finds it 🎁',3.6);
 }
 return {type:'ObjectPlaced',objectId:o.id,item:type,column,row,x,y};
}
function reactToBuild(x,y){
 var near=null,nd=1e9;
 agents.forEach(function(a){if(a.eventLock||driverFor(a)!=='ambient')return;var d=Math.hypot(a.x-x,a.y-y);if(d<nd){nd=d;near=a;}});
 if(near&&nd<340){faceToward(near,x,y);emote(near,'✨',2.4);
   say(near,pick(['Ooh! The island grows! ✨','New thing! I love new things.','That spot is perfect for that.','Beep of approval!']),3.2);}
}
function autonomousBuild(){
 const available=agents.filter(a=>(a.id==='bob'||a.id==='bot')&&!a.eventLock&&
   !homeTime(islandPeriod(a))&&driverFor(a)==='ambient');
 if(!available.length||placedObjects.length>=120)return;
 const builders=available.filter(a=>a.state!=='chat');
 // Let conversations finish before retrying a missed daytime build opportunity.
 if(!builders.length){autoBuildT=8;return;}
 var a=pick(builders),type=randomUnit()<0.68?'flower':'gift';
 for(var i=0;i<24;i++){
   var x=snapTile(a.x+(randomUnit()*170-85)),y=snapTile(a.y+(randomUnit()*110-40));
   if(residentAction(a,'place',{type,column:tileIndex(x),row:tileIndex(y)}).ok)return;
 }
}

function greetNearest(){
 var n=nearestOther(bob);
 if(n.d>150){say(bob,'Nobody close enough to chat… waddle closer!',2.6);return;}
 var o=n.agent;
 if(o.state==='sleep'){say(bob,'I’ll let '+o.name+' rest.',3);return;}
 faceToward(bob,o.x,o.y);faceToward(o,bob.x,bob.y);
 say(bob,'Hi '+o.name+'! 🐯',2.8);
 if(!o.eventLock&&o.state!=='chat'){
   o.state='idle';o.timer=4;o.stateLabel='Chatting with Bob (Sim)';
   schedule(1.5,function(){if(!residentAction(o,'say',{text:GREETS[o.id]+' '+pick(LINES[o.id])}).ok)return;
     o.needs.social=clamp(o.needs.social+30,0,100);});
 }
 emitEffect('log','💬','Sim (as Bob) talked to '+o.name+'.');
}
function speakAsOwner(text){
 say(bob,text,4,'owner');
 emitEffect('log','💬','Sim (as Bob): “'+text.replace(/</g,'&lt;')+'”');
 var n=nearestOther(bob);
 if(n.d<170&&!n.agent.eventLock&&n.agent.state!=='chat'&&n.agent.state!=='sleep'){
   var o=n.agent;faceToward(o,bob.x,bob.y);
   schedule(1.6,function(){if(!residentAction(o,'say',{text:smallTalk(o)}).ok)return;
     o.needs.social=clamp(o.needs.social+24,0,100);});
 }
}
