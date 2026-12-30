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
  assert.equal(world.p.ground,0);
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
