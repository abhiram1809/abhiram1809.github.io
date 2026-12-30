import * as T from '../vendor/three.module.min.js';

export const PORCH_THEMES = [
  ['christmas_newyear','Christmas & New Year','Global Winter','Dec 10 – Jan 10','Snow falls on ribboned gifts as the firs sparkle for the new year.'],
  ['lunar_newyear','Lunar New Year','East & Southeast Asia','Jan 20 – Feb 18','Silk lanterns and golden wishes welcome a year of good fortune.'],
  ['holi','Holi · Festival of Colors','India & South Asia','Feb 25 – Mar 22','Bowls of bright gulal await the first playful burst of color.'],
  ['easter_sakura','Easter & Sakura Spring','Global Spring & Japan','Mar 23 – Apr 25','Cherry petals drift onto painted eggs and the first daffodils.'],
  ['eid_starlight','Eid & Crescent Lanterns','Middle East & Islamic World','Apr 26 – May 31','Jewel-toned lanterns glow under a crescent and eight-pointed stars.'],
  ['midsummer','Midsummer & Solstice','Nordic & Global Summer','Jun 1 – Aug 31','Fireflies light up the beachside lemonade stand on a long summer evening.'],
  ['mid_autumn','Mid-Autumn Harvest Moon','East Asia & Autumn','Sep 1 – Oct 15','Paper lanterns and scarlet maples frame the golden harvest moon.'],
  ['diwali','Diwali · Festival of Lights','India & South Asia','Oct 16 – Nov 18','Clay lamps, marigolds and a lotus rangoli welcome family and friends.'],
  ['winter_lights','Winter Solstice & Hanukkah Lights','Northern Winter & Global','Nov 19 – Dec 9','Nine flames shine against a curtain of silver and sapphire ice.']
].map(([id,name,region,window,description])=>({id,name,region,window,description}));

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

export function createPorchSeasons(date=new Date()) {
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
    label(face.image.getContext('2d'),1024,320,'#183738','#ffda86',theme.name,theme.window);
    face.needsUpdate=true;
  }
  setTheme(auto);
  return {group,plaqueObject,plaqueFocusPoint:new T.Vector3(2.65,1.65,7.35),
    getTheme:()=>active.theme,getThemes:()=>PORCH_THEMES,getAutoThemeId:()=>auto,setTheme,
    update(dt=0,elapsed=time+dt){ time=elapsed; for(const animate of active.frames) animate(time); }};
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
      else if(type==='maple') {
        c.beginPath();
        for(const [x,y] of outline) c.lineTo(32+x*30,32-y*30);
        c.fill();
      }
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
          if(i%2) put(flag,gulal[i%5],u,h-.145,w,.19,.29,.025,PI,true).rotation.y=dz?PI/2:0;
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
    if(!ice){
      strand(-4.42,13.36,8.84,0,.99,4);
      for(const s of sides) strand(s*4.36,7.27,0,6.06,.99,2);
    }
  }

  if(snow) {
    for(let i=0;i<48;i++){
      const a=i*tau/48, x=.27*sin(a), y=3.16+.27*cos(a);
      ball(i%2?0x247348:0x125039,x,y,7.26,.062,.111,.067,-a+.82);
      if(i%4===0) ball(i%8?gold:red,x,y,7.332,.033,.033,.033,0,1);
    }
    for(const s of sides){
      ball(red,s*.075,2.923,7.36,.092,.063,.035,s*.31);
      box(red,s*.056,2.86,7.36,.06,.155,.021,s*.46);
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
    ball(0xee2338,0,2.93,7.391,.051);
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
      posts((x,y,z)=>lantern(x,y+.32,z));
      const moon=new T.Shape();
      moon.absarc(0,0,.32,.81,tau-.81);
      moon.absarc(.16,0,.239,-1.312,1.312,true);
      put(new T.ShapeGeometry(moon),cream,0,3.25,7.51,1,1,1,0,1).rotation.z=.36;
      for(const x of [-.56,.37,.68]) {
        star(x,3.21,7.53,.116,8);
        put(rod,gold,x,3.8,7.53,.004,.98,.004);
      }
    } else if(autumn) {
      halo(0,3.16,7.32,gold,1.92);
      ball(0xffdf86,0,3.16,7.28,.285,.285,.04,0,1);
      put(hoop,gold,0,3.16,7.27,.312);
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
        panel(root,map,1.28*s,s?1.72:3.15,7.221,s ? .32:.43,s?1.28:.43).rotation.z=s?0:PI/4;
      }
    }
    motes(autumn?[red,gold,0xf78022]:[gold,cream],autumn?-.061:.077,autumn ? .101:.055,autumn?'maple':'✦');
  }

  if(holi || id==='diwali') {
    const pattern=texture(1024,1024,c=>{
      const colors=['#f58612','#e51779','#ffcb27','#008e69','#fff6ce'];
      c.translate(512,512);
      function oval(y,w,h,i) {
        c.fillStyle=colors[i]; c.beginPath(); c.ellipse(0,y,w,h,0,0,tau); c.fill();
      }
      if(holi) {
        for(let i=0;i<440;i++) {
          c.rotate(2.4); const r=random()**3*43+3;
          oval(random()*443,r,r,i%5);
        }
      } else {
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
      }
    });
    if(holi) {
      for(const s of sides) {
        panel(root,pattern,2.5*s,.008,8.99,1.65,1.25).rotation.x=-PI/2;
        box(wood,s*2.9,.305,8.1,1.51,.61,.59);
        box(gold,s*2.9,.62,8.1,1.58,.061,.64);
        for(let i=0;i<3;i++){
          const x=s*(2.41+i*.49);
          put(bowl,0x1a5866,x,.738,8.1,.216,.175,.216);
          ring(gold,x,.829,8.1,.219);
          put(cone,gulal[i+(s>0?2:0)],x,.927,8.1,.205,.215,.205,0,1);
        }
      }
      motes(gulal,-.035,.085,'glow',155);
    } else {
      panel(root,pattern,0,.008,9.05,2.15,2.15).rotation.x=-PI/2;
      for(let i=-40;i<=40;i++){
        const x=i*.052, y=3.11+.145*cos(x*4.5);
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
        for(let i=0;i<7;i++) diya(s*(2.1+i*.34),.495,7.5);
      }
      motes([gold,cream],.112,.066,'✦');
    }
  }

  if(summer || id==='easter_sakura') {
    function flower(x,y,z,r,n,color,core) {
      for(let i=0;i<n;i++) {
        const a=i*tau/n;
        ball(color,x+r*sin(a),y+r*cos(a),z,r*.48,r*.88,r*.26,-a);
      }
      ball(core,x,y,z+r*.24,r*.76,r*.76,r*.38);
    }
    for(const s of sides) {
      if(summer) {
        const x=s*3.96;
        for(let j=0;j<14;j++) put(bowl,0xab6437,x,.095+j*.18,8.05,.126,.19,.126);
        for(let i=0;i<9;i++) {
          const a=tau*i/9;
          for(let j=0;j<6;j++){
            const r=j*.179;
            const frond=ball(i%2?0x1fa657:0x56bf39,x+r*cos(a),2.52+r-r*r,8.05+r*sin(a),.225,.054,.115,1-2*r);
            frond.rotation.order='YXZ'; frond.rotation.y=-a;
          }
        }
        for(const k of sides) ball(wood,x+.121*k,2.49,8.18,.115);
      } else {
        for(const x of [s*4.38,s*2.19]) for(let j=0;j<24;j++) {
          const u=x-s*.076*j, y=2.43+.248*Math.sqrt(j), z=7.49+.09*sin(j);
          ball(0x45252b,u,y,7.43,.062,j<3 ? .26:.176,.05,(j<3 ? .35:.88)*s);
          for(let k=0;k<2;k++) flower(u+random()*.18,y+random()*.27-.13,z+.13,.047,5,k?0xffcee5:0xf897b2,gold);
        }
        for(const z of [10.25,13.5]) {
          put(rod,0x45252b,4.42*s,1.36,z,.033,.55,.033,.32*s);
          for(let j=0;j<7;j++) flower(s*(4.36+.093*sin(j)),1.59+.094*cos(j),z+.059*sin(j*5),.043,5,0xffb0cc,gold);
        }
        if(s<0) continue;
      }
      const x=summer?(s<0?-3.42:3.08):2.74,z=summer?(s<0?9.16:8.32):8.1;
      put(bowl,wood,x,.235,z,.414,.47,.414);
      for(let j=0;j<6;j++) ring(0xe8a555,x,.045+j*.08,z,.25+j*.032);
      for(let j=-2;j<=2;j++) {
        const u=x+j*.124,h=1.25-Math.abs(j)*.11-(j%2)**2*.17;
        put(rod,green,u,(h+.38)/2,z,.016,h-.38,.016);
        ball(green,u+.053,h-.26,z,.049,.147,.032,-.7);
        flower(u,h,z+.03*j,summer ? .096:.066,summer?14:6,0xffd123,summer?0x683619:0xff8822);
      }
    }
    if(summer) {
      // Angle the counter toward the entrance and keep both corners outside the path.
      const x=-2.94;
      basis=new T.Matrix4().makeRotationY(.72).setPosition(-2.92,0,7.99)
        .multiply(new T.Matrix4().makeTranslation(-x,0,-8.9));
      for(let i=0;i<9;i++){
        const u=x+(i-4)*.184;
        box(i%2?0xba6531:0xd58141,u,.455,8.9,.18,.91,.53);
        box(i%2?0xff5136:cream,u,1.984,8.9,.184,.084,.86).rotation.x=.24;
        ball(i%2?0xff5136:cream,u,1.85,9.32,.092,.117,.039);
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
      for(let j=0;j<4;j++) ball(0xffed21,x-.37+.12*(j%2),1.041,8.94+.134*(j>>1),.083,.064,.063);
      basis=null;
      ball(0x19d8cc,3.68,1,8.86,.296,1.06,.079,-.32);
      ball(cream,3.68,1,8.923,.047,1.04,.024,-.32);
      motes([cream,gold],0,.086);
    } else {
      const x=-2.4;
      put(bowl,wood,x,.212,8.1,.452,.424,.452);
      for(let j=0;j<10;j++) ring(j%2?0xc3793c:0xf1b867,x,.031+j*.044,8.1,.264+j*.021);
      put(hoop,0xd28742,x,.445,8.1,.413);
      const eggs=texture(256,128,c=>{
        c.fillStyle='white'; c.fillRect(0,0,256,128);
        c.fillStyle='#c04475';
        for(const h of [36,85]) c.fillRect(0,h,256,7);
        for(let i=0;i<12;i++){c.beginPath(); c.arc(10+i*21,64,6,0,tau); c.fill();}
      });
      for(let i=0;i<7;i++){
        const m=new T.MeshStandardMaterial({map:eggs,color:[0xffacce,0xaefff4,0xffec85][i%3]});
        add(root,new T.Mesh(orb,m),x+.279*sin(i),.45+.035*sin(i*6),8.1+.257*cos(i)).scale.set(.117,.17,.117);
      }
      motes([0xffcbdf,0xff9dcb],-.058,.066,'petal');
    }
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
