// World units are sprite pixels. Each platform is [left, top, width, motion?].
// Motion = [horizontal excursion, vertical excursion, period in seconds].
// Spike groups = [platform index, left offset, number of spikes (2 or 3)].
(function (root) {
  "use strict";
  const W = 480, H = 248, STEP = 1 / 120, MAX_REVIVES = 3;
  const SPIKE_WIDTH = 8;
  const levels = [
    {
      name: "星落山谷", hint: "集齐三颗星星，进入传送门",
      land: [[0,184,98],[120,158,59],[210,132,60],[302,160,56],[387,136,93]],
      stars: [[1,29],[2,30],[3,28]]
    },
    {
      name: "荆棘小径", hint: "跳过红色尖刺，空中还能再跳一次",
      land: [[0,181,122],[148,161,48],[224,140,88],[337,118,41],[403,146,77]],
      stars: [[1,24],[2,67],[3,21]], spikes: [[0,82,3],[2,30,2]]
    },
    {
      name: "云端阶梯", hint: "在最高点再跳一次，登上高台",
      land: [[0,203,80],[106,161,46],[183,120,44],[251,166,42],[320,123,44],[398,87,82]],
      stars: [[1,23],[2,22],[4,22]], spikes:[[5,8,2]]
    },
    {
      name: "漂流岛", hint: "等中间的浮岛降下来，再跳上去",
      land: [[0,176,81],[128,154,48,[30,0,4]],[210,128,57,[0,20,4.8]],[303,144,48,[0,25,3.8]],[391,119,89]],
      stars: [[1,24],[2,28],[3,24]]
    },
    {
      name: "余烬渡口", hint: "避开来回巡游的火球",
      land: [[0,189,86],[115,157,53],[199,130,68],[300,163,60],[392,130,88]],
      stars: [[1,26],[2,34],[3,30]], fire: [[185,137,0,36,3.2],[374,129,0,39,2.8]]
    },
    {
      name: "折返星桥", hint: "沿着上层星桥向左折返",
      land: [[0,209,90],[119,187,54],[204,174,62],[305,156,52],[389,117,63],[289,87,54],[180,76,62,[19,0,3.6]],[0,88,98]],
      turn:4, stars: [[2,31],[4,32],[6,30]], spikes: [[3,31,2]]
    },
    {
      name: "逆风峡谷", hint: "留意升降浮岛与火球的节奏",
      land: [[0,193,84],[123,163,42,[0,27,4]],[194,127,60],[293,144,49,[28,0,4.5]],[388,111,92]],
      stars: [[1,21],[2,30],[3,24]], fire: [[179,123,0,33,3.3]], spikes:[[4,14,2]]
    },
    {
      name: "最后的星门", hint: "登上右侧高台，穿过星桥回家",
      land: [[0,206,89],[127,184,52,[22,0,4]],[218,168,63],[319,150,44],[403,115,56],[282,93,54,[21,0,4]],[173,83,49],[0,93,94]],
      turn:4, stars: [[1,26],[4,28],[6,24]], spikes:[[2,24,2],[7,63,2]],
      fire: [[378,122,0,29,2.9],[246,68,0,29,3.3]]
    }
  ];
  // Each long route doubles the horizontal trip from x=40 to the gate.
  // On a return route the turning point is the centre of the far-right island.
  const hardLevels = [
    {
      hint:"跑到路牌处起跳，第 2 座岛在开局 1.5 秒后消失",
      land:[...levels[0].land.slice(0,2),[210,132,60,[20,0,2]],[302,160,56,[0,19,2.4]],
        [396,130,68],[496,171,55],[583,137,55,[0,18,3.6]],
        [666,98,48],[737,145,46],[790,119,74]],
      // Seconds visible, then seconds hidden, starting at each island's trigger.
      blink:{0:[1,2],1:[1.5,2],5:[1,2],9:[3,3]}, spikes:[[4,42,2],[9,9,2]],
      stars:[[2,30],[5,27],[7,24]]
    },
    {
      hint:"看准尖刺之间的空隙再落地",
      land:[...levels[1].land.slice(0,4),[406,159,69],[500,129,48],[577,101,65],
        [668,155,46],[742,131,43],[805,99,76]],
      stars:[[2,67],[5,24],[8,22]], spikes:[...levels[1].spikes,[4,42,2],[6,8,2],[9,9,2]]
    },
    {
      hint:"越过两道山脊，登上最高的浮岛",
      land:[...levels[2].land.slice(0,5),[398,87,53],[475,135,43],[538,182,44],
        [612,141,43],[684,99,46],[748,137,37],[797,85,82]],
      stars:[[2,22],[5,32],[9,23]], spikes:[[5,6,2],[7,24,2],[11,60,2]]
    },
    {
      hint:"跟着升降节奏穿过两片漂流岛",
      land:[...levels[3].land.slice(0,4),[391,119,55],[479,157,48,[0,17,3.6]],
        [566,136,51,[19,0,3.8]],[653,109,46,[0,20,4.2]],[730,153,43],[796,122,70]],
      stars:[[2,28],[5,24],[7,23]]
    },
    {
      hint:"等火球落下再穿过渡口",
      land:[...levels[4].land.slice(0,4),[392,130,57],[480,97,51],[562,148,51],
        [642,181,46],[720,145,49],[796,110,72]],
      stars:[[1,26],[5,26],[8,24]],
      fire:[...levels[4].fire,[546,119,0,34,3.6],[703,130,0,38,3]]
    },
    {
      hint:"走完下层，在最右侧登上星桥向左折返",
      land:[...levels[5].land.slice(0,4),[392,192,55],[482,172,51],[573,197,58],[676,164,52],
        [765,117,63],[661,84,52],[550,105,55],[449,82,50,[14,0,4]],
        [346,95,51],[238,77,54],[131,101,49],levels[5].land.at(-1)],
      turn:8, stars:[[2,31],[8,32],[13,27]], spikes:[[3,31,2],[6,31,2],[10,6,2]]
    },
    {
      hint:"越过火球，在浮岛靠近时起跳",
      land:[...levels[6].land.slice(0,4),[388,111,62],[488,151,45,[0,21,4]],
        [574,122,47],[658,160,42,[21,0,4]],[743,121,42,[0,19,4.4]],[801,98,54]],
      stars:[[1,21],[4,42],[7,21]], fire:[...levels[6].fire,[555,129,0,33,3.6],[722,130,0,34,3]],
      spikes:[[4,12,2],[6,29,2]]
    },
    {
      hint:"穿过下层峡谷，在尽头折返，沿上层回到星门",
      land:[...levels[7].land.slice(0,4),[405,190,49],[503,165,48,[17,0,4.2]],
        [596,199,52],[686,161,50],[790,113,57],[676,85,54],[575,104,51],
        [479,80,49],[367,103,55,[17,0,4]],[259,80,49],[151,100,51],levels[7].land.at(-1)],
      turn:8, stars:[[2,13],[8,28],[12,28]], spikes:[[2,32,2],[6,33,2],[10,30,2],[15,63,2]],
      fire:[[384,151,0,26,3.4],[765,130,0,29,3.2],[552,78,0,26,3.6],[229,84,0,25,3.3]]
    }
  ].map((route,i)=>({...route,name:levels[i].name}));
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  function moving([x,y,w,motion], t) {
    const [dx,dy,period] = motion || [0,0,1];
    const phase = Math.sin(t * 2 * Math.PI / period);
    return {x:x+dx*phase, y:y+dy*phase, w};
  }
  function rollTraps(level,index,random,previous) {
    const count=[3,3,4,4,5,6,6,8][index];
    const sites=level.land.map((_,i)=>i).filter(i=>
      i>0 && i<level.land.length-1 && !level.blink?.[i] && !level.blink?.[i-1] &&
      !level.spikes?.some(([j])=>j===i));
    const kinds=["split","spike","vanish"];
    while(kinds.length<count)kinds.push(kinds[Math.floor(random()*3)]);
    const traps=level.land.map(()=>null);
    for(const kind of kinds){
      const [i]=sites.splice(Math.floor(random()*sites.length),1);
      traps[i]={kind, duration:kind==="vanish" ? 120+Math.floor(random()*121) :
        Math.round((kind==="split" ? 2 : 4)/STEP)};
    }
    // Even identical random draws must change the layout on retry.
    if(previous && traps.every((t,i)=>t?.kind===previous[i]?.kind)){
      const a=traps.findIndex(t=>t?.kind==="split");
      const b=traps.findIndex(t=>t?.kind==="spike");
      [traps[a],traps[b]]=[traps[b],traps[a]];
    }
    return traps;
  }
  class World {
    constructor(index = 0, event = () => {}, saved = null, mode = "easy", options = {}) {
      this.index = index;
      this.mode = mode;
      this.level = (mode==="hard"?hardLevels:levels)[index];
      this.traps=mode==="hard" ? rollTraps(this.level,index,options.random ?? Math.random,options.previous) : [];
      this.width = Math.max(W,...this.level.land.map(([x,,width])=>x+width));
      this.event = event;
      this.time = this.deaths = this.collected = 0;
      this.started = this.won = this.failed = false;
      this.respawn = 0;
      this.stars = this.level.stars.map(([i,dx]) => ({i,dx,got:false}));
      this.checkpoint = {i:0, dx:40, dir:1};
      // Null means dormant. The start island counts as the first landing.
      this.platformTicks=this.level.land.map((_,i)=>i<=1 ? 0 : null);
      if (this.mode === "easy" && saved?.index === index && Number.isInteger(saved.i) && this.level.land[saved.i] &&
          Number.isFinite(saved.dx) && Number.isFinite(saved.time) && saved.time >= 0 &&
          Number.isInteger(saved.deaths) && saved.deaths >= 0 && Array.isArray(saved.stars)) {
        this.time = saved.time;
        // Older saves had unlimited revives. Keep the checkpoint, with no extra lives.
        this.deaths = Math.min(saved.deaths, MAX_REVIVES);
        this.setCheckpoint(saved.i, saved.dx, saved.dir === -1 ? -1 : 1);
        const elapsed=Math.round(this.time/STEP);
        this.platformTicks=this.platformTicks.map((initial,i)=>{
          // Old saves used the level clock for every island.
          if(!Array.isArray(saved.platformTicks))return i<=saved.i+1 ? elapsed : null;
          const ticks=saved.platformTicks[i];
          return Number.isSafeInteger(ticks) && ticks>=0 && ticks<=elapsed ? ticks : initial;
        });
        this.stars.forEach((star,n) => { star.got = saved.stars[n] === true; });
        this.collected = this.stars.filter(s=>s.got).length;
      }
      this.platforms = this.level.land.map((row,i)=>this.platformAt(row,i));
      this.hazards();
      const goal = this.platforms.at(-1);
      this.goal = {x:goal.x+goal.w/2, y:goal.y};
      this.spawn();
    }
    platformAt(row,i){
      const ticks=this.platformTicks[i] ?? 0;
      const platform=moving(row,ticks*STEP);
      const cycle=this.level.blink?.[i];
      if(cycle){
        const [visible,hidden]=cycle;
        const hideAt=Math.round(visible/STEP);
        const phase=ticks%(hideAt+Math.round(hidden/STEP));
        platform.hidden=phase>=hideAt;
        platform.fading=!platform.hidden && phase>=hideAt-.75/STEP;
      }
      const trap=this.traps[i];
      if(trap && ticks>0 && ticks<=trap.duration){
        if(trap.kind==="vanish")platform.hidden=true;
        if(trap.kind==="split"){
          platform.gap=Math.round(9*Math.min(1,ticks/18,(trap.duration-ticks)/18));
        }
        if(trap.kind==="spike"){
          const travel=platform.w-SPIKE_WIDTH-12;
          platform.spike=6+travel*(1-Math.cos(ticks*STEP*Math.PI))/2;
        }
      }
      return platform;
    }
    hazards() {
      this.fire = (this.level.fire || []).map(([x,y,dx,dy,s]) => moving([x,y,0,[dx,dy,s]],this.time));
      this.spikes = (this.level.spikes || []).filter(([i])=>!this.platforms[i].hidden).map(([i,dx,count]) => {
        const a = this.platforms[i];
        return {x:a.x+dx,y:a.y,w:count*SPIKE_WIDTH};
      });
      for(const a of this.platforms){
        if(a.spike!==undefined)this.spikes.push({x:a.x+a.spike,y:a.y,w:SPIKE_WIDTH});
      }
      for (const star of this.stars) {
        const a = this.platforms[star.i];
        star.hidden=!!a.hidden;
        star.x = a.x+star.dx;
        star.y = a.y-19;
      }
    }
    // Store a position on the island, never the island's old screen coordinates.
    setCheckpoint(i, dx, dir) {
      const [left,,width,motion] = this.level.land[i];
      const reach = Math.abs(motion?.[0] || 0);
      let nearest = null;
      for (let x=6; x<=width-6; x++) {
        if (this.level.spikes?.some(([j,start,count])=>i===j && x>start-6 && x<start+count*SPIKE_WIDTH+6)) continue;
        if (this.level.fire?.some(([fx,,travel])=>Math.abs(fx-left-x)<14+reach+Math.abs(travel))) continue;
        // Prefer some runway on both sides, even after a last-pixel landing.
        const score = Math.abs(x-dx) + 2*Math.max(0,13-x,x-width+13);
        if (!nearest || score<nearest.score) nearest = {x,score};
      }
      if (nearest) this.checkpoint = {i,dx:nearest.x,dir};
    }
    snapshot() {
      if (this.mode !== "easy") return null;
      return {...this.checkpoint, index:this.index, time:this.time, deaths:this.deaths,
              platformTicks:[...this.platformTicks],
              stars:this.stars.map(s=>s.got)};
    }
    spawn() {
      const {i,dx,dir} = this.checkpoint;
      const a = this.platforms[i];
      this.p = {x:a.x+dx, y:a.y, vx:0, vy:0, dir, ground:i, jumps:0};
      this.grace = .09;
      this.buffer = 0;
    }
    get hearts() {
      if (this.mode === "hard") return this.failed ? 0 : 1;
      return MAX_REVIVES - this.deaths;
    }
    get gateVisible() {
      return !this.platforms.at(-1).hidden;
    }
    die() {
      if (this.mode === "hard" || !this.hearts) {
        this.failed = true;
        this.event("fail", this.p);
        return;
      }
      this.deaths++;
      this.respawn = .42;
      this.event("die", this.p);
    }
    step(axis, jump) {
      if (this.won || this.failed) return;
      if (axis || jump) this.started = true;
      if (!this.started) return;
      this.time += STEP;
      const p = this.p;
      this.platforms = this.level.land.map((row,i) => {
        if(this.platformTicks[i]===null)return this.platforms[i];
        this.platformTicks[i]++;
        const next=this.platformAt(row,i);
        if(next.hidden && p.ground===i)p.ground=-1;
        if (p.ground === i) {
          p.x += next.x-this.platforms[i].x;
          p.y = next.y;
        }
        return next;
      });
      this.hazards();
      if (this.respawn > 0) {
        this.respawn -= STEP;
        if (this.respawn <= 0) {
          this.spawn();
          this.event("restore",this.p);
        }
        return;
      }
      const previousGround = p.ground;
      if (jump) this.buffer = .11;
      if (p.ground >= 0) this.grace = .09;
      else this.grace -= STEP;
      if (this.buffer > 0 && (this.grace > 0 || p.jumps < 2)) {
        p.jumps = this.grace > 0 ? 1 : 2;
        p.ground = -1;
        this.buffer = this.grace = 0;
        p.vy = -171;
        this.event(p.jumps===1 ? "jump":"double",p);
      }
      this.buffer -= STEP;
      if (axis) p.dir = axis;
      const accel = (p.ground >= 0 ? 1250 : 850) * STEP;
      p.vx += clamp(axis*91-p.vx,-accel,accel);
      p.x = clamp(p.x+p.vx*STEP,5,this.width-5);
      const prev = p.y;
      p.vy = Math.min(p.vy+465*STEP,265);
      p.y += p.vy*STEP;
      p.ground = -1;
      // One-way surfaces let the player jump up through a floating island.
      if (p.vy >= 0) {
        for (const [i,a] of this.platforms.entries()) {
          if(a.hidden)continue;
          if(a.gap && Math.abs(p.x-a.x-Math.floor(a.w/2))+4<=a.gap)continue;
          if (p.x+4>a.x && p.x-4<a.x+a.w && prev<=a.y+.6 && p.y>=a.y) {
            if (p.vy>75) this.event("land",p);
            p.y = a.y;
            p.ground = i;
            p.jumps = p.vy = 0;
            break;
          }
        }
      }
      if (p.y>H+12 ||
          this.spikes.some(a=>p.x+3>a.x+1 && p.x-3<a.x+a.w-1 && p.y>a.y-7 && p.y-14<a.y) ||
          this.fire.some(a=>Math.hypot(a.x-p.x,a.y-p.y+8)<11)) {
        this.die();
        return;
      }
      // Update only after the landing survives collision checks.
      if (p.ground>=0 && p.ground!==previousGround) {
        const next=p.ground+1;
        if(this.platformTicks[next]===null)this.platformTicks[next]=0;
        if(this.mode==="easy"){
          this.setCheckpoint(p.ground,p.x-this.platforms[p.ground].x,p.dir);
          this.event("checkpoint",p);
        }
      }
      for (const star of this.stars) {
        if (!star.got && !star.hidden && Math.abs(star.x-p.x)<10 && Math.abs(star.y-p.y+9)<14) {
          this.collected++;
          star.got = true;
          this.event("star",star);
        }
      }
      if (this.gateVisible && this.collected===this.stars.length && Math.abs(this.goal.x-p.x)<12 && Math.abs(this.goal.y-p.y)<24) {
        this.won = true;
        this.event("win",p);
      }
    }
  }
  const api = {W,H,STEP,MAX_REVIVES,SPIKE_WIDTH,levels,hardLevels,World};
  if (typeof module !== "undefined") module.exports = api;
  else root.Game = api;
})(globalThis);
