"use strict";
/* ================= Muse-Land v0.3 — Style A pixel world, local simulation ================= */
var W=960,H=640,TILE=32;
function snapTile(v){return Math.floor(v/TILE)*TILE+TILE/2;}
var canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
/* Camera: world-space centre + zoom (CSS px per world unit). The canvas
   fills the viewport; default zoom is cover-fit x1.12 so the island is
   cropped/zoomed-in with sea to every edge — never letterboxed. */
var cam={x:482,y:340,zoom:1.4},camFollow=false,viewW=960,viewH=640,dpr=1,camInit=false,camUserZoom=false;
function fitScale(){return Math.min(viewW/W,viewH/H);}
function coverScale(){return Math.max(viewW/W,viewH/H);}
function defaultZoom(){return coverScale()*1.12;}
function clampCamera(){
 cam.zoom=clamp(cam.zoom,fitScale()*0.92,Math.max(coverScale()*2.8,3.2));
 var hw=viewW/cam.zoom/2,hh=viewH/cam.zoom/2,mx=130,my=110;
 var loX=hw-mx,hiX=W-hw+mx,loY=hh-my,hiY=H-hh+my;
 cam.x=loX>hiX?W/2:clamp(cam.x,loX,hiX);
 cam.y=loY>hiY?H/2:clamp(cam.y,loY,hiY);
}
function resizeCanvas(){
 /* stage is fixed inset:0, so the viewport IS the canvas size */
 viewW=Math.max(1,window.innerWidth);viewH=Math.max(1,window.innerHeight);
 dpr=Math.min(2,window.devicePixelRatio||1);
 canvas.style.width=viewW+'px';canvas.style.height=viewH+'px';
 canvas.width=Math.round(viewW*dpr);canvas.height=Math.round(viewH*dpr);
 if(!camInit||!camUserZoom){cam.zoom=defaultZoom();camInit=true;}
 clampCamera();
}
window.addEventListener('resize',resizeCanvas);
function screenToWorld(cx,cy){
 var r=canvas.getBoundingClientRect();
 return{x:cam.x+(cx-r.left-viewW/2)/cam.zoom,y:cam.y+(cy-r.top-viewH/2)/cam.zoom};
}
function zoomAt(factor,sx,sy){
 camUserZoom=true;
 var before=screenToWorld(sx,sy);
 cam.zoom*=factor;clampCamera();
 var after=screenToWorld(sx,sy);
 cam.x+=before.x-after.x;cam.y+=before.y-after.y;clampCamera();
}
function recenterCamera(){
 camUserZoom=false;
 cam.zoom=defaultZoom();
 if(typeof bob!=='undefined'&&(mode==='takeover'||camFollow)){cam.x=bob.x;cam.y=bob.y;}
 else{cam.x=482;cam.y=340;}
 clampCamera();
}
function $(id){return document.getElementById(id);}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function lerp(a,b,t){return a+(b-a)*t;}
var seed=1234567; function srand(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
function fmtClock(mins){var h=Math.floor(mins/60)%24,m=Math.floor(mins%60);return (h<10?'0':'')+h+':'+(m<10?'0':'')+m;}

/* ---------- Facing: 4-direction pixel sprites (dominant axis) ---------- */
var DIRS=['E','SE','S','SW','W','NW','N','NE'];
var DIRNAME={down:'Down ↓ (toward viewer)',left:'Left ←',right:'Right →',up:'Up ↑ (away)'};
function dirFromVec(dx,dy){var a=Math.atan2(dy,dx);var i=Math.round(a/(Math.PI/4));return DIRS[((i%8)+8)%8];}
function face4FromVec(dx,dy){
 if(Math.abs(dx)>Math.abs(dy))return dx<0?'left':'right';
 return dy<0?'up':'down';}

/* ---------- World geography ---------- */
var HOUSES=[
 {x:178,y:172,roof:'#e2725b',wall:'#fdf3d8',name:"Bob's house"},
 {x:818,y:158,roof:'#2b9db3',wall:'#e6f7f8',name:"Bot's house"},
 {x:152,y:428,roof:'#e89bb4',wall:'#fdeef2',name:"Momo's house"},
 {x:848,y:322,roof:'#3f9aa5',wall:'#e6f5f3',name:"Pico's house"}
];
var TREES=[[92,120],[268,96],[392,110],[560,92],[742,96],[902,120],[88,300],[300,238],[560,205],[905,452],
 [96,520],[520,545],[640,545],[905,555],[430,205],[245,545],[700,150],[120,205],[610,330],[330,585]]
 .map(function(p,i){return{x:p[0],y:p[1],s:.85+srand()*.45,apple:i%3===0,ph:srand()*6.28};});
var LAMPS=[[408,272],[556,272],[408,392],[556,392],[300,470],[668,300]];
var PLACES=[
 {id:'plaza',name:'the plaza',x:408,y:368,act:'People-watching at the plaza',emote:'♪'},
 {id:'fountain',name:'the fountain',x:548,y:352,act:'Watching the fountain sparkle',emote:'✦'},
 {id:'picnic',name:'the picnic blanket',x:352,y:478,act:'Snacking at the picnic blanket',emote:'♥',interact:'picnic'},
 {id:'pond',name:'the pond',x:614,y:452,act:'Fishing at the pond',emote:'🎣',interact:'pond'},
 {id:'beach',name:'the beach',x:288,y:562,act:'Collecting shells on the beach',emote:'🐚'},
 {id:'bridge',name:'the bridge',x:675,y:258,act:'Gazing from the bridge',emote:'~'},
 {id:'orchard',name:'the orchard',x:322,y:150,act:'Picking apples in the orchard',emote:'🍎'},
 {id:'meadow',name:'the flower meadow',x:512,y:148,act:'Smelling the flowers',emote:'✿'},
 {id:'bobdoor',name:"Bob's doorstep",x:178,y:248,act:"Sitting on Bob's doorstep",emote:'☕'},
 {id:'botdoor',name:"Bot's doorstep",x:818,y:232,act:"Charging by Bot's house",emote:'⚡'},
 {id:'momodoor',name:"Momo's doorstep",x:152,y:502,act:"Tasting Momo's baking",emote:'🧁'},
 {id:'picodoor',name:"Pico's doorstep",x:848,y:396,act:"Listening to Pico hum",emote:'♪'},
 {id:'notice',name:'the notice board',x:560,y:420,act:'Reading the notice board',emote:'📌',interact:'signpost'},
 {id:'shop',name:'the shop stall',x:300,y:438,act:'Browsing the shop stall',emote:'🛍️',interact:'shop'},
 {id:'signpost',name:'the bridge signpost',x:598,y:326,act:'Reading the bridge signpost',emote:'🪧',interact:'signpost'},
 {id:'eastbank',name:'the east bank',x:762,y:520,act:'Skipping stones on the east bank',emote:'○'}
];
/* Interactable world objects: data first, drawing second. Muses and the
   owner both act on these through performInteract(). */
var INTERACTABLES=[
 {id:'pond',name:'the pond',icon:'🎣',cx:738,cy:452,r:86,stand:{x:640,y:466},face:{x:738,y:452},
  desc:'Fish here — press E nearby, or click it while controlling Bob.'},
 {id:'picnic',name:'the picnic blanket',icon:'🧺',cx:352,cy:492,r:58,stand:{x:352,y:536},face:{x:352,y:492},
  desc:'Sit and snack. Restores energy.'},
 {id:'signpost',name:'the signpost',icon:'🪧',cx:612,cy:300,r:44,stand:{x:596,y:330},face:{x:612,y:296},
  desc:'Island notices, written by the Muses themselves.'},
 {id:'shop',name:'the shop stall',icon:'🛍️',cx:300,cy:392,r:58,stand:{x:300,y:440},face:{x:300,y:392},
  desc:'Browse today’s goods. Browsing is free; buying is the owner’s call.'}
];
var placedObjects=[];   // {id,type,x,y,by} — build mode + autonomous building
var objectFlash=null;   // {obj,until} highlight ring when an object is clicked
var FLOWERS=[],TUFTS=[];
(function(){var cols=['#ff8fab','#ffd166','#c77dff','#ff6b6b','#ffffff','#ffa5ab'];
 for(var i=0;i<130;i++){var x=70+srand()*820,y=70+srand()*520;
   if(!insideIsland(x,y)||inWater(x,y))continue;
   FLOWERS.push({x:x,y:y,c:cols[i%cols.length],r:2.4+srand()*2});}
 for(var j=0;j<170;j++){var x2=70+srand()*820,y2=70+srand()*520;
   if(!insideIsland(x2,y2)||inWater(x2,y2))continue;
   TUFTS.push({x:x2,y:y2,s:.7+srand()*.7});}
})();
function insideIsland(x,y){var dx=(x-480)/448,dy=(y-322)/288;return dx*dx+dy*dy<=1;}
function inWater(x,y){
 var pdx=(x-738)/104,pdy=(y-452)/60; if(pdx*pdx+pdy*pdy<1)return true;      // pond
 if(x>646&&x<704&&y>30&&y<400&&!(y>236&&y<280))return true;               // river (bridge gap)
 return false;
}
function walkable(x,y){
 if(!insideIsland(x,y))return false;
 if(x<58||x>902||y<58||y>598)return false;
 if(inWater(x,y))return false;
 for(var i=0;i<HOUSES.length;i++){var h=HOUSES[i];
   if(x>h.x-56&&x<h.x+56&&y>h.y-72&&y<h.y+6)return false;}
 if(Math.hypot(x-482,y-322)<40)return false; // fountain
 if(x>252&&x<348&&y>348&&y<416)return false; // shop stall
 for(var j=0;j<placedObjects.length;j++){var o=placedObjects[j];
   if(o.type!=='flower'&&Math.hypot(x-o.x,y-o.y)<17)return false;}
 return true;
}
function randomSpot(){for(var i=0;i<60;i++){var x=90+Math.random()*780,y=90+Math.random()*480;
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
  face:opts.face,pers:opts.pers,state:'idle',stateLabel:'Daydreaming',timer:1+Math.random()*3,
  path:[],targetPlace:null,chatWith:null,chatLines:[],chatTimer:0,seekTarget:null,seekTimer:0,
  bubble:null,bubbleT:0,emote:null,emoteT:0,waveT:0,blinkPh:Math.random()*4,walkPh:Math.random()*6,
  moving:false,socialCd:6+Math.random()*10,eventLock:false,
  needs:{social:opts.social,energy:78+Math.random()*18,fun:60+Math.random()*30}};
}
var bob  =makeAgent('bob','Bob',"Sim's Muse",408,392,{color:'#e8862e',face:'🐯',social:56,
  pers:'Warm, snack-motivated, quietly disciplined. Tiger hood, chick bag, big heart.'});
var bot =makeAgent('bot','Bot',"Test-friend Muse · bot stand-in",800,262,{color:'#2b9db3',face:'🤖',social:58,speed:62,
  pers:'Cheerful little robot Muse standing in for a test friend. Curious, literal, learning island customs one beep at a time.'});
var momo =makeAgent('momo','Momo',"Ambient island bot",238,478,{color:'#e89bb4',face:'🍑',social:72,
  pers:'Baker, gardener, firm believer that tea solves things.'});
var pico =makeAgent('pico','Pico',"Ambient island bot",560,180,{color:'#3f9aa5',face:'🐦',social:63,speed:70,
  pers:'Collector of shiny things and sounds. Sings at bridges.'});
var agents=[bob,bot,momo,pico];
var selected=bob;

var chatLogLines=[],chatOpen=false,chatUnread=0;
function escHtml(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function pushChatLine(name,text,color){
 var last=chatLogLines[chatLogLines.length-1];
 if(last&&last.name===name&&last.text===text)return;
 chatLogLines.push({name:name,text:text,color:color||'#3e9b4f'});
 if(chatLogLines.length>40)chatLogLines.shift();
 if(!chatOpen){chatUnread=Math.min(99,chatUnread+1);refreshChatBadge();}
 renderChatLog();
}
function refreshChatBadge(){
 var b=$('chatBadge');if(!b)return;
 b.textContent=chatUnread>9?'9+':chatUnread;b.hidden=!chatUnread||chatOpen;
}
function renderChatLog(){
 var el=$('chatLog');if(!el)return;
 el.innerHTML=chatLogLines.length?chatLogLines.map(function(l){
   return '<div class="chatline"><span class="cdot" style="background:'+l.color+'"></span><b>'+
     escHtml(l.name)+':</b> '+escHtml(l.text)+'</div>';}).join('')
   :'<div class="chatline">Quiet on the island… for now.</div>';
 el.scrollTop=el.scrollHeight;
}
function refreshChatUI(){
 var take=mode==='takeover';
 $('sayForm').hidden=!take;
 $('chatTakeBtn').hidden=take;
 $('chatNote').hidden=take;
 $('chatSub').textContent=take?'You are speaking as Bob 🐯':'What the residents are saying';
 $('sayInput').disabled=!take;$('sayBtn').disabled=!take;
}
function setChatOpen(open,focusInput){
 chatOpen=open;
 $('chatPop').classList.toggle('show',open);
 $('chatBtn').setAttribute('aria-expanded',open?'true':'false');
 if(open){chatUnread=0;refreshChatUI();renderChatLog();
   if(focusInput&&mode==='takeover')setTimeout(function(){$('sayInput').focus();},60);}
 refreshChatBadge();
}
function say(a,text,dur){a.bubble=text;a.bubbleT=dur||3.4;pushChatLine(a.name,text,a.color);}
function emote(a,e,dur){a.emote=e;a.emoteT=dur||2.2;}
function faceToward(a,x,y){var dx=x-a.x,dy=y-a.y;if(Math.hypot(dx,dy)>2){a.dir=dirFromVec(dx,dy);a.face4=face4FromVec(dx,dy);}}
function setPath(a,x,y){
 a.path=[];
 var cross=(a.x<646&&x>704)||(a.x>704&&x<646);
 if(cross&&!(a.y>236&&a.y<280))a.path.push({x:a.x<646?618:732,y:258});
 if(cross)a.path.push({x:675,y:258});
 if(cross)a.path.push({x:a.x<646?732:618,y:258});
 a.path.push({x:x,y:y});
}
function goToPlace(a,place){
 a.targetPlace=place;
 setPath(a,place.x+(Math.random()*36-18),place.y+(Math.random()*24-12));
 a.state='walk';a.stateLabel='Wandering to '+place.name;
}
function wander(a){
 if(Math.random()<0.38)goToPlace(a,pick(PLACES.filter(function(pl){return pl.interact;})));
 else if(Math.random()<0.72)goToPlace(a,pick(PLACES));
 else{var s=randomSpot();a.targetPlace=null;setPath(a,s.x,s.y);a.state='walk';a.stateLabel='Wandering the island';}
}
function startChat(a,b){
 a.state='chat';b.state='chat';a.chatWith=b;b.chatWith=a;
 a.stateLabel='Chatting with '+b.name;b.stateLabel='Chatting with '+a.name;
 a.path=[];b.path=[];faceToward(a,b.x,b.y);faceToward(b,a.x,a.y);
 var lines=[{who:a,text:GREETS[a.id]},{who:b,text:pick(LINES[b.id])},
            {who:a,text:pick(LINES[a.id])},{who:b,text:pick(REPLIES)}];
 if(Math.random()<0.5)lines.push({who:a,text:pick(REPLIES)});
 a.chatLines=lines.slice();b.chatLines=[];
 a.chatTimer=0.4;b.chatTimer=999;
 a.needs.social=clamp(a.needs.social+48,0,100);b.needs.social=clamp(b.needs.social+48,0,100);
 a.socialCd=26+Math.random()*22;b.socialCd=26+Math.random()*22;
}
function endChat(a){
 var b=a.chatWith;
 [a,b].forEach(function(x){if(!x)return;x.chatWith=null;x.chatLines=[];
   if(x!==bob||mode!=='takeover'){x.state='idle';x.timer=1.5+Math.random()*3;x.stateLabel='Daydreaming';}});
}

/* ---------- Global state ---------- */
var mode='watch',asleep=false,paused=false,coins=30;
var clockMin=10*60,simTime=0;
var keys={},clickMark=null,mindAwake=false,mindLabel='asleep — not woken (body layer only)';
var scheduleQ=[];
function schedule(delay,fn){scheduleQ.push({at:simTime+delay,fn:fn});}
