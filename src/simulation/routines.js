// Clock shortcuts change island time only. Never replay missed appointments.
const clockPresets={morning:600,afternoon:840,evening:1110,night:1290};
function setIslandPeriod(period){
 if(Object.hasOwn(clockPresets,period))clockMin=clockPresets[period];
}
function islandPeriod(a){
 const shift=a?{early:-30,standard:0,late:30}[preferredRhythm(a)]:0;
 if(clockMin<360+shift||clockMin>=1260+shift)return 'night';
 if(clockMin<720)return 'morning';
 return clockMin<1080+shift?'afternoon':'evening';
}
function homeTime(period){return period==='evening'||period==='night';}
function routineSummary(a){
 const favoriteId=favoritePlace(a.profile);
 const favorite=PLACES.find(p=>p.id===favoriteId);
 switch(islandPeriod(a)){
   case 'morning':return 'Morning · Meet at the plaza';
   case 'afternoon':return favorite?'Favourite · '+favorite.act:'Afternoon · Explore the island';
   case 'evening':return 'Evening · Wind down at home';
   case 'night':return 'Night · Rest at home';
 }
}

function routineDestination(a,period,first){
 const plan=a.routine;
 if(homeTime(period))return plan.home;
 if(a.needs.energy<38)return 'picnic';
 if(first&&period==='morning')return plan.morning;
 const options=period==='morning'?['plaza','fountain','meadow','picnic','orchard']:
   [...activityIds];
 for(const id of activityIds){
   if((a.guidance[id]>0||activeGoal(a)?.place===id)&&!options.includes(id))options.push(id);
 }
 const choices=[];
 for(const id of options){
   const place=PLACES.find(p=>p.id===id);
   if(!walkable(place.x,place.y))continue;
   choices.push({id,score:outingScore(a,place,period,first)});
 }
 if(!choices.length)return plan.morning;
 choices.sort((a,b)=>b.score-a.score);
 if(first||a.needs.fun<45)return choices[0].id;
 // A seeded softmax keeps lower-ranked outings possible without flattening preferences.
 const temperature=9+8*effectiveTrait(a,'curiosity');
 const weights=choices.map(c=>Math.exp((c.score-choices[0].score)/temperature));
 let draw=randomUnit()*weights.reduce((sum,w)=>sum+w,0);
 for(let i=0;i<choices.length;i++){
   draw-=weights[i];
   if(draw<0)return choices[i].id;
 }
 return choices[0].id;
}

function beginRoutine(a){
 if(a.state==='sleep')a.emoteT=0;
 const period=islandPeriod(a);
 const first=period!==a.period;
 const id=routineDestination(a,period,first);
 const place=PLACES.find(p=>p.id===id);
 // Several residents share the square. Give them space around the meeting point.
 const offset=id==='plaza'||id==='fountain'?a.routine.side*28:0;
 const move=y=>residentAction(a,'move',{x:place.x,y,placeId:id});
 let result=move(place.y+offset);
 if(!result.ok&&offset)result=move(place.y);
 a.period=period;
 if(!result.ok){
   a.path=[];a.moving=false;a.targetPlace=null;
   a.state='idle';a.timer=5;a.stateLabel='Taking a break';
   a.lastChoice='Could not reach '+place.name+'.';
   return;
 }
 a.lastChoice=explainChoice(a,place,period,first);
 a.stateLabel=homeTime(period)?'Heading home':
   a.needs.energy<38?'Going for a snack to recharge':'Heading to '+place.name;
}

function restAtHome(a){
 const sleeping=islandPeriod(a)==='night';
 a.state=sleeping?'sleep':'home';
 a.stateLabel=sleeping?'Sleeping at home':'Relaxing on the doorstep';
 a.moving=false;
 a.face4='down';a.dir='S';
 emote(a,sleeping?'💤':'☕',3);
}
