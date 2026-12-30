const test = require("node:test");
const assert = require("node:assert/strict");
const { World, levels, STEP } = require("../js/world");

// Recorded inputs only. Each segment is [ticks, horizontal axis, jump on first tick].
const routes = [
  [[43,1,1],[94,1,1],[43,1,1],[86,1,1],[5,0,0],[107,1,1],[43,1,1],[90,1,1]],
  [[59,1,1],[108,1,1],[68,1,1],[89,1,1],[43,1,1],[55,1,1],[39,0,0],[98,1,1]],
  [[43,1,1],[77,1,1],[2,0,0],[43,1,1],[55,1,1],[25,0,0],[89,1,1],[24,0,0],[43,1,1],[49,1,1],[29,0,0],[43,1,1],[73,1,1]],
  [[68,1,1],[108,1,1],[85,1,1],[43,1,1],[83,1,1],[23,0,0],[43,1,1],[89,1,1]],
  [[43,1,1],[87,1,1],[43,1,1],[84,1,1],[6,0,0],[115,1,1],[43,1,1],[95,1,1]],
  [[43,1,1],[94,1,1],[43,1,1],[80,1,1],[19,0,0],[43,1,1],[83,1,1],[13,0,0],[43,1,1],[76,1,1],[5,0,0],[43,-1,1],[88,-1,1],[43,-1,1],[144,-1,1],[43,-1,1],[146,-1,1]],
  [[43,1,1],[97,1,1],[6,0,0],[43,1,1],[50,1,1],[99,1,1],[75,0,0],[40,1,0],[68,1,1],[72,1,1]],
  [[59,1,1],[110,1,1],[74,1,1],[43,1,1],[96,1,1],[43,1,1],[88,1,1],[43,-1,1],[94,-1,1],[59,-1,1],[132,-1,1],[77,-1,1],[98,-1,1]]
];

levels.forEach((level,index) => {
  test("无伤通关 " + level.name, () => {
    const world = new World(index);
    for(const [ticks,axis,jump] of routes[index]) {
      for(let tick=0; tick<ticks; tick++)world.step(axis, tick===0 && jump);
    }
    assert.equal(world.deaths,0);
    assert.equal(world.collected,3);
    assert.equal(world.won,true);
    const time=world.time;
    world.step(1,true);
    assert.equal(world.time,time);
  });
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

test("水平和垂直浮岛在复活时仍可接住角色，刷新后可继续",()=>{
  const w=new World(3);
  for(const i of [1,3]){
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
