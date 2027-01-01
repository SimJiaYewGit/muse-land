var selected=bob;

var chatLogLines=[],chatOpen=false,chatUnread=0;
function escHtml(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function pushChatLine(name,text,color){
 var last=chatLogLines[chatLogLines.length-1];
 if(last&&last.name===name&&last.text===text)return;
 chatLogLines.push({name:name,text:text,color:color||'#3e9b4f'});
 if(chatLogLines.length>40)chatLogLines.shift();
 if(!chatOpen){chatUnread=Math.min(99,chatUnread+1);refreshChatBadge();}
 renderChatLog();
}
function refreshChatBadge(){
 var b=$('chatBadge');if(!b)return;
 b.textContent=chatUnread>9?'9+':chatUnread;b.hidden=!chatUnread||chatOpen;
}
function renderChatLog(){
 var el=$('chatLog');if(!el)return;
 el.innerHTML=chatLogLines.length?chatLogLines.map(function(l){
   return '<div class="chatline"><span class="cdot" style="background:'+l.color+'"></span><b>'+
     escHtml(l.name)+':</b> '+escHtml(l.text)+'</div>';}).join('')
   :'<div class="chatline">Quiet on the island… for now.</div>';
 el.scrollTop=el.scrollHeight;
}
function refreshChatUI(){
 var take=mode==='takeover';
 $('sayForm').hidden=!take;
 $('chatTakeBtn').hidden=take;
 $('chatNote').hidden=take;
 $('chatSub').textContent=take?'You are speaking as Bob 🐯':'What the residents are saying';
 $('sayInput').disabled=!take;$('sayBtn').disabled=!take;
}
function setChatOpen(open,focusInput){
 if(!open)cancelReply();
 chatOpen=open;
 $('chatPop').classList.toggle('show',open);
 $('chatBtn').setAttribute('aria-expanded',open?'true':'false');
 if(open){chatUnread=0;refreshChatUI();renderChatLog();
   if(focusInput&&mode==='takeover')setTimeout(function(){$('sayInput').focus();},60);}
 refreshChatBadge();
}

/* ---------- Log & digest ---------- */
function addLog(html,cls){
 var d=document.createElement('div');d.className='logitem'+(cls?' '+cls:'');
 d.innerHTML=html;$('logList').prepend(d);return d;
}
function logSimple(icon,text){
 addLog('<span class="when">'+fmtClock(clockMin)+' island time</span><br>'+icon+' '+text);
}
function renderDigest(){
 var list=$('digestList');
 $('digestCount').textContent=digestItems.length?'('+digestItems.length+')':'';
 var _bd=$('digestBadge');if(_bd){_bd.textContent=digestItems.length;_bd.hidden=!digestItems.length;}
 $('digestClear').hidden=!digestItems.length;
 if(!digestItems.length){list.innerHTML='<p class="empty">Nothing yet. Trigger an event above — especially with “Sim is asleep” on.</p>';return;}
 list.innerHTML=digestItems.map(function(d){
   var chip=d.tier==='g'?'<span class="chip g">Handled</span>':d.tier==='y'?'<span class="chip y">Policy</span>':
            d.tier==='r'?'<span class="chip r">Needs Sim</span>':'<span class="chip gr">Note</span>';
   return '<div class="digestitem">'+chip+d.text+'<br><span class="when">'+d.when+' island time</span></div>';
 }).join('');
}
$('digestClear').addEventListener('click',function(){
 digestItems=[];renderDigest();saveState();
 logSimple('🌅','Sim reviewed the morning digest. All clear.');
});
/* ---------- Tier / status UI ---------- */
function litTier(id,on){$(id).classList.toggle('lit',!!on);}
function refreshStatus(){
 var bodyState=mode==='takeover'?'owner-controlled (Sim is driving)':bob.stateLabel.toLowerCase();
 $('mindStatus').innerHTML=
  '<span class="dot" style="background:var(--green)"></span><b>Body</b> (local simulation): '+bodyState+'<br>'+
  '<span class="dot" style="background:'+(mindAwake?'var(--gold)':'var(--grey)')+'"></span><b>Mind</b> (scripted demo): '+mindLabel+'<br>'+
  '<span class="dot" style="background:'+(asleep?'#33415e':'var(--gold)')+'"></span><b>Owner</b>: Sim is '+(asleep?'asleep 😴 — digest mode':'awake ☀️');
 $('coinCount').textContent=coins;
}

/* ---------- Polling hook ---------- */
document.querySelectorAll('[data-poll]').forEach(function(btn){
 btn.addEventListener('click',function(){
   document.querySelectorAll('[data-poll]').forEach(function(b){b.classList.remove('on');});
   btn.classList.add('on');pollSecs=+btn.dataset.poll;nextPollAt=simTime+pollDemo[pollSecs];
   logSimple('🪝','Hook poll interval set to '+(pollSecs<60?pollSecs+'s':(pollSecs/60)+' min')+'. Latency vs. cost trade-off updated.');
 });
});
function refreshPollUI(){
 var total=pollDemo[pollSecs],left=clamp(nextPollAt-simTime,0,total);
 $('pollFill').style.width=((1-left/total)*100)+'%';
 $('pollMeta').textContent='Hook polls Muse-Land’s event inbox every '+(pollSecs<60?pollSecs+'s':(pollSecs/60)+' min')+
   ' (demo '+total+'s) · next poll in '+left.toFixed(1)+'s · inbox: '+(pendingEvent&&pendingEvent.stage==='inbox'?'1 event waiting':'empty');
}

document.querySelectorAll('[data-ev]').forEach(function(btn){
 btn.addEventListener('click',function(){triggerEvent(btn.dataset.ev);});
});
function setEvButtons(on){document.querySelectorAll('[data-ev]').forEach(function(b){b.disabled=!on;});}
function stageLine(text){
 var box=scenarioEntry.querySelector('.stages');
 if(box.dataset.started)box.innerHTML+='<br>'+text;
 else{box.innerHTML=text;box.dataset.started='1';}
}
var scenarioEntry;
function syncPolicyControls(){
 $('polGift').checked=policy.gift;
 $('polAvail').checked=policy.availability;
}
function flushEffects(){
 for(const {type,args} of takeEffects()){
   switch(type){
     case 'journal':saveJournals();break;
     case 'buildEvent': showBuildEvent(args[0]);break;
     case 'chat': pushChatLine(...args);break;
     case 'mode': displayMode(...args);break;
     case 'handoff': {
       const {reason,messages,interactions}=args[0];
       logSimple('👀','Bob resumed autonomy ('+reason+'). Chat actions: '+messages+'. Interactions: '+interactions+'.');
       break;
     }
     case 'log': logSimple(...args);break;
     case 'scenario': scenarioEntry=addLog(...args);break;
     case 'stage': stageLine(...args);break;
     case 'tier': litTier(...args);break;
     case 'status': refreshStatus();break;
     case 'buttons': setEvButtons(...args);break;
     case 'digest': renderDigest();break;
     case 'activity':
       if($('objCard').dataset.target===args[0])$('objHint').textContent=args[1];
       break;
     case 'save': saveState();break;
     default: throw new Error('Unknown island effect: '+type);
   }
 }
 if($('objCard').classList.contains('show'))syncActivityCard();
}
function showBuildEvent(event){
 const item=TOOL_NAMES[event.item];
 if(event.type==='ObjectRemoved')logSimple('🧽','Removed the '+item+'.');
 else if(event.controller==='owner')logSimple('🔨','Sim placed a <b>'+item+'</b> on the grid.');
 else{
   const actor=agents.find(a=>a.id===event.actorId);
   logSimple('🌱',escHtml(actor.name)+' placed a '+item+'.');
 }
}
