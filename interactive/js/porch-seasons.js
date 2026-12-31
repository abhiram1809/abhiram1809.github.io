import * as T from '../vendor/three.module.min.js';

// Architectural finishes are shared by the built-in fixtures and the seasonal artwork.
const palettes = {
  christmas_newyear: {
    glass:'#fff1bd', light:'#ffbf76', intensity:4.8, accent:'#55b793', enamel:'#103632',
    plaqueBg:'#11352c', plaqueFg:'#ffe3a4', threshold:'#b1edda'
  },
  lunar_newyear: {
    glass:'#ffda8d', light:'#ff8651', intensity:5.2, accent:'#e34938', enamel:'#531425',
    plaqueBg:'#701522', plaqueFg:'#ffe091', threshold:'#ff9146'
  },
  holi: {
    glass:'#ffdec9', light:'#ff92b6', intensity:4.9, accent:'#f462a8', enamel:'#352252',
    plaqueBg:'#412351', plaqueFg:'#ffdf75', threshold:'#65eee4'
  },
  easter_sakura: {
    glass:'#fff0eb', light:'#ffbacd', intensity:4.4, accent:'#ffafc4', enamel:'#483042',
    plaqueBg:'#46283f', plaqueFg:'#ffdae5', threshold:'#ffafc4'
  },
  eid_starlight: {
    glass:'#ccfff3', light:'#63ebdc', intensity:4.5, accent:'#51d8c9', enamel:'#103244',
    plaqueBg:'#103b46', plaqueFg:'#ffdf94', threshold:'#74e7d7'
  },
  midsummer: {
    glass:'#ffef9f', light:'#ffb355', intensity:5, accent:'#f6bc51', enamel:'#134152',
    plaqueBg:'#144750', plaqueFg:'#fff4ad', threshold:'#ffcd65'
  },
  mid_autumn: {
    glass:'#ffedb4', light:'#ff9f55', intensity:4.9, accent:'#ee8041', enamel:'#422333',
    plaqueBg:'#582c23', plaqueFg:'#ffdc91', threshold:'#ffb955'
  },
  diwali: {
    glass:'#ffe696', light:'#ff913d', intensity:5.3, accent:'#f9a641', enamel:'#3a1649',
    plaqueBg:'#431946', plaqueFg:'#ffdc83', threshold:'#ffc248'
  },
  winter_lights: {
    glass:'#e3f8ff', light:'#8ec4ff', intensity:4.6, accent:'#97cff6', enamel:'#152643',
    plaqueBg:'#142b53', plaqueFg:'#cdeaff', threshold:'#bfeaff'
  }
};

export const PORCH_THEMES = [
  ['christmas_newyear','Christmas & New Year','Global Winter','Dec 10 – Jan 10','Snow falls on ribboned gifts as the firs sparkle for the new year.'],
  ['lunar_newyear','Lunar New Year','East & Southeast Asia','Jan 20 – Feb 18','Silk lanterns and golden wishes welcome a year of good fortune.'],
  ['holi','Holi · Festival of Colors','India & South Asia','Feb 25 – Mar 22','Bowls of bright gulal await the first playful burst of color.'],
  ['easter_sakura','Easter & Sakura Spring','Global Spring & Japan','Mar 23 – Apr 25','Cherry petals drift onto painted eggs and the first daffodils.'],
  ['eid_starlight','Eid & Crescent Lanterns','Middle East & Islamic World','Apr 26 – May 31','Jewel-toned lanterns glow under a crescent and eight-pointed stars.'],
  ['midsummer','Midsummer & Solstice','Nordic & Global Summer','Jun 1 – Aug 31','Fireflies light up the beachside lemonade stand on a long summer evening.'],
  ['mid_autumn','Mid-Autumn Harvest Moon','East Asia & Autumn','Sep 1 – Oct 15','Leaves crunch underfoot as tea and mooncakes wait beneath a golden maple.'],
  ['diwali','Diwali · Festival of Lights','India & South Asia','Oct 16 – Nov 18','Clay lamps, marigolds and a lotus rangoli welcome family and friends.'],
  ['winter_lights','Winter Solstice & Hanukkah Lights','Northern Winter & Global','Nov 19 – Dec 9','Nine flames shine against a curtain of silver and sapphire ice.']
].map(([id,name,region,window,description])=>({id,name,region,window,description,palette:palettes[id]}));

// Local calendar windows for the installation, including the two winter interludes.
export function detectPorchTheme(date=new Date()) {
  const d=(date.getMonth()+1)*100+date.getDate();
  const i=[110,119,224,322,425,531,831,1015,1118,1209,1231].findIndex(end=>d<=end);
  return PORCH_THEMES[[0,8,1,2,3,4,5,6,7,8,0][i] ?? 0].id;
}

const {sin,cos,PI,random}=Math, tau=2*PI, sides=[-1,1];
const gold=0xffbc42, cream=0xffefb0, red=0xc71424, wood=0x803f22, green=0x23834c;
const gulal=[0xff2090,0xff6818,0x12e7cf,0xffce18,0x974aff];
function texture(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
function add(p,o,x,y,z) {
  p.add(o);
  o.position.set(x,y,z);
  return o;
}
function panel(p,map,x,y,z,w,h) {
  return add(p,new T.Mesh(new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map,transparent:true,toneMapped:false})),x,y,z);
}
function floorArt(root,map,x,y,z,w,d) {
  const art=panel(root,map,x,y,z,w,d);
  art.rotation.x=-PI/2;
  art.material.depthWrite=false;
  return art;
}

function oval(c,x,y,w,h,fill,a=0) {
  c.fillStyle=fill;
  c.beginPath(); c.ellipse(x,y,w,h,a,0,tau); c.fill();
}

// Interlocking eight-point rosettes on a woven indigo ground.
function prayerRug(c) {
  const brass='#ffdb83', navy='#0e2350', jade='#0c786c';
  function frame(m,fill) {
    c.fillStyle=fill; c.fillRect(m,54+m,768-2*m,1428-2*m);
  }
  function rosette(x,y,r) {
    c.save(); c.translate(x,y); c.scale(r,r);
    c.lineWidth=.055; c.strokeStyle=brass;
    for(let j=0;j<8;j++) {
      c.rotate(PI/4); c.beginPath(); c.moveTo(0,-1); c.lineTo(.26,-.56);
      c.lineTo(0,-.22); c.lineTo(-.26,-.56); c.closePath();
      c.fillStyle=j%2?'#1cb6a0':navy; c.fill(); c.stroke();
    }
    oval(c,0,0,.18,.18,brass);
    c.restore();
  }
  for(const y of [0,1482]) for(let x=4;x<768;x+=6) {
    c.fillStyle=x%18===4?brass:'#ffeccb'; c.fillRect(x,y,3,54);
  }
  [navy,brass,jade,brass,navy,brass,jade,navy].forEach((color,i)=>frame([0,10,17,29,34,96,101,114][i],color));
  for(const x of [64,704]) for(let y=119;y<=1417;y+=59) rosette(x,y,29);
  for(const y of [119,1417]) for(let x=128;x<=640;x+=64) rosette(x,y,30);
  const arch=new Path2D('M144 1330V542Q144 438 228 422Q216 337 290 314Q375 276 384 202Q393 276 478 314Q552 337 540 422Q624 438 624 542V1330Z');
  c.fillStyle='#07504e'; c.fill(arch);
  c.lineJoin='round';
  for(const [w,color] of [[26,brass],[18,navy],[6,brass]]) {
    c.strokeStyle=color; c.lineWidth=w; c.stroke(arch);
  }
  c.save(); c.clip(arch);
  for(let j=0;j<16;j++) for(let i=0;i<7;i++)
    rosette(144+i*80+(j%2)*40,310+j*70,12);
  c.restore();
  for(const x of [204,564]) rosette(x,268,54);
  for(const y of [510,1135]) rosette(384,y,92);
  oval(c,384,820,194,194,navy); rosette(384,820,188); rosette(384,820,70);
  c.fillStyle='#ffdda827';
  for(let y=56;y<1482;y+=5) c.fillRect(0,y,768,2);
}

function holiCloth(c) {
  c.fillStyle='#9b134c'; c.fillRect(0,0,768,224);
  for(const y of [8,27,191,210]) {
    c.fillStyle='#ffd274'; c.fillRect(0,y,768,5);
  }
  for(let i=0;i<8;i++) {
    c.save(); c.translate(48+96*i,112); c.rotate(PI/4);
    for(const [r,color] of [[56,'#ffc246'],[49,'#006e75'],[31,'#ffc246'],[26,'#d6255c']]) {
      c.fillStyle=color; c.fillRect(-r,-r,r*2,r*2);
    }
    for(let j=0;j<8;j++) {
      c.rotate(PI/4); oval(c,0,15,5,9,'#fff1a3');
    }
    c.restore();
  }
}

function pigmentDrifts(c) {
  const colors=['#ff307d','#ff8b18','#10dbc8','#ffe222','#ba57fd'];
  // Irregular edges and flecks of loose powder surround each dense splash.
  for(let i=0;i<34;i++) {
    const x=(i%2?190:834)+(random()-.5)*275, y=120+random()*285;
    const r=18+random()*47, color=colors[i%5];
    const bloom=c.createRadialGradient(x,y,0,x,y,r);
    bloom.addColorStop(0,color); bloom.addColorStop(1,color+'00');
    oval(c,x,y,r,r,bloom);
    for(let j=0;j<80;j++) {
      const a=j*2.4,d=r*random()**1.5*1.6,k=1+random()**3*6;
      oval(c,x+d*cos(a),y+d*sin(a),k,k*.8,color);
    }
  }
  for(let i=0;i<6;i++) {
    const color=colors[i%5], s=i%2?1:-1;
    c.save(); c.translate(512+s*(i<2?190:32),i<2?430:116+i*86); c.rotate(.34*s);
    if(i<2) {
      oval(c,0,0,18,21,color);
      for(let j=-2;j<=1;j++) oval(c,j*10+5,-28,4,17-Math.abs(j+1)*3,color,j*.09);
      oval(c,21*s,-4,5,15,color,.57*s);
    } else {
      oval(c,0,10,10,12,color); oval(c,0,-10,14,13,color);
      for(let j=0;j<5;j++) oval(c,s*(6*j-12),-31+j*1.4,4-j*.44,4-j*.25,color);
    }
    c.restore();
  }
}

function flake(c,x,y,r) {
  c.save();
  c.translate(x,y);
  c.scale(r/100,r/100);
  c.lineWidth=6; c.strokeStyle='#ecfcff';
  for(let i=0;i<6;i++) {
    c.rotate(PI/3);
    c.fillStyle='#b6eaff';
    c.beginPath(); c.moveTo(0,0); c.lineTo(-14,-44); c.lineTo(0,-100); c.fill();
    c.fillStyle='#639ae9';
    c.beginPath(); c.moveTo(0,0); c.lineTo(14,-44); c.lineTo(0,-100); c.fill();
    c.beginPath(); c.moveTo(0,0); c.lineTo(0,-100);
    for(const y of [-40,-65]) {
      c.moveTo(-22,y-20); c.lineTo(0,y); c.lineTo(22,y-20);
    }
    c.stroke();
  }
  c.restore();
}

// A shallow enamel relief for the themes without a hanging 3D centerpiece.
const emblems = {
  holi(c) {
    for(let i=0;i<15;i++) {
      c.rotate(tau/15);
      c.fillStyle='#'+gulal[i%5].toString(16);
      c.beginPath(); c.ellipse(0,-63,13,45,0,0,tau); c.fill();
      for(const x of sides) {
        c.beginPath(); c.arc(x*21,-94,5,0,tau); c.fill();
      }
    }
    c.fillStyle='#fff5ac';
    c.beginPath(); c.arc(0,0,22,0,tau); c.fill();
  },
  easter_sakura(c) {
    c.lineWidth=11; c.strokeStyle='#e2ac7d';
    c.beginPath(); c.moveTo(-272,66); c.bezierCurveTo(-80,83,-60,-102,268,-44);
    c.moveTo(-65,10); c.quadraticCurveTo(35,65,140,37); c.stroke();
    for(const [x,y,r] of [[-210,60,39],[-119,27,60],[-43,-37,40],[66,-60,57],[135,37,48],[212,-51,35]]) {
      c.save(); c.translate(x,y);
      c.fillStyle=y>0 ? '#ffacc9' : '#ffe5ef';
      for(let i=0;i<5;i++) {
        c.rotate(tau/5);
        c.beginPath(); c.ellipse(0,-r*.56,r*.33,r*.52,0,0,tau); c.fill();
      }
      c.fillStyle='#ffc150';
      c.beginPath(); c.arc(0,0,r*.24,0,tau); c.fill();
      c.restore();
    }
  },
  midsummer(c) {
    c.translate(0,40);
    c.fillStyle='#ffce59'; c.strokeStyle='#ffe89a'; c.lineWidth=6;
    c.beginPath(); c.arc(0,0,88,PI,tau); c.fill();
    for(let i=0;i<=16;i++) {
      const a=i*PI/16, r=i%2 ? 125 : 147;
      c.beginPath(); c.moveTo(102*cos(a),-102*sin(a)); c.lineTo(r*cos(a),-r*sin(a)); c.stroke();
    }
    for(let i=0;i<3;i++) c.fillRect(-195+i*51,i*24,390-i*102,8);
  },
  winter_lights(c) { flake(c,0,0,116); },
  diwali(c) {
    c.translate(0,92);
    c.shadowBlur=18; c.shadowColor='#ff801c';
    for(const i of [-3,3,-2,2,-1,1,0]) {
      c.save(); c.rotate(i*.45);
      c.fillStyle=['#fff4b4','#ffbe38','#ff7461','#ef4481'][Math.abs(i)];
      const h=172-Math.abs(i)*14;
      c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(-74,-h*.47,0,-h); c.quadraticCurveTo(74,-h*.47,0,0); c.fill();
      c.restore();
    }
  }
};

function threshold({id,palette}) {
  return texture(512,512,c=>{
    const color=palette.threshold;
    // Interrupted twin borders leave the central tiles and the rangoli unobstructed.
    c.strokeStyle=color; c.fillStyle=color; c.globalAlpha=.55;
    for(const s of sides) {
      c.save();
      c.translate(256,0); c.scale(s,1);
      c.lineWidth=3;
      c.beginPath(); c.moveTo(65,18); c.lineTo(191,18); c.lineTo(225,52); c.lineTo(225,398); c.stroke();
      c.fillRect(210,76,2,290);
      for(let j=0;j<5;j++) {
        const y=70+j*78;
        c.save(); c.translate(225,y); c.rotate(PI/4); c.fillRect(-6,-6,12,12); c.restore();
        if(id==='winter_lights' || id==='christmas_newyear') flake(c,178,y,22);
        if(id==='midsummer') {
          for(let i=0;i<6;i++) {
            c.beginPath(); c.moveTo(182,y+i*12); c.lineTo(200,y+i*12-10); c.stroke();
          }
        }
      }
      if(id==='easter_sakura') {
        for(let j=0;j<28;j++) {
          c.beginPath(); c.ellipse(154+49*sin(j*7),60+j*13,5,10,j,0,tau); c.fill();
        }
      }
      if(['lunar_newyear','eid_starlight','mid_autumn'].includes(id)) {
        const pool=c.createRadialGradient(157,140,0,157,140,135);
        pool.addColorStop(0,color); pool.addColorStop(1,color+'00');
        c.fillStyle=pool; c.fillRect(0,0,256,300);
      }
      c.restore();
    }
  });
}

function label(c,w,h,bg,fg,title,subtitle='') {
  c.fillStyle=bg; c.fillRect(0,0,w,h);
  c.strokeStyle=c.fillStyle=fg; c.lineWidth=5;
  c.strokeRect(10,10,w-20,h-20);
  c.textAlign='center'; c.textBaseline='middle';
  c.font='bold '+h*.235+'px Georgia,serif';
  c.fillText(title,w/2,h*(subtitle ? .41:.5),w-70);
  c.font='bold '+h*.14+'px sans-serif';
  c.fillText(subtitle,w/2,h*.72,w-60);
}

export function createPorchSeasons(date=new Date(), applyPalette=()=>{}) {
  const group=new T.Group(), cache=new Map(), auto=detectPorchTheme(date);
  const plaqueObject=add(group,new T.Mesh(new T.BoxGeometry(.94,.33,.16),
    new T.MeshStandardMaterial({color:gold,metalness:.55,roughness:.34})),2.65,1.65,7.28);
  const face=texture(1024,320,()=>{});
  panel(plaqueObject,face,0,0,.081,.91,.295);
  let active, time=0;
  function setTheme(id) {
    const theme=PORCH_THEMES.find(t=>t.id===id);
    if(!theme || theme===active?.theme) return;
    if(!cache.has(id)) cache.set(id,build(theme));
    if(active) {
      active.root.visible=false;
      group.remove(active.root);
    }
    active=cache.get(id);
    active.root.visible=true;
    group.add(active.root);
    const palette=theme.palette;
    applyPalette(palette);
    label(face.image.getContext('2d'),1024,320,palette.plaqueBg,palette.plaqueFg,theme.name,theme.window);
    face.needsUpdate=true;
  }
  setTheme(auto);
  return {group,plaqueObject,plaqueFocusPoint:new T.Vector3(2.65,1.65,7.35),
    getTheme:()=>active.theme,getThemes:()=>PORCH_THEMES,getAutoThemeId:()=>auto,setTheme,
    update(dt=0,elapsed=time+dt,playerState){
      time=elapsed;
      for(const animate of active.frames) animate(time,playerState);
    }};
}

function build(theme) {
  const root=new T.Group(), frames=[], batches=new Map();
  root.name=theme.id;
  const cube=new T.BoxGeometry(), orb=new T.SphereGeometry(1,12,8),
    rod=new T.CylinderGeometry(1,1,1,12), cone=new T.ConeGeometry(1,1,12),
    bowl=new T.CylinderGeometry(1,.55,1,16), hoop=new T.TorusGeometry(1,.055,6,28);
  const lit=new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide}),
    matte=new T.MeshStandardMaterial({roughness:.66});
  // Batch by shape and finish. Only lights and hanging ornaments need live transforms.
  // The final argument selects matte (0), luminous (1), twinkling (2) or flickering (3).
  let pivot, basis;
  function put(g,c,x,y,z,w,h=w,d=w,a=0,light=false) {
    const key=g.id+':'+!!light;
    if(!batches.has(key)) batches.set(key,{g,light,items:[]});
    const o=new T.Object3D();
    o.position.set(x,y,z); o.rotation.z=a; o.scale.set(w,h,d);
    batches.get(key).items.push({o,color:new T.Color(c),pivot,basis,pulse:light===2,flicker:light===3});
    return o;
  }
  const ball=(...v)=>put(orb,...v), box=(...v)=>put(cube,...v);
  const small=new T.SphereGeometry(1,6,4);
  const bud=(...v)=>put(small,...v);
  const up=new T.Vector3(0,1,0);
  function segment(g,color,a,b,r) {
    const direction=new T.Vector3().subVectors(b,a);
    const center=a.clone().lerp(b,.5);
    const o=put(g,color,center.x,center.y,center.z,r,direction.length()+.006,r);
    o.quaternion.setFromUnitVectors(up,direction.normalize());
    return o;
  }
  const ring=(c,x,y,z,r)=>put(hoop,c,x,y,z,r).rotation.x=PI/2;
  function star(x,y,z,r,n=5,c=cream) {
    const shape=new T.Shape();
    for(let i=0;i<2*n;i++){
      const a=i*PI/n, k=i%2 ? .41:1;
      shape[i?'lineTo':'moveTo'](k*sin(a),k*cos(a));
    }
    put(new T.ShapeGeometry(shape),c,x,y,z,r,r,1,0,true);
  }
  function posts(fn) {
    for(const s of sides) for(const z of [7.2,10.25,13.5]) fn(s*4.5,1.11,z);
  }
  // Additive halos keep the number of real lights in the hall constant.
  const halos=new Map();
  function halo(x,y,z,color,size=.38) {
    if(!halos.has(size)) halos.set(size,{positions:[],colors:[]});
    const h=halos.get(size);
    h.positions.push(x,y,z); h.colors.push(...new T.Color(color).toArray());
  }
  function flame(x,y,z) {
    ball(0xff9715,x,y+.048,z,.031,.056,.031,0,1);
    halo(x,y+.078,z,0xff991e,.56);
    put(cone,cream,x,y+.083,z,.027,.12,.027,0,3);
  }
  function motes(colors,speed,size,type='glow',count=100) {
    const map=texture(64,64,c=>{
      c.fillStyle='white'; c.textAlign='center'; c.font='54px serif';
      if(type==='petal') { c.beginPath(); c.ellipse(32,32,13,29,.7,0,tau); c.fill(); }
      else if(type!=='glow') c.fillText(type,32,51);
      else {
        const g=c.createRadialGradient(32,32,0,32,32,32);
        ['#fff','#fffc','#fff3','#fff0'].forEach((v,i)=>g.addColorStop([0,.23,.5,1][i],v));
        c.fillStyle=g; c.fillRect(0,0,64,64);
      }
    });
    const g=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(count*3),3);
    const seeds=Array.from({length:count},()=>[random()*8.3-4.15,random(),7.6+random()*5.6,random()+.55]);
    g.setAttribute('position',pos);
    g.setAttribute('color',new T.Float32BufferAttribute(seeds.flatMap((_,i)=>new T.Color(colors[i%colors.length]).toArray()),3));
    const dust=new T.Points(g,new T.PointsMaterial({size,map,vertexColors:true,transparent:true,
      opacity:.84,depthWrite:false,toneMapped:false}));
    dust.frustumCulled=false;
    root.add(dust);
    function drift(t) {
      seeds.forEach(([x,y,z,v],i)=>{
        const f=y+t*speed*v;
        pos.setXYZ(i,x+.31*sin(t*v+i),speed ? .06+4*(f-Math.floor(f)):.4+y*2+.26*sin(t*2+i),z+.2*cos(i+t*v));
      });
      pos.needsUpdate=true;
    }
    drift(0); frames.push(drift);
  }

  const id=theme.id, snow=id==='christmas_newyear', holi=id==='holi',
    summer=id==='midsummer', ice=id==='winter_lights', autumn=id==='mid_autumn',
    eid=id==='eid_starlight', lunar=id==='lunar_newyear';
  floorArt(root,threshold(theme),0,.004,8.94,3.3,3);
  if(emblems[id]) {
    const map=texture(768,256,c=>{
      c.translate(384,128); c.lineCap='round';
      emblems[id](c);
    });
    const relief=panel(root,map,0,3.14,id==='diwali' ? 7.52 : 7.31,1.5,.5);
    relief.material.depthWrite=false;
  }
  const half=[[.23,.4],[.6,.66],[.53,.1],[1,.22],[.8,-.15],[.89,-.35],[.09,-.63]];
  const outline=[[0,1],...half,[0,-1],...half.slice().reverse().map(([x,y])=>[-x,y])];
  if(snow || holi || summer || ice || autumn) {
    const flag=new T.ConeGeometry(1,1,3);
    const maple=autumn && new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y))));
    function strand(x,z,dx,dz,y,spans) {
      const n=spans*8;
      let prev;
      for(let i=0;i<=n;i++) {
        const f=i/n, u=x+dx*f, w=z+dz*f, h=y+.23*(Math.cosh(i%8/4-1)-1.543);
        const p=new T.Vector3(u,h,w);
        if(prev) {
          const m=p.clone().lerp(prev,.5);
          put(rod,0x42311c,m.x,m.y,m.z,.009,p.distanceTo(prev),.009)
            .quaternion.setFromUnitVectors(new T.Vector3(0,1,0),p.clone().sub(prev).normalize());
          if(snow) for(let j=0;j<6;j++){
            const q=p.clone().lerp(prev,j/6);
            ball([0x18513a,0x267456,0x103d32][j%3],q.x,q.y,q.z,.055,.119,.064,(j%2?1:-1)*.9).rotation.y=dz?PI/2:0;
          }
        }
        prev=p;
        if(holi) {
          const r=i%2?.135:.094;
          put(flag,gulal[i%5],u,h-r,w,r,r*2,.028,PI,true).rotation.y=Math.atan2(-dz,dx);
          bud(gold,u,h+.012,w,.041,.041,.041,0,1);
        } else if(autumn) {
          for(let j=0;j<3;j++) put(maple,[red,0xfe7322,gold][(i+j)%3],u+dx*j/n/3,h-.055+j*.035,w+dz*j/n/3,.08,.103,1,i+j,true).rotation.y=dz?PI/2:0;
        } else if(ice) {
          const l=.12+random()*.35;
          put(cone,[0x598eff,0xb3ecff,0xf7fdff][i%3],u,h-l/2,w,.032,l,.032,PI,2);
        } else {
          const r=snow ? .036:.054;
          if(summer) put(rod,wood,u,h-.03,w,.023,.06,.023);
          halo(u,h-.108,w,cream);
          ball(snow?[cream,0xff3746,0x35ffa4,gold][i%4]:cream,u,h-.108,w,r,r*1.21,r,0,2);
        }
      }
    }
    strand(-4.34,7.57,8.68,0,3.63,4);
    if(holi) for(const s of sides) strand(1.04*s,7.58,3.26*s,.12,3.24,2);
    if(!ice){
      strand(-4.42,13.36,8.84,0,.99,4);
      for(const s of sides) strand(s*4.36,7.27,0,6.06,.99,2);
    }
  }

  if(snow) {
    for(let i=0;i<48;i++){
      const a=i*tau/48, x=.27*sin(a), y=3.16+.27*cos(a);
      ball(i%2?0x247348:0x125039,x,y,7.33,.062,.111,.067,-a+.82);
      if(i%4===0) ball(i%8?gold:red,x,y,7.4,.033,.033,.033,0,1);
    }
    for(const s of sides){
      ball(red,s*.075,2.923,7.43,.092,.063,.035,s*.31);
      box(red,s*.056,2.86,7.43,.06,.155,.021,s*.46);
      const x=s*3.15, k=s<0?1:.72;
      put(rod,wood,x,.21,8.4,.12,.42,.12);
      for(let j=0;j<4;j++){
        const r=(.69-j*.106)*k, y=(.74+j*.35)*k;
        put(cone,0x176047,x,y,8.4,r,.94*k,r);
        if(s>0) put(cone,0xe0f1ff,x,y+.097*k,8.4,r*.92,.82*k,r*.92);
        for(let i=0;i<14;i++){
          const a=tau*i/14;
          ball([gold,red,cream][(j+i)%3],x+r*.92*sin(a),y-.38*k,8.4+r*.92*cos(a),.039,.039,.039,0,2);
        }
      }
      star(x,2.36*k,8.4,.205,s<0?5:12);
    }
    ball(0xee2338,0,2.93,7.46,.051);
    for(let i=0;i<3;i++){
      const x=-3.58+i*.44,h=i===1 ? .27:.39;
      box([red,green,0x2260ad][i],x,h/2,8.97,.39,h,.36);
      box(gold,x,h/2,8.97,.07,h+.01,.37);
      box(gold,x,h/2,8.97,.4,h+.014,.061);
    }
    motes([0xffffff,0xceecff],-.1,.069,'glow',200);
    motes([gold],.06,.049,'✦',50);
  }

  if(lunar || eid || autumn) {
    const glass=new T.CylinderGeometry(.12,.12,.32,8);
    function lantern(x,y,z) {
      const color=Math.abs(x)>2?0x30dfd4:0xffc458;
      halo(x,y,z,lunar?0xff4022:eid?color:gold,1.78);
      if(eid) {
        put(glass,color,x,y,z,1,1,1,0,1);
        for(let i=0;i<8;i++) put(rod,gold,x+.12*sin(i*PI/4),y,z+.12*cos(i*PI/4),.012,.36,.012);
        for(const s of sides) put(cone,gold,x,y+s*.216,z,.174,.123,.174,s<0?PI:0);
        put(rod,wood,x,y-.29,z,.113,.06,.113);
      } else {
        ball(lunar?0xfc2724:0xffefc5,x,y,z,.232,.26,.232,0,1);
        for(let j=-4;j<=4;j++) ring(lunar?0xf07828:0xd0a565,x,y+j*.055,z,.232*Math.sqrt(1-(j*.21)**2));
        for(const s of sides) put(rod,gold,x,y+s*.254,z,.108,.057,.108);
        if(lunar) {
          ball(gold,x,y-.31,z,.036);
          put(cone,gold,x,y-.397,z,.045,.174,.045,0,1);
        }
      }
    }
    for(const s of sides) for(const d of [1.04,2.28,3.64]) {
      const x=s*d,y=d===2.28?3.26:3.45;
      pivot={x,y:4.29};
      put(rod,gold,x,(4.29+y)/2,7.91,.009,4.29-y,.009);
      lantern(x,y,7.91);
      pivot=null;
    }
    if(eid) {
      floorArt(root,texture(768,1536,prayerRug),0,.009,8.96,1.62,3.24).renderOrder=1;
      posts((x,y,z)=>lantern(x,y+.32,z));
      const moon=new T.Shape();
      moon.absarc(0,0,.32,.81,tau-.81);
      moon.absarc(.16,0,.239,-1.312,1.312,true);
      put(new T.ShapeGeometry(moon),cream,0,3.15,7.51,.83,.83,1,0,1).rotation.z=.36;
      for(const x of [-.56,.37,.68]) {
        star(x,3.21,7.53,.116,8);
        put(rod,gold,x,3.8,7.53,.004,.98,.004);
      }
    } else if(autumn) {
      halo(0,3.14,7.38,gold,1.92);
      const moon=texture(256,256,c=>{
        const g=c.createRadialGradient(100,90,20,128,128,125);
        g.addColorStop(0,'#fffbcd'); g.addColorStop(.76,'#ffe18e'); g.addColorStop(1,'#ffb238');
        oval(c,128,128,124,124,g);
        for(let i=0;i<46;i++) {
          const a=i*2.4,r=102*random();
          oval(c,128+r*sin(a),128+r*cos(a),2+i%13,2+i%11,'#d88e2420');
        }
      });
      panel(root,moon,0,3.14,7.34,.52,.52).material.depthWrite=false;
      put(hoop,gold,0,3.14,7.33,.275);
    } else {
      for(const s of [-1,0,1]){
        const chars=s<0?'福满人间':s?'春回大地':'福', h=256*chars.length;
        const map=texture(256,h,c=>{
          label(c,256,h,'#ba0a14','#ffda70','');
          c.font='bold 181px serif';
          if(!s){c.translate(128,128); c.rotate(PI/4); c.translate(-128,-128);}
          // Stroke pairs on a 10x10 grid also work without installed CJK fonts.
          const strokes={
            福:'1021 023206 2429 2436 4090 5282845452 4696994946 4797 6669',
            满:'0011 0314 0816 2191 4042 7072 2393 3539 359599 535748 735878 5778 7788',
            人:'50442609 536699',
            间:'0011 0209 30909979 3363673733 3565',
            春:'1181 2272 0494 504406 6496 2676792926 2777',
            回:'0090990900 3363663633',
            大:'0393 50442709 537799',
            地:'0333 2027 0837 35929686 41499997 6067'
          };
          [...chars].forEach((ch,i)=>{
            if(c.measureText && c.measureText(ch).width!==c.measureText('\u0378').width){
              c.fillText(ch,128,i*256+133); return;
            }
            c.save(); c.translate(128,i*256+128); c.scale(s?20:16,s?20:16);
            c.translate(-4.5,-4.5); c.lineWidth=.62; c.lineCap=c.lineJoin='round';
            for(const stroke of strokes[ch].split(' ')){
              c.beginPath();
              for(let j=0;j<stroke.length;j+=2)c.lineTo(+stroke[j],+stroke[j+1]);
              c.stroke();
            }
            c.restore();
          });
        });
        panel(root,map,1.28*s,s?1.72:3.14,s?7.221:7.32,s ? .32:.39,s?1.28:.39).rotation.z=s?0:PI/4;
      }
    }
    if(!autumn) motes([gold,cream],.077,.055,'✦');
  }

  if(holi) {
    floorArt(root,texture(1024,640,pigmentDrifts),0,.01,9.45,6.9,4.3).renderOrder=1;
    const cloth=texture(768,224,holiCloth);
    const brass=new T.MeshStandardMaterial({color:0xdca550,metalness:.38,roughness:.43,flatShading:true});
    const cups=new T.InstancedMesh(bowl,brass,6);
    root.add(cups);
    let cupIndex=0;
    for(const s of sides) {
      const x=s*2.45,z=7.99;
      for(const k of sides) for(const l of sides) {
        const u=x+k*.77,v=z+l*.34;
        put(rod,wood,u,.34,v,.064,.68,.064);
        for(const y of [.08,.19,.55]) {
          bud(0xac5626,u,y,v,.089,.072,.089);
          put(rod,gold,u,y+.056,v,.076,.026,.076);
        }
      }
      box(wood,x,.66,z,1.81,.105,.92);
      box(gold,x,.705,z,1.83,.028,.94);
      panel(root,cloth,x,.48,z+.476,1.56,.46);
      for(let j=0;j<=16;j++) put(cone,j%2?gold:cream,x+(j-8)*.092,.212,z+.478,.026,.08,.026);
      for(let i=0;i<3;i++) {
        const u=x+s*(i-1)*.49, color=gulal[i+(s>0?2:0)];
        cups.setMatrixAt(cupIndex++,new T.Matrix4().makeScale(.217,.18,.217).setPosition(u,.81,z-.064));
        ring(gold,u,.9,z-.064,.218);
        put(cone,color,u,1.01,z-.064,.209,.255,.209,0,1);
        bud(color,u,1.09,z-.064,.072,.044,.072,0,1);
      }
      const pot=x+s*.94;
      ball(0xc05124,pot,.295,z+.43,.318,.303,.318);
      put(rod,0xe67638,pot,.557,z+.43,.166,.16,.166);
      ring(cream,pot,.59,z+.43,.17); ring(gold,pot,.64,z+.43,.195);
      ring(0xffd283,pot,.323,z+.43,.317);
      put(rod,0x572421,pot,.64,z+.43,.15,.012,.15);
      // Pichkari across the lip of the stall, with a turned plunger and tapered nozzle.
      const barrel=(g,color,offset,r,len)=>{
        put(g,color,x+s*offset,.79,z+.311,r,len,r,s*PI/2);
      };
      barrel(rod,gold,0,.038,1.22);
      barrel(rod,s>0?0xff2279:0x16b7c3,-.1,.069,.74);
      for(const u of [-.47,-.37,.17,.27]) barrel(rod,gold,u,.078,.055);
      barrel(rod,0x12747c,.61,.102,.052);
      barrel(cone,gold,-.568,.071,.21);
    }
    motes(gulal,-.035,.085,'glow',155);
  }

  if(id==='diwali') {
    const pattern=texture(1024,1024,c=>{
      const colors=['#f58612','#e51779','#ffcb27','#008e69','#fff6ce'];
      c.translate(512,512);
      function oval(y,w,h,i) {
        c.fillStyle=colors[i]; c.beginPath(); c.ellipse(0,y,w,h,0,0,tau); c.fill();
      }
      for(let j=5;j>0;j--) {
        const n=j*8,r=j*90;
        oval(0,r-71,r-71,j%4);
        for(let i=0;i<n;i++){
          c.rotate(tau/n);
          oval(r-58,34,91,4); oval(r-58,29,84,j%4);
          oval(r-21,18,38,(j+1)%4); oval(r+26,6,6,4);
          oval(r+48,8,8,4);
        }
        c.rotate(PI/n);
      }
      oval(0,41,41,4); oval(0,32,32,2);
    });
    floorArt(root,pattern,0,.008,9.05,2.15,2.15);
    for(let i=-40;i<=40;i++){
      const x=i*.052, y=3.11+.145*cos(x*4.5)+.17*Math.exp(-5*x*x);
      ball(i%3?0xff8610:gold,x,y,7.41,.062);
      if(i%3===0) ball(green,x,y-.089,7.4,.043,.117,.025,.27);
    }
    function diya(x,y,z) {
      put(bowl,0xb04420,x,y+.041,z,.105,.082,.105);
      ring(gold,x,y+.081,z,.104);
      flame(x,y+.081,z+.052);
    }
    posts(diya);
    for(const s of sides){
      box(wood,3.12*s,.45,7.5,2.31,.09,.36);
      for(const u of [2.13,4.1]) {
        box(wood,s*u,.211,7.5,.11,.422,.23);
        box(gold,s*u,.08,7.5,.136,.037,.252);
        box(0x9d552a,s*u,.36,7.5,.226,.095,.253);
      }
      for(let i=0;i<7;i++) diya(s*(2.1+i*.34),.495,7.5);
    }
    motes([gold,cream],.112,.066,'✦');
  }


  // A forked trunk and tapering limbs carry two different seasonal canopies.
  const spring=id==='easter_sakura';
  if(spring || autumn) {
    const trunkX=-2.68, trunkZ=7.98;
    const bark=new T.CylinderGeometry(.84,1,1,8);
    const leaves=[0x833812,0xb14a15,0xdf5916,0xef8922,0xfeb339,0x9c4024];
    const pinks=[0xffdfeb,0xffa4bf,0xffbfd8,0xfff3ed];
    const palette=spring?pinks:leaves;
    const leafShape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    const leaf=new T.ShapeGeometry(leafShape);
    const coords=leaf.getAttribute('position');
    for(let i=0;i<coords.count;i++) coords.setZ(i,.24*coords.getX(i)**2);
    const petal=new T.CircleGeometry(1,6);
    function blossom(x,y,z,r,i) {
      for(let j=0;j<5;j++) {
        const a=j*tau/5+i;
        put(petal,pinks[i%4],x+r*sin(a),y+r*cos(a),z,r*.73,r,1,-a,1).rotation.x=.21;
      }
      bud(gold,x,y,z+.008,r*.47,r*.47,r*.24,0,1);
    }
    function spray(x,y,z,scale) {
      for(let i=0;i<(spring?16:26);i++) {
        const a=i*2.4, h=scale*Math.sqrt(random()), u=x+cos(a)*h, v=y+.75*sin(a)*h;
        const d=z+scale*(random()-.5);
        if(spring) blossom(u,v,d,.034+.034*random(),i);
        else {
          const r=.07+.068*random();
          put(leaf,leaves[i%6],u,v,d,r,r,r,a,1).rotation.x=random()*1.44-.72;
        }
      }
    }
    function limb(points,width,foliage=true) {
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      const nodes=curve.getPoints(points.length*2);
      for(let i=1;i<nodes.length;i++) {
        const a=nodes[i-1], b=nodes[i], f=i/(nodes.length-1), r=width*(1-.72*f);
        segment(bark,i%3?0x63372c:0x50271d,a,b,r);
        bud(0x5a3027,b.x,b.y,b.z,r);
        if(!foliage || f<.34) continue;
        const tip=b.clone().add(new T.Vector3(.18*sin(i*4),.12+.16*sin(i),.19*cos(i)));
        segment(bark,0x58302b,b,tip,r*.44);
        spray(tip.x,tip.y,tip.z,.25+.105*random());
      }
    }
    put(bowl,autumn?0x8c4623:0x6e5363,trunkX,.266,trunkZ,.512,.532,.512);
    for(let i=0;i<4;i++) ring(i%2?0xf1b064:0xc58964,trunkX,.08+i*.14,trunkZ,.313+.066*i);
    put(rod,0x321c23,trunkX,.536,trunkZ,.48,.032,.48);
    limb([[trunkX,.54,trunkZ],[-2.47,1.04,8.08],[-2.64,1.68,8],[-2.33,2.18,7.99],[-2.46,2.79,8]],.187,false);
    limb([[-2.59,1.52,8],[-3.06,2.06,8.12],[-3.59,2.18,8.1],[-3.94,2.42,8.23]],.106);
    limb([[-2.44,2,8],[-2.73,2.65,8.08],[-3.26,2.9,8.29],[-3.67,3.32,8.35]],.118);
    limb([[-2.44,2.58,8],[-2.18,3.06,8.09],[-2.41,3.48,8.26],[-2.07,3.69,8.39]],.089);
    limb([[-2.35,2.15,8],[-1.96,2.47,8.16],[-1.4,2.62,8.27],[-1.12,2.92,8.1]],.1);
    limb([[-2.46,2.78,8],[-1.91,3.35,8.13],[-1.25,3.69,8.2],[-.49,3.72,8.15]],.092);
    limb([[-2.5,1.81,8],[-2.38,2.28,8.47],[-2.7,2.57,8.76]],.072);
    // Loose piles follow the wind from the planter, with a trail across the walking path.
    function driftPoint(i) {
      const path=i%3===0;
      const z=path?7.55+random()*5.48:8.1+random()*2.67;
      const x=path?.44*sin(z*3)+(random()-.5)*1.88:
        (i%5===1?2.23:-2.32)+.45*sin(z*3)+(random()+random()-1)*1.46;
      return {x,z};
    }
    const litter=texture(1024,768,c=>{
      for(let i=0;i<(spring?490:720);i++) {
        const {x,z}=driftPoint(i), r=spring?2+random()*4:5+random()*8;
        c.save(); c.translate(512+x*120,(z-7.1)*122); c.rotate(random()*tau);
        c.fillStyle='#'+palette[i%palette.length].toString(16);
        c.globalAlpha=.49+random()*.47;
        if(spring) oval(c,0,0,r*.61,r,c.fillStyle);
        else {
          c.beginPath();
          for(const [u,v] of outline) c.lineTo(u*r,v*r);
          c.closePath(); c.fill();
          c.strokeStyle='#ffcf6780'; c.beginPath(); c.moveTo(0,r); c.lineTo(0,-r*.8); c.stroke();
        }
        c.restore();
      }
    });
    floorArt(root,litter,0,.011,10.25,8.54,6.3).renderOrder=1;
    if(autumn) {
      const falling=36;
      const items=Array.from({length:228},(_,i)=>({
        ...driftPoint(i),size:.055+.048*random(),phase:random(),speed:.11+.12*random(),kick:-10
      }));
      const scatter=new T.InstancedMesh(leaf,lit,items.length);
      scatter.name='Maple leaves';
      scatter.frustumCulled=false;
      scatter.instanceMatrix.setUsage(T.DynamicDrawUsage);
      items.forEach((item,i)=>scatter.setColorAt(i,new T.Color(leaves[i%6])));
      root.add(scatter);
      const obj=new T.Object3D();
      const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
      function flutter(t,player) {
        if(reduced?.matches) t=0;
        items.forEach((item,i)=>{
          const {x,z,size,phase,speed}=item, a=phase*tau;
          if(i<falling) {
            const u=(phase+t*speed)%1;
            obj.position.set(-2.36+sin(i*7)*1.12+u*1.95+.3*sin(a+t*2),
              .035+(3.11+.49*cos(i))*(1-u),8.22+.44*cos(i)+u*1.36);
            obj.rotation.set(t*2.1+a,t*1.4+i,a+u*6);
          } else {
            if(player?.moving && !reduced?.matches && t-item.kick>.96 &&
              (player.x-x)**2+(player.z-z)**2<.45**2) item.kick=t;
            const u=T.MathUtils.clamp((t-item.kick)/.72,0,1), lift=4*u*(1-u);
            obj.position.set(x+.24*sin(a)*lift,.017+lift*(.16+.24*phase),z+.24*cos(a)*lift);
            obj.rotation.set(-PI/2+lift*2.3,lift*1.8,a+tau*u);
          }
          obj.scale.setScalar(size); obj.updateMatrix(); scatter.setMatrixAt(i,obj.matrix);
        });
        scatter.instanceMatrix.needsUpdate=true;
      }
      flutter(0); frames.push(flutter);

      // Low tea service under the bough, with scalloped mooncakes on a lacquer tray.
      const x=-1.97,z=8.76;
      for(const a of sides) for(const b of sides) box(wood,x+a*.62,.24,z+b*.24,.09,.48,.09);
      box(0x5e281a,x,.49,z,1.46,.12,.71);
      box(gold,x,.48,z,1.48,.018,.73);
      const jade=0x269782;
      ball(jade,x-.31,.729,z,.206,.18,.206);
      put(hoop,jade,x-.497,.756,z,.122);
      put(rod,0xe7b665,x-.31,.89,z,.12,.036,.12);
      ball(gold,x-.31,.939,z,.041);
      put(bowl,jade,x-.095,.795,z,.039,.241,.088,-.7);
      for(const s of sides) {
        put(bowl,cream,x-.32+s*.18,.61,z+.243,.084,.125,.084);
        put(rod,0x9b4213,x-.32+s*.18,.675,z+.243,.076,.008,.076);
      }
      box(0xa1391a,x+.35,.583,z,.554,.064,.49);
      for(const s of sides) for(const k of sides) {
        const u=x+.35+s*.129,v=z+k*.113;
        put(rod,0xe58a28,u,.668,v,.098,.106,.098);
        for(let j=0;j<10;j++) put(rod,0xf7ae41,u+.089*sin(j*tau/10),.667,v+.089*cos(j*tau/10),.019,.099,.019);
        bud(0xb85615,u,.724,v,.048,.006,.048);
      }
      // Mooncake gift boxes and a spray of golden grasses balance the maple.
      for(let i=0;i<2;i++) {
        const u=2.31+i*.05, y=.108+i*.214;
        box(i?0x992633:0x217178,u,y,8.32,.73,.214,.63);
        box(gold,u,y+.06,8.32,.74,.023,.64);
        box(0xffc650,u,y,8.32,.09,.22,.647);
      }
      ball(0xb25d33,2.98,.32,8.08,.284,.33,.284);
      put(rod,0xac4928,2.98,.627,8.08,.136,.163,.136);
      ring(gold,2.98,.696,8.08,.138);
      for(let j=-4;j<=4;j++) {
        const a=j*.14, h=1.4-.12*Math.abs(j)+.1*cos(j*3);
        const tip=new T.Vector3(2.98+a,h,8.08+.18*sin(j));
        segment(rod,0xbf832f,new T.Vector3(2.98,.675,8.08),tip,.008);
        bud(j%2?0xf1b157:0xffda95,tip.x,tip.y,tip.z,.046,.191,.052,-a);
      }
    } else {
      const wind=add(root,new T.Group(),-2.02,2.54,8.21);
      const cord=add(wind,new T.Mesh(rod,matte),0,-.22,0);
      cord.scale.set(.006,.44,.006);
      add(wind,new T.Mesh(new T.SphereGeometry(.136,14,10,0,tau,0,2.25),
        new T.MeshStandardMaterial({color:0xb4f6ff,roughness:.22,transparent:true,opacity:.57,depthWrite:false})),0,-.51,0);
      const clapper=add(wind,new T.Mesh(small,new T.MeshBasicMaterial({color:gold})),0,-.605,0);
      clapper.scale.setScalar(.038);
      const strip=panel(wind,texture(80,320,c=>{
        c.fillStyle='#297d89'; c.fillRect(0,0,80,320);
        for(let i=0;i<8;i++) oval(c,40+24*sin(i),22+i*40,9,17,'#ffe5ef',i);
      }),0,-.817,0,.102,.39);
      strip.material.side=T.DoubleSide;
      frames.push(t=>{wind.rotation.z=.12*sin(t*1.8); strip.rotation.y=.6*sin(t*2.6);});

      const x=1.86,z=8.51;
      put(bowl,wood,x,.174,z,.424,.348,.424);
      for(let j=0;j<8;j++) ring(j%2?0xeabd78:0xbb7636,x,.03+j*.045,z,.245+j*.026);
      put(hoop,0xe6a551,x,.36,z,.383);
      const eggs=texture(256,128,c=>{
        c.fillStyle='white'; c.fillRect(0,0,256,128); c.fillStyle='#d05780';
        for(const h of [36,85]) c.fillRect(0,h,256,7);
        for(let i=0;i<12;i++) oval(c,10+i*21,64,6,6,'#cc4671');
      });
      const basket=new T.InstancedMesh(orb,new T.MeshStandardMaterial({map:eggs}),7);
      root.add(basket);
      for(let i=0;i<7;i++){
        const r=i ? .259 : 0;
        basket.setMatrixAt(i,new T.Matrix4().makeScale(.117,.167,.117).setPosition(x+r*sin(i),i ? .393 : .54,z+r*cos(i)));
        basket.setColorAt(i,new T.Color([0xffacce,0xaefff4,0xffec85][i%3]));
      }
      const bx=2.35,bz=8.26, white=0xffe9d5;
      ball(white,bx,.324,bz,.243,.315,.208);
      ball(white,bx,.704,bz,.252,.228,.232);
      for(const s of sides) {
        ball(white,bx+s*.131,1,bz,.078,.25,.071,-s*.17);
        ball(0xff9fb4,bx+s*.131,1,bz+.044,.049,.199,.04,-s*.17);
        ball(0x321d2b,bx+s*.082,.727,bz+.216,.024,.034,.018);
        ball(white,bx+s*.142,.095,bz+.12,.129,.09,.14);
        ball(0x76d7ca,bx+s*.061,.491,bz+.177,.088,.049,.041,s*.38);
      }
      ball(0xf8838e,bx,.662,bz+.238,.034,.022,.02);
      for(let i=0;i<3;i++) {
        const u=2.73+i*.414,v=7.94+.14*i,h=.79-.164*i;
        put(bowl,[0x4e9698,0xc17a52,0x8596bf][i],u,h/2,v,.295,h,.295);
        ring(cream,u,h,v,.294);
        for(let j=-2;j<=2;j++) {
          const a=u+j*.097,b=h+.55-.112*Math.abs(j),w=v+.095*sin(j);
          put(rod,green,a,(h+b)/2,w,.014,b-h,.014);
          bud(0x69b53d,a+.05,b-.18,w,.055,.133,.035,-.45);
          if((i+j)%2) for(let k=-1;k<=1;k++) bud(i===1?0xff845f:0xff5681,a+.045*k,b,w,.056,.112,.062,-k*.31);
          else {
            for(let k=0;k<6;k++) bud(cream,a+.067*sin(k*PI/3),b+.067*cos(k*PI/3),w,.045,.083,.024,-k*PI/3);
            put(cone,gold,a,b,w+.054,.065,.09,.065).rotation.x=-PI/2;
          }
        }
      }
      motes([0xffcbdf,0xff9dcb],-.058,.066,'petal');
    }
  }

  if(summer) {
    // Each frond fans out from a curved midrib, with paired tapered leaflets.
    const leaflet=new T.ConeGeometry(1,1,4);
    for(const s of sides) {
      const x=3.43*s,z=7.93;
      for(let j=0;j<17;j++) {
        const u=x+.22*s*sin(j*.21);
        put(bowl,j%2?0xb7682e:0xd37d3e,u,.094+j*.18,z,.174,.218,.174);
        put(rod,0x814027,u,.185+j*.18,z,.168,.031,.168);
      }
      for(let i=0;i<13;i++) {
        const a=tau*i/13, length=i%2?1.29:.94;
        let prev=new T.Vector3(x,3,z);
        for(let j=1;j<=9;j++) {
          const f=j/9, r=f*length;
          const p=new T.Vector3(x+r*cos(a),3+(i%2?1.3:1.93)*f-1.83*f*f,z+r*sin(a));
          segment(rod,0x82b436,prev,p,.012);
          for(const k of sides) {
            const w=.255*sin(PI*f*.87);
            const tip=p.clone().add(new T.Vector3(.18*cos(a)-k*w*sin(a),-.165*f,.18*sin(a)+k*w*cos(a)));
            segment(leaflet,[0x219b51,0x75bc37,0x329448][(i+j)%3],p,tip,.073);
          }
          prev=p;
        }
      }
      for(const k of sides) ball(wood,x+.113*k,2.935,z+.12,.123);
    }
    const straw=texture(512,768,c=>{
      c.fillStyle='#dcaf64'; c.fillRect(8,16,496,736);
      for(let j=0;j<512;j+=5) {
        c.fillStyle=j%2?'#ffe0a2':'#b3763e'; c.fillRect(j,0,3,768);
      }
      c.fillStyle='#a7693377';
      for(let j=18;j<752;j+=5) c.fillRect(0,j,512,2);
      for(const y of [26,68,688,730]) {
        c.fillStyle='#107f84'; c.fillRect(4,y,504,12);
        c.fillStyle='#fff3ce'; c.fillRect(4,y+13,504,5);
      }
    });
    const mat=floorArt(root,straw,2.17,.012,9.1,1.6,2.34);
    mat.rotation.z=.22;
    // Tilt the entire canopy, ribs and handle together about the weighted base.
    basis=new T.Matrix4().makeRotationZ(-.15).setPosition(2.49,0,8.24);
    put(rod,wood,0,1.17,0,.038,2.34,.038);
    const segmentAngle=tau/12;
    const canopy=new T.SphereGeometry(1,5,5,0,segmentAngle,0,1.38);
    for(let j=0;j<12;j++) {
      const a=j*segmentAngle;
      put(canopy,j%2?0xff6441:0xfff0be,0,1.854,0,1.1,.51,1.1,0,1).rotation.y=a;
      segment(rod,cream,new T.Vector3(0,2.28,0),new T.Vector3(1.075*sin(a),1.95,1.075*cos(a)),.011);
      bud(cream,1.075*sin(a),1.93,1.075*cos(a),.03,.064,.03);
    }
    ball(gold,0,2.379,0,.061);
    basis=null;
    put(rod,wood,2.49,.066,8.24,.21,.108,.21);
    for(const s of sides) {
      const u=1.912+s*.354;
      for(const k of sides) box(wood,u,.267,8.7,.047,.747,.05).rotation.x=.8*k;
      box(wood,u,.775,8.31,.044,1.03,.055).rotation.x=-.35;
    }
    for(let j=-3;j<=3;j++) {
      const u=1.912+j*.096, c=j%2?0x28afbb:0xffe9c3;
      box(c,u,.426,8.74,.097,.047,.614);
      box(c,u,.789,8.313,.097,.86,.047).rotation.x=-.35;
    }
    const jarGlass=new T.MeshStandardMaterial({color:0xa0edff,roughness:.19,transparent:true,opacity:.24,depthWrite:false});
    function jar(x,y,z,fairy=true) {
      const jar=add(root,new T.Mesh(rod,jarGlass),x,y+.126,z);
      jar.scale.set(.088,.252,.088);
      if(basis) jar.applyMatrix4(basis);
      ring(fairy?gold:cream,x,y+.25,z,.089);
      ring(cream,x,y+.012,z,.087);
      if(fairy) {
        put(rod,0xaa6422,x,y+.27,z,.09,.043,.09);
        for(let k=0;k<9;k++) bud(cream,x+.052*sin(k*4),y+.034+k*.022,z+.052*cos(k*4),.023,.023,.023,0,2);
        const p=new T.Vector3(x,y+.126,z);
        if(basis) p.applyMatrix4(basis);
        halo(p.x,p.y,p.z,0xffbb32,.74);
      } else {
        put(rod,0xffce36,x,y+.099,z,.078,.174,.078,0,1);
        put(rod,red,x+.026,y+.264,z,.009,.2,.009,-.24);
        for(let k of sides) box(0xcffbff,x+.033*k,y+.187,z,.05,.049,.054,.47*k);
      }
    }
    posts(jar);
    // Angle the counter toward the entrance and keep both corners outside the path.
    const x=-2.94;
    basis=new T.Matrix4().makeRotationY(.59).setPosition(-2.59,0,8.11)
      .multiply(new T.Matrix4().makeTranslation(-x,0,-8.9));
    for(let i=0;i<9;i++){
      const u=x+(i-4)*.184;
      box(i%2?0xba6531:0xd58141,u,.455,8.9,.18,.91,.53);
      box(i%2?0xff5836:0xffdda5,u,1.984,8.9,.184,.084,.86,0,1).rotation.x=.24;
      ball(i%2?0xff5836:0xffdda5,u,1.85,9.32,.092,.117,.039,0,1);
      bud(cream,u,1.731,9.321,.024,.035,.024,0,2);
    }
    box(wood,x,.932,8.9,1.76,.08,.67);
    for(const s of sides) box(wood,x+s*.734,1.43,8.78,.055,1.1,.055);
    panel(root,texture(512,173,c=>label(c,512,173,'#126973','#fff1a7','LEMONADE','✦  FRESH SQUEEZED  ✦')),x,.51,9.174,1.46,.49).applyMatrix4(basis);
    put(bowl,0xffdf31,x+.18,1.157,9,.154,.37,.154,0,1);
    put(hoop,cream,x+.33,1.17,9,.096);
    ring(cream,x+.18,1.342,9,.155);
    put(rod,0xf46844,x+.13,1.39,9,.012,.235,.012,.32);
    ball(cream,x+.24,1.35,9.144,.066,.066,.014);
    ball(0xffb119,x+.24,1.35,9.16,.054,.054,.01);
    for(let j=0;j<2;j++) {
      const u=x-.27,v=8.78+.36*j;
      put(bowl,0x278c8f,u,1.04,v,.18,.136,.18);
      ring(cream,u,1.111,v,.18);
      for(let i=0;i<6;i++) {
        const r=i ? .111 : 0;
        bud([0xffda21,0xff9123,0xc3e539][(i+j)%3],u+r*cos(i*1.26),i?1.133:1.226,v+r*sin(i*1.26),.079);
      }
    }
    jar(x-.612,.98,9.06);
    jar(x+.511,.98,9.07,false); jar(x+.564,.98,8.827,false);
    basis=null;
    ball(0x19d8cc,2.841,.924,8.74,.284,.965,.079,-.249);
    ball(cream,2.841,.924,8.808,.054,.913,.024,-.249);
    motes([cream,gold],0,.086);
  }
  if(ice) {
    const x=-2.85,z=8.2;
    box(0x545566,x,.39,z,.69,.78,.58);
    box(0x9a9aaa,x,.82,z,.91,.09,.75);
    put(cone,gold,x,.959,z,.24,.19,.24);
    put(rod,gold,x,1.357,z,.038,.79,.038);
    for(let j=-4;j<=4;j++) {
      const u=x+j*.171,y=j?1.585:1.758;
      if(j>0) put(new T.TorusGeometry(j*.171,.022,8,32,PI),gold,x,1.585,z,1,1,1,PI);
      put(bowl,gold,u,y,z,.066,.076,.066);
      put(rod,0xe3efff,u,y+.142,z,.031,.228,.031);
      flame(u,y+.259,z);
    }
    motes([0xb4e9ff,0xffffff,0x94baff],-.041,.113,'❄');
  }

  if(halos.size) {
    const map=texture(64,64,c=>{
      const glow=c.createRadialGradient(32,32,0,32,32,32);
      glow.addColorStop(0,'#fffb'); glow.addColorStop(.38,'#fff3'); glow.addColorStop(1,'#fff0');
      c.fillStyle=glow; c.fillRect(0,0,64,64);
    });
    for(const [size,{positions,colors}] of halos) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      root.add(new T.Points(g,new T.PointsMaterial({map,size,vertexColors:true,transparent:true,
        blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})));
    }
  }

  for(const {g,light,items} of batches.values()) {
    const mesh=new T.InstancedMesh(g,light?lit:matte,items.length);
    root.add(mesh);
    const moving=[], pulses=[], flames=[];
    items.forEach(({o,color,pivot,basis,pulse,flicker},i)=>{
      o.updateMatrix();
      if(basis) o.matrix.premultiply(basis);
      mesh.setMatrixAt(i,o.matrix); mesh.setColorAt(i,color);
      if(pivot) moving.push({i,o,pivot});
      if(pulse) pulses.push({i,color});
      if(flicker) flames.push({i,o});
    });
    if(flames.length) frames.push(t=>{
      for(const {i,o} of flames) {
        const {x,z}=o.position;
        o.scale.y=.12+.024*sin(15*t+x*17+z);
        o.rotation.z=.17*sin(11*t+x*9);
        o.updateMatrix();
        mesh.setMatrixAt(i,o.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    });
    if(moving.length) {
      const m=new T.Matrix4(), offset=new T.Matrix4();
      frames.push(t=>{
        for(const {i,o,pivot:{x,y}} of moving){
          m.makeRotationZ(.048*sin(1.73*t+x)).multiply(offset.makeTranslation(-x,-y,0));
          mesh.setMatrixAt(i,m.premultiply(offset.makeTranslation(x,y,0)).multiply(o.matrix));
        }
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
    if(pulses.length) {
      const c=new T.Color();
      frames.push(t=>{
        for(const {i,color} of pulses) mesh.setColorAt(i,c.copy(color).multiplyScalar(.76+.24*sin(t*3+i*4)));
        mesh.instanceColor.needsUpdate=true;
      });
    }
  }
  return {root,theme,frames};
}
