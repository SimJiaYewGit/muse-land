var islandMap = Object.freeze({columns:30, rows:20, tileSize:32});
var TILE=islandMap.tileSize, W=islandMap.columns*TILE, H=islandMap.rows*TILE;
function tileIndex(position){return Math.floor(position/TILE);}
function snapTile(position){return (tileIndex(position)+0.5)*TILE;}
function inMap(x,y){return x>=0 && x<W && y>=0 && y<H;}

// Decoration uses its own sequence so changes to scenery never affect gameplay.
var seed=1234567; function srand(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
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
/* The interact command resolves these IDs before applying an activity. */
var INTERACTABLES=[
 {id:'pond',name:'the pond',icon:'🎣',cx:738,cy:452,r:86,stand:{x:624,y:466},face:{x:738,y:452},
  desc:'Cast from the shore. Each catch earns 3 coins for the island fund.'},
 {id:'picnic',name:'the picnic blanket',icon:'🧺',cx:352,cy:492,r:58,stand:{x:352,y:536},face:{x:352,y:492},
  desc:'Sit and snack. Restores energy.'},
 {id:'signpost',name:'the signpost',icon:'🪧',cx:612,cy:300,r:44,stand:{x:596,y:330},face:{x:612,y:296},
  desc:'Island notices, written by the Muses themselves.'},
 {id:'shop',name:'the shop stall',icon:'🛍️',cx:300,cy:392,r:58,stand:{x:300,y:440},face:{x:300,y:392},
  desc:'Browse today’s goods. Browsing is free; buying is the owner’s call.'}
];
var placedObjects=[];   // {id,type,x,y,by} — build mode + autonomous building
function insideIsland(x,y){var dx=(x-480)/448,dy=(y-322)/288;return dx*dx+dy*dy<=1;}
function onBridge(x,y){return x>646&&x<704&&y>236&&y<280;}
function inWater(x,y){
 var pdx=(x-738)/104,pdy=(y-452)/60; if(pdx*pdx+pdy*pdy<1)return true;      // pond
 if(x>646&&x<704&&y>30&&y<400&&!onBridge(x,y))return true;
 return false;
}
function terrainOpen(x,y){
 if(!inMap(x,y))return false;
 if(!insideIsland(x,y))return false;
 if(x<58||x>902||y<58||y>598)return false;
 if(inWater(x,y))return false;
 for(var i=0;i<HOUSES.length;i++){var h=HOUSES[i];
   if(x>h.x-56&&x<h.x+56&&y>h.y-72&&y<h.y+6)return false;}
 if(Math.hypot(x-482,y-322)<40)return false; // fountain
 if(x>252&&x<348&&y>348&&y<416)return false; // shop stall
 return true;
}
const SOLID_RADIUS=17;
function walkable(x,y){
 return terrainOpen(x,y)&&!placedObjects.some(o=>o.type!=='flower'&&
   (x-o.x)**2+(y-o.y)**2<SOLID_RADIUS**2);
}
