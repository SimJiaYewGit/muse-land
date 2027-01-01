// Public game data only. Identity, controller authority and policies live elsewhere.
const traitNames=['sociability','curiosity','discipline','playfulness'];
function publicProfile(input){
 function check(ok){
   if(!ok)throw new TypeError('Invalid public personality profile');
 }
 function fields(obj,keys){
   check(obj&&typeof obj==='object'&&!Array.isArray(obj)&&
     Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)));
 }
 function unit(n){check(Number.isFinite(n)&&n>=0&&n<=1);return n;}
 function label(s,max){
   check(typeof s==='string'&&s.trim()&&s.length<=max&&!/[<>\u0000-\u001f]/.test(s));
   return s.trim();
 }
 fields(input,['version','traits','socialStyle','preferredRoutine','interests','aspirations']);
 check(input.version===1&&['early','standard','late'].includes(input.preferredRoutine));
 fields(input.traits,traitNames);
 const traits=Object.fromEntries(traitNames.map(k=>[k,unit(input.traits[k])]));
 check(Array.isArray(input.interests)&&input.interests.length>0&&input.interests.length<=12);
 const interests=input.interests.map(item=>{
   fields(item,['label','affinity']);
   return Object.freeze({label:label(item.label,32).toLowerCase(),affinity:unit(item.affinity)});
 });
 check(new Set(interests.map(i=>i.label)).size===interests.length);
 check(Array.isArray(input.aspirations)&&input.aspirations.length<=3);
 return Object.freeze({version:1,traits:Object.freeze(traits),socialStyle:label(input.socialStyle,120),
   preferredRoutine:input.preferredRoutine,interests:Object.freeze(interests),
   aspirations:Object.freeze(input.aspirations.map(s=>label(s,100)))});
}

// Authored example profiles for the offline demo, including Bob.
const demoProfiles={
 bob:publicProfile({
   version:1,traits:{sociability:0.58,curiosity:0.48,discipline:0.9,playfulness:0.65},
   socialStyle:'Warm, quietly disciplined and always ready for a snack.',preferredRoutine:'early',
   interests:[{label:'fishing',affinity:1},{label:'food',affinity:0.84},{label:'shells',affinity:0.48}],
   aspirations:['Catch the pond’s legendary fish.']
 }),
 bot:publicProfile({
   version:1,traits:{sociability:0.78,curiosity:0.91,discipline:0.8,playfulness:0.3},
   socialStyle:'Curious and literal. Loves sharing discoveries.',preferredRoutine:'standard',
   interests:[{label:'reading',affinity:1},{label:'shopping',affinity:0.72},{label:'exploring',affinity:0.58},{label:'astronomy',affinity:0.7}],
   aspirations:['Catalogue every island notice.']
 }),
 momo:publicProfile({
   version:1,traits:{sociability:0.36,curiosity:0.28,discipline:0.72,playfulness:0.4},
   socialStyle:'A quiet gardener who shows affection through baking.',preferredRoutine:'early',
   interests:[{label:'gardening',affinity:1},{label:'flowers',affinity:0.8},{label:'food',affinity:0.74},{label:'baking',affinity:0.85}],
   aspirations:['Grow enough fruit to open a bakery.']
 }),
 pico:publicProfile({
   version:1,traits:{sociability:0.92,curiosity:0.97,discipline:0.22,playfulness:0.98},
   socialStyle:'Outgoing and spontaneous. Sings for anyone who stops to listen.',preferredRoutine:'late',
   interests:[{label:'music',affinity:1},{label:'shells',affinity:0.82},{label:'exploring',affinity:0.73},{label:'poetry',affinity:0.67}],
   aspirations:['Compose a song from sounds around the island.']
 })
};

// Each option is a map place. Unmapped interests remain available for display.
const outingTopics={pond:'fishing',picnic:'food',orchard:'gardening',meadow:'flowers',
 bridge:'music',beach:'shells',eastbank:'exploring',shop:'shopping',signpost:'reading'};
function interestAt(profile,id){
 return profile.interests.find(i=>i.label===outingTopics[id])?.affinity??0.15;
}
function favoritePlace(profile){
 const supported=Object.keys(outingTopics).filter(id=>profile.interests.some(i=>i.label===outingTopics[id]));
 return supported.reduce((best,id)=>!best||interestAt(profile,id)>interestAt(profile,best)?id:best,null);
}
function companyThreshold(a){return 20+38*effectiveTrait(a,'sociability');}
function socialBreak(a){return 54-34*effectiveTrait(a,'sociability')+randomUnit()*10;}

function socialTarget(a){
 let best=null,score=-Infinity;
 for(const other of agents){
   if(other===a||other.outing||other.eventLock||other.state==='chat'||other.state==='sleep'||
      homeTime(islandPeriod(other))||driverFor(other)==='scripted')continue;
   const shared=a.profile.interests.reduce((sum,i)=>{
     const match=other.profile.interests.find(o=>o.label===i.label);
     return sum+(match?i.affinity*match.affinity:0);
   },0);
   const value=shared*80+friendship(a,other)*1.5-dist(a,other);
   if(value>score){score=value;best=other;}
 }
 return best;
}

// Only authored game lines become public speech. Never quote free-form profile text.
function smallTalk(a){
 const {playfulness,curiosity,sociability}=a.profile.traits;
 const options=['That sounds lovely.','I’ll think about that on my walk.'];
 if(playfulness>0.6)options.push('Race you there!','Ha! I like the sound of that.');
 if(curiosity>0.65)options.push('How did you find out?','What happened next?');
 if(sociability>0.7)options.push('Let’s go together sometime.','I love catching up with you.');
 return pick(options);
}

// Pure score. Noise comes from the seeded planner, never from inspection.
function outingScore(a,place,period,first){
 const {discipline,playfulness}=a.profile.traits;
 const curiosity=effectiveTrait(a,'curiosity');
 const affinity=interestAt(a.profile,place.id);
 const planned=period==='morning'?a.routine.morning:favoritePlace(a.profile);
 let score=affinity*(50+(100-a.needs.fun)*0.45);
 if(first&&place.id===planned)score+=40+discipline*50;
 if(place.id==='picnic')score+=Math.max(0,55-a.needs.energy)*2;
 if(['bridge','beach','eastbank'].includes(place.id))score+=playfulness*12;
 const company=agents.filter(other=>other!==a&&other.state!=='sleep'&&dist(other,place)<90).length;
 score+=company*(effectiveTrait(a,'sociability')-0.5)*14;
 if(!a.recentPlaces.includes(place.id))score+=curiosity*22;
 if(place.id===a.targetPlace?.id)score-=62;
 else if(a.recentPlaces.includes(place.id))score-=curiosity*32;
 return score-dist(a,place)/32+influenceScore(a,place.id)+passion(a,outingTopics[place.id])*0.22;
}
