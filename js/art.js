(() => {
  "use strict";
  const {W,H,SPIKE_WIDTH} = Game;
  const view = document.getElementById("view"), screen = view.getContext("2d");
  let c = screen, seed = 17;
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  const int = n => Math.floor(rand()*n);
  const choose = a => a[int(a.length)];
  const {round,abs,sin,cos,sqrt,floor} = Math;
  function rect(x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function circle(x,y,r,color) {
    for(let i=-r;i<=r;i++){
      const w=round(sqrt(r*r-i*i));
      rect(x-w,y+i,2*w+1,1,color);
    }
  }
  function light(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+"00");
    rect(x-r,y-r,r*2,r*2,g);
  }
  function sprite(rows,palette,x,y,flip=false) {
    rows.forEach((line,j)=>{
      for(let i=0;i<line.length;i++){
        const color=palette[line[i]];
        if(color) rect(x+(flip?line.length-i-1:i),y+j,1,1,color);
      }
    });
  }
  function layer(w,h,fn) {
    const canvas=document.createElement("canvas");
    canvas.width=w; canvas.height=h;
    const old=c;
    c=canvas.getContext("2d");
    fn();
    c=old;
    return canvas;
  }
  function sparkle(x,y,size,col) {
    rect(x-size,y,2*size+1,1,col);
    rect(x,y-size,1,2*size+1,col);
    if(size>=3)rect(x-1,y-1,3,3,col);
    rect(x,y,1,1,"#fffbe1");
  }
  // Draw the same star on the islands and in the wordmark.
  const starRows=[
    ".......o.......",
    "......oyo......",
    "......owo......",
    ".....owwyo.....",
    "oooooywwyyooooo",
    "oywwwwyyygggyyo",
    ".oywyyyyyggggo.",
    "..oyyyyyygggo..",
    "...oyyyyyggo...",
    "...oyyyyyggo...",
    "..oyyyggggggo..",
    "..oyyggoogggo..",
    "..oygoo..oogo..",
    "..ooo......oo.."
  ];
  const gold={o:"#d46932",w:"#fffbd3",y:"#ffdf54",g:"#ffad24"};
  function logo() {
    const l=document.getElementById("logo");
    c=l.getContext("2d");
    rect(0,15,12,2,"#fc7255");
    rect(4,11,7,2,"#ffac4a");
    rect(5,18,9,2,"#ffaf3e");
    sparkle(5,5,2,"#ffdf73");
    sparkle(21,19,1,"#ffc657");
    sprite(starRows,gold,9,2);
    c=screen;
    const icon=document.createElement("link");
    icon.rel="icon"; icon.href=l.toDataURL();
    document.head.append(icon);
  }
  logo();
  function pine(x,y,h,col,lit) {
    const scale=h/70;
    const w=Math.max(1,round(2*scale));
    rect(x-w,y-h+3,w*2,h-3,col);
    for(let j=0;j<10;j++){
      const top=y-h+j*h*.078;
      const length=h*(.16+j*.005);
      const width=h*(.035+j*.019);
      for(let i=0;i<length;i++){
        const k=i/length;
        for(let dir of [-1,1]){
          const a=round(width*(.18+k*.86)*(.72+rand()*.45));
          rect(dir>0?x:x-a,top+i,a+1,1,col);
          if(rand()>.57)rect(x+a*dir,top+i,1,2+int(4*scale),col);
          if(lit && dir>0 && rand()>.44)rect(x+a-1,top+i,1+int(3),1,lit);
        }
      }
    }
  }
  const themes=[
    ["#17194e","#514395","#bb67a2","#ff9780","#ffcf87","#f88480"],
    ["#092855","#24518e","#528bb2","#eda396","#ffe6ac","#ee9e94"],
    ["#27154e","#653b96","#dc718e","#ffb66a","#ffe993","#f68582"],
    ["#081945","#1f4489","#387da3","#53c1c0","#ffebba","#8081bd"],
    ["#311444","#763872","#ca496b","#f17a65","#ffc279","#ba5670"],
    ["#131944","#40489d","#8797de","#efa5ca","#ffc8aa","#a06caa"],
    ["#091539","#203776","#4f53aa","#9666ca","#e3a8cf","#664f9f"],
    ["#181448","#583080","#c55588","#ff926b","#ffe08d","#e67382"]
  ];
  function cloud(x,y,w,h,base,edge) {
    // Jagged layers of sunlit cirrus clouds.
    let q=rand()*8;
    for(let j=0;j<w;j+=2) {
      const k=j/w;
      q+=rand()*1.2-.6;
      const a=sin(k*Math.PI)*(.61+.17*sin(q)+.22*sin(15*k+q*.3)+.09*rand());
      const thick=round(h*a);
      if(thick<1) continue;
      const top=y-thick+floor(k*2);
      rect(x+j,top,2,thick,base);
      rect(x+j,top+thick-1,2,1,edge);
      if(int(6)===0)rect(x+j,y+2+int(3),int(13),1,edge);
    }
  }
  let sky, tiles, twinkles, forest;
  function background(index) {
    seed=891;
    const colors=themes[index],sx=index%2?297:152,sy=99;
    const g=c.createLinearGradient(0,0,0,176);
    colors.forEach((color,i)=>g.addColorStop([0,.29,.49,.65,.79,1][i],color));
    rect(0,0,W,H,g);
    light(sx,sy,127,colors[4]+"66");
    twinkles=[];
    for(let i=0;i<160;i++){
      const x=int(W),y=int(93);
      if(i%6===0)twinkles.push([x,y,int(2)+1]);
      else rect(x,y,1,1,choose(["#f9ebff99","#fff7fdbb","#b3a9ff88"]));
    }
    for(const [x,y,k] of [[71,49,2],[210,26,2],[319,54,2],[403,38,1],[256,68,1]])sparkle(x,y,k,"#fdeeffcc");
    // The moon's terminator and craters are drawn in whole pixels.
    light(sx,sy,60,"#ffeb9b95");
    circle(sx,sy,28,"#ffdc8f49");
    circle(sx,sy,26,"#fff0be");
    circle(sx-1,sy-2,24,"#fff8d6");
    for(const [x,y,r] of [[-12,-12,4],[-7,-17,2],[13,6,5],[7,10,2],[-18,4,2]]){
      circle(sx+x,sy+y,r,"#ffe6ae88");
    }
    for(let i=0;i<40;i++){
      const x=int(540)-65,y=55+int(68);
      const high=y<85;
      cloud(x,y,20+int(98),2+int(14),high?"#ec8ab34d":"#ffbb937f", high?"#ffb7c158":"#ffdb9c88");
    }
    cloud(-34,85,144,27,"#9361a9","#fc9da1");
    cloud(339,78,179,23,"#965ca3cc","#fca5ad");
    cloud(121,111,69,3,"#ffc798aa","#ffdfaf");
    for(let i=0;i<42;i++){
      rect(int(W),89+int(42),int(38),1,"#ffe5a551");
    }
    // Distant ridges, facets and a reflective lake.
    const ridges=[
      [[0,110],[51,86],[93,120],[122,108],[166,139],[217,94],[239,110],[277,83],[286,88],[300,78],[350,123],[391,102],[452,83],[480,102]],
      [[0,88],[39,110],[69,98],[112,134],[154,151],[179,143],[238,108],[271,126],[315,99],[364,138],[408,120],[480,85]],
      [[0,109],[56,127],[89,148],[142,166],[208,156],[262,136],[309,157],[391,119],[480,137]]
    ];
    for(const [i,points] of ridges.entries()){
      let noise=0;
      for(let j=0;j<points.length-1;j++){
        const [x0,y0]=points[j],[x1,y1]=points[j+1];
        const tone=["#a16297","#724f92","#484182"][i];
        const shade=["#875a9c","#5f498e","#403b7c"][i];
        for(let x=x0;x<x1;x++){
          noise=noise*.8+rand()*2-1;
          const k=(x-x0)/(x1-x0);
          const y=round(y0+(y1-y0)*k+noise);
          const face=x<sx?y1>y0:y1<y0;
          rect(x,y,1,181-y,face?tone:shade);
          if(face && i<2) {
            const streak=(sin(k*18)+sin(k*34)+2.5)*(.3+rand()*.2);
            rect(x,y,1,round(streak*6),i===0?"#e2859a88":"#af689488");
          }
          if(i===2 && x%2===0)pine(x,y+4,5+int(10),tone);
        }
      }
    }
    const water=c.createLinearGradient(0,156,0,248);
    water.addColorStop(0,"#fb968b");water.addColorStop(.5,"#8b5caa");water.addColorStop(1,"#353472");
    rect(0,167,W,82,water);
    for(let i=0;i<530;i++){
      const x=int(W),y=167+int(82);
      rect(x,y,2+int(15),1,abs(x-sx)<int(46)?"#ffd499a6":"#55428255");
    }
    for(let i=0;i<2;i++){
      const color=i?"#1c2050":"#302c69";
      for(let x=0;x<W;x+=2){
        const y=round(174+sin(.025*x-2)*12+sin(.068*x)*6+i*43);
        if(!i && abs(x-sx)<62) continue;
        rect(x,y,2,H-y,color);
        if(!int(3))pine(x,y+4,11+int(30),color);
      }
    }
    // Pine silhouettes anchor the outer cliffs.
    for(const [x,y,h] of [[3,190,134],[29,186,77],[63,200,69],[472,144,93],[456,149,54],[399,174,51],[336,216,99],[111,218,81]]){
      pine(x,y,h,"#222053","#40316b");
    }
    for(let x=0;x<W;x+=4){
      const h=12+14*sin(.03*x)+int(22);
      if(h>5)pine(x,H+6,h,"#12173a");
    }
  }
  function island(w,edge) {
    const h=edge?185:62;
    const colors=["#2e2352","#382b60","#483269","#271e49","#201c43","#171632"];
    const depth=[];
    for(let j=0;j<w;j++){
      const t=j/w;
      depth.push(edge?h-2:round(11+sin(t*Math.PI)*(23+6*sin(19*t))+int(5)));
    }
    for(let x=0;x<w;x++){
      const d=depth[x];
      rect(x,11,1,d,"#100f2b");
      rect(x,11,1,d-3,"#231d46");
    }
    for(let y=16;y<h;y+=6){
      for(let x=int(7)-7;x<w;x+=8){
        if(y>depth[Math.max(0,x)]-1)continue;
        const color=colors[Math.min(5,int(3)+floor((y-16)/9))];
        rect(x,y,7,5,color);
        rect(x+1,y-1,5,7,color);
        if(int(3)===0)rect(x+1,y,4,1,"#9e6db344");
        if(int(4)===0)rect(x+4,y+3,2,2,"#130e3288");
      }
    }
    for(let i=0;i<w;i+=2){
      const d=4+int(5);
      rect(i,10,2,d+3,"#092641");
      rect(i,10,2,d,"#14615c");
      rect(i,10,2,int(4)+2,"#2eab77");
      if(!int(3))rect(i,9-int(3),1,4,"#7ed976");
    }
    rect(0,10,w,2,"#85ec8a");
    for(let i=0;i<w;i+=2) {
      if(!int(3))rect(i,10,2+int(4),1,"#dcff99");
      if(!int(8)) {
        const y=8-int(4);
        rect(i,y,1,11-y,"#52b970");
        rect(i-1,y-1,3,2,choose(["#ffdf69","#ff9699","#f6cfef"]));
      }
      if(int(14)===0){
        const length=5+int(23);
        for(let j=0;j<length;j++){
          const x=i+round(sin(j*.38));
          rect(x,j+13,1,1,"#157262");
          if(!int(4))rect(x+(int(2)?1:-2),j+13,2,2,choose(["#1b9971","#42b679","#21616b"]));
        }
      }
    }
    if(!edge){
      for(let k=0;k<4;k++){
        const x=int(w-5);
        rect(x,depth[x]+16,2,2,"#211b3c");
      }
    }
  }
  function prepare(world){
    sky=layer(W,H,()=>background(world.index));
    tiles=world.platforms.map(({x,w},i)=>layer(w,200,()=>island(w,i===0||x+w===world.width)));
    forest=world.width>W ? layer(world.width,H,()=>{
      for(let x=0;x<world.width;x+=4)pine(x,H+5,15+int(38),"#111331","#292652");
    }) : null;
  }
  const monkey=[
    "........oo...........",
    "......oohbooo........",
    ".....ohhhhhhboo......",
    "....ohhbbbbbbbbo.....",
    "....ohbfffbbfffbo....",
    ".ooobbffffffffffbooo.",
    "ohhhbbfffoffffofbbhho",
    "ohppsbfffoffffofbsppo",
    "ohppsbpffffffffffbppo",
    ".obbbsfffffooffffbbo.",
    "..ooosffffffffffsoo..",
    "......osffsooofso....",
    ".....oodssssssdo.....",
    "....orrrrrraarrro....",
    "....odddrrrrrrdo.....",
    ".....osbbdrrdbbo.....",
    "....ohbbffrdffbho....",
    "....offbfffffbffo....",
    ".....oosbbbbboo......",
    "......obboobbo......."
  ];
  const tail=[
    "..ooooo......",
    ".ohhhhbo.....",
    "ohboooobo....",
    "obo..oobo....",
    "obo..obbo....",
    "obo...oo...oo",
    ".obo......obo",
    "..obboooobbo.",
    "...obbbbbbo..",
    "....oooooo..."
  ];
  const fur={o:"#24142b",h:"#ec9846",b:"#a85428",s:"#884023",f:"#ffda97",p:"#ff9873",r:"#ff242f",a:"#ff8663",d:"#b50f36"};
  function player(p,t,ready){
    const x=round(p.x),y=round(p.y);
    const run=abs(p.vx)>10;
    const f=p.ground<0?2:run?floor(t*12)%2:0;
    c.save();
    c.translate(x,y);
    c.scale(p.dir,1);
    if(p.ground>=0)rect(-7,-1,14,2,"#1e183965");
    const dy=f===1?-1:0;
    sprite(tail,fur,-17,-10+dy+round(sin(t*5)));
    for(let i=0;i<13;i++){
      const h=round(sin(i*.44-t*9)*1.25-i*.46);
      rect(-4-i,-9+h+dy,1,4,fur.d);
      rect(-4-i,-9+h+dy,1,i===12?1:3,fur.r);
      if(i<10)rect(-4-i,-9+h+dy,1,1,"#ff6753");
    }
    sprite(monkey,fur,-10,-22+dy);
    if(!run && t%4>3.83){
      rect(-1,-16,6,1,fur.f);
      rect(-2,-15,2,1,fur.o);
      rect(3,-15,2,1,fur.o);
    }
    const feet=f===0?["..offfo.offfo..","..ooooo.ooooo.."]:f===1?[".offfo...offfo.",".ooooo...ooooo."]:[".offfo...offfo.",".oooo.....oooo."];
    sprite(feet,fur,-7,-2+dy);
    c.restore();
    if(ready){
      const h=y-33+round(1.5*sin(t*4));
      rect(x-3,h,7,2,"#ffdf7d");
      rect(x-2,h+2,5,1,"#ffdf7d");
      rect(x-1,h+3,3,1,"#ffdf7d");
      rect(x,h+4,1,1,"#ffdf7d");
    }
  }
  function gate(x,y,t,open){
    const core=open?"#41ffd0":"#b386ff",edge=open?"#dffffa":"#ffdcff";
    light(x,y-16,30,core+"aa");
    rect(x-16,y-2,33,3,"#241c47");
    rect(x-13,y-4,27,3,"#655399");
    rect(x-11,y-4,23,1,core);
    for(let j=-14;j<=14;j++){
      const k=round(9*sqrt(1-j*j/196));
      rect(x-k,y-17+j,k*2+1,1,open?"#2a939c":"#49308d");
      for(const d of [-1,1]){
        rect(x+d*k-2,y-17+j,5,1,core);
        rect(x+d*k,y-17+j,1,1,edge);
      }
    }
    for(let j=0;j<19;j++){
      const a=j*1.74+t*2.5;
      const k=.5+.35*sin(j*57+t*2);
      rect(x+8*cos(a)*k,y-17+14*sin(a)*k,1,1,edge);
    }
    for(let j=0;j<9;j++){
      const h=(j*19+t*11)%33;
      rect(x+sin(5*j+h*.2)*14,y-h-3,1,1,edge);
    }
    light(x,y-18,13,core+"a6");
    sparkle(x,y-17,open?4:2,edge);
    sparkle(x-7,y-27,2,edge);
    sparkle(x+9,y-12,1,edge);
  }
  function sign(x,y,dir=1){
    c.save(); c.translate(x,y);c.scale(dir,1);
    rect(-2,-13,4,13,"#43213a");
    rect(-1,-11,2,10,"#a26038");
    rect(-9,-15,17,10,"#461e35");
    rect(-8,-14,15,8,"#ae6235");
    rect(-8,-14,15,1,"#efad60");
    rect(-5,-11,10,2,"#fff1ae");
    for(let i=0;i<3;i++)rect(i,-13+i,2,6-2*i,"#fff1ae");
    c.restore();
  }
  function obstacles(w,t){
    for(const a of w.spikes){
      for(let i=0;i<a.w;i++){
        const h=SPIKE_WIDTH+1-abs((i%SPIKE_WIDTH)-SPIKE_WIDTH/2)*2;
        rect(a.x+i,a.y-h,1,h,"#f84255");
        rect(a.x+i,a.y-h,1,2,"#ffede1");
      }
    }
    for(const a of w.fire){
      light(a.x,a.y,17,"#ff4c2adb");
      circle(a.x,a.y,7,"#a81743");
      circle(a.x,a.y,6,"#ff4b31");
      circle(a.x,a.y,4,"#ffb634");
      circle(a.x,a.y,2,"#fffad8");
      for(let j=0;j<7;j++)rect(a.x+sin(t*7+j*4)*5,a.y-6-(t*30+j*5)%11,2,2,"#ff7438");
    }
  }
  // Draw the two cover scenes once, before preparing the playable level.
  function covers(){
    c=document.getElementById("night").getContext("2d");
    const g=c.createLinearGradient(0,0,0,H);
    ["#0e1031","#27215c","#6954a2","#bc79ab"].forEach((color,i)=>g.addColorStop(i/3,color));
    rect(0,0,W,H,g);
    for(let i=0;i<430;i++)rect(int(W),int(205),1,1,choose(["#cdc1ff66","#fceeffaa","#abaeff44"]));
    for(const x of [32,78,127,181,299,353,402,448]){
      const near=x===181||x===299;
      sparkle(x,near?28:int(86)+7,near?3:2,near?"#ffda83":"#d8bdff");
    }
    for(const [x,y] of [[56,35],[422,19]]){
      for(let j=0;j<25;j++)rect(x+j,y-j*.48,2,1,"rgba(214,204,255,"+(.8-j*.032)+")");
    }
    for(let i=0;i<3;i++){
      const col=["#463776","#282253","#121332"][i];
      for(let x=0;x<W;x++){
        const y=round(153+38*i+sin(x*.036+i*2)*17+sin(x*.074)*6+int(4));
        rect(x,y,1,H-y,col);
        if(!int(6))pine(x,y+6,12+int(26),col);
      }
    }
    for(const x of [3,21,39,444,462,478])pine(x,251,79+int(60),"#11102c","#342c59");
    for(const hard of [false,true]){
      c=document.querySelector(hard?"#hard canvas":"#easy canvas").getContext("2d");
      const scene=layer(W,H,()=>background(hard?4:3));
      c.drawImage(scene,hard?-27:-178,-55);
      c.drawImage(layer(78,80,()=>island(78,true)),0,66);
      c.drawImage(layer(59,80,()=>island(59,false)),139,51);
      if(hard)obstacles({spikes:[{x:51,y:76,w:3*SPIKE_WIDTH}],fire:[{x:105,y:69}]},.42);
      player({x:hard?75:43,y:hard?49:76,dir:1,vx:0,ground:hard?-1:0},.2,false);
      light(168,41,19,"#ffb924dd");
      sprite(starRows,gold,161,34);
      sparkle(158,35,2,"#fffcbc");
      sparkle(177,45,1,"#fffcbc");
    }
    c=screen;
  }
  covers();
  function paint(w,t,particles){
    c.drawImage(sky,0,0);
    for(const [x,y,r] of twinkles){
      c.globalAlpha=.63+.36*sin(t*2+x);
      sparkle(x,y,r,"#f4c2ff");
    }
    c.globalAlpha=1;
    for(let i=0;i<2;i++){
      const n=(t*25+i*75)%230;
      if(n>60)continue;
      for(let j=0;j<22;j++){
        c.globalAlpha=(1-j/22)*sin(n*Math.PI/60);
        rect(370-295*i-n+j,36+n*.5-j*.5,2,1,"#ffffff");
      }
      c.globalAlpha=1;
    }
    const camera=round(Math.max(0,Math.min(w.width-W,w.p.x-W/2)));
    if(forest)c.drawImage(forest,-round(camera*.45),0);
    c.save();
    c.translate(-camera,0);
    w.platforms.forEach((a,i)=>{
      if(a.hidden)return;
      if(a.fading)c.globalAlpha=.68+.25*cos(w.time*Math.PI*4);
      const tile=tiles[i], x=round(a.x), y=round(a.y)-10;
      if(a.gap){
        const left=Math.floor(a.w/2)-a.gap, right=left+2*a.gap;
        c.drawImage(tile,a.gap,0,left,tile.height,x,y,left,tile.height);
        c.drawImage(tile,right-a.gap,0,a.w-right,tile.height,x+right,y,a.w-right,tile.height);
      }else c.drawImage(tile,x,y);
      c.globalAlpha=1;
    });
    if(w.index===0 && !w.platforms[0].hidden)sign(76,w.platforms[0].y);
    const turn=w.platforms[w.level.turn];
    if(turn && !turn.hidden)sign(turn.x+turn.w-11,turn.y,-1);
    obstacles(w,t);
    if(w.gateVisible)gate(w.goal.x,w.goal.y,t,w.collected===3);
    for(const star of w.stars){
      if(star.got || star.hidden)continue;
      const x=round(star.x),y=round(star.y+sin(t*3+star.i)*1.8);
      light(x,y,18,"#ffc33fbe");
      sprite(starRows,gold,x-7,y-7);
      if(sin(t*4+star.i)>.2)sparkle(x+9,y-5,1,"#fff496");
      if(sin(t*4+star.i)<.6)sparkle(x-8,y+5,1,"#fff496");
    }
    if(w.respawn<=0)player(w.p,t,!w.started);
    for(const a of particles){
      c.globalAlpha=Math.min(1,a.life*4);
      rect(a.x,a.y,a.size,a.size,a.color);
    }
    c.restore();
  }
  window.Art={paint,prepare};
})();
