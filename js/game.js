(() => {
  "use strict";
  const {World,STEP,MAX_REVIVES,levels} = Game;
  const $ = id => document.getElementById(id);
  const storageKey = "star-isles.v1";
  const retryMessage = "难道这就是你的极限？😜";
  let mode="easy";
  const modeName=()=>mode==="easy"?"简单模式":"复杂模式";
  let data;
  try {
    data = JSON.parse(localStorage.getItem(storageKey));
  } catch {}
  let sound = data?.sound !== false, easySave = data?.easySave ?? null;
  function readScores(times){
    const scores=Array(levels.length).fill(null);
    for(let i=0;i<levels.length;i++){
      const score=times?.[i];
      if(!Number.isFinite(score) || score<=0)break;
      scores[i]=score;
    }
    return scores;
  }
  const records={easy:readScores(data?.best),hard:readScores(data?.hardBest)};
  function readStreaks(saved){
    return levels.map((_,i)=>{
      const entry=saved?.[i];
      const losses=Number.isSafeInteger(entry?.losses) && entry.losses>0 ? entry.losses : 0;
      // Older saves marked a prompt shown even if the player never moved.
      return {losses,promptedAt:entry?.promptedAt===losses ? losses : 0};
    });
  }
  // Keep the original hard-mode storage key for existing players.
  const streaks={easy:readStreaks(data?.easyStreaks),hard:readStreaks(data?.streaks)};
  function retryDue({losses,promptedAt}){
    return losses>0 && losses%3===0 && promptedAt!==losses;
  }
  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({best:records.easy,hardBest:records.hard,
        sound,easySave,streaks:streaks.hard,easyStreaks:streaks.easy}));
    } catch {}
  };
  const pad = n => String(n).padStart(2,"0");
  const clock = time => pad(Math.floor(time/60))+":"+pad(Math.floor(time%60));
  const record = time => clock(time)+"."+pad(Math.floor(time*100)%100);
  // A level opens only after every preceding level has a completion time.
  function unlocked(scores=records[mode]){
    const firstUnbeaten=scores.indexOf(null);
    return firstUnbeaten<0 ? levels.length-1 : firstUnbeaten;
  }
  const canPlay = (i,key=mode) => Number.isInteger(i) && i>=0 && i<=unlocked(records[key]);
  let ctx;
  function tone(hz,end,len,type="sine") {
    if(!sound || !window.AudioContext)return;
    try {
      ctx ||= new AudioContext();
      if(ctx.state==="suspended")ctx.resume();
      const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
      osc.type=type;
      osc.frequency.setValueAtTime(hz,t);
      osc.frequency.exponentialRampToValueAtTime(end,t+len);
      gain.gain.setValueAtTime(.09,t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);osc.stop(t+len);
    } catch {}
  }
  let world,menu="",previous="",particles=[],jump=false,toast=0,animate=0;
  const held=new Set();
  const touches=new Map();
  const timer=document.querySelector("time");
  function clearInput() {
    held.clear();touches.clear();jump=false;
    document.querySelectorAll(".pressed").forEach(b=>b.classList.remove("pressed"));
  }
  function checkpointStatus(text) {
    $("mode").textContent=text;
    statusTime=1.2;
  }
  let statusTime=0;
  function saveRun(){
    if(mode!=="easy")return;
    easySave=world.snapshot();
    save();
  }
  function setPicker(open){
    $("modes").hidden=!open;
    for(const element of [$("stage"),$("select"),document.querySelector("footer")])element.hidden=open;
    const label=open?"返回游戏":"切换模式";
    $("switchMode").hidden=!world && open;
    $("switchMode").querySelector("span").textContent=label;
    $("switchMode").setAttribute("aria-label",label);
    $("switchMode").title=label;
    document.activeElement.blur();
  }
  function showModes(){
    clearInput();
    if(world?.started && !world.won && !world.failed)saveRun();
    setPicker(true);
    for(const key of Object.keys(records)){
      const scores=records[key];
      const resume=key==="easy" && canPlay(easySave?.index,key);
      const i=resume?easySave.index:unlocked(scores);
      const label=resume?"继续":scores[i]?"重玩":"进入";
      $(key).querySelector("b span").textContent=label+"第 "+pad(i+1)+" 关 · "+levels[i].name;
    }
  }
  function closeModes(){
    setPicker(false);
    if(menu)$("choices").querySelector(".primary,.current")?.focus({preventScroll:true});
  }
  function chooseMode(key){
    mode=key;
    setPicker(false);
    if(mode==="easy" && canPlay(easySave?.index))start(easySave.index,easySave);
    else start(unlocked());
  }
  $("easy").onclick=()=>chooseMode("easy");
  $("hard").onclick=()=>chooseMode("hard");
  $("switchMode").onclick=()=>$("modes").hidden?showModes():closeModes();
  const lastTraps=[];
  function start(i,resume=null){
    if(!canPlay(i))return;
    clearInput();
    // A win or failure can stop the previous frame mid-step loop.
    remainder=0;
    menu=previous="";
    $("overlay").hidden=true;
    particles=[];
    world=new World(i,effect,resume,mode,{previous:lastTraps[i]});
    if(mode==="hard")lastTraps[i]=world.traps;
    if(mode==="easy" && !resume && easySave){
      easySave=null;
      save();
    }
    Art.prepare(world);
    $("num").textContent=pad(i+1);
    $("name").textContent=world.level.name;
    $("hint").textContent=world.level.hint;
    if(!resume && retryDue(streaks[mode][i]))notify(retryMessage,5);
    else notify("");
    timer.textContent=clock(world.time);
    $("mode").textContent=modeName();
    $("stage").dataset.mode=mode;
    $("mode").parentElement.title=mode==="easy"?"简单模式 · 每次落地自动存档":"复杂模式 · 一条命，不存档，失败后重试本关";
    statusTime=0;
    if(resume && world.time>0)checkpointStatus("已读档");
    updateStars();
    updateHearts();
    Art.paint(world,0,particles);
  }
  function updateHearts(){
    const row=$("hearts");
    [...row.children].forEach((heart,i)=>heart.classList.toggle("full",i<world.hearts));
    row.title=mode==="hard"?"剩余生命 "+world.hearts+" / 1":"剩余复活机会 "+world.hearts+" / "+MAX_REVIVES;
    row.setAttribute("aria-label",row.title);
  }
  function updateStars(){
    [...$("stars").children].forEach((s,i)=>s.classList.toggle("got",i<world.collected));
    $("stars").setAttribute("aria-label","已收集 "+world.collected+" / 3 颗星星");
  }
  function notify(msg,duration=1.75){
    $("notice").classList.toggle("challenge",msg===retryMessage);
    $("notice").textContent=msg;
    toast=msg ? duration : 0;
  }
  function burst(pos,color,count,speed) {
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2,v=(.25+Math.random())*speed;
      particles.push({x:pos.x,y:Math.min(Game.H-4,pos.y),vx:Math.cos(a)*v,vy:Math.sin(a)*v-17,
        life:.2+Math.random()*.35,color,size:Math.random()>.5?1:2});
    }
  }
  function effect(type,pos){
    if(type==="checkpoint"){
      saveRun();
      checkpointStatus("已存档");
    } else if(type==="restore"){
      checkpointStatus("已复活");
      if(!world.hearts)notify("最后一次复活，下次失误需重试本关");
      burst(pos,"#7affdc",12,34);
    } else if(type==="star"){
      saveRun();
      tone(790,1580,.24);
      burst(pos,"#fff28a",17,44);
      updateStars();
      if(world.collected===3)notify(world.gateVisible?"星门已开启！":"已集齐三颗星，等终点岛出现！");
    } else if(type==="die"){
      clearInput();
      notify("");
      updateHearts();
      updateStars();
      saveRun();
      tone(265,51,.36,"triangle");
      burst(pos,"#ffa78a",24,67);
    } else if(type==="fail"){
      if(mode==="easy")easySave=null;
      streaks[mode][world.index].losses++;
      updateHearts();
      notify("");
      save();
      tone(330,42,.8,"triangle");
      show("fail");
    } else if(type==="win"){
      tone(550,2210,.6);
      const i=world.index;
      const best=records[mode];
      best[i]=Math.min(best[i]||Infinity,world.time);
      if(mode==="easy")easySave=null;
      streaks[mode][i]={losses:0,promptedAt:0};
      save();
      show("win");
    } else {
      if(type!=="land")tone(type==="jump"?290:470,820,.18,"triangle");
      burst(pos,type==="double"?"#ffeaac":"#f1fbff",type==="double"?13:6,30);
    }
  }
  function choice(label,fn,css="") {
    const el=document.createElement("button");
    el.className=css;
    el.textContent=label;
    el.onclick=()=>{el.blur();fn();};
    $("choices").append(el);
    return el;
  }
  function show(kind) {
    const best=records[mode];
    clearInput();
    previous=menu;menu=kind;
    $("overlay").hidden=false;
    $("back").hidden=kind==="win" || kind==="fail";
    $("choices").replaceChildren();
    $("choices").className="";
    const i=world.index;
    $("tag").textContent=modeName()+" · "+pad(i+1)+" / "+pad(levels.length);
    if(kind==="map") {
      $("tag").textContent=modeName()+(best[0]?" · 通关后解锁下一关":" · 请先通关第 1 关");
      $("title").textContent="选择关卡";
      $("choices").className="map";
      levels.forEach((level,n)=>{
        const b=choice("",()=>start(n),i===n?"current":"");
        b.disabled=!canPlay(n);
        if(b.disabled)b.title="通关第 "+n+" 关后解锁";
        const info=best[n]?record(best[n]):b.disabled?'<svg aria-label="未解锁"><use href="#lock"/></svg>':"已解锁";
        b.innerHTML="<strong>"+pad(n+1)+"</strong><span>"+level.name+"</span><small>"+info+"</small>";
      });
    } else if(kind==="pause"){
      $("title").textContent="游戏暂停";
      const rule=document.createElement("p");
      rule.textContent=mode==="easy"?"台阶存档 · 剩余 "+world.hearts+" 次复活机会":"一条命 · 不存档 · 失败后重试本关";
      $("choices").append(rule);
      choice("继续游戏",dismiss,"primary");
      choice("重新开始",()=>start(i));
      choice("选择关卡",()=>show("map"));
      choice("切换模式",showModes);
    } else if(kind==="fail"){
      $("title").textContent="挑战失败";
      const line=document.createElement("p");
      line.textContent=mode==="hard"?"本关只有一条命，重试从起始岛出发":"复活机会已用完，重试后恢复 "+MAX_REVIVES+" 颗心";
      $("choices").append(line);
      choice("重试本关",()=>start(i),"primary");
      choice("选择关卡",()=>show("map"));
    } else {
      const last=i===levels.length-1;
      $("title").textContent=last?"逃亡成功！":"关卡完成！";
      if(last)$("tag").textContent="★  24 / 24  ★";
      const line=document.createElement("p");
      line.textContent="用时 "+record(world.time)+"　最佳 "+record(best[i])+(mode==="hard"?"　一命通关":"　复活 "+world.deaths+" 次");
      $("choices").append(line);
      choice(last?"从头再玩":"下一关",()=>start(last?0:i+1),"primary");
      choice("再玩一次",()=>start(i));
      choice("选择关卡",()=>show("map"));
    }
    document.activeElement.blur();
    $("choices").querySelector(".primary,.current")?.focus({preventScroll:true});
  }
  function dismiss(){
    if(menu==="win" || menu==="fail")return;
    if(menu==="map" && previous)return show(previous);
    menu=previous="";
    document.activeElement.blur();
    $("overlay").hidden=true;
    clearInput();
  }
  function pause(){
    if(menu)dismiss();
    else show("pause");
  }
  function icon(id,svg,label){
    $(id).querySelector("use").setAttribute("href","#"+svg);
    $(id).title=label;
    $(id).setAttribute("aria-label",label);
  }
  function audioIcon(){icon("audio",sound?"sound":"mute",sound?"关闭音效":"开启音效");}
  audioIcon();
  $("audio").onclick=()=>{
    sound=!sound;save();audioIcon();tone(440,880,.2);
  };
  $("full").onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if($("game").classList.contains("wide"))$("game").classList.remove("wide");
      else await $("game").requestFullscreen();
    }catch{$("game").classList.toggle("wide");}
    fullIcon();
  };
  function fullIcon(){
    const full=document.fullscreenElement||$("game").classList.contains("wide");
    icon("full",full?"shrink":"expand",full?"退出全屏":"全屏");
  }
  document.addEventListener("fullscreenchange",fullIcon);
  $("back").onclick=dismiss;
  $("hold").onclick=pause;
  $("select").onclick=()=>menu==="map"?dismiss():show("map");
  document.addEventListener("click",e=>{
    if(e.detail && e.target.closest("button"))e.target.closest("button").blur();
  });
  const left=["KeyA","ArrowLeft"],right=["KeyD","ArrowRight"],up=["KeyW","Space","ArrowUp"];
  function press(code){
    if(menu || !$("modes").hidden)return;
    if(code==="KeyR")return start(world.index);
    if(up.includes(code))jump=true;
    held.add(code);
  }
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(!$("modes").hidden){
      if(e.code==="Escape" && world)closeModes();
      if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.code)){
        e.preventDefault();
        $(e.code==="ArrowLeft"||e.code==="ArrowUp"?"easy":"hard").focus();
      }
      return;
    }
    if(e.code==="Escape"||e.code==="KeyP"){
      if(!e.repeat)pause();
      return;
    }
    if(menu){
      if(menu==="fail" && e.code==="KeyR" && !e.repeat)start(world.index);
      if(e.code==="Tab"){
        const buttons=[...$("panel").querySelectorAll("button:not([hidden]):enabled")];
        const index=buttons.indexOf(document.activeElement);
        buttons[(index+buttons.length+(e.shiftKey?-1:1))%buttons.length].focus();
        e.preventDefault();
      }
      if(e.code==="Space" && e.repeat)e.preventDefault();
      return;
    }
    if(e.code==="Space" && document.activeElement.tagName==="BUTTON")return;
    if(![...left,...right,...up,"KeyR"].includes(e.code))return;
    e.preventDefault();
    if(!e.repeat)press(e.code);
  });
  window.addEventListener("keyup",e=>held.delete(e.code));
  for(const button of document.querySelectorAll("[data-key]")){
    button.onpointerdown=e=>{
      e.preventDefault();
      if(menu)return;
      button.setPointerCapture(e.pointerId);
      press(button.dataset.key);
      touches.set(e.pointerId,button);
      button.classList.add("pressed");
    };
    button.onlostpointercapture=e=>{
      touches.delete(e.pointerId);
      if(![...touches.values()].includes(button)){
        held.delete(button.dataset.key);
        button.classList.remove("pressed");
      }
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
  window.addEventListener("blur",()=>{
    clearInput();
    if(world?.started && !menu && $("modes").hidden)show("pause");
  });
  window.addEventListener("pagehide",()=>{
    if(world?.started && !world.won && !world.failed)saveRun();
  });
  let last=performance.now(),remainder=0;
  function frame(now) {
    const dt=Math.min(.1,(now-last)/1000);
    last=now;
    if(!menu && $("modes").hidden){
      animate+=dt;
      remainder+=dt;
      const down=k=>held.has(k);
      const axis=Number(right.some(down))-Number(left.some(down));
      const wasStarted=world.started;
      while(remainder>=STEP && !menu){
        world.step(axis,jump);
        jump=false;
        remainder-=STEP;
      }
      // Opening the level alone must not consume the fourth-attempt message.
      if(!wasStarted && world.started && retryDue(streaks[mode][world.index])){
        const streak=streaks[mode][world.index];
        streak.promptedAt=streak.losses;
        save();
      }
      if(world.started && toast>0 && (toast-=dt)<=0)notify("");
      if(statusTime>0 && (statusTime-=dt)<=0)$("mode").textContent=modeName();
      if(world.started && world.gateVisible && world.collected<3 && Math.abs(world.p.x-world.goal.x)<13 &&
        Math.abs(world.p.y-world.goal.y)<18 && toast<=0)notify("还差 "+(3-world.collected)+" 颗星星");
      if(timer.textContent!==clock(world.time))timer.textContent=clock(world.time);
      for(const a of particles){
        a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=90*dt;a.life-=dt;
      }
      particles=particles.filter(a=>a.life>0);
      Art.paint(world,animate,particles);
    }
    requestAnimationFrame(frame);
  }
  showModes();
  requestAnimationFrame(frame);
})();
