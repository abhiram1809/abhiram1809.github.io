import * as T from '../vendor/three.module.min.js';
import { EXPERIENCE_CARDS, BLOG_ARTICLES, ABOUT_DATA } from '../data/portfolio-data.js';
import { createCanvasSign, createIdBadgeTexture } from './character-builder.js';
import { createFireplaceFire } from './fire-shader.js';

function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function runner(ctx, w, h) {
  ctx.fillStyle = '#6f1822';
  ctx.fillRect(0, 0, w, h);
  for (const [margin, width, color] of [[6,8,'#c68649'],[27,30,'#301c23'],[46,5,'#edb964'],[56,2,'#db9952']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(margin, margin, w-2*margin, h-2*margin);
  }
  function diamond(x, y, size, color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.PI/4);
    ctx.fillStyle = color;
    ctx.fillRect(-size,-size,2*size,2*size);
    ctx.restore();
  }
  for (let y = 32; y < h; y += 32) {
    for (const x of [28,w-28]) diamond(x,y,6,'#efbf72');
  }
  for (let y = 224; y < h; y += 320) {
    for (const [r,c] of [[110,'#cb8043'],[104,'#421e2a'],[91,'#a7492b'],[79,'#701927'],[46,'#e5aa5d'],[37,'#31232a'],[15,'#c57739']]) diamond(w/2,y,r,c);
    for (const x of [100,412]) for (const d of [-105,105]) diamond(x,y+d,19,'#c58343');
  }
  ctx.fillStyle = '#14090742';
  for (let i = 0; i < h; i += 3) ctx.fillRect(0,i,w,1);
}

export function buildMainHall() {
  const group = new T.Group(), colliders = [], doors = [], interactables = [], badges = [];
  const pi = Math.PI, sides = [-1,1], brass = 0xd49a4d, trim = 0x35201b;
  const cube = new T.BoxGeometry(), flat = new T.PlaneGeometry(), materials = new Map();
  function put(parent, obj, x, y, z) {
    parent.add(obj);
    obj.position.set(x,y,z);
    return obj;
  }
  const node = (p,x,y,z) => put(p,new T.Group(),x,y,z);
  function mesh(p, geometry, color, x,y,z) {
    if (!color.isMaterial && !materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color}));
    return put(p,new T.Mesh(geometry,color.isMaterial ? color : materials.get(color)),x,y,z);
  }
  function box(p,c,x,y,z,w,h,d) {
    const m = mesh(p,cube,c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function panel(p,map,x,y,z,w,h) {
    const m = mesh(p,flat,new T.MeshBasicMaterial({map, transparent:true, toneMapped:false}),x,y,z);
    m.scale.set(w,h,1);
    return m;
  }
  function plaque(p,text,x,y,z,w,h,lit=false) {
    box(p,trim,x,y,z,w+.06,h+.06,.055);
    panel(p,createCanvasSign(text,{width:1024,height:Math.round(1024*h/w),fontFamily:'Georgia, serif',
      bg:lit?'#321d14':'#cf9b53',border:lit?'#f7c572':'#60401f',titleColor:lit?'#ffe2a4':'#291808'}),
      x,y,z+.03,w,h);
  }
  const light = (p,x,y,z,power,reach,color=0xffb769) => put(p,new T.PointLight(color,power,reach),x,y,z);
  const glow = new T.MeshBasicMaterial({color:0xffde94,toneMapped:false});
  function block(x,z,w,d) {
    const rect = { minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2 };
    colliders.push(rect);
    return rect;
  }
  function target(object,id,type,title,prompt,x,y,z,radius=3) {
    const item = { object,id,type,title,prompt,focusPoint:new T.Vector3(x,y,z),radius };
    interactables.push(item);
    return item;
  }
  const grain = paint(256,512,(c,w,h)=>{
    c.fillStyle='#fff'; c.fillRect(0,0,w,h);
    for (let i=0;i<1200;i++) {
      c.fillStyle='rgba(60,25,4,'+Math.random()*.13+')';
      c.fillRect(Math.random()*w,Math.random()*h-90,Math.random()*3,Math.random()*230);
    }
  });
  const wood = color => new T.MeshStandardMaterial({map:grain,color,roughness:.68});
  const oak=wood(0x884421), walnut=wood(0x552b1c), honey=wood(0xb96e36);
  const stars=paint(1024,512,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#060b21'); sky.addColorStop(.6,'#314e82'); sky.addColorStop(1,'#bc7975');
    c.fillStyle=sky; c.fillRect(0,0,w,h);
    c.fillStyle='#fff7db';
    for(let i=0;i<600;i++) {
      c.globalAlpha=Math.random();
      c.fillRect(Math.random()*w,Math.random()*h,2,2);
    }
  });
  const porch = node(group,0,0,0), interior = node(group,0,0,0);
  mesh(porch,new T.SphereGeometry(48,48,24),new T.MeshBasicMaterial({map:stars,side:T.BackSide,fog:false}),0,0,0);
  const shade=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,8,64,64,64);
    g.addColorStop(0,'#100603c0'); g.addColorStop(1,'#10060300');
    c.fillStyle=g; c.fillRect(0,0,128,128);
  });
  function shadow(p,x,z,w,d) {
    const m=panel(p,shade,x,.012,z,w,d);
    m.rotation.x=-pi/2;
    m.material.depthWrite=false;
  }

  // Porch, low parapets and lanterns.
  box(porch,0x141823,0,-.12,10.25,9,.2,6.5);
  for(let i=0;i<9;i++) for(let j=0;j<6;j++)
    box(porch,[0x424353,0x343947,0x373d49][(i+j*j)%3],i-4,-.051,7+(j+.5)*6.5/6,.989,.1,1.073);
  block(0,13.5,9,.2);
  box(porch,0x313448,0,.38,13.5,9,.76,.2);
  for(const s of sides) {
    block(s*4.5,10.25,.25,6.5);
    box(porch,0x333747,s*4.5,.4,10.25,.25,.8,6.5);
    for(const z of [7.35,10.4,13.3]) {
      box(porch,trim,s*4.33,2.2,z,.32,4.4,.32);
      for(const y of [.32,4.1]) box(porch,0x535057,s*4.33,y,z,.47,.6,.47);
    }
    box(porch,trim,s*4.33,4.27,10.25,.32,.26,6.5);
    for(let i=0;i<10;i++) box(porch,i%2?0x303746:0x343c49,s*(1.03+i*.35),2.2,7.14,.34,4.4,.12);
    const lamp=node(porch,s*1.65,1.86,7.45);
    box(lamp,trim,0,0,-.16,.18,.55,.17);
    box(lamp,glow,0,0,0,.21,.42,.21);
    for(const a of sides) {
      box(lamp,brass,0,a*.23,0,.28,.05,.28);
      for(const b of sides) box(lamp,trim,a*.11,0,b*.11,.02,.44,.02);
    }
    mesh(lamp,new T.ConeGeometry(.235,.19,4),trim,0,.34,0).rotation.y=pi/4;
    light(lamp,0,0,.21,4.6,4);
  }
  box(porch,0x303746,0,3.6,7.12,2.1,1.6,.08);
  box(porch,trim,0,4.35,8,9,.1,2);
  box(porch,walnut,0,3.53,7.25,8.6,.18,.2);


  // Hall walls are locally oriented with +Z facing the room.
  function wall(x,z,w,angle=0) {
    const p=node(interior,x,0,z);
    p.rotation.y=angle;
    block(x,z,angle===0||angle===pi?w:.2,angle===0||angle===pi?.2:w);
    box(p,0xd4b999,0,2.3,0,w,4.6,.2);
    box(p,walnut,0,.6,.12,w,1.2,.06);
    for(let i=0,n=Math.ceil(w/.83);i<n;i++) box(p,oak,w*((i+.5)/n-.5),.6,.16,w/n-.07,1,.04);
    for(const y of [.09,1.18,4.42]) box(p,trim,0,y,.17,w,.13,.13);
    box(p,brass,0,1.24,.19,w,.022,.1);
  }
  wall(0,-6.5,6.6);
  for(const s of sides) {
    wall(s*6.2,-6.5,2.6);
    wall(s*4.15,7,6.7,pi);
    wall(s*7.5,.25,13.5,-s*pi/2);
  }
  box(interior,trim,0,-.11,.25,15,.19,13.5);
  for(let i=0;i<50;i++) box(interior,[oak,honey,oak,walnut,oak][i%5],-7.35+.3*i,-.05,.25,.296,.1,13.5);
  panel(interior,paint(512,2048,runner),0,.009,1,2.5,10.4).rotation.x=-pi/2;
  box(interior,0x967355,0,4.65,.25,15,.1,13.5);
  for(let z=-6;z<=6;z+=3) box(interior,trim,0,4.44,z,15,.29,.24);
  box(interior,brass,0,3.96,0,.045,1,.045);
  mesh(interior,new T.TorusGeometry(.8,.04,8,48),brass,0,3.46,0).rotation.x=pi/2;
  for(let i=0;i<8;i++) {
    const x=.8*Math.cos(i*pi/4),z=.8*Math.sin(i*pi/4);
    box(interior,glow,x,3.59,z,.09,.25,.09);
    box(interior,brass,x/2,3.46,z/2,.8,.036,.036).rotation.y=-i*pi/4;
  }
  light(interior,0,3.24,0,24,10,0xffd59d);


  function door(id,title,x,z,label) {
    const front=id==='front_door';
    const parent=front?porch:interior;
    box(parent,front?0x343c49:0xd4b999,x,3.575,z,1.6,2.05,.2);
    for(const s of sides) {
      box(parent,trim,x+s*.89,1.34,z,.18,2.68,.47);
      box(parent,honey,x+s*.86,1.31,z+.24,.055,2.62,.04);
      box(parent,walnut,x+s*.91,.18,z,.23,.36,.53);
    }
    box(parent,walnut,x,2.67,z,2.08,.24,.5);
    box(parent,honey,x,2.8,z,2.17,.06,.56);
    if(!front) plaque(parent,label,x,3.08,z+.17,2.84,.39,true);
    const hinge=node(parent,x-.8,0,z);
    box(hinge,oak,.8,1.29,0,1.59,2.5,.1);
    for(const s of sides) {
      const face=node(hinge,.8,0,s*.05);
      if(s<0) face.rotation.y=pi;
      for(const a of sides) for(const [y,h] of [[.63,.94],[2.08,.68]]) {
        box(face,walnut,a*.355,y,.014,.62,h,.028);
        box(face,honey,a*.355,y,.033,.56,h-.06,.02);
        box(face,oak,a*.355,y,.049,.49,h-.13,.025);
      }
      box(face,brass,s*.675,1.18,.04,.115,.29,.045);
      mesh(face,new T.SphereGeometry(.073,18,12),brass,s*.675,1.2,.137);
      if(front) plaque(face,label,0,1.503,.04,1.24,.177);
    }
    box(hinge,glow,.8,.02,0,1.58,.04,.085);
    if(front) light(parent,0,.09,7.22,1.1,1.8,0xff932d);
    const item=target(hinge,id,'door',title,'Open '+title,x,1.32,z,front?4.25:3);
    const collider=block(x,z,1.6,.2);
    item.open=false;
    item.collider=collider;
    item.setOpen=open=>{
      item.open=open;
      collider.disabled=open;
      item.prompt=(open?'Close ':'Open ')+title;
    };
    doors.push(item);
  }
  door('front_door','Front Door',0,7,'ABHIRAM SHARMA · STUDIO');
  door('fun_door','Fun Room Door',-4.1,-6.5,'FUN ROOM · Fun Projects');
  door('main_door','Main Room Door',4.1,-6.5,'MAIN ROOM · Projects Related');

  const hearth=node(interior,0,0,-6.05);
  block(0,-5.88,3.22,1.27);
  box(hearth,0x524642,0,.1,.12,3.22,.2,1.25);
  box(hearth,0x180f0e,0,.83,-.27,2.6,1.26,.14);
  const stone=[0x84756b,0x655c59,0x93867a,0x736660];
  for(let i=0;i<5;i++) for(const s of sides)
    box(hearth,stone[(i+s+4)%4],s*1.16,.33+i*.27,0,.52,.26,.77);
  box(hearth,stone[1],0,1.58,0,2.88,.24,.79);
  box(hearth,walnut,0,1.79,0,3.24,.2,1);
  box(hearth,honey,0,1.9,0,3.35,.06,1.08);
  for(let i=0;i<11;i++) {
    const w=(2.76-i*.137)/4;
    for(let j=0;j<4;j++) box(hearth,stone[(i*3+j)%4],(j-1.5)*w,2.05+i*.243,-.08,w-.012,.238,.63);
  }
  const fire=createFireplaceFire();
  put(hearth,fire.group,0,.22,0);
  const fireplacePosition=new T.Vector3(0,.22,-6.05);
  target(hearth,'fireplace','fireplace','Fireside · Contact & Availability','Contact & Availability',0,1,-5.66);

  // Round the edges of a subdivided box to soften the upholstery.
  function cushion(p,x,y,z,w,h,d,color) {
    const geo=new T.BoxGeometry(w,h,d,10,8,8), pos=geo.attributes.position;
    const r=.105, max=new T.Vector3(w/2-r,h/2-r,d/2-r), min=max.clone().negate();
    const v=new T.Vector3(), core=new T.Vector3();
    for(let i=0;i<pos.count;i++) {
      v.fromBufferAttribute(pos,i);
      core.copy(v).clamp(min,max);
      v.sub(core).setLength(r).add(core);
      pos.setXYZ(i,v.x,v.y,v.z);
    }
    geo.computeVertexNormals();
    return mesh(p,geo,color,x,y,z);
  }
  for(const s of sides) {
    const p=node(interior,s*3.3,0,-.8);
    p.rotation.y=-s*(pi/2+.14);
    block(s*3.3,-.8,1.6,3.24);
    shadow(p,0,0,4.7,2.24);
    box(p,0x47261c,0,.3,0,3.12,.3,1.13);
    for(const a of sides) {
      for(const b of sides) mesh(p,new T.CylinderGeometry(.09,.055,.22,8),trim,a*1.33,.11,b*.43);
      cushion(p,a*1.44,.66,0,.3,.58,1.18,0x63331f);
    }
    for(let i=-1;i<=1;i++) {
      cushion(p,i*.86,.565,.14,.854,.29,.89,0x80432b);
      cushion(p,i*.86,.924,-.407,.854,.98,.36,0x703a25).rotation.x=-.13;
    }
    const table=node(interior,s*3.52,0,1.53);
    block(s*3.52,1.53,.86,.86);
    shadow(table,0,0,1.45,1.45);
    for(const [y,r,h] of [[.07,.31,.12],[.4,.09,.68],[.75,.43,.1]])
      mesh(table,new T.CylinderGeometry(r,r,h,24),walnut,0,y,0);
    box(table,brass,0,1,0,.05,.42,.05);
    mesh(table,new T.CylinderGeometry(.14,.24,.29,24),glow,0,1.29,0);
    light(table,0,1.48,0,2.2,3.6);
  }

  const shelf=node(interior,-7.32,0,.2);
  shelf.rotation.y=pi/2;
  block(-7.16,.2,.58,4.2);
  for(const y of [1.9,3.2]) box(shelf,walnut,0,y,.16,4.2,.1,.5);
  for(const s of sides) box(shelf,walnut,s*2.05,2.55,.16,.1,1.3,.5);
  BLOG_ARTICLES.forEach(({spineColor},i)=>{
    const x=(i-4.5)*.377,h=.79+.093*(i*7%4);
    box(shelf,spineColor,x,1.95+h/2,.17,.36,h,.39);
    for(const y of [2.05,2.11,1.85+h]) box(shelf,brass,x,y,.371,.356,.022,.015);
    panel(shelf,createCanvasSign(String(i+1).padStart(2,'0'),{bg:spineColor,border:null}),
      x,2.36,.37,.31,.155);
  });
  plaque(shelf,'BLOGS · ARTICLES',0,3.18,.45,1.94,.25);
  target(shelf,'blogs_shelf','blogs','Blogs & Published Articles','Browse Articles & Blogs',-6.94,2.52,.2,3.3);
  const rail=node(interior,-7.36,1.62,.2);
  rail.rotation.y=pi/2;
  box(rail,0xafb8bd,0,0,.18,3.6,.055,.06);
  EXPERIENCE_CARDS.forEach((card,i)=>{
    const p=node(rail,(i-1.5)*.89,0,.22);
    badges.push(p);
    for(const s of sides) box(p,card.accentColor,s*.062,-.156,0,.045,.333,.025).rotation.z=s*.38;
    box(p,brass,0,-.326,0,.09,.083,.05);
    box(p,0xdfe8ed,0,-.773,0,.58,.86,.042);
    const face=mesh(p,flat,new T.MeshStandardMaterial({map:createIdBadgeTexture(card),roughness:.26}),0,-.773,.023);
    face.scale.set(.56,.84,1);
  });
  plaque(rail,'ID CARDS · WORK EXPERIENCE',0,-1.38,.19,2.48,.21);
  target(rail,'id_cards','experience','Work Experience · ID Cards','Inspect Employee ID Cards',-6.98,.96,.2,3.3);
  light(interior,-5.76,2.36,.2,5,4,0xffddae);

  const windowFrame=node(interior,7.42,2.2,-.9);
  windowFrame.rotation.y=-pi/2;
  panel(windowFrame,stars,0,0,.04,2.6,1.9);
  for(const a of [-1,0,1]) {
    box(windowFrame,walnut,a*1.3,0,.1,a?.12:.06,2,.15);
    box(windowFrame,walnut,0,a*.95,.1,2.72,a?.12:.06,.15);
  }
  light(windowFrame,0,0,.55,3.8,5,0x80afff);
  const portrait=node(interior,7.38,2.2,2);
  portrait.rotation.y=-pi/2;
  box(portrait,walnut,0,0,.04,1.4,1.5,.1);
  for(const inset of [.04,.145]) for(const s of sides) {
    box(portrait,brass,s*(.7-inset),0,.105,.038,1.5-inset*2,.05);
    box(portrait,brass,0,s*(.75-inset),.105,1.4-inset*2,.038,.05);
  }
  const photo=new T.TextureLoader().load(ABOUT_DATA.portraitUrl);
  photo.colorSpace=T.SRGBColorSpace;
  panel(portrait,photo,0,0,.098,1.1,1.2);
  plaque(portrait,'ABHIRAM SHARMA',0,-.86,.12,1.37,.18);
  target(portrait,'portrait','about','About Abhiram Sharma','View Portrait & Bio',7.25,2.2,2);
  function update(dt,elapsed) {
    fire.update(dt,elapsed);
    for(const door of doors) door.object.rotation.y=T.MathUtils.damp(door.object.rotation.y,door.open?pi*5/9:0,9,dt);
    badges.forEach((p,i)=>p.rotation.z=.029*Math.sin(elapsed*(2.3+i*.08)+i*1.7));
  }
  return {group,interior,colliders,doors,interactables,fireplacePosition,update};
}
