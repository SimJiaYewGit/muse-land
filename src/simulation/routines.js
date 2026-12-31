// Clock shortcuts change island time only. Never replay missed appointments.
const clockPresets={morning:600,afternoon:840,evening:1110,night:1290};
function setIslandPeriod(period){
 if(Object.hasOwn(clockPresets,period))clockMin=clockPresets[period];
}
function islandPeriod(){
 if(clockMin<360||clockMin>=1260)return 'night';
 if(clockMin<720)return 'morning';
 return clockMin<1080?'afternoon':'evening';
}
function homeTime(period){return period==='evening'||period==='night';}
function routineSummary(a){
 const favorite=PLACES.find(p=>p.id===a.routine.favorite);
 switch(islandPeriod()){
   case 'morning':return 'Morning · Meet at the plaza';
   case 'afternoon':return 'Favourite · '+favorite.act;
   case 'evening':return 'Evening · Wind down at home';
   case 'night':return 'Night · Rest at home';
 }
}

function routineDestination(a,period,first){
 const plan=a.routine;
 if(homeTime(period))return plan.home;
 if(a.needs.energy<38)return 'picnic';
 if(first)return period==='morning'?plan.morning:plan.favorite;
 if(a.needs.fun<45&&a.targetPlace?.id!==plan.favorite)return plan.favorite;
 const options=period==='morning'?['plaza','fountain','meadow','picnic','orchard']:
   [plan.favorite,...plan.outings];
 return pick(options.filter(id=>id!==a.targetPlace?.id));
}

function beginRoutine(a){
 if(a.state==='sleep')a.emoteT=0;
 const period=islandPeriod();
 const id=routineDestination(a,period,period!==a.period);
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
   return;
 }
 a.stateLabel=homeTime(period)?'Heading home':
   a.needs.energy<38?'Going for a snack to recharge':'Heading to '+place.name;
}

function restAtHome(a){
 const sleeping=islandPeriod()==='night';
 a.state=sleeping?'sleep':'home';
 a.stateLabel=sleeping?'Sleeping at home':'Relaxing on the doorstep';
 a.moving=false;
 a.face4='down';a.dir='S';
 emote(a,sleeping?'💤':'☕',3);
}
