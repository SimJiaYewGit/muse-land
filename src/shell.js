"use strict";
/* ---------- Game-first shell: tabs, drawer, overlays ---------- */
(function(){
  function $(id){return document.getElementById(id);}
  var drawer=$('drawer'),title=$('panelTitle'),toast=$('toast'),toastT=null;
  var TITLES={events:'📨 Events',policy:'🛡️ Policy',digest:'🌅 Digest & log',settings:'⚙️ Settings'};
  var openPanel=null,buildArmed=false;
  TITLES.guidance='🌱 My Muse';
  TITLES.journal='Island journal';
  function showJournal(a){
    $('inspCard').classList.remove('show');
    openDrawer('journal');
    setActiveTab('settings');
    renderJournal(a);
  }
  $('openJournal').onclick=()=>showJournal(localResident);
  $('inspectJournal').onclick=()=>showJournal(selected||localResident);
  $('journalBonds').onclick=e=>{
    const peer=e.target.closest('[data-visit]')?.dataset.visit;
    if(!peer)return;
    const result=ownerAction('visit',{peer});
    if(!result.ok){
      $('journalNote').textContent=mode==='watch'?'Try again when both residents are free and awake.':'Switch to Watch to suggest a visit.';
      return;
    }
    closeDrawer();setActiveTab('island');
    showToast(localResident.stateLabel+' · Finish the chat to grow closer.');
  };
  function openGuide(){
    $('inspCard').classList.remove('show');
    openDrawer('guidance');
    setActiveTab('settings');
    renderGuidance();
  }
  $('openGuide').addEventListener('click',openGuide);
  $('inspectGuide').addEventListener('click',openGuide);
  function showToast(msg){
    toast.textContent=msg;toast.classList.add('show');
    clearTimeout(toastT);toastT=setTimeout(function(){toast.classList.remove('show');},2600);
  }
  window.__mlShowToast=showToast;
  function setActiveTab(name){
    document.querySelectorAll('.tab').forEach(function(t){
      t.classList.toggle('active',t.dataset.tab===name);});
  }
  function closeDrawer(){
    drawer.classList.remove('open');openPanel=null;
    document.querySelectorAll('.panel').forEach(function(p){p.classList.remove('show');});
  }
  function openDrawer(name){
    openPanel=name;title.textContent=TITLES[name]||name;
    document.querySelectorAll('.panel').forEach(function(p){
      p.classList.toggle('show',p.dataset.panel===name);});
    drawer.classList.add('open');setActiveTab(name);
    var body=drawer.querySelector('.drawerbody');if(body)body.scrollTop=0;
  }
  function backToIsland(){
    closeDrawer();setActiveTab('island');
    if(typeof mode!=='undefined'&&mode==='build'&&typeof setMode==='function')setMode('watch');
    buildArmed=false;
  }
  document.querySelectorAll('.tab').forEach(function(tab){
    tab.addEventListener('click',function(){
      var name=tab.dataset.tab;
      if(name==='island'){backToIsland();return;}
      if(name==='build'){
        /* main script's listener already entered build mode */
        if(buildArmed){backToIsland();showToast('👀 Watch mode — the island carries on by itself.');return;}
        buildArmed=true;closeDrawer();setActiveTab('build');
        showToast('🔨 Build mode — pick a tool, click grass to place. Tap Build again to exit.');
        return;
      }
      buildArmed=false;
      if(openPanel===name){closeDrawer();setActiveTab('island');return;}
      openDrawer(name);
    });
  });
  $('drawerClose').addEventListener('click',function(){closeDrawer();setActiveTab('island');});
  /* HUD mode buttons return focus to the game */
  $('modeWatch').addEventListener('click',function(){
    buildArmed=false;closeDrawer();setActiveTab('island');});
  $('modeTake').addEventListener('click',function(){
    buildArmed=false;closeDrawer();setActiveTab('island');
    showToast('🎮 You are Bob — joystick or WASD to waddle, 💬 top right to chat.');});
  window.__mlModeChanged=function(m){
    if(m!=='build')buildArmed=false;
  };
  /* Inspector & object overlays */
  window.__mlShowInspector=function(){
    $('objCard').classList.remove('show');$('inspCard').classList.add('show');};
  window.__mlShowObject=function(obj){
    $('inspCard').classList.remove('show');
    $('objFace').textContent=obj.icon;
    $('objName').textContent=obj.name.charAt(0).toUpperCase()+obj.name.slice(1);
    $('objDesc').textContent=obj.desc;
    $('objCard').dataset.target=obj.id;
    $('objHint').textContent='';
    syncActivityCard();
    $('objCard').classList.add('show');
  };
  $('inspClose').addEventListener('click',function(){$('inspCard').classList.remove('show');});
  $('objClose').addEventListener('click',function(){$('objCard').classList.remove('show');});
  document.addEventListener('keydown',function(e){
    if(e.code==='Escape'){
      if(drawer.classList.contains('open')){closeDrawer();setActiveTab('island');}
      $('inspCard').classList.remove('show');$('objCard').classList.remove('show');
    }
  });
  /* Full screen toggle (best effort inside the shell iframe) */
  var fs=$('fsBtn');
  if(fs)fs.addEventListener('click',function(){
    try{
      if(document.fullscreenElement)document.exitFullscreen();
      else{var r=document.documentElement.requestFullscreen();
        if(r&&r.catch)r.catch(function(){showToast('Full screen is not available here — the island already fills the view.');});}
    }catch(err){showToast('Full screen is not available here — the island already fills the view.');}
  });
})();
