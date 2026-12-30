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
 return unproject(cx-r.left,cy-r.top,cam,viewW,viewH);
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
function unproject(x,y,camera,width,height){
 return {x:camera.x+(x-width/2)/camera.zoom,y:camera.y+(y-height/2)/camera.zoom};
}
