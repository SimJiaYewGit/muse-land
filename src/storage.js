/* ---------- Island persistence (this browser only) ---------- */
var SAVE_KEY='muse-land-day1',day2Choice=null;
function saveState(){
 try{
  localStorage.setItem(SAVE_KEY,JSON.stringify({
   placed:placedObjects,digest:digestItems,coins:coins,choice:day2Choice,
   polGift:policy.gift,polAvail:policy.availability}));
  var b=$('saveBtn');if(b){b.textContent='✓ Saved';setTimeout(function(){b.textContent='💾 Save island';},1400);}
 }catch(e){}
}
function loadState(){
 try{
  var raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
  restoreIsland(JSON.parse(raw));
  syncPolicyControls();
  return true;
 }catch(e){return false;}
}
function restoreIsland(d){
  if(Array.isArray(d.placed))placedObjects=d.placed.filter(function(o){
    return o&&['flower','tree','sign','lamp','gift'].indexOf(o.type)>=0&&isFinite(o.x)&&isFinite(o.y);})
    .slice(0,120).map(function(o){o.x=snapTile(o.x);o.y=snapTile(o.y);return o;});
  if(Array.isArray(d.digest))digestItems=d.digest.slice(0,40);
  if(isFinite(d.coins))coins=d.coins;
  if(typeof d.polGift==='boolean')policy.gift=d.polGift;
  if(typeof d.polAvail==='boolean')policy.availability=d.polAvail;
  if(d.choice)day2Choice=d.choice;
}
