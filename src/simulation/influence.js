// Local owner preferences are separate from public identity and hard permissions.
const guidanceStrength={guided:1,companion:0.6,independent:0.2};
const activityIds=Object.keys(outingTopics);
const defaultGuidance=Object.freeze({
 autonomy:'companion',social:0,explore:0,rhythm:'natural',
 ...Object.fromEntries(activityIds.map(id=>[id,0]))
});
function validGuidance(data){
 return data&&Object.keys(data).length===Object.keys(defaultGuidance).length&&
   Object.keys(defaultGuidance).every(k=>Object.hasOwn(data,k))&&
   typeof data.autonomy==='string'&&Object.hasOwn(guidanceStrength,data.autonomy)&&
   ['natural','early','standard','late'].includes(data.rhythm)&&
   ['social','explore',...activityIds].every(k=>[-1,0,1].includes(data[k]));
}
function guidanceAction(a,action,args){
 if(action==='guide'){
   if(!validGuidance(args))return 'invalid';
   a.guidance=Object.freeze({...args});
   return {type:'GuidanceChanged'};
 }
 if(action==='cancelGoal'){
   a.goal=null;
   return {type:'GoalCleared'};
 }
 if(!activityIds.includes(args.place)||![1,3].includes(args.visits))return 'invalid';
 a.goal={place:args.place,visits:args.visits,count:0,until:simTime+960,status:'active'};
 return {type:'GoalSuggested'};
}
function activeGoal(a){
 return a.goal?.status==='active'&&simTime<a.goal.until?a.goal:null;
}
function guidanceWeight(a){return guidanceStrength[a.guidance.autonomy];}
function effectiveTrait(a,trait){
 const adjustment=trait==='sociability'?a.guidance.social:a.guidance.explore;
 return clamp(a.profile.traits[trait]+adjustment*0.5*guidanceWeight(a),0,1);
}
function preferredRhythm(a){
 return a.guidance.rhythm==='natural'?a.profile.preferredRoutine:a.guidance.rhythm;
}
function influenceScore(a,id){
 const suggestion=activeGoal(a)?.place===id?100:0;
 return (a.guidance[id]*95+suggestion)*guidanceWeight(a)+(a.acquired[id]||0);
}

// Count successful autonomous visits only. A visit can count without increasing fun.
function recordVisit(a,place,funBefore){
 if(!activityIds.includes(place.id)||dist(a,place)>TILE)return;
 const goal=activeGoal(a);
 if(goal?.place===place.id&&++goal.count===goal.visits)goal.status='complete';
 if(a.needs.fun>funBefore&&interestAt(a.profile,place.id)<0.5)
   a.acquired[place.id]=Math.min(12,(a.acquired[place.id]||0)+2);
}

// Capture the factors at selection time. Later preference edits cannot rewrite them.
function explainChoice(a,place,period,first){
 if(homeTime(period))return 'Heading home for '+(period==='night'?'sleep.':'the evening.');
 if(a.needs.energy<38)return 'Low energy made a picnic the priority.';
 if(first&&period==='morning')return 'Starting the day at the morning meeting spot.';
 const id=place.id,reasons=[];
 if(activeGoal(a)?.place===id)reasons.push('your goal');
 if(a.guidance[id]>0)reasons.push('your encouragement');
 if(interestAt(a.profile,id)>=0.5)reasons.push('a personal interest');
 if(a.acquired[id])reasons.push('enjoyment from past visits');
 if(!a.recentPlaces.includes(id))reasons.push('a change of scenery');
 const last=reasons.pop();
 const reason=reasons.length?reasons.join(', ')+' and '+last:last;
 return 'Chose '+place.name+' for '+(reason||'a familiar outing')+
   (a.guidance[id]<0?', despite your preference for fewer visits.':'.');
}
