// World units are sprite pixels. Each platform is [left, top, width, motion?].
// Motion = [horizontal excursion, vertical excursion, period in seconds].
(function (root) {
  "use strict";
  const W = 480, H = 248, STEP = 1 / 120;
  const levels = [
    {
      name: "星落山谷", hint: "集齐三颗星星，进入传送门",
      land: [[0,184,98],[120,158,59],[210,132,60],[302,160,56],[387,136,93]],
      stars: [[1,29],[2,30],[3,28]]
    },
    {
      name: "荆棘小径", hint: "跳过红色尖刺，空中还能再跳一次",
      land: [[0,181,122],[148,161,48],[224,140,88],[337,118,41],[403,146,77]],
      stars: [[1,24],[2,67],[3,21]], spikes: [[0,82,24],[2,30,20]]
    },
    {
      name: "云端阶梯", hint: "在最高点再跳一次，登上高台",
      land: [[0,203,80],[106,161,46],[183,120,44],[251,166,42],[320,123,44],[398,87,82]],
      stars: [[1,23],[2,22],[4,22]], spikes:[[5,8,14]]
    },
    {
      name: "漂流岛", hint: "跟着浮岛移动，找准起跳时机",
      land: [[0,176,81],[128,154,48,[30,0,4]],[210,128,57],[303,144,48,[0,25,3.8]],[391,119,89]],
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
      stars: [[2,31],[4,32],[6,30]], spikes: [[3,31,16]]
    },
    {
      name: "逆风峡谷", hint: "留意升降浮岛与火球的节奏",
      land: [[0,193,84],[123,163,42,[0,27,4]],[194,127,60],[293,144,49,[28,0,4.5]],[388,111,92]],
      stars: [[1,21],[2,30],[3,24]], fire: [[179,123,0,33,3.3]], spikes:[[4,14,16]]
    },
    {
      name: "最后的星门", hint: "登上右侧高台，穿过星桥回家",
      land: [[0,206,89],[127,184,52,[22,0,4]],[218,168,63],[319,150,44],[403,115,56],[282,93,54,[21,0,4]],[173,83,49],[0,93,94]],
      stars: [[1,26],[4,28],[6,24]], spikes:[[2,24,16],[7,63,16]],
      fire: [[378,122,0,29,2.9],[246,68,0,29,3.3]]
    }
  ];
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  function moving([x,y,w,motion], t) {
    const [dx,dy,period] = motion || [0,0,1];
    const phase = Math.sin(t * 2 * Math.PI / period);
    return {x:x+dx*phase, y:y+dy*phase, w};
  }
  class World {
    constructor(index = 0, event = () => {}) {
      this.index = index;
      this.level = levels[index];
      this.event = event;
      this.time = this.deaths = this.collected = 0;
      this.started = this.won = false;
      this.respawn = 0;
      this.platforms = this.level.land.map(p => moving(p,0));
      this.stars = this.level.stars.map(([i,dx]) => ({i,dx,got:false}));
      this.hazards();
      const goal = this.platforms.at(-1);
      this.goal = {x:goal.x+goal.w/2, y:goal.y};
      this.spawn();
    }
    hazards() {
      this.fire = (this.level.fire || []).map(([x,y,dx,dy,s]) => moving([x,y,0,[dx,dy,s]],this.time));
      this.spikes = (this.level.spikes || []).map(([i,dx,w]) => {
        const a = this.platforms[i];
        return {x:a.x+dx,y:a.y,w};
      });
      for (const star of this.stars) {
        const a = this.platforms[star.i];
        star.x = a.x+star.dx;
        star.y = a.y-19;
      }
    }
    spawn() {
      this.p = {x:40, y:this.platforms[0].y, vx:0, vy:0, dir:1, ground:0, jumps:0};
      this.grace = .09;
      this.buffer = 0;
    }
    die() {
      this.deaths++;
      this.respawn = .42;
      this.event("die", this.p);
    }
    step(axis, jump) {
      if (this.won) return;
      if (axis || jump) this.started = true;
      if (!this.started) return;
      this.time += STEP;
      const p = this.p;
      this.platforms = this.level.land.map((row,i) => {
        const next = moving(row,this.time);
        if (p.ground === i) {
          p.x += next.x-this.platforms[i].x;
          p.y = next.y;
        }
        return next;
      });
      this.hazards();
      if (this.respawn > 0) {
        this.respawn -= STEP;
        if (this.respawn <= 0) this.spawn();
        return;
      }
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
      p.x = clamp(p.x+p.vx*STEP,5,W-5);
      const prev = p.y;
      p.vy = Math.min(p.vy+465*STEP,265);
      p.y += p.vy*STEP;
      p.ground = -1;
      // One-way surfaces let the player jump up through a floating island.
      if (p.vy >= 0) {
        for (const [i,a] of this.platforms.entries()) {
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
      for (const star of this.stars) {
        if (!star.got && Math.abs(star.x-p.x)<10 && Math.abs(star.y-p.y+9)<14) {
          this.collected++;
          star.got = true;
          this.event("star",star);
        }
      }
      if (this.collected===this.stars.length && Math.abs(this.goal.x-p.x)<12 && Math.abs(this.goal.y-p.y)<24) {
        this.won = true;
        this.event("win",p);
      }
    }
  }
  const api = {W,H,STEP,levels,World};
  if (typeof module !== "undefined") module.exports = api;
  else root.Game = api;
})(globalThis);
