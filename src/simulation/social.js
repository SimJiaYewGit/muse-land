// One local journal per resident. Never store speech or owner instructions.
function emptyJournal(){return {bonds:[],discoveries:[]};}
function clearJournals(){
 for(const a of agents){
   if(a.chatWith)endChat(a);
   a.journal=emptyJournal();a.outing=null;
 }
}
clearJournals();

function friendship(a,b){
 return a.journal.bonds.find(row=>row.peer===b.id)?.points||0;
}
function passion(a,topic){
 return a.journal.discoveries.find(row=>row.topic===topic)?.passion||0;
}
function sharedTopic(a,b){
 // Start with an interest without a game action. Rotate through public topics.
 const topics=[...a.profile.interests].sort((x,y)=>
   Number(Object.values(outingTopics).includes(x.label))-Number(Object.values(outingTopics).includes(y.label)));
 const visits=a.journal.bonds.find(row=>row.peer===b.id)?.chats||0;
 return topics[visits%topics.length].label;
}
// Keep custom profile labels out of public speech.
const topicLines=new Map([
 ['astronomy','I stayed up counting stars last night.'],
 ['baking','My first batch of buns came out all lopsided!'],
 ['poetry','I wrote a little poem about the tide.'],
 ['fishing','I almost caught the big one at the pond!'],
 ['food','I packed extra sandwiches today.'],
 ['shells','Have you seen the pink shells on the beach?'],
 ['reading','I love reading the notices in the square.'],
 ['shopping','I keep going back to the shop for berry buns.'],
 ['exploring','I found a new path along the river.'],
 ['gardening','My fruit trees are flowering!'],
 ['flowers','The meadow smells so sweet today.'],
 ['music','I heard a new tune by the bridge.']
]);
function topicLine(actor,topic){
 return topicLines.get(topic)||pick(LINES[actor.id]);
}
function remember(a,b,topic,place){
 const {bonds,discoveries}=a.journal;
 let bond=bonds.find(row=>row.peer===b.id);
 if(!bond){
   bond={peer:b.id,points:0,chats:0,outings:0,topic:'',place:''};
   bonds.push(bond);
 }
 const known=a.profile.interests.some(i=>i.label===topic);
 const gain=place?12:6+Math.round(a.profile.traits.sociability*8)+(known?3:0);
 bond.points=Math.min(100,bond.points+gain);
 if(place){bond.outings++;bond.place=place;}
 else{bond.chats++;bond.topic=topic;}
 if(!known){
   let item=discoveries.find(row=>row.topic===topic);
   if(!item&&discoveries.length<48){
     item={topic,source:b.id,passion:0};
     discoveries.push(item);
   }
   if(item)item.passion=Math.min(100,item.passion+8+Math.round(12*a.profile.traits.curiosity));
 }
}
function availableToMeet(a){
 return !a.eventLock&&driverFor(a)==='ambient'&&!homeTime(islandPeriod(a))&&
   !a.outing&&!['chat','sleep','home'].includes(a.state);
}
function requestVisit(a,id){
 const peer=agents.find(other=>other.id===id);
 if(!peer||peer===a)return 'invalid';
 if(!availableToMeet(a)||!availableToMeet(peer))return 'busy';
 if(!routeTo(a,peer))return 'blocked';
 a.state='seek';a.seekTarget=peer;a.seekTimer=0;a.path=[];
 a.stateLabel='Visiting '+peer.name;
 a.lastChoice='You suggested a chat with '+peer.name+'.';
 return {type:'VisitRequested',peer:id};
}

function finishSocialChat(a,b,topics){
 endChat(a);
 remember(a,b,topics[1],'');
 remember(b,a,topics[0],'');
 emitEffect('journal');
 // A second conversation can turn into a shared outing if both are free.
 if(friendship(a,b)<16||friendship(b,a)<16||!availableToMeet(a)||!availableToMeet(b)||
    a.period!==islandPeriod(a)||b.period!==islandPeriod(b))return;
 const place=PLACES.find(p=>p.id==='picnic');
 const pair=[a,b];
 const stops=pair.map((actor,i)=>({x:place.x+(i?23:-23),y:place.y,placeId:place.id}));
 if(!pair.every((actor,i)=>routeTo(actor,stops[i])))return;
 const outing={pair,place,until:simTime+20};
 for(let i=0;i<pair.length;i++){
   const actor=pair[i];
   if(!residentAction(actor,'move',stops[i]).ok){a.outing=null;return;}
   actor.outing=outing;
   actor.stateLabel='Picnic with '+pair[1-i].name;
   actor.lastChoice='Planning a picnic after catching up with '+pair[1-i].name+'.';
 }
 say(a,'Picnic together?',3);
 say(b,'I’ll meet you at the blanket!',3);
}
function updateOuting(outing){
 const {pair,place}=outing;
 const [a,b]=pair;
 const cancelled=simTime>=outing.until||pair.some(p=>p.outing!==outing||p.eventLock||
   driverFor(p)!=='ambient'||p.period!==islandPeriod(p)||p.targetPlace!==place||
   !['walk','activity'].includes(p.state));
 if(!cancelled){
   const arrived=p=>p.state==='activity'&&dist(p,place)<=TILE;
   if(!pair.every(arrived)){
     for(const p of pair)if(arrived(p))p.timer=Math.max(p.timer,1);
     return;
   }
   for(const [p,other] of [[a,b],[b,a]]){
     remember(p,other,outingTopics[place.id],place.id);
     p.stateLabel='Sharing a picnic with '+other.name;
     emote(p,'♥',3);
   }
   emitEffect('journal');
 }
 for(const p of pair)if(p.outing===outing)p.outing=null;
}

// Versioned snapshot is separate from the original six-field island save.
function journalSnapshot(){
 return {version:1,residents:agents.map(a=>({id:a.id,
   bonds:a.journal.bonds.map(row=>({...row})),discoveries:a.journal.discoveries.map(row=>({...row}))}))};
}
function restoreJournals(data){
 if(data?.version!==1||!Array.isArray(data.residents)||data.residents.length!==agents.length)return false;
 const restored=[];
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const topic=s=>typeof s==='string'&&s.length>0&&s.length<=32&&!/[<>\u0000-\u001f]/.test(s);
 for(const a of agents){
   const row=data.residents.find(p=>p?.id===a.id);
   const peer=id=>agents.some(other=>other!==a&&other.id===id);
   if(!Array.isArray(row?.bonds)||!Array.isArray(row.discoveries)||
      row.bonds.length>=agents.length||row.discoveries.length>48)return false;
   const next=emptyJournal();
   for(const r of row.bonds){
     if(!peer(r?.peer)||!count(r.points)||r.points>100||!count(r.chats)||!count(r.outings)||
        !topic(r.topic)||!['','picnic'].includes(r.place)||next.bonds.some(b=>b.peer===r.peer))return false;
     const {peer:id,points,chats,outings,topic:label,place}=r;
     next.bonds.push({peer:id,points,chats,outings,topic:label,place});
   }
   for(const r of row.discoveries){
     if(!peer(r?.source)||!topic(r.topic)||!count(r.passion)||r.passion>100||
        next.discoveries.some(d=>d.topic===r.topic))return false;
     next.discoveries.push({topic:r.topic,source:r.source,passion:r.passion});
   }
   restored.push(next);
 }
 agents.forEach((a,i)=>a.journal=restored[i]);
 return true;
}
