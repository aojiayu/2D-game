const test = require("node:test");
const assert = require("node:assert/strict");
const { World, levels, hardLevels, STEP, SPIKE_WIDTH } = require("../js/world");

// Recorded inputs only. Each segment is [ticks, horizontal axis, jump on first tick].
const routes = [
  [[43,1,1],[94,1,1],[43,1,1],[86,1,1],[5,0,0],[107,1,1],[43,1,1],[90,1,1]],
  [[59,1,1],[108,1,1],[68,1,1],[89,1,1],[43,1,1],[55,1,1],[39,0,0],[98,1,1]],
  [[43,1,1],[77,1,1],[2,0,0],[43,1,1],[55,1,1],[25,0,0],[89,1,1],[24,0,0],[43,1,1],[49,1,1],[29,0,0],[43,1,1],[73,1,1]],
  [[68,1,1],[108,1,1],[85,1,1],[43,1,1],[83,1,1],[23,0,0],[43,1,1],[89,1,1]],
  [[43,1,1],[87,1,1],[43,1,1],[84,1,1],[6,0,0],[115,1,1],[43,1,1],[95,1,1]],
  [[43,1,1],[94,1,1],[43,1,1],[80,1,1],[19,0,0],[43,1,1],[83,1,1],[13,0,0],[43,1,1],[76,1,1],[5,0,0],[43,-1,1],[88,-1,1],[43,-1,1],[144,-1,1],[43,-1,1],[146,-1,1]],
  [[43,1,1],[97,1,1],[6,0,0],[43,1,1],[50,1,1],[43,1,1],[115,1,1],[43,1,1],[73,1,1]],
  [[59,1,1],[110,1,1],[74,1,1],[43,1,1],[96,1,1],[43,1,1],[88,1,1],[43,-1,1],[94,-1,1],[59,-1,1],[132,-1,1],[77,-1,1],[98,-1,1]]
];

function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
}
const routeSeeds=[1,4,33,33,3,7,70,3];
const longRoutes = [
  // Land on island 2 at 0.925 s and jump again at 1.425 s.
  [[50,1,0],[65,1,1],[55,0,0],[32,1,1],[102,1,1],[109,1,1],[43,1,1],[82,1,1],[150,0,0],[30,1,0],[59,1,1],[66,1,1],[57,0,0],[43,1,1],[72,1,1],[74,0,0],[30,1,0],[59,1,1],[14,1,1],[65,0,0],[92,1,1],[22,0,0],[43,1,1],[45,1,1],[26,0,0]],
  [[59,1,1],[112,1,1],[68,1,1],[88,1,1],[67,1,1],[111,1,1],[43,1,1],[88,1,1],[43,1,1],[74,1,1],[16,0,0],[108,1,1],[9,0,0],[84,1,1],[43,1,1],[63,1,1]],
  [[43,1,1],[77,1,1],[2,0,0],[43,1,1],[55,1,1],[25,0,0],[89,1,1],[24,0,0],[43,1,1],[49,1,1],[29,0,0],[43,1,1],[73,1,1],[11,0,0],[86,1,1],[28,0,0],[68,1,1],[46,0,0],[43,1,1],[70,1,1],[10,0,0],[43,1,1],[52,1,1],[27,0,0],[78,1,1],[31,0,0],[43,1,1],[39,1,1]],
  [[68,1,1],[87,1,1],[100,1,1],[102,1,1],[43,1,1],[71,1,1],[133,1,1],[43,1,1],[83,1,1],[102,1,1],[103,1,1],[43,1,1],[64,1,1]],
  [[43,1,1],[87,1,1],[43,1,1],[84,1,1],[6,0,0],[107,1,1],[43,1,1],[86,1,1],[43,1,1],[78,1,1],[8,0,0],[104,1,1],[11,0,0],[101,1,1],[6,0,0],[20,1,0],[43,1,1],[37,1,1],[47,0,0],[43,1,1],[62,1,1]],
  [[43,1,1],[94,1,1],[43,1,1],[80,1,1],[19,0,0],[43,1,1],[83,1,1],[13,0,0],[108,1,1],[43,1,1],[82,1,1],[13,0,0],[103,1,1],[43,1,1],[86,1,1],[43,1,1],[97,1,1],[43,-1,1],[86,-1,1],[43,-1,1],[116,-1,1],[43,-1,1],[93,-1,1],[43,-1,1],[102,-1,1],[10,0,0],[43,-1,1],[96,-1,1],[43,-1,1],[101,-1,1],[16,0,0],[129,-1,1]],
  [[43,1,1],[97,1,1],[6,0,0],[43,1,1],[47,1,1],[43,1,1],[114,1,1],[43,1,1],[84,1,1],[2,0,0],[104,1,1],[16,0,0],[59,1,1],[56,1,1],[35,0,0],[125,1,1],[67,1,1],[43,1,1],[59,1,1]],
  [[59,1,1],[91,1,1],[43,1,1],[61,1,1],[36,0,0],[43,1,1],[96,1,1],[110,1,1],[43,1,1],[92,1,1],[107,1,1],[43,1,1],[82,1,1],[59,1,1],[90,1,1],[43,-1,1],[90,-1,1],[59,-1,1],[103,-1,1],[10,0,0],[43,-1,1],[83,-1,1],[9,0,0],[109,-1,1],[59,-1,1],[90,-1,1],[43,-1,1],[125,-1,1],[68,-1,1],[94,-1,1]],
];

test("复杂模式每关岛屿数和水平路线长度翻倍，包括折返路段",()=>{
  function distance(world){
    const turn=world.platforms[world.level.turn];
    const x=turn ? turn.x+turn.w/2 : world.goal.x;
    return x-world.p.x+Math.abs(x-world.goal.x);
  }
  for(const index of levels.keys()){
    const easy=new World(index);
    const hard=new World(index,undefined,null,"hard");
    assert.equal(hard.platforms.length,2*easy.platforms.length);
    assert.equal(distance(hard),2*distance(easy));
    assert.equal(hard.stars.length,3);
    assert.ok(hard.width>easy.width);
  }
});

for (const [index,level] of levels.entries()) {
  for (const mode of ["easy","hard"]) test(mode+" 无伤通关 " + level.name, () => {
    const world = new World(index,undefined,null,mode,{random:seeded(routeSeeds[index]*7919)});
    const input=mode==="hard"?longRoutes[index]:routes[index];
    for(const [ticks,axis,jump] of input) {
      for(let tick=0; tick<ticks; tick++)world.step(axis, tick===0 && jump);
    }
    assert.equal(world.deaths,0);
    assert.equal(world.collected,3);
    assert.equal(world.won,true);
    const time=world.time;
    world.step(1,true);
    assert.equal(world.time,time);
  });
}

test("两种模式每组尖刺都是两颗或三颗，碰撞范围与整组宽度相同且不超出平台",()=>{
  for(const mode of ["easy","hard"]){
    for(const index of levels.keys()){
      const w=new World(index,undefined,null,mode);
      const groups=w.level.spikes || [];
      assert.equal(w.spikes.length,groups.length);
      groups.forEach(([island,dx,count],j)=>{
        assert.ok(count===2 || count===3);
        assert.equal(w.spikes[j].w,count*SPIKE_WIDTH);
        assert.ok(dx>=0 && dx+w.spikes[j].w<=w.platforms[island].w);
      });
      if(index===1)assert.deepEqual(groups.slice(0,2).map(group=>group[2]),[3,2]);
    }
  }
});

function waitTicks(w,ticks){
  for(let i=0;i<ticks;i++)w.step(0,false);
}

test("复杂第一关前两岛分别显示 1 秒和 1.5 秒，均消失 2 秒，第六岛与终点独立触发",()=>{
  const w=new World(0,undefined,null,"hard");
  waitTicks(w,800);
  assert.equal(w.time,0);
  assert.equal(w.platforms[0].hidden,false);
  assert.equal(w.gateVisible,true);
  assert.deepEqual(w.level.spikes,[[4,42,2],[9,9,2]]);
  const gateSpikes=w.spikes.at(-1);
  assert.ok(gateSpikes.x>=w.platforms.at(-1).x && gateSpikes.x+gateSpikes.w<w.goal.x);
  w.step(0,true);
  land(w,3,25);
  const period=3/STEP;
  const secondPeriod=3.5/STEP;
  for(let tick=3;tick<=secondPeriod*2;tick++){
    w.step(0,false);
    assert.equal(w.platforms[0].hidden,tick%period>=1/STEP);
    assert.equal(w.platforms[1].hidden,tick%secondPeriod>=1.5/STEP);
    assert.equal(w.platforms[5].hidden,false);
    assert.equal(w.platformTicks[5],null);
  }
  waitTicks(w,55);
  land(w,4,20);
  for(let tick=1;tick<=period*2;tick++){
    if(tick===80)land(w,4,20);
    else w.step(0,false);
    const hidden=tick%period>=1/STEP;
    assert.equal(w.platforms[5].hidden,hidden);
    assert.equal(w.stars[1].hidden,hidden);
    assert.equal(w.gateVisible,true);
    assert.equal(w.platforms[9].fading,false);
  }
  land(w,8,20);
  for(let tick=1;tick<=period*2;tick++){
    if(tick===300)land(w,8,20);
    else w.step(0,false);
    const hidden=tick>=period && tick<2*period;
    assert.equal(w.platforms[9].hidden,hidden);
    assert.equal(w.gateVisible,!hidden);
    assert.equal(w.spikes.length,hidden?1:2);
  }
});

test("复杂第一关第五岛触刺不会启动第六岛，隐藏时无法收星或启动第七岛",()=>{
  const hit=new World(0,undefined,null,"hard");
  land(hit,4,50);
  assert.equal(hit.failed,true);
  assert.equal(hit.platformTicks[5],null);
  const w=new World(0,undefined,null,"hard");
  land(w,4,20);
  waitTicks(w,1/STEP);
  land(w,5,27);
  assert.equal(w.p.ground,-1);
  assert.equal(w.collected,0);
  assert.equal(w.platformTicks[6],null);
});

test("岛屿消失后角色会掉落，隐藏的星门无法通关，尖刺不伤人",()=>{
  for(const [i,visible] of [[0,1],[1,1.5],[5,1],[9,3]]){
    const w=new World(0,undefined,null,"hard");
    land(w,i>=5?i-1:3,20);
    waitTicks(w,visible/STEP-w.platformTicks[i]-2);
    land(w,i,30);
    assert.equal(w.p.ground,i);
    w.step(0,false);
    assert.equal(w.p.ground,-1);
    assert.ok(w.p.y>w.platforms[i].y);
    for(let t=0;t<120;t++)w.step(0,false);
    assert.equal(w.failed,true);
  }
  const w=new World(0,undefined,null,"hard");
  land(w,8,20);
  waitTicks(w,4/STEP);
  w.collected=3;
  land(w,9,17);
  assert.equal(w.failed,false);
  land(w,9,37);
  assert.equal(w.won,false);
  assert.equal(w.p.ground,-1);
});

test("每座移动岛从前一座安全落地起运动，包含折返路线，再次落地不重置",()=>{
  for(const mode of ["easy","hard"]){
    for(const index of levels.keys()){
      const w0=new World(index,undefined,null,mode);
      w0.level.land.forEach(([x,y,,motion],i)=>{
        if(!motion)return;
        const w=new World(index,undefined,null,mode,{random:()=>0});
        w.step(0,true);
        waitTicks(w,69);
        const position=()=>[w.platforms[i].x,w.platforms[i].y];
        if(i===1){
          assert.notDeepEqual(position(),[x,y]);
          return;
        }
        assert.deepEqual(position(),[x,y]);
        const prev=w.platforms[i-1];
        const dx=prev.gap ? 10 : Math.floor(prev.w/2);
        land(w,i-1,dx);
        assert.equal(w.p.ground,i-1,mode+" "+index+" island "+i);
        assert.deepEqual(position(),[x,y]);
        waitTicks(w,30);
        assert.notDeepEqual(position(),[x,y]);
        land(w,i-1,dx);
        assert.equal(w.p.ground,i-1);
        assert.equal(w.platformTicks[i],31);
      });
    }
  }
});

test("触刺不触发下一座岛，读档保留已经触发的运动和未触发的静止状态",()=>{
  const hard=new World(6,undefined,null,"hard");
  land(hard,4,20);
  assert.equal(hard.failed,true);
  assert.equal(hard.platformTicks[5],null);
  const w=new World(3);
  land(w,1,24);
  waitTicks(w,90);
  const saved=JSON.parse(JSON.stringify(w.snapshot()));
  const restored=new World(3,undefined,saved);
  assert.deepEqual(restored.platforms,w.platforms);
  assert.equal(restored.platformTicks[3],null);
  restored.step(0,true);
  w.step(0,true);
  assert.deepEqual(restored.platforms,w.platforms);
  delete saved.platformTicks;
  const old=new World(3,undefined,saved);
  assert.equal(old.platformTicks[2],91);
  assert.equal(old.platformTicks[3],null);
});

test("复杂第一关第三、四岛加速，第七岛升降，角色与星星同步",()=>{
  for(const [i,period] of [[2,2],[3,2.4],[6,3.6]]){
    const w=new World(0,undefined,null,"hard",{random:()=>0});
    assert.equal(w.level.land[i][3][2],period);
    land(w,i-1,20);
    land(w,i,15);
    const landedX=w.p.x-w.platforms[i].x;
    const [x,y]=w.level.land[i];
    let min=0,max=0;
    for(let t=0;t<600;t++){
      w.step(0,false);
      const a=w.platforms[i];
      assert.equal(i===2?a.y:a.x,i===2?y:x);
      const offset=i===2?a.x-x:a.y-y;
      min=Math.min(min,offset);
      max=Math.max(max,offset);
      assert.equal(w.p.ground,i);
      assert.equal(w.p.y,a.y);
      assert.ok(Math.abs(w.p.x-a.x-landedX)<.01);
      assert.equal(w.stars[0].x,w.platforms[2].x+30);
    }
    assert.ok(min < -15 && max > 15);
  }
});

test("复杂模式只有一条命，首次坠落立即失败，重试从本关起始岛重新集星",()=>{
  for(const [index,level] of hardLevels.entries()){
    const easy=new World(index);
    land(easy,1,20);
    const events=[];
    const world=new World(index,type=>events.push(type),easy.snapshot(),"hard",{random:()=>0});
    assert.equal(world.p.ground,0);
    assert.equal(world.time,0);
    assert.equal(world.collected,0);
    assert.equal(world.hearts,1);
    for(const [i,dx] of level.stars)land(world,i,dx);
    assert.equal(world.collected,3);
    assert.equal(world.snapshot(),null);
    assert.ok(!events.includes("checkpoint"));
    Object.assign(world.p,{ground:-1,y:300});
    world.step(0,false);
    assert.equal(world.failed,true);
    assert.equal(world.hearts,0);
    assert.equal(world.respawn,0);
    const time=world.time;
    for(let i=0;i<120;i++)world.step(1,true);
    assert.equal(world.time,time);
    assert.equal(events.filter(e=>e==="fail").length,1);
    assert.ok(!events.includes("restore"));
    const retry=new World(index,undefined,null,"hard");
    assert.equal(retry.p.ground,0);
    assert.equal(retry.p.x,40);
    assert.equal(retry.hearts,1);
    assert.equal(retry.time,0);
    assert.equal(retry.collected,0);
    assert.ok(retry.stars.every(star=>!star.got));
  }
});

test("复杂模式触刺或碰到火球直接失败",()=>{
  for(const index of [0,1,4]){
    const w=new World(index,undefined,null,"hard");
    const hazard=w.spikes[0] || w.fire[0];
    Object.assign(w.p,{x:hazard.x+4,y:hazard.y,ground:-1});
    w.step(1,false);
    assert.equal(w.failed,true);
    assert.equal(w.hearts,0);
    assert.equal(w.respawn,0);
  }
});

test("静止时不计时，空中不能三连跳", () => {
  const events=[];
  const world=new World(0,type=>events.push(type));
  world.step(0,false);
  assert.equal(world.time,0);
  for(let i=0;i<60;i++)world.step(0,i%20===0);
  assert.equal(world.p.jumps,2);
  assert.deepEqual(events,["jump","double"]);
  assert.ok(Math.abs(world.time-60*STEP)<1e-8);
});

test("星星不能重复拾取，缺星时星门保持关闭", () => {
  const world=new World();
  const star=world.stars[0];
  Object.assign(world.p,{x:star.x,y:star.y,ground:-1});
  world.started=true;
  world.step(0,false);
  world.step(0,false);
  assert.equal(world.collected,1);
  Object.assign(world.p,world.goal);
  world.step(0,false);
  assert.equal(world.won,false);
  Object.assign(world.p,{y:300,ground:-1});
  for(let i=0;i<70;i++)world.step(0,false);
  assert.equal(world.deaths,1);
  assert.equal(world.collected,1);
  assert.equal(world.p.ground,world.platforms.length-1);
});

test("尖刺和火球触发复活", () => {
  for(const index of [1,4]){
    const world=new World(index);
    const hazard=world.spikes[0] || world.fire[0];
    Object.assign(world.p,{x:hazard.x+4,y:hazard.y,ground:-1});
    world.started=true;
    world.step(0,false);
    assert.equal(world.deaths,1);
    assert.equal(world.hearts,2);
    assert.ok(world.respawn>0);
  }
});

function land(world,i,dx){
  const a=world.platforms[i];
  Object.assign(world.p,{x:a.x+dx,y:a.y-.1,ground:-1,vy:100});
  world.started=true;
  world.step(0,false);
}

function fall(world){
  Object.assign(world.p,{y:300,ground:-1});
  world.step(0,false);
  assert.ok(world.respawn>0);
  while(world.respawn>0)world.step(0,false);
}

test("前三次坠落各扣一颗心，第四次失败且不能继续移动",()=>{
  const events=[];
  const w=new World(0,event=>events.push(event));
  assert.equal(w.hearts,3);
  land(w,1,29);
  for(const remaining of [2,1,0]){
    fall(w);
    assert.equal(w.hearts,remaining);
    assert.equal(w.p.ground,1);
    assert.equal(w.collected,1);
    assert.equal(w.failed,false);
    assert.equal(new World(0,undefined,w.snapshot()).hearts,remaining);
  }
  Object.assign(w.p,{ground:-1,y:300});
  w.step(0,false);
  const stopped=w.time;
  for(let i=0;i<100;i++)w.step(1,true);
  assert.equal(w.failed,true);
  assert.equal(w.won,false);
  assert.equal(w.time,stopped);
  assert.equal(w.hearts,0);
  assert.equal(events.filter(e=>e==="restore").length,3);
  assert.equal(events.filter(e=>e==="fail").length,1);
  const retry=new World(0);
  assert.equal(retry.hearts,3);
  assert.equal(retry.p.ground,0);
  assert.equal(retry.collected,0);
});

test("第三次复活后仍可通关，下一关恢复三颗心",()=>{
  const w=new World(0);
  w.started=true;
  for(let i=0;i<3;i++)fall(w);
  for(const [ticks,axis,jump] of routes[0]){
    for(let t=0;t<ticks;t++)w.step(axis,t===0 && jump);
  }
  assert.equal(w.hearts,0);
  assert.equal(w.won,true);
  assert.equal(new World(1).hearts,3);
});

test("旧版多次复活的存档仍能读档，但不能获得额外复活",()=>{
  const w=new World(0);
  land(w,1,29);
  const resumed=new World(0,undefined,{...w.snapshot(),deaths:9});
  assert.equal(resumed.hearts,0);
  assert.equal(resumed.p.ground,1);
  Object.assign(resumed.p,{ground:-1,y:300});
  resumed.step(1,false);
  assert.equal(resumed.failed,true);
});

test("正常跳上第一座浮岛，走出平台坠落后保留星星和落脚点",()=>{
  let x;
  const w=new World(0,(event,p)=>{if(event==="checkpoint")x=p.x;});
  for(let tick=0;tick<137;tick++)w.step(1,tick===0 || tick===43);
  assert.equal(w.p.ground,1);
  assert.equal(w.collected,1);
  for(let n=0;n<200 && !w.respawn;n++)w.step(1,false);
  assert.equal(w.deaths,1);
  while(w.respawn>0)w.step(0,false);
  assert.equal(w.p.ground,1);
  assert.ok(Math.abs(w.p.x-x)<1);
  assert.equal(w.collected,1);
  assert.equal(w.p.vx,0);
  assert.equal(w.p.jumps,0);
});

test("折返时以最近一次安全落地为准，触刺不会覆盖存档",()=>{
  const w=new World(1);
  land(w,3,20);
  land(w,1,24);
  land(w,2,40);
  assert.equal(w.deaths,1);
  while(w.respawn>0)w.step(0,false);
  assert.equal(w.p.ground,1);
  land(w,2,55);
  fall(w);
  assert.equal(w.p.ground,2);
  assert.ok(w.p.x>w.spikes[1].x+w.spikes[1].w);
  w.step(0,false);
  assert.equal(w.deaths,2);
});

test("漂流岛中央平台只上下移动，星星和站立的角色一起升降",()=>{
  const w=new World(3);
  const {x,y}=w.platforms[2];
  const star=w.stars.find(s=>s.i===2);
  land(w,1,20);
  Object.assign(w.p,{x:x+13,y,ground:2});
  // Check the low point, midpoint, high point and full return.
  for(const offset of [20,0,-20,0]){
    const ticks=Math.round(1.2/STEP);
    for(let tick=0;tick<ticks;tick++){
      w.step(0,false);
      const island=w.platforms[2];
      assert.equal(island.x,x);
      assert.equal(w.p.ground,2);
      assert.equal(w.p.y,island.y);
      assert.equal(star.y,island.y-19);
    }
    assert.ok(Math.abs(w.platforms[2].y-y-offset)<1e-6);
  }
});

test("水平和垂直浮岛在复活时仍可接住角色，刷新后可继续",()=>{
  const w=new World(3);
  for(const i of [1,2,3]){
    land(w,i,24);
    fall(w);
    const a=w.platforms[i];
    assert.equal(w.p.ground,i);
    assert.equal(w.p.x,a.x+24);
    assert.equal(w.p.y,a.y);
    const resumed=new World(3,undefined,JSON.parse(JSON.stringify(w.snapshot())));
    assert.deepEqual(resumed.p,w.p);
    assert.equal(resumed.time,w.time);
    assert.equal(resumed.collected,w.collected);
    assert.equal(resumed.deaths,w.deaths);
    assert.equal(resumed.started,false);
  }
});

test("全部台阶的边缘都能生成安全存档，复活后静止一个机关周期不会再死",()=>{
  for(const [index,level] of levels.entries()){
    for(const [i,[,,width]] of level.land.entries()){
      for(const dx of [0,width]){
        const w=new World(index);
        w.setCheckpoint(i,dx,1);
        assert.equal(w.checkpoint.i,i);
        w.spawn();
        w.started=true;
        for(let tick=0;tick<600;tick++)w.step(0,false);
        assert.equal(w.deaths,0,level.name+" 第 "+i+" 台阶");
        assert.equal(w.p.ground,i);
      }
    }
  }
});

test("八关随机陷阱覆盖三种类型，重试换布局，避开固定危险岛",()=>{
  const kinds=w=>w.traps.map(t=>t?.kind);
  for(const index of levels.keys()){
    assert.deepEqual(new World(index).traps,[]);
    for(let seed=1;seed<=100;seed++){
      const w=new World(index,undefined,null,"hard",{random:seeded(seed*7919)});
      const retry=new World(index,undefined,null,"hard",{random:seeded(seed*7919),previous:w.traps});
      assert.notDeepEqual(kinds(w),kinds(retry));
      assert.equal(w.traps.filter(Boolean).length,[3,3,4,4,5,6,6,8][index]);
      assert.deepEqual(new Set(kinds(w).filter(Boolean)),new Set(["split","spike","vanish"]));
      w.traps.forEach((trap,i)=>{
        if(!trap)return;
        assert.ok(i>0 && i<w.platforms.length-1);
        assert.ok(!w.level.blink?.[i] && !w.level.blink?.[i-1]);
        assert.ok(!w.level.spikes?.some(([j])=>j===i));
        if(trap.kind==="vanish")assert.ok(trap.duration>=120 && trap.duration<=240);
      });
    }
  }
});

test("裂缝中间可掉落，两侧可站立，2 秒后合拢",()=>{
  for(const dx of [8,28,48]){
    const w=new World(0,undefined,null,"hard",{random:()=>0});
    assert.equal(w.platforms[3].gap,undefined);
    land(w,2,30);
    waitTicks(w,30);
    assert.equal(w.platforms[3].gap,9);
    land(w,3,dx);
    assert.equal(w.p.ground,dx===28?-1:3);
    if(dx!==28){
      waitTicks(w,209);
      assert.equal(w.platforms[3].gap,0);
      assert.equal(w.p.ground,3);
    }
  }
});

test("单刺随前岛落地激活，2 秒往返并能击中角色，4 秒后收回",()=>{
  const w=new World(0,undefined,null,"hard",{random:()=>0});
  land(w,6,15);
  waitTicks(w,120);
  const a=w.platforms[7];
  assert.equal(w.spikes.at(-1).w,SPIKE_WIDTH);
  assert.equal(a.spike,a.w-6-SPIKE_WIDTH);
  waitTicks(w,120);
  assert.equal(w.platforms[7].spike,6);
  waitTicks(w,241);
  assert.equal(w.platforms[7].spike,undefined);
  const hit=new World(0,undefined,null,"hard",{random:()=>0});
  land(hit,6,15);
  land(hit,7,10);
  assert.equal(hit.failed,true);
  assert.equal(hit.platformTicks[8],null);
});

test("随机消失同步隐藏星星，重现后再次落地不会重复触发",()=>{
  const w=new World(0,undefined,null,"hard",{random:seeded(7919)});
  land(w,6,15);
  waitTicks(w,1);
  assert.equal(w.platforms[7].hidden,true);
  assert.equal(w.stars[2].hidden,true);
  land(w,7,24);
  assert.equal(w.p.ground,-1);
  assert.equal(w.collected,0);
  land(w,6,15);
  waitTicks(w,w.traps[7].duration-3);
  assert.equal(w.platforms[7].hidden,true);
  land(w,7,24);
  assert.equal(w.collected,1);
  land(w,6,15);
  waitTicks(w,1);
  assert.equal(w.stars[2].hidden,false);
});
