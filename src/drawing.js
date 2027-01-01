var FLOWERS=[],TUFTS=[];
(function(){var cols=['#ff8fab','#ffd166','#c77dff','#ff6b6b','#ffffff','#ffa5ab'];
 for(var i=0;i<130;i++){var x=70+srand()*820,y=70+srand()*520;
   if(!insideIsland(x,y)||inWater(x,y))continue;
   FLOWERS.push({x:x,y:y,c:cols[i%cols.length],r:2.4+srand()*2});}
 for(var j=0;j<170;j++){var x2=70+srand()*820,y2=70+srand()*520;
   if(!insideIsland(x2,y2)||inWater(x2,y2))continue;
   TUFTS.push({x:x2,y:y2,s:.7+srand()*.7});}
})();
/* ---------- Drawing: Style A pixel-art world (v0.3) ----------
   Tile grid ground (32px tiles, pre-rendered), pixel objects drawn
   programmatically, depth-sorted. Bob/Bot use pixel sprite atlases
   (rows down/left/right/up, 4 walk frames, bottom-center anchor). */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
 ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function ellipse(x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);}
function px(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function tileHash(c,r){var n=(c*374761393+r*668265263)^0x5bf03635;
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
var PATH_LINES=[
 [[482,322],[352,298],[240,264],[184,250]],
 [[462,352],[340,420],[232,468],[160,498]],
 [[482,330],[560,300],[624,272],[675,258],[742,256],[800,240],[816,238]],
 [[742,256],[800,320],[846,392]],
 [[470,368],[420,440],[366,478],[330,540],[300,566]],
 [[482,300],[500,220],[512,156]]];
function distSeg(pxx,pyy,a,b){
 var vx=b[0]-a[0],vy=b[1]-a[1],wx=pxx-a[0],wy=pyy-a[1];
 var t=clamp((wx*vx+wy*vy)/(vx*vx+vy*vy||1),0,1);
 return Math.hypot(pxx-(a[0]+vx*t),pyy-(a[1]+vy*t));}
function onPath(x,y){for(var i=0;i<PATH_LINES.length;i++){var L=PATH_LINES[i];
  for(var j=0;j<L.length-1;j++)if(distSeg(x,y,L[j],L[j+1])<15)return true;}return false;}
function tileType(cx,cy){
 if(inWater(cx,cy))return'water';
 if(!insideIsland(cx,cy))return'sea';
 var pdx=(cx-482)/86,pdy=(cy-322)/66;
 if(pdx*pdx+pdy*pdy<1)return'stone';
 if(onPath(cx,cy))return'dirt';
 var ndx=(cx-480)/448,ndy=(cy-322)/288,norm=ndx*ndx+ndy*ndy;
 var bdx=(cx-330)/300,bdy=(cy-632)/70;
 if(norm>0.80||bdx*bdx+bdy*bdy<1)return'sand';
 return'grass';
}
var groundCanvas=null,waterTiles=[];
function buildGround(){
 groundCanvas=document.createElement('canvas');
 groundCanvas.width=W;groundCanvas.height=H;
 var g=groundCanvas.getContext('2d');
 function gp(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
 var types=[];
 for(var r=0;r<H/TILE;r++){types.push([]);
  for(var c=0;c<W/TILE;c++)types[r].push(tileType(c*TILE+16,r*TILE+16));}
 var GRASS=['#6fbf4a','#65b544','#7ac74f','#5fae42','#71c04b'];
 var DIRT=['#dcbc7e','#d4b271','#e3c48a'];
 var SAND=['#f2dc9f','#eed492','#f6e3ab'];
 var STONE=['#d3c8ab','#c2b493'];
 var WATER=['#3d9fc4','#3798bd','#45a8cc'];
 var SEA=['#2e8fb5','#2a87ad','#349abb'];
 for(var r2=0;r2<H/TILE;r2++)for(var c2=0;c2<W/TILE;c2++){
  var x=c2*TILE,y=r2*TILE,ty=types[r2][c2],h=tileHash(c2,r2);
  var pal=ty==='grass'?GRASS:ty==='dirt'?DIRT:ty==='sand'?SAND:
          ty==='stone'?STONE:ty==='water'?WATER:SEA;
  var base=ty==='stone'?pal[(c2+r2)%2]:pal[Math.floor(h*pal.length)%pal.length];
  gp(x,y,TILE,TILE,base);
  // pixel speckles (deterministic per tile)
  for(var s=0;s<5;s++){
   var sx=x+4+Math.floor(tileHash(c2*7+s,r2*3)*6)*4;
   var sy=y+4+Math.floor(tileHash(c2*3,r2*7+s)*6)*4;
   if(ty==='grass')gp(sx,sy,4,4,tileHash(s,c2+r2)>.5?'#57a23c':'#86d45e');
   else if(ty==='dirt')gp(sx,sy,4,3,'#c2a05f');
   else if(ty==='sand')gp(sx,sy,4,3,'#e2c87f');
   else if(ty==='stone'&&s<2)gp(sx,sy,5,3,'#bfa878');
  }
  if(ty==='stone'){gp(x,y+TILE-3,TILE,3,'rgba(150,125,80,.45)');
   gp(x+TILE-3,y,3,TILE,'rgba(150,125,80,.35)');}
  if(ty==='water'||ty==='sea')waterTiles.push({x:x,y:y,c:c2,r:r2,sea:ty==='sea'});
  // shore foam / sand lip where land meets water
  var nb=[[1,0],[-1,0],[0,1],[0,-1]];
  for(var n=0;n<4;n++){
   var nc=c2+nb[n][0],nr=r2+nb[n][1];
   if(nc<0||nr<0||nc>=W/TILE||nr>=H/TILE)continue;
   var nt=types[nr][nc];
   if((ty==='sand'||ty==='grass')&&(nt==='sea'||nt==='water')){
     if(ty==='grass')gp(x,y,TILE,TILE,'#eed492'); // sandy bank
     if(nb[n][1]===1)gp(x,y+TILE-5,TILE,5,'rgba(255,255,255,.8)');
     if(nb[n][1]===-1)gp(x,y,TILE,5,'rgba(255,255,255,.8)');
     if(nb[n][0]===1)gp(x+TILE-5,y,5,TILE,'rgba(255,255,255,.8)');
     if(nb[n][0]===-1)gp(x,y,5,TILE,'rgba(255,255,255,.8)');
   }
   if(ty==='grass'&&nt==='sand'&&nb[n][1]===1)gp(x,y+TILE-4,TILE,4,'#57a23c');
  }
 }
 // grass tufts + wild flowers as pixel clusters
 TUFTS.forEach(function(tu){var x=Math.round(tu.x/4)*4,y=Math.round(tu.y/4)*4;
  gp(x,y-8,3,8,'#4c9a42');gp(x+5,y-11,3,11,'#57a84b');gp(x+10,y-7,3,7,'#4c9a42');});
 FLOWERS.forEach(function(fl){var x=Math.round(fl.x/4)*4,y=Math.round(fl.y/4)*4;
  gp(x+2,y-2,3,6,'#4c9a42');gp(x,y-8,7,7,fl.c);gp(x+2,y-6,3,3,'#fff3b0');});
 // lily pads on the pond
 [[776,432],[700,478],[790,472]].forEach(function(p){
  gp(p[0]-12,p[1]-4,24,8,'#4da35a');gp(p[0]-8,p[1]-8,16,5,'#57b364');
  gp(p[0]+2,p[1]-10,6,6,'#ff9ec4');});
 // picnic blanket (flat, checker pixel cloth)
 for(var bx=0;bx<6;bx++)for(var by=0;by<4;by++)
  gp(304+bx*16,462+by*15,16,15,(bx+by)%2?'#f6e8e8':'#e56b6b');
 gp(304,462,96,4,'rgba(160,60,60,.55)');gp(304,518,96,4,'rgba(160,60,60,.55)');
 gp(322,486,26,18,'#b07a45');gp(322,480,26,8,'#8a5a30');       // basket
 gp(356,492,20,12,'#ffffff');gp(360,490,12,6,'#ffb3c1');      // cake plate
 // Yabi's reserved plot: tilled soil inside a fence
 for(var ty2=0;ty2<3;ty2++)for(var tx2=0;tx2<4;tx2++){
  gp(144+tx2*28,308+ty2*22,26,20,ty2%2?'#a97c50':'#9a6f45');
  gp(148+tx2*28,314+ty2*22,18,3,'#7d5836');gp(148+tx2*28,320+ty2*22,18,3,'#7d5836');}
 // bridge planks over the river
 for(var bp=0;bp<7;bp++){gp(628+bp*14,238,12,40,bp%2?'#c08a4e':'#b07a45');
  gp(628+bp*14,238,12,4,'rgba(90,58,30,.5)');}
 gp(624,232,104,7,'#8a5a30');gp(624,277,104,7,'#8a5a30');
}
function drawWaterSparkle(t){
 waterTiles.forEach(function(wt){
  var h=tileHash(wt.c,wt.r);
  if(wt.sea&&h<0.55)return;
  var off=Math.floor(((t*16+h*64)%40)/4)*4;
  var sx=wt.x+((off+h*20)%28),sy=wt.y+6+Math.floor(h*5)*5;
  px(sx,sy,9,3,'rgba(255,255,255,.65)');
  px(wt.x+((off+18)%26),wt.y+22-Math.floor(h*3)*4,6,3,'rgba(255,255,255,.4)');
  if(Math.sin(t*1.4+h*12.6)>0.72)px(wt.x+((off+9)%24),wt.y+14,5,3,'rgba(210,245,255,.8)');
 });
}
/* Ambient life (visual only): deterministic from index + render time,
   never touches simulation randomness or state. Capped particle counts. */
function drawAmbient(t,hour){
 var day=hour>=6.5&&hour<18.5,dusk=hour>=17.5&&hour<21,night=hour>=21||hour<5;
 if(day){
  // drifting cloud shadows, soft and slow
  for(var c=0;c<3;c++){
   var cx=((t*(4+c*1.5)+c*420)%(W+520))-260,cy=110+c*190+Math.sin(t*.05+c)*18;
   ctx.fillStyle='rgba(40,80,50,.07)';
   ellipse(cx,cy,190,58);ctx.fill();ellipse(cx+110,cy+16,130,44);ctx.fill();
  }
  // falling petals / leaves near the orchard and plaza trees
  var petalCols=['#ffb3c1','#ffd6a5','#c8e6a0','#fff3b0'];
  for(var i=0;i<26;i++){
   var h1=tileHash(i,7),h2=tileHash(3,i);
   var px2=120+h1*720+Math.sin(t*.7+i*1.7)*16+((t*7+i*37)%60);
   var py2=90+((h2*480+t*(9+h1*7))%500);
   if(!insideIsland(px2,py2)||inWater(px2,py2))continue;
   ctx.globalAlpha=.55+.35*Math.sin(t*2+i);
   px(px2,py2,5,4,petalCols[i%4]);
  }
  ctx.globalAlpha=1;
  // two butterflies wandering flower to flower
  for(var b=0;b<2;b++){
   var bx=300+b*340+Math.sin(t*.35+b*2.4)*130;
   var by=300+b*120+Math.sin(t*.9+b*4)*46;
   var flap=Math.abs(Math.sin(t*14+b*3))>0.5?5:2;
   px(bx-flap-2,by-3,flap,6,b?'#c77dff':'#ff8fab');
   px(bx+2,by-3,flap,6,b?'#e0aaff':'#ffb3c1');
   px(bx-1,by-4,3,8,'#3d2c1e');
  }
 }
 if(dusk||night){
  // fireflies over grass and pond edge
  for(var f=0;f<30;f++){
   var fh=tileHash(f,11),fh2=tileHash(13,f);
   var fx=110+fh*760+Math.sin(t*.5+f*2.1)*22;
   var fy=110+fh2*460+Math.cos(t*.4+f*1.3)*16;
   if(!insideIsland(fx,fy))continue;
   var glow=.25+.75*Math.max(0,Math.sin(t*1.8+f*2.7));
   ctx.globalAlpha=glow*.35;px(fx-4,fy-4,11,11,'#ffe98a');
   ctx.globalAlpha=glow;px(fx,fy,4,4,'#fff7c0');
  }
  ctx.globalAlpha=1;
 }
}
function drawFenceRun(x1,y1,x2,y2){
 var dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),steps=Math.max(1,Math.round(len/28));
 px(Math.min(x1,x2)-2,Math.min(y1,y2)+6,Math.abs(dx)+4||5,Math.abs(dy)+4||5,'#a9743f');
 for(var i=0;i<=steps;i++){var x=x1+dx*i/steps,y=y1+dy*i/steps;
  px(x-3,y-8,7,20,'#8a5a30');px(x-3,y-11,7,5,'#a9743f');}
}
function drawGround(t){
 if(!groundCanvas)buildGround();
 ctx.drawImage(groundCanvas,0,0);
 drawWaterSparkle(t);
 // fences: Yabi's plot + orchard corner
 drawFenceRun(138,302,256,302);drawFenceRun(138,376,256,376);
 drawFenceRun(138,302,138,376);drawFenceRun(256,302,256,376);
 drawFenceRun(272,196,392,196);drawFenceRun(272,196,272,132);
 // Yabi sign
 px(188,318,5,26,'#8a5a30');px(152,298,76,22,'#c08a4e');px(152,298,76,4,'#a9743f');
 ctx.fillStyle='#fff8e7';ctx.font='900 11px Nunito';ctx.textAlign='center';
 ctx.fillText('YABI · soon',190,313);
 // beach umbrella + ball
 px(436,508,5,52,'#8a5a30');
 px(398,500,84,10,'#ff8fab');px(410,488,60,12,'#ffa5bc');px(426,478,28,10,'#ff8fab');
 px(398,508,14,7,'#e56b8b');px(433,508,14,7,'#e56b8b');px(468,508,14,7,'#e56b8b');
 px(462,554,16,12,'#ffd166');px(466,550,8,5,'#ff8fab');
}
function pixelShadow(x,y,w){
 px(x-w/2,y,w,5,'rgba(35,65,30,.30)');
 px(x-w/2+6,y-4,w-12,4,'rgba(35,65,30,.24)');
}
function drawHouse(h){
 var x=h.x,y=h.y+2;
 pixelShadow(x,y+2,124);
 px(x+30,y-118,16,30,'#b08968');px(x+28,y-122,20,7,'#966f4e'); // chimney
 // walls with plank lines + corner posts
 px(x-54,y-66,108,68,h.wall);
 for(var wy=y-58;wy<y-4;wy+=9)px(x-54,wy,108,2,'rgba(150,115,70,.28)');
 px(x-54,y-66,7,68,'#a9743f');px(x+47,y-66,7,68,'#a9743f');
 px(x-54,y-6,108,8,'#966f4e');
 // stepped pixel roof
 for(var r=0;r<7;r++){
  var inset=r*7,ry=y-66-(r+1)*8;
  px(x-64+inset,ry,128-inset*2,8,r%2?h.roof:shade(h.roof,-14));
  px(x-64+inset,ry,10,8,'rgba(255,255,255,.20)');
 }
 px(x-66,y-70,132,7,shade(h.roof,-34));                        // eave
 for(var sc=0;sc<11;sc++)px(x-62+sc*12,y-63,7,5,shade(h.roof,-34));
 // door (stepped arch) + step
 px(x-13,y-44,26,44,'#8a5a30');px(x-9,y-48,18,5,'#8a5a30');
 px(x-10,y-41,20,38,'#a9743f');px(x+5,y-24,4,4,'#f2b33d');
 px(x-17,y,34,5,'#c9b083');
 // windows with flower boxes
 [-37,37].forEach(function(o){
  px(x+o-12,y-56,24,24,'#8a5a30');px(x+o-9,y-53,18,18,'#bfe8f5');
  px(x+o-2,y-53,3,18,'#8a5a30');px(x+o-9,y-46,18,3,'#8a5a30');
  px(x+o-7,y-51,5,5,'rgba(255,255,255,.85)');
  px(x+o-13,y-31,26,7,'#966f4e');
  px(x+o-10,y-35,6,6,'#ff8fab');px(x+o-2,y-36,6,6,'#ffd166');px(x+o+6,y-35,6,6,'#ff8fab');
 });
 // name sign
 px(x+40,y-16,5,18,'#8a5a30');px(x+27,y-31,32,17,'#c08a4e');px(x+27,y-31,32,4,'#a9743f');
 ctx.fillStyle='#fff8e7';ctx.font='900 10.5px Nunito';ctx.textAlign='center';
 ctx.fillText(h.name.split("'")[0],x+43,y-18);
}
function shade(hex,amt){
 var n=parseInt(hex.slice(1),16);
 var r=clamp((n>>16)+amt,0,255),g=clamp(((n>>8)&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
 return 'rgb('+r+','+g+','+b+')';
}
function drawTree(tr,t){
 var x=tr.x,y=tr.y,s=tr.s*0.8;
 pixelShadow(x,y+2,52*s);
 var pine=tileHash(Math.round(x),Math.round(y))>0.85;
 px(x-5*s,y-30*s,10*s,32*s,'#8a5a30');px(x-5*s,y-30*s,4*s,32*s,'#a9743f');
 if(pine){
  var tiers=[[64,-34],[52,-54],[38,-72],[22,-88]];
  tiers.forEach(function(tier,i){
   px(x-tier[0]/2*s,y+tier[1]*s,tier[0]*s,16*s,i%2?'#2f7d4a':'#379154');
   px(x-tier[0]/2*s,y+(tier[1]+13)*s,tier[0]*s,4*s,'#256b3c');});
  return;
 }
 var sway=Math.round(Math.sin(t*1.1+tr.ph)*1.4/2)*2;
 var rows=[[44,-92],[66,-80],[80,-64],[84,-48],[70,-34],[46,-24]];
 rows.forEach(function(row,i){
  px(x-row[0]/2*s+sway,y+row[1]*s,row[0]*s,15*s,
     i<2?'#63b554':(i>3?'#4c9a42':'#57a84b'));
 });
 px(x-30*s+sway,y-88*s,22*s,8*s,'rgba(255,255,255,.22)');
 px(x+8*s+sway,y-40*s,26*s,7*s,'rgba(30,90,40,.35)');
 if(tr.apple)[[-24,-62],[14,-78],[26,-46],[-8,-40],[4,-58]].forEach(function(p){
  px(x+p[0]*s+sway,y+p[1]*s,7*s,7*s,'#e5484d');
  px(x+p[0]*s+sway+1,y+p[1]*s-3*s,5*s,3*s,'#57a84b');});
}
function drawFountain(t){
 var x=482,y=336;
 pixelShadow(x,y+4,104);
 px(x-50,y-16,100,18,'#b8a888');px(x-54,y-24,108,10,'#e8dcc0');
 px(x-46,y-22,92,8,'#45a8cc');px(x-38,y-15,76,5,'#6fc9dd');
 for(var i=0;i<6;i++)px(x-44+i*16,y-13,10,4,'rgba(255,255,255,.5)');
 px(x-8,y-56,16,38,'#d9c08e');px(x-23,y-63,46,9,'#e8dcc0');px(x-18,y-66,36,6,'#45a8cc');
 px(x-4,y-70,8,10,'#d9c08e');
 // animated droplet pixels
 for(var d=-2;d<=2;d++){
  var ph=((t*1.6+Math.abs(d)*0.22)%1);
  px(x+d*15-2,y-66+ph*44-Math.sin(ph*Math.PI)*16,4,6,'rgba(190,235,250,.95)');
 }
 px(x-2,y-78-Math.round(Math.sin(t*5)*2),5,7,'#bfe8f5');
}
function drawShop(){
 var x=300,y=416;
 pixelShadow(x,y+2,112);
 px(x-44,y-54,8,54,'#8a5a30');px(x+36,y-54,8,54,'#8a5a30');
 px(x-50,y-26,100,26,'#b07a45');px(x-50,y-26,100,6,'#8a5a30');
 for(var p=0;p<5;p++)px(x-44+p*20,y-18,3,16,'rgba(90,58,30,.45)');
 // striped awning, stepped
 for(var s=0;s<6;s++){
  px(x-56+s*19,y-78,19,16,s%2?'#fff3e0':'#e56b6b');
  px(x-56+s*19,y-62,13,7,s%2?'#f2e2c4':'#c94f4f');
 }
 px(x-58,y-82,116,6,'#8a5a30');
 // goods
 px(x-36,y-38,13,12,'#e5484d');px(x-20,y-38,13,12,'#e5484d');
 px(x-2,y-39,15,13,'#f2b33d');px(x+18,y-38,13,12,'#57a84b');
 px(x-32,y-42,5,4,'#57a84b');px(x+22,y-42,5,4,'#2f7d4a');
 px(x-19,y-16,38,14,'#fdf6dd');
 ctx.fillStyle='#7a5a30';ctx.font='900 10px Nunito';ctx.textAlign='center';
 ctx.fillText('SHOP',x,y-5.5);
}
function drawSignpost(){
 var x=612,y=324;
 pixelShadow(x,y+2,34);
 px(x-3,y-40,7,42,'#8a5a30');
 px(x-28,y-52,56,17,'#c08a4e');px(x-28,y-52,56,4,'#a9743f');
 px(x-22,y-33,48,16,'#b07a45');px(x-22,y-33,48,4,'#966f4e');
 ctx.fillStyle='#fff8e7';ctx.font='900 9.5px Nunito';ctx.textAlign='center';
 ctx.fillText('PLAZA ←',x,y-40);ctx.fillText('POND ↓',x+1,y-21.5);
}
function drawNoticeBoard(){
 var x=567,y=416;
 pixelShadow(x,y+2,62);
 px(x-20,y-34,7,36,'#8a5a30');px(x+13,y-34,7,36,'#8a5a30');
 px(x-28,y-70,56,42,'#b07a45');px(x-28,y-70,56,6,'#8a5a30');
 px(x-22,y-62,19,26,'#fdf6dd');px(x+2,y-60,19,22,'#fff8e7');
 px(x-15,y-64,5,5,'#e56b6b');px(x+9,y-62,5,5,'#e56b6b');
 px(x-19,y-54,13,3,'#c9b083');px(x-19,y-48,13,3,'#c9b083');px(x-19,y-42,9,3,'#c9b083');
 px(x+5,y-52,13,3,'#c9b083');px(x+5,y-46,10,3,'#c9b083');
}
function drawLampPost(x,y,t){
 pixelShadow(x,y+2,22);
 px(x-3,y-38,6,40,'#5d4a33');px(x-7,y-4,14,5,'#4a3a28');
 px(x-8,y-56,16,18,'#5d4a33');px(x-5,y-53,10,12,'#ffe9a8');
 px(x-10,y-61,20,6,'#8a5a30');
}
function drawPlaced(o,t){
 var x=o.x,y=o.y;
 if(o.type==='flower'){
  var cols=['#ff8fab','#ffd166','#c77dff','#ff6b6b','#ffffff'];
  [[-11,2],[0,-4],[11,2],[-5,7],[6,7]].forEach(function(off,i){
   px(x+off[0]-1,y+off[1]-6,3,10,'#4c9a42');
   px(x+off[0]-5,y+off[1]-14,11,11,cols[(i+Math.floor(x/32))%cols.length]);
   px(x+off[0]-2,y+off[1]-11,5,5,'#fff3b0');});
 }else if(o.type==='tree'){
  drawTree({x:x,y:y,s:.8,apple:true,ph:x*.01},t);
 }else if(o.type==='sign'){
  pixelShadow(x,y+2,36);
  px(x-3,y-26,6,28,'#8a5a30');px(x-18,y-44,36,20,'#c08a4e');px(x-18,y-44,36,5,'#a9743f');
  ctx.fillStyle='#fff8e7';ctx.font='13px Nunito';ctx.textAlign='center';ctx.fillText('✿',x,y-29);
 }else if(o.type==='lamp'){
  drawLampPost(x,y,t);
 }else if(o.type==='gift'){
  pixelShadow(x,y+2,36);
  px(x-14,y-20,28,20,'#e56b9b');px(x-16,y-27,32,8,'#c94f7c');
  px(x-3,y-27,6,27,'#ffd166');
  px(x-11,y-34,9,7,'#ffd166');px(x+2,y-34,9,7,'#ffd166');
 }
}
/* --- Characters: pixel atlases (Bob/Bot) + pixel critters --- */
var bobAtlas=new Image();bobAtlas.src='{{bob}}';
var botAtlas=new Image();botAtlas.src='{{bot}}';
var ATLAS={
 bob:{img:bobAtlas,fw:230,fh:387,h:84},
 bot:{img:botAtlas,fw:246,fh:345,h:78}};
var FACE_ROW={down:0,left:1,right:2,up:3};
function drawAtlasSprite(a){
 var at=ATLAS[a.id];
 var w=at.h*at.fw/at.fh;
 var frame=a.moving?Math.floor(a.walkPh*0.9)%4:1;   // idle = standing frame
 var row=FACE_ROW[a.face4||'down'];
 if(at.img.complete&&at.img.naturalWidth){
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(at.img,frame*at.fw,row*at.fh,at.fw,at.fh,
    Math.round(a.x-w/2),Math.round(a.y+4-at.h),Math.round(w),at.h);
 }else{px(a.x-16,a.y-52,32,52,a.color);}
}
function drawCritter(a,t){
 var x=Math.round(a.x),y=Math.round(a.y);
 var pal=a.id==='momo'?{body:'#f2a0b8',dark:'#dd7f9c',light:'#ffc9d6',belly:'#fff0f3'}
                      :{body:'#45a7b5',dark:'#2b7f8c',light:'#7fd1d9',belly:'#e6f7f8'};
 var step=a.moving?(Math.floor(a.walkPh*0.9)%2?5:-5):0;
 var bobY=a.moving?-Math.abs(Math.sin(a.walkPh))*2:0;
 var yy=y+bobY;
 // feet (alternate while walking)
 px(x-14+step,y-5,11,6,'#5d4a33');px(x+3-step,y-5,11,6,'#5d4a33');
 // ears / crest
 if(a.id==='momo'){
  px(x-22,yy-58,13,13,pal.body);px(x+9,yy-58,13,13,pal.body);
  px(x-18,yy-54,6,6,'#fbd3e0');px(x+13,yy-54,6,6,'#fbd3e0');
 }else{
  px(x-12,yy-66,6,14,pal.dark);px(x-3,yy-70,6,18,pal.dark);px(x+6,yy-66,6,14,pal.dark);
 }
 // blocky body rows
 var rows=[[30,-56],[42,-48],[48,-38],[48,-26],[42,-15],[32,-7]];
 rows.forEach(function(row,i){
  px(x-row[0]/2,yy+row[1],row[0],11,i<2?pal.light:(i>4?pal.dark:pal.body));});
 px(x-11,yy-24,22,15,pal.belly);
 // arms (one raised when waving)
 var swing=a.moving?step:0;
 px(x-29,yy-32+swing,8,16,pal.dark);
 if(a.waveT>0)px(x+21,yy-50,8,18,pal.dark);
 else px(x+21,yy-32-swing,8,16,pal.dark);
 // face by facing
 var f=a.face4||'down';
 if(f!=='up'){
  var ex=f==='left'?-7:(f==='right'?7:0);
  var blink=((t+a.blinkPh)%3.7)<0.12;
  if(blink){px(x+ex-13,yy-40,8,3,'#33302e');px(x+ex+5,yy-40,8,3,'#33302e');}
  else{px(x+ex-12,yy-43,6,8,'#33302e');px(x+ex+6,yy-43,6,8,'#33302e');
       px(x+ex-11,yy-42,2,3,'#fff');px(x+ex+7,yy-42,2,3,'#fff');}
  px(x+ex-19,yy-34,7,5,'rgba(255,140,160,.75)');
  px(x+ex+12,yy-34,7,5,'rgba(255,140,160,.75)');
  if(a.id==='pico'){px(x+ex-5,yy-35,10,5,'#f2a33d');px(x+ex-2,yy-30,5,4,'#dd8a26');}
  else{px(x+ex-4,yy-33,8,3,'#33302e');}
 }
 if(a.id==='momo'){px(x+10,yy-60,10,5,'#57a84b');px(x+16,yy-64,7,7,'#ffb3c1');}
}
function drawAgentSprite(a,t){
 if(a.id==='bob'||a.id==='bot')drawAtlasSprite(a);
 else drawCritter(a,t);
}
function wrapText(text,maxW){
 var words=text.split(' '),lines=[],cur='';
 words.forEach(function(w){var test=cur?cur+' '+w:w;
   if(ctx.measureText(test).width>maxW&&cur){lines.push(cur);cur=w;}else cur=test;});
 if(cur)lines.push(cur);return lines;
}
function drawTagAndBubble(a,t,allowBubble){
 var topY=a.y-(a.id==='bob'?88:(a.id==='bot'?82:72));
 ctx.font='900 12.5px Nunito';
 var label=a.name+(a.control.driver==='owner'?' · SIM':'');
 var tw=ctx.measureText(label).width+20;
 ctx.fillStyle='rgba(255,248,231,.95)';rr(a.x-tw/2,topY-13,tw,21,5);ctx.fill();
 ctx.strokeStyle=a.color;ctx.lineWidth=2;rr(a.x-tw/2,topY-13,tw,21,5);ctx.stroke();
 px(a.x-tw/2+7,topY-7,7,7,a.color);
 ctx.fillStyle='#3d2c1e';ctx.textAlign='center';ctx.fillText(label,a.x+5,topY+2);
 if(a.emote&&a.emoteT>0){
   ctx.font='19px Nunito';ctx.fillText(a.emote,a.x+30,topY-16+Math.sin(t*4)*2.4);
 }
 if(allowBubble&&a.bubble&&a.bubbleT>0){
   ctx.font='800 13.5px Nunito';
   // Leave room for the camera buttons. Only clamp bubbles for visible speakers.
   const left=cam.x-viewW/(2*cam.zoom), right=cam.x+viewW/(2*cam.zoom);
   if(a.x<left||a.x>right)return;
   const maxText=Math.max(48,Math.min(168,(viewW-68)/cam.zoom-24));
   var lines=wrapText(a.bubble,maxText);
   var bw=Math.min(maxText,Math.max(...lines.map(l=>ctx.measureText(l).width)))+24;
   var bh=lines.length*17+16;
   var bx=clamp(a.x-bw/2,left+8/cam.zoom,right-54/cam.zoom-bw),by=topY-24-bh;
   const tail=clamp(a.x,bx+9,bx+bw-9);
   ctx.fillStyle='rgba(255,255,255,.97)';rr(bx,by,bw,bh,6);ctx.fill();
   ctx.strokeStyle='rgba(120,90,55,.4)';ctx.lineWidth=1.6;rr(bx,by,bw,bh,6);ctx.stroke();
   ctx.fillStyle='rgba(255,255,255,.97)';ctx.beginPath();
   ctx.moveTo(tail-6,by+bh-1);ctx.lineTo(tail+6,by+bh-1);ctx.lineTo(tail,by+bh+9);ctx.closePath();ctx.fill();
   ctx.fillStyle='#3d2c1e';ctx.textAlign='center';
   lines.forEach(function(l,i){ctx.fillText(l,bx+bw/2,by+22+i*17,maxText);});
 }
}
function tintForHour(h){
 if(h>=8&&h<17)return[0,0,0,0];
 if(h>=17&&h<19.5)return[255,140,60,0.20*(1-Math.abs(h-18.2)/1.4)];
 if(h>=19.5&&h<21)return[30,40,90,lerp(0.14,0.42,(h-19.5)/1.5)];
 if(h>=21||h<5)return[24,34,84,0.44];
 if(h>=5&&h<6.5)return[255,170,110,0.16];
 return[255,190,120,0.10*(1-(h-6.5)/1.5)];
}
function byDepth(a,b){
 return a.y-b.y || (a.id<b.id?-1:a.id>b.id?1:0);
}
function draw(view,t){
 var agents=view.agents,placedObjects=view.placed,mode=view.mode,clickMark=view.clickMark;
 /* sea fills the whole viewport first — no letterbox, no checkerboard */
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.imageSmoothingEnabled=false;
 var seaGrad=ctx.createLinearGradient(0,0,0,viewH);
 seaGrad.addColorStop(0,'#349abb');seaGrad.addColorStop(1,'#2a87ad');
 ctx.fillStyle=seaGrad;ctx.fillRect(0,0,viewW,viewH);
 var tilePx=32*cam.zoom,ox=(-(cam.x*cam.zoom-viewW/2))%tilePx,oy=(-(cam.y*cam.zoom-viewH/2))%tilePx;
 ctx.fillStyle='rgba(255,255,255,.055)';
 for(var sx=ox-tilePx;sx<viewW;sx+=tilePx)for(var sy=oy-tilePx;sy<viewH;sy+=tilePx)
   if(((Math.round(sx/tilePx)+Math.round(sy/tilePx))%2+2)%2===0)ctx.fillRect(sx,sy,tilePx,tilePx);
 ctx.translate(viewW/2,viewH/2);ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.x,-cam.y);
 drawGround(t);
 drawAmbient(t,view.clockMin/60);
 var drawables=[];
 HOUSES.forEach(function(h){drawables.push({y:h.y+2,id:'0:'+h.name,fn:function(){drawHouse(h);}});});
 TREES.forEach(function(tr){drawables.push({y:tr.y,id:'1:'+tr.x,fn:function(){drawTree(tr,t);}});});
 placedObjects.forEach(function(o){drawables.push({y:o.y,id:'2:'+o.id,fn:function(){drawPlaced(o,t);}});});
 LAMPS.forEach(function(l){drawables.push({y:l[1],id:'3:'+l[0],fn:function(){drawLampPost(l[0],l[1],t);}});});
 drawables.push({y:340,id:'4:fountain',fn:function(){drawFountain(t);}});
 drawables.push({y:416,id:'5:shop',fn:drawShop});
 drawables.push({y:324,id:'6:sign',fn:drawSignpost});
 drawables.push({y:416,id:'7:board',fn:drawNoticeBoard});
 drawables.push({y:380,id:'8:fence',fn:function(){
   drawFenceRun(138,376,256,376);
   px(188,318,5,26,'#8a5a30');px(152,298,76,22,'#c08a4e');px(152,298,76,4,'#a9743f');
   ctx.fillStyle='#fff8e7';ctx.font='900 11px Nunito';ctx.textAlign='center';
   ctx.fillText('YABI · soon',190,313);}});
 agents.forEach(function(a){drawables.push({y:a.y,id:'9:'+a.id,fn:function(){
   pixelShadow(a.x,a.y+3,a.id==='bob'?44:40);
   if(a.id===selected.id){ctx.strokeStyle='rgba(242,179,61,.95)';ctx.lineWidth=2.6;
     ctx.setLineDash([6,5]);ellipse(a.x,a.y+4,30,10);ctx.stroke();ctx.setLineDash([]);}
   drawAgentSprite(a,t);
 }});});
 drawables.sort(byDepth).forEach(function(d){d.fn();});
 // build-mode tile grid + placement ghost
 if(mode==='build'){
   ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=1;
   ctx.beginPath();
   for(var gx=0;gx<=W;gx+=TILE){ctx.moveTo(gx,0);ctx.lineTo(gx,H);}
   for(var gy=0;gy<=H;gy+=TILE){ctx.moveTo(0,gy);ctx.lineTo(W,gy);}
   ctx.stroke();
   if(buildTool==='erase'){
     ctx.strokeStyle='#fff5dc';ctx.lineWidth=3;
     ctx.fillStyle='rgba(195,49,36,.45)';
     placedObjects.forEach(function(o){
       const x=o.x-TILE/2+2,y=o.y-TILE/2+2;
       ctx.fillRect(x,y,TILE-4,TILE-4);
       ctx.strokeRect(x,y,TILE-4,TILE-4);
     });
   }
   if(hoverPos){
     var hx=snapTile(hoverPos.x),hy=snapTile(hoverPos.y);
     ctx.strokeStyle='rgba(242,179,61,.95)';ctx.lineWidth=3;
     ctx.strokeRect(hx-TILE/2+1,hy-TILE/2+1,TILE-2,TILE-2);
     if(buildTool!=='erase'){ctx.globalAlpha=0.55;
       drawPlaced({type:buildTool,x:hx,y:hy},t);ctx.globalAlpha=1;}
   }
 }
 if(objectFlash&&view.simTime<objectFlash.until){
   var of=objectFlash.obj,oph=(t*2)%1;
   ctx.strokeStyle='rgba(242,179,61,'+(0.95-oph*0.5)+')';ctx.lineWidth=3;
   ellipse(of.cx,of.cy,of.r*.72+oph*8,(of.r*.72+oph*8)*.5);ctx.stroke();
   ctx.font='900 13px Nunito';var ol=of.icon+' '+of.name,ow=ctx.measureText(ol).width+20;
   ctx.fillStyle='rgba(255,248,231,.95)';rr(of.cx-ow/2,of.cy-of.r*.62-26,ow,22,6);ctx.fill();
   ctx.fillStyle='#3d2c1e';ctx.textAlign='center';ctx.fillText(ol,of.cx,of.cy-of.r*.62-11);
 }
 if(clickMark&&mode==='takeover'){
   var ph=(t*2)%1;ctx.strokeStyle='rgba(242,179,61,'+(1-ph)+')';ctx.lineWidth=3;
   ellipse(clickMark.x,clickMark.y,8+ph*16,(8+ph*16)*.45);ctx.stroke();
   px(clickMark.x-3,clickMark.y-2,7,5,'#f2b33d');
 }
 var hour=view.clockMin/60,tint=tintForHour(hour);
 if(tint[3]>0.01){
   if(tint[3]>0.3){ctx.fillStyle='rgba(255,255,220,.9)';
     for(var i=0;i<70;i++){var sx=cam.x-viewW/cam.zoom/2+((i*173)%Math.max(1,Math.round(viewW/cam.zoom))),
       sy=cam.y-viewH/cam.zoom/2+((i*97)%Math.round(viewH/cam.zoom*0.45));
       ctx.globalAlpha=.35+.65*Math.abs(Math.sin(t*1.6+i));
       ctx.fillRect(sx,sy,3,3);}
     ctx.globalAlpha=1;}
   ctx.fillStyle='rgba('+tint[0]+','+tint[1]+','+tint[2]+','+tint[3]+')';
   ctx.fillRect(cam.x-viewW/cam.zoom/2-4,cam.y-viewH/cam.zoom/2-4,
     viewW/cam.zoom+8,viewH/cam.zoom+8);
   if(tint[3]>0.16)LAMPS.concat(placedObjects.filter(function(o){return o.type==='lamp';})
     .map(function(o){return[o.x,o.y-2];})).forEach(function(l){
     var g=ctx.createRadialGradient(l[0],l[1]-46,2,l[0],l[1]-46,52);
     g.addColorStop(0,'rgba(255,220,140,.55)');g.addColorStop(1,'rgba(255,220,140,0)');
     ctx.fillStyle=g;ellipse(l[0],l[1]-46,52,52);ctx.fill();});
 }
 // Keep a waiting visitor's question legible even when neighbours walk past.
 const speaker=agents.find(a=>a.id===view.questionFrom && a.bubbleT>0 &&
   Math.abs(a.x-cam.x)*cam.zoom<viewW/2 && Math.abs(a.y-cam.y)*cam.zoom<viewH/2);
 agents.slice().sort(byDepth).forEach(function(a){
   if(a!==speaker)drawTagAndBubble(a,t,!speaker||Math.abs(a.x-speaker.x)*cam.zoom>300);
 });
 if(speaker)drawTagAndBubble(speaker,t,true);
}
