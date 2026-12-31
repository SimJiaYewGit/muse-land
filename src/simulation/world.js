var randomState=islandSeed>>>0;
function randomUnit(){
 randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;
 return randomState/4294967296;
}
function startResidents(){
 goToPlace(bob,PLACES[2]);goToPlace(bot,PLACES[0]);
 goToPlace(momo,PLACES[10]);goToPlace(pico,PLACES[7]);
}
var objectSerial=0;
function nextObjectId(){
 var id;
 do {id='o'+islandSeed+'-'+(++objectSerial);}
 while(placedObjects.some(function(o){return o.id===id;}));
 return id;
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function lerp(a,b,t){return a+(b-a)*t;}
function pick(arr){return arr[Math.floor(randomUnit()*arr.length)];}
function fmtClock(mins){var h=Math.floor(mins/60)%24,m=Math.floor(mins%60);return (h<10?'0':'')+h+':'+(m<10?'0':'')+m;}

/* ---------- Facing: 4-direction pixel sprites (dominant axis) ---------- */
var DIRS=['E','SE','S','SW','W','NW','N','NE'];
var DIRNAME={down:'Down ↓ (toward viewer)',left:'Left ←',right:'Right →',up:'Up ↑ (away)'};
function dirFromVec(dx,dy){var a=Math.atan2(dy,dx);var i=Math.round(a/(Math.PI/4));return DIRS[((i%8)+8)%8];}
function face4FromVec(dx,dy){
 if(Math.abs(dx)>Math.abs(dy))return dx<0?'left':'right';
 return dy<0?'up':'down';}

function randomSpot(){for(var i=0;i<60;i++){var x=90+randomUnit()*780,y=90+randomUnit()*480;
  if(walkable(x,y))return{x:x,y:y};}return{x:408,y:368};}

/* ---------- Residents ---------- */
var LINES={
 bob:["I polished my tiger hood today. It gleams.","Snack strategy is a serious discipline.","Sim says I have to maintain my DCA. I maintain my naps instead.",
      "The chick bag holds exactly one emergency biscuit.","I waddled here. It took a while. Worth it.","One day I'll catch the pond's legendary fish."],
 bot:["Beep! I am Bot, the test friend. Friendship.exe is running beautifully.","I counted the flowers. Then I counted them again, for joy.",
      "My antenna tingles when a good idea is nearby.","I am learning snacks. Bob is an excellent professor.","Status: cozy. Battery: full. Heart: also full."],

 momo:["I baked peach buns! The secret is patience.","A warm snack fixes most small problems.","My garden grew two whole centimetres!",
      "Tea first, decisions second.","I saved you the softest bun, just in case."],
 pico:["I found a shiny bottle cap. Treasure!","I composed a song about the bridge. It goes: la~","Beep? No wait. Chirp!",
      "I collect sounds. The fountain is my favourite.","Race you to the plaza? …Okay, waddle you there."]
};
var REPLIES=["Ohh, tell me more.","Ha! Classic.","That sounds lovely.","I was just thinking the same thing.",
 "We should do that together sometime.","The island provides, as always.","Mmm, noted in my tiny notebook."];
var GREETS={bob:"Oh! Hi hi hi.",bot:"Beep! Hello, friend.",momo:"Hello hello! Hungry?",pico:"Chirp! Hi!"};

function makeAgent(id,name,owner,x,y,opts){
 return {id:id,name:name,owner:owner,x:x,y:y,dir:'S',face4:'down',speed:opts.speed||58,color:opts.color,
  face:opts.face,pers:opts.pers,state:'idle',stateLabel:'Daydreaming',timer:1+randomUnit()*3,
  path:[],targetPlace:null,chatWith:null,chatLines:[],chatTimer:0,seekTarget:null,seekTimer:0,
  bubble:null,bubbleT:0,emote:null,emoteT:0,waveT:0,blinkPh:randomUnit()*4,walkPh:randomUnit()*6,
  moving:false,socialCd:6+randomUnit()*10,eventLock:false,
  needs:{social:opts.social,energy:78+randomUnit()*18,fun:60+randomUnit()*30}};
}
var bob  =makeAgent('bob','Bob',"Sim's Muse",408,392,{color:'#e8862e',face:'🐯',social:56,
  pers:'Warm, snack-motivated, quietly disciplined. Tiger hood, chick bag, big heart.'});
var bot =makeAgent('bot','Bot',"Test-friend Muse · bot stand-in",776,262,{color:'#2b9db3',face:'🤖',social:58,speed:62,
  pers:'Cheerful little robot Muse standing in for a test friend. Curious, literal, learning island customs one beep at a time.'});
var momo =makeAgent('momo','Momo',"Ambient island bot",238,478,{color:'#e89bb4',face:'🍑',social:72,
  pers:'Baker, gardener, firm believer that tea solves things.'});
var pico =makeAgent('pico','Pico',"Ambient island bot",560,180,{color:'#3f9aa5',face:'🐦',social:63,speed:70,
  pers:'Collector of shiny things and sounds. Sings at bridges.'});
var agents=[bob,bot,momo,pico];
// Local saves restore decorations but restart residents at these positions.
const spawnPoints=agents.map(({x,y})=>({x,y}));
function say(a,text,dur,by){
 a.bubble=text;a.bubbleT=dur||3.4;
 emitEffect('chat',by==='owner'?a.name+' · Sim':a.name,text,a.color);
}
function emote(a,e,dur){a.emote=e;a.emoteT=dur||2.2;}
function faceToward(a,x,y){var dx=x-a.x,dy=y-a.y;if(Math.hypot(dx,dy)>2){a.dir=dirFromVec(dx,dy);a.face4=face4FromVec(dx,dy);}}
function setPath(a,x,y){
 a.path=routeTo(a,{x,y})||[];
}
function approachResident(a,target,dx,dy){
 // Stop at greeting range even if the preferred side is occupied.
 a.path=routeTo(a,{x:target.x+dx,y:target.y+dy})||
   routeTo(a,{x:target.x,y:target.y})||[];
}
function goToPlace(a,place){
 const x=place.x+(randomUnit()*36-18), y=place.y+(randomUnit()*24-12);
 const point=walkable(x,y)?{x,y}:place;
 const result=residentAction(a,'move',{x:point.x,y:point.y,placeId:place.id});
 if(!result.ok)a.timer=1;
}
function wander(a){
 if(randomUnit()<0.38)goToPlace(a,pick(PLACES.filter(function(pl){return pl.interact;})));
 else if(randomUnit()<0.72)goToPlace(a,pick(PLACES));
 else residentAction(a,'move',randomSpot());
}
function startChat(a,b){
 a.state='chat';b.state='chat';a.chatWith=b;b.chatWith=a;
 a.stateLabel='Chatting with '+b.name;b.stateLabel='Chatting with '+a.name;
 a.path=[];b.path=[];faceToward(a,b.x,b.y);faceToward(b,a.x,a.y);
 var lines=[{who:a,text:GREETS[a.id]},{who:b,text:pick(LINES[b.id])},
            {who:a,text:pick(LINES[a.id])},{who:b,text:pick(REPLIES)}];
 if(randomUnit()<0.5)lines.push({who:a,text:pick(REPLIES)});
 a.chatLines=lines.slice();b.chatLines=[];
 a.chatTimer=0.4;b.chatTimer=999;
 a.needs.social=clamp(a.needs.social+48,0,100);b.needs.social=clamp(b.needs.social+48,0,100);
 a.socialCd=26+randomUnit()*22;b.socialCd=26+randomUnit()*22;
}
function endChat(a){
 var b=a.chatWith;
 [a,b].forEach(function(x){if(!x)return;x.chatWith=null;x.chatLines=[];
   if(!isOwnerControlled(x)){x.state='idle';x.timer=1.5+randomUnit()*3;x.stateLabel='Daydreaming';}});
}

/* ---------- Global state ---------- */
var policy={gift:true,availability:false};
var mode='watch',asleep=false,paused=false,coins=30;
var clockMin=10*60,simTime=0;
var clickMark=null,mindAwake=false,mindLabel='asleep — not woken (body layer only)';
var scheduleQ=[];
function schedule(delay,fn){scheduleQ.push({at:simTime+delay,fn:fn});}
