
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
   if(Math.random()<0.45){var fish=pick(['a tiny silver fish','a round, proud fish','a fish wearing pondweed like a hat']);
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
 if(byOwner||a.id==='bob'||a.id==='bot')
   logSimple(obj.icon,(byOwner?'Sim (as Bob)':a.name)+' → <b>'+obj.name+'</b>: '+line.replace(/</g,'&lt;'));
 refreshStatus();saveState();
}
/* ---------- Build mode ---------- */
var buildTool='flower',autoBuildT=26,hoverPos=null;
var TOOL_NAMES={flower:'flower patch 🌼',tree:'tree 🌳',sign:'sign 🪧',lamp:'lamp 🏮',gift:'gift box 🎁'};
function placeObject(type,x,y,by){
 if(placedObjects.length>=120)return null;
 var o={id:'o'+Date.now()+'-'+Math.floor(Math.random()*1e6),type:type,x:Math.round(x),y:Math.round(y),by:by};
 placedObjects.push(o);saveState();return o;
}
function reactToBuild(x,y,byName){
 var near=null,nd=1e9;
 agents.forEach(function(a){if(a.eventLock)return;var d=Math.hypot(a.x-x,a.y-y);if(d<nd){nd=d;near=a;}});
 if(near&&nd<340){faceToward(near,x,y);emote(near,'✨',2.4);
   say(near,pick(['Ooh! The island grows! ✨','New thing! I love new things.','That spot is perfect for that.','Beep of approval!']),3.2);}
}
function tryPlaceAt(x,y){
 x=snapTile(x);y=snapTile(y);
 if(buildTool==='erase'){eraseAt(x,y);return;}
 if(!insideIsland(x,y)||inWater(x,y)||!walkable(x,y)||Math.hypot(x-482,y-322)<104){
   logSimple('🔨','Can’t build there — needs open grass, away from water, houses and the plaza fountain.');
   return;
 }
 var o=placeObject(buildTool,x,y,'Sim');
 if(!o){logSimple('🔨','The island is full of lovely things (120 placed objects max). Erase something first.');return;}
 logSimple('🔨','Sim placed a <b>'+TOOL_NAMES[buildTool]+'</b> (snapped to the tile grid). The Muses notice…');
 reactToBuild(x,y,'Sim');
}
function eraseAt(x,y){
 var best=null,bd=52;
 placedObjects.forEach(function(o){var d=Math.hypot(o.x-x,o.y-y);if(d<bd){bd=d;best=o;}});
 if(!best){logSimple('🧽','Nothing placed there to erase.');return;}
 placedObjects=placedObjects.filter(function(o){return o!==best;});
 saveState();
 logSimple('🧽','Removed the '+TOOL_NAMES[best.type]+' (placed by '+best.by+').');
}
function autonomousBuild(){
 var builders=agents.filter(function(a){return (a.id==='bob'||a.id==='bot')&&!a.eventLock&&
   a.state!=='chat'&&!(a.id==='bob'&&mode==='takeover');});
 if(!builders.length||placedObjects.length>=120)return;
 var a=pick(builders),type=Math.random()<0.68?'flower':'gift';
 for(var i=0;i<24;i++){
   var x=snapTile(a.x+(Math.random()*170-85)),y=snapTile(a.y+(Math.random()*110-40));
   if(insideIsland(x,y)&&!inWater(x,y)&&walkable(x,y)&&Math.hypot(x-482,y-322)>110){
     placeObject(type,x,y,a.name);
     faceToward(a,x,y);emote(a,type==='flower'?'🌼':'🎁',2.6);
     say(a,type==='flower'?'I planted this for the island 🌼':'A gift, for whoever finds it 🎁',3.6);
     logSimple('🌱','<span class="chip g">Green</span><b>'+a.name+'</b> autonomously placed a '+
       TOOL_NAMES[type]+' — building is green-tier, no wake needed.');
     return;
   }
 }
}
