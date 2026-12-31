// Half-tile nodes keep narrow crossings usable. Only terrain is cached.
const stride=TILE/2, navWidth=W/stride, navHeight=H/stride;
const navNodes=Array.from({length:navWidth*navHeight},(_,id)=>{
 const x=(id%navWidth)*stride,y=Math.floor(id/navWidth)*stride;
 return terrainOpen(x,y)?{id,x,y,edges:[]}:null;
});
for(const node of navNodes){
 if(!node)continue;
 for(const offset of [1,navWidth]){
   const next=navNodes[node.id+offset];
   if(!next||Math.abs(next.x-node.x)>stride)continue;
   if(!terrainOpen((node.x+next.x)/2,(node.y+next.y)/2))continue;
   node.edges.push(next.id);
   next.edges.push(node.id);
 }
}

// Solid bases are snapped to nodes. Mask every node inside each collision circle.
function obstacleMask(extra){
 const blocked=new Uint8Array(navNodes.length);
 for(const o of extra?[...placedObjects,extra]:placedObjects){
   if(o.type==='flower')continue;
   const radius=Math.ceil(SOLID_RADIUS/stride);
   for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
     if((dx*dx+dy*dy)*stride*stride<SOLID_RADIUS**2)
       blocked[(o.y/stride+dy)*navWidth+o.x/stride+dx]=1;
   }
 }
 return blocked;
}
function clearLine(a,b,extra){
 const dx=b.x-a.x,dy=b.y-a.y;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
 for(let i=1;i<=steps;i++){
   const x=a.x+dx*i/steps,y=a.y+dy*i/steps;
   if(!walkable(x,y)||extra&&Math.hypot(x-extra.x,y-extra.y)<SOLID_RADIUS)return false;
 }
 return true;
}
function anchor(point,blocked,extra){
 const col=Math.round(point.x/stride),row=Math.round(point.y/stride);
 let best=-1,distance=Infinity;
 for(let y=row-1;y<=row+1;y++)for(let x=col-1;x<=col+1;x++){
   const id=y*navWidth+x,node=navNodes[id];
   if(!node||blocked[id])continue;
   const d=(point.x-node.x)**2+(point.y-node.y)**2;
   if(d<distance&&clearLine(point,node,extra)){best=id;distance=d;}
 }
 return best;
}
function explore(start,blocked,goal){
 const parent=new Int32Array(navNodes.length).fill(-1);
 if(start<0)return parent;
 parent[start]=start;
 const queue=[start];
 for(let i=0;i<queue.length;i++){
   const id=queue[i];
   if(id===goal)break;
   for(const next of navNodes[id].edges){
     if(blocked[next]||parent[next]!==-1)continue;
     parent[next]=id;
     queue.push(next);
   }
 }
 return parent;
}
function routeTo(actor,goal){
 if(!walkable(goal.x,goal.y))return null;
 if(clearLine(actor,goal))return [goal];
 const mask=obstacleMask();
 const start=anchor(actor,mask),end=anchor(goal,mask);
 if(start<0||end<0)return null;
 const parent=explore(start,mask,end);
 if(parent[end]===-1)return null;
 const reverse=[goal];
 for(let id=end;id!==start;id=parent[id])reverse.push(navNodes[id]);
 reverse.push(navNodes[start]);
 // Skip visible intermediate nodes. Never give actors references to graph edges.
 const path=[];
 let from=actor;
 for(let i=reverse.length-1;i>=0;i--){
   if(i>0&&clearLine(from,reverse[i-1]))continue;
   const {x,y}=reverse[i];
   path.push({x,y});
   from=reverse[i];
 }
 return path;
}

const accessPoints=[...PLACES,...INTERACTABLES.map(o=>o.stand),
 ...HOUSES.map(h=>({x:h.x,y:h.y+TILE/2}))];
function placementRisk(candidate){
 if(onBridge(candidate.x,candidate.y))return true;
 const points=[...agents,...spawnPoints,...accessPoints];
 for(const a of agents)if(a.path.length)points.push(a.path.at(-1));
 if(points.some(p=>Math.hypot(p.x-candidate.x,p.y-candidate.y)<SOLID_RADIUS))return true;
 // A legacy save may already have an isolated point. Reject only newly lost access.
 const plaza=PLACES.find(p=>p.id==='plaza');
 function reachable(extra){
   const mask=obstacleMask(extra);
   const parent=explore(anchor(plaza,mask,extra),mask);
   return p=>walkable(p.x,p.y)&&parent[anchor(p,mask,extra)]>=0;
 }
 const after=reachable(candidate);
 const lost=points.filter(p=>!after(p));
 return lost.length>0&&lost.some(reachable());
}
