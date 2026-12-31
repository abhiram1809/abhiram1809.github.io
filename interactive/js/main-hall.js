import { createSpaceCosmos } from './space-cosmos.js?v=4';
import { createPorchSeasons } from './porch-seasons.js?v=3';
import * as T from '../vendor/three.module.min.js';
import { EXPERIENCE_CARDS, BLOG_ARTICLES, ABOUT_DATA } from '../data/portfolio-data.js?v=2';
import { createCanvasSign, createIdBadgeTexture } from './character-builder.js?v=2';
import { createFireplaceFire } from './fire-shader.js?v=3';

function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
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

export function buildMainHall(options = {}) {
  const { onSpaceImpact } = options;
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
    if (!color.isMaterial && !materials.has(color)) materials.set(color,new T.MeshLambertMaterial({color}));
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
    box(p,trim,x,y,z,w+.06,h+.06,.052);
    panel(p,createCanvasSign(text,{width:1024,height:Math.round(1024*h/w),fontFamily:'Georgia, serif',
      bg:lit?'#321d14':'#cf9b53',border:lit?'#f7c572':'#60401f',titleColor:lit?'#ffe2a4':'#291808'}),
      x,y,z+.036,w,h);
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
  const wood = color => new T.MeshLambertMaterial({map:grain,color});
  const oak=wood(0x884421), walnut=wood(0x552b1c), honey=wood(0xb96e36);
  const cosmos=createSpaceCosmos();
  group.add(cosmos.group);
  const porch = node(group,0,0,0), interior = node(group,0,0,0), doorways = node(group,0,0,0);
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
  const sconceGlass=glow.clone(), sconceLights=[];
  const enamel=new T.MeshLambertMaterial();
  // The porch batches share this material, so changing its color updates every inlay.
  const accent=new T.MeshBasicMaterial({toneMapped:false});
  box(porch,0x141823,0,-.12,10.25,9,.2,6.5);
  for(let i=0;i<9;i++) for(let j=0;j<6;j++)
    box(porch,[0x424353,0x343947,0x373d49][(i+j*j)%3],i-4,-.051,7+(j+.5)*6.5/6,.989,.1,1.073);
  const foundation=mesh(porch,new T.DodecahedronGeometry(1,1),0x302d3a,0,-1.56,10.25);
  foundation.scale.set(4.65,1.35,3.45);
  box(porch,0x242431,0,-.35,10.25,8.86,.31,6.35);
  const iron=new T.MeshStandardMaterial({color:0x292739,metalness:.48,roughness:.39});
  const spindles=new T.InstancedMesh(cube,iron,36+2*26);
  porch.add(spindles);
  let spindle=0;
  function railing(x,z,length,angle,count) {
    const rail=node(porch,x,0,z);
    rail.rotation.y=angle;
    box(rail,0x494857,0,.105,0,length,.21,.23);
    box(rail,iron,0,.255,0,length,.085,.11);
    box(rail,iron,0,.89,0,length,.08,.13);
    box(rail,oak,0,.95,0,length,.06,.16);
    // Narrow enamel ribbon edged in brass on the inward face of the handrail.
    const inward=x===0 ? -1 : -Math.sign(x);
    box(rail,brass,0,.95,inward*.082,length-.1,.038,.006);
    box(rail,accent,0,.95,inward*.087,length-.1,.021,.006);
    for(let i=0;i<count;i++) {
      const offset=length*((i+.5)/count-.5);
      spindles.setMatrixAt(spindle++,new T.Matrix4().makeScale(.036,.59,.036)
        .setPosition(x+offset*Math.cos(angle),.57,z-offset*Math.sin(angle)));
    }
  }
  block(0,13.5,9,.2);
  railing(0,13.5,9,0,36);
  for(const s of sides) {
    block(s*4.5,10.25,.25,6.5);
    railing(s*4.5,10.25,6.5,pi/2,26);
    for(const z of [7.2,10.25,13.5]) {
      box(porch,walnut,s*4.5,.54,z,.23,1.08,.23);
      box(porch,0x535057,s*4.5,.17,z,.31,.34,.31);
      box(porch,brass,s*4.5,1.08,z,.28,.055,.28);
    }
    for(let i=0;i<10;i++) box(porch,i%2?0x303746:0x343c49,s*(1.03+i*.35),2.2,7.14,.34,4.4,.12);
    // Corner trim board closing the outer siding flush with the porch rail post and overhang.
    box(porch,0x303746,s*4.455,2.2,7.14,.19,4.4,.12);
    // Continuous recessed backing behind the siding planks so stars never peek through board seams.
    box(porch,0x191d28,s*2.675,2.18,7.115,3.75,4.46,.02);
    const lamp=node(porch,s*1.65,1.86,7.45);
    box(lamp,trim,0,0,-.16,.18,.55,.17);
    box(lamp,sconceGlass,0,0,0,.21,.42,.21);
    for(const a of sides) {
      box(lamp,brass,0,a*.23,0,.28,.05,.28);
      for(const b of sides) box(lamp,trim,a*.11,0,b*.11,.02,.44,.02);
    }
    mesh(lamp,new T.ConeGeometry(.235,.19,4),trim,0,.34,0).rotation.y=pi/4;
    sconceLights.push(light(lamp,0,0,.21,4.6,4));
  }
  box(porch,0x191d28,0,3.52,7.115,1.72,1.78,.02);
  box(porch,0x303746,0,3.6,7.14,1.72,1.6,.08);
  box(porch,trim,0,4.35,8,9,.1,2);
  box(porch,walnut,0,3.53,7.25,8.6,.18,.2);
  box(porch,brass,0,3.53,7.355,8.52,.062,.012);
  box(porch,accent,0,3.53,7.364,8.46,.034,.008);
  for(let i=-4;i<=4;i++) box(porch,brass,i,3.53,7.38,.076,.076,.025).rotation.z=pi/4;

  // Recess the enamel between the crown and crossbeam. Seasonal emblems sit in front.
  box(porch,enamel,0,3.14,7.21,1.6,.56,.06);
  for(const s of sides) {
    box(porch,brass,0,3.14+s*.265,7.253,1.6,.03,.046);
    box(porch,brass,s*.785,3.14,7.253,.03,.5,.046);
    for(const t of sides) {
      box(porch,brass,s*.748,3.14+t*.227,7.28,.094,.094,.035).rotation.z=pi/4;
      box(porch,accent,s*.748,3.14+t*.227,7.302,.048,.048,.014).rotation.z=pi/4;
    }
  }

  // Worldwide date-aware seasonal & cultural porch decorations + interactive seasonal plaque.
  const porchSeasons=createPorchSeasons(new Date(), palette=>{
    sconceGlass.color.set(palette.glass);
    for(const light of sconceLights) {
      light.color.set(palette.light);
      light.intensity=palette.intensity;
    }
    enamel.color.set(palette.enamel);
    accent.color.set(palette.accent);
  });
  porch.add(porchSeasons.group);
  cosmos.setTheme(porchSeasons.getTheme().id);
  function setPorchTheme(id) {
    porchSeasons.setTheme(id);
    cosmos.setTheme(porchSeasons.getTheme().id);
  }
  const seasonPlaque=target(
    porchSeasons.plaqueObject,
    'porch_seasons',
    'porch_seasons',
    'Seasonal Porch · Worldwide Themes',
    'Change Seasonal Porch Theme',
    porchSeasons.plaqueFocusPoint.x,
    porchSeasons.plaqueFocusPoint.y,
    porchSeasons.plaqueFocusPoint.z,
    3.6
  );
  seasonPlaque.room='entry_room';


  // Hall walls are locally oriented with +Z facing the room.
  function wall(x,z,w,angle=0,collide=true,height=4.6) {
    const p=node(interior,x,0,z);
    p.rotation.y=angle;
    if(collide) block(x,z,angle===0||angle===pi?w:.2,angle===0||angle===pi?.2:w);
    box(p,0xd4b999,0,height/2,0,w,height,.2);
    box(p,walnut,0,.6,.132,w,1.16,.05);
    for(let i=0,n=Math.ceil(w/.83);i<n;i++) box(p,oak,w*((i+.5)/n-.5),.62,.168,w/n-.07,.92,.028);
    if(height===4.6) box(p,trim,0,4.42,.17,w,.13,.13);
    for(const y of [.09,1.18]) box(p,trim,0,y,.17,w,.13,.13);
    box(p,brass,0,1.26,.19,w,.022,.09);
  }
  wall(0,-6.5,6.56);
  for(const s of sides) {
    wall(s*6.21,-6.5,2.58);
    wall(s*4.16,7,6.68,pi);
  }
  wall(-7.5,.25,13.5,pi/2);
  block(7.5,.25,.2,13.5);
  wall(7.5,-4.35,4.3,-pi/2,false);
  wall(7.5,3.7,6.6,-pi/2,false);
  wall(7.5,-.9,2.6,-pi/2,false,1.25);
  box(interior,0xd4b999,7.5,3.875,-.9,.2,1.45,2.6);
  box(interior,trim,7.33,4.42,-.9,.13,.13,2.6);
  box(interior,trim,0,-.11,.25,15,.19,13.5);
  for(let i=0;i<50;i++) box(interior,[oak,honey,oak,walnut,oak][i%5],-7.35+.3*i,-.05,.25,.296,.1,13.5);
  panel(interior,paint(512,2048,runner),0,.009,1,2.5,10.4).rotation.x=-pi/2;
  box(interior,0x967355,0,4.65,.25,15,.1,13.5);
  for(let z=-6;z<=6;z+=3) box(interior,trim,0,4.44,z,15,.29,.24);
  const chandelier=node(interior,0,4.46,0);
  box(chandelier,brass,0,-.5,0,.045,1,.045);
  mesh(chandelier,new T.TorusGeometry(.8,.04,8,48),brass,0,-1,0).rotation.x=pi/2;
  for(let i=0;i<8;i++) {
    const x=.8*Math.cos(i*pi/4),z=.8*Math.sin(i*pi/4);
    box(chandelier,glow,x,-.87,z,.09,.25,.09);
    box(chandelier,brass,x/2,-1,z/2,.8,.036,.036).rotation.y=-i*pi/4;
  }
  light(chandelier,0,-1.22,0,28,13,0xffd59d);

  // Warm floating atmospheric dust motes drifting softly through the hall light.
  const moteTex=paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,244,214,0.9)');
    g.addColorStop(.45,'rgba(255,216,158,0.35)');
    g.addColorStop(1,'rgba(255,200,130,0)');
    c.fillStyle=g; c.fillRect(0,0,64,64);
  });
  const moteCount=84;
  const motePos=new Float32Array(moteCount*3);
  const moteSeeds=Array.from({length:moteCount},(_,i)=>{
    const bx=((i*37%100)/100-.5)*12.2;
    const by=.55+((i*53%100)/100)*3.2;
    const bz=((i*71%100)/100-.5)*10.8;
    motePos[i*3]=bx; motePos[i*3+1]=by; motePos[i*3+2]=bz;
    return {bx,by,bz,sp:.22+(i%7)*.05,ph:i*1.37};
  });
  const moteGeo=new T.BufferGeometry();
  moteGeo.setAttribute('position',new T.BufferAttribute(motePos,3));
  const dustMotes=new T.Points(moteGeo,new T.PointsMaterial({
    map:moteTex,size:.11,transparent:true,opacity:.36,depthWrite:false,
    blending:T.AdditiveBlending,color:0xffe4b8
  }));
  interior.add(dustMotes);


  function door(id,title,x,z,label) {
    const front=id==='front_door';
    const parent=doorways;
    // Airtight continuous doorway casing bridging Main Hall (+Z) cleanly into the adjacent space (-Z) with zero coplanar faces.
    const zFrame=front?z:z-.01, dJamb=front?.56:.62, dPlinth=front?.6:.66, dLintel=front?.6:.66, dCrown=front?.64:.7;
    const zFront=zFrame+dJamb/2;
    box(parent,front?0x343c49:0xd4b999,x,3.72,z,1.636,1.76,.196);
    for(const s of sides) {
      box(parent,walnut,x+s*.9,.182,zFrame,.24,.356,dPlinth);
      box(parent,trim,x+s*.9,1.455,zFrame,.2,2.19,dJamb);
      box(parent,honey,x+s*.9,1.455,zFront+.012,.05,2.11,.02);
    }
    box(parent,walnut,x,2.67,zFrame,2.24,.24,dLintel);
    box(parent,honey,x,2.815,zFrame,2.34,.05,dCrown);
    if(!front) {
      // Solid threshold saddle bridging floor seam between Main Hall and north rooms, plus continuous crown molding above.
      box(parent,oak,x,.006,zFrame,1.62,.012,dJamb);
      box(parent,trim,x,4.42,z+.17,1.636,.13,.13);
      plaque(parent,label,x,3.12,z+.17,1.88,.36,true);
    }
    const hinge=node(parent,x-.8,0,z);
    // Snug door leaf fills the full 1.60m x 2.55m opening so no background sky/stars can flicker around closed edges.
    const leafY=front?1.275:1.28, leafH=front?2.55:2.54;
    box(hinge,oak,.8,leafY,0,1.6,leafH,.092);
    for(const s of sides) {
      const face=node(hinge,.8,0,s*.048);
      if(s<0) face.rotation.y=pi;
      for(const a of sides) for(const [y,h] of [[.63,.92],[2.06,.66]]) {
        box(face,walnut,a*.335,y,.011,.56,h,.02);
        box(face,honey,a*.335,y,.032,.5,h-.06,.018);
        box(face,oak,a*.335,y,.05,.43,h-.13,.016);
      }
      box(face,brass,s*.71,1.18,.024,.095,.27,.036);
      mesh(face,new T.SphereGeometry(.068,18,12),brass,s*.71,1.2,.115);
      if(front) plaque(face,label,0,1.503,.046,1.24,.177);
    }
    if(front) {
      box(hinge,glow,.8,.009,0,1.58,.014,.07);
    }
    const item=target(hinge,id,'door',title,'Open '+title,x,1.32,z,front?4.25:3);
    const collider=block(x,z,1.6,.2);
    item.open=false;
    item.collider=collider;
    item.hinge=hinge;
    item.doorX=x;
    item.doorZ=z;
    item.handleLocal=new T.Vector3(1.51,1.2,0);
    item.swingDelay=0;
    item.setOpen=(open,delay=0)=>{
      item.open=open;
      collider.disabled=open;
      item.swingDelay=delay;
      item.prompt=(open?'Close ':'Open ')+title;
    };
    doors.push(item);
  }
  door('front_door','Front Door',0,7,'ABHIRAM SHARMA · STUDIO');
  door('fun_door','Fun Room Door',-4.1,-6.5,'FUN ROOM');
  door('main_door','Main Room Door',4.1,-6.5,'MAIN ROOM');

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
    mesh(table,new T.CylinderGeometry(.14,.24,.29,16),glow,0,1.29,0);
  }

  const resumeDesk=node(interior,4.65,0,4.45);
  resumeDesk.rotation.y=-.35;
  block(4.65,4.45,1.6,1);
  shadow(resumeDesk,0,0,2.3,1.55);
  const gilt=new T.MeshStandardMaterial({color:brass,metalness:.45,roughness:.31});
  const leg=new T.LatheGeometry([[.057,0],[.069,.05],[.047,.1],[.038,.41],
    [.068,.48],[.055,.54],[.071,.59],[.071,.73]].map(([r,y])=>new T.Vector2(r,y)),12);
  box(resumeDesk,walnut,0,.665,0,1.42,.16,.82);
  box(resumeDesk,honey,0,.745,0,1.51,.035,.89);
  box(resumeDesk,walnut,0,.79,0,1.55,.06,.92);
  for(const a of sides) for(const b of sides) {
    mesh(resumeDesk,leg,walnut,a*.65,0,b*.35);
    box(resumeDesk,gilt,a*.73,.79,b*.42,.095,.065,.086);
  }
  plaque(resumeDesk,'RESUME · MAIN DIARY',0,.66,.434,.84,.12);
  const folio=node(resumeDesk,0,.927,.02);
  folio.rotation.x=.29;
  box(folio,oak,0,-.022,0,.8,.044,.56);
  box(resumeDesk,walnut,0,.91,-.176,.55,.18,.065);
  box(folio,0x501726,0,.014,0,.77,.028,.53);
  const spread=paint(1024,680,(c,w,h)=>{
    c.fillStyle='#521825';
    c.fillRect(0,0,w,h);
    c.strokeStyle='#dea66b'; c.lineWidth=2; c.setLineDash([7,5]);
    c.strokeRect(7,7,w-14,h-14);
    c.setLineDash([]);
    for(const x of [18,512]) {
      const page=c.createLinearGradient(x,0,x+494,0);
      page.addColorStop(0,x===18?'#e8ce9f':'#ae865b');
      page.addColorStop(.12,'#fff2ce'); page.addColorStop(.86,'#f9e7c2');
      page.addColorStop(1,x===18?'#ad865d':'#ebd2a2');
      c.fillStyle=page; c.fillRect(x,18,494,644);
      c.strokeStyle='#b18b54'; c.strokeRect(x+19,37,456,606);
      c.fillStyle='#994823'; c.fillRect(x+40,132,414,3);
    }
    function line(text,x,y,size,color='#392123') {
      c.fillStyle=color; c.font='bold '+size+'px Georgia, serif';
      c.fillText(text,x,y,413);
    }
    line('ABHIRAM SHARMA · RESUME',58,104,31,'#762831');
    line('ML Engineer II · Panasonic Avionics',58,182,25);
    line('EXPERIENCE',58,248,22,'#994823');
    c.fillStyle='#ac7c48'; c.fillRect(69,286,3,261);
    EXPERIENCE_CARDS.forEach(({company,dates},i)=>{
      const y=303+i*82;
      c.fillStyle='#873e2a'; c.fillRect(64,y-14,13,13);
      line(company,94,y,27); line(dates,94,y+29,21,'#78543a');
    });
    line('LLM Inference & Serving',552,104,36,'#762831');
    line('vLLM · CUDA · Vulkan · K8s',552,188,30);
    line('EDUCATION',552,302,22,'#994823');
    line('B.Tech CS · Amity University',552,351,30);
    line('Abhiram Sharma',650,569,34,'#762831');
  });
  for(const a of sides) {
    const leaf=node(folio,a*.19,.049,0);
    leaf.rotation.z=a*.055;
    box(leaf,0xe5c899,0,0,0,.378,.036,.515);
    const map=spread.clone();
    map.repeat.x=.5; map.offset.x=a<0?0:.5;
    panel(leaf,map,0,.0185,0,.38,.52).rotation.x=-pi/2;
  }
  box(folio,gilt,.005,.06,.174,.018,.005,.27);
  // Animated parchment page leaf that turns gently across the open Resume Diary.
  const resumePageTurn=node(folio,0,.072,0);
  box(resumePageTurn,0xf6e2bc,.185,0,0,.365,.004,.505);
  resumePageTurn.visible=false;
  let resumeFlip=0;
  function triggerResumeFlip() {
    resumeFlip=.001;
  }
  const pen=node(resumeDesk,.49,.836,.16);
  pen.rotation.y=-.35;
  mesh(pen,new T.CylinderGeometry(.014,.014,.26,12),gilt,0,0,0).rotation.x=pi/2;
  mesh(pen,new T.ConeGeometry(.014,.047,12),trim,0,0,.153).rotation.x=pi/2;
  const banker=node(resumeDesk,-.57,.82,-.23);
  mesh(banker,new T.CylinderGeometry(.085,.115,.04,24),gilt,0,.02,0);
  mesh(banker,new T.CylinderGeometry(.013,.02,.43,12),gilt,0,.245,0);
  box(banker,gilt,.07,.46,0,.17,.025,.026);
  const emerald=new T.MeshStandardMaterial({color:0x087553,emissive:0x033e29,roughness:.2,side:T.DoubleSide});
  mesh(banker,new T.SphereGeometry(1,24,12,0,2*pi,0,pi/2),emerald,.15,.39,0)
    .scale.set(.19,.125,.112);
  mesh(banker,new T.CylinderGeometry(.18,.18,.013,18),glow,.15,.389,0).scale.z=.59;
  target(resumeDesk,'resume_diary','resume','Main Resume · Curriculum Vitae','Read Resume Diary',4.65,1.05,4.45,3.1);

  // Round Contact Table with Retro Rotary Dial Telephone, Business Card, and YouTube Play Plaque.
  const phoneTable=node(interior,-4.65,0,4.45);
  phoneTable.rotation.y=.52;
  block(-4.65,4.45,1.32,1.32);
  shadow(phoneTable,0,0,1.9,1.9);
  const pedestal=new T.LatheGeometry([
    [.34,0],[.37,.05],[.26,.11],[.11,.22],[.085,.44],[.125,.53],[.09,.61],[.16,.73],[.18,.75]
  ].map(([r,y])=>new T.Vector2(r,y)),28);
  mesh(phoneTable,pedestal,walnut,0,0,0);
  mesh(phoneTable,new T.CylinderGeometry(.62,.6,.065,36),walnut,0,.785,0);
  mesh(phoneTable,new T.CylinderGeometry(.635,.635,.018,36),gilt,0,.752,0);
  mesh(phoneTable,new T.CylinderGeometry(.57,.57,.012,36),oak,0,.82,0);
  plaque(phoneTable,'CONTACT · TELEPHONE',0,.67,.57,.78,.115);

  // Sculpted vintage rotary dial telephone (classic bakelite body + brass cradle + rotating finger wheel).
  const phone=node(phoneTable,-.13,.826,-.04);
  phone.rotation.y=.22;
  const bakelite=new T.MeshStandardMaterial({color:0x6d1a22,roughness:.24,metalness:.08});
  const dialIvory=new T.MeshStandardMaterial({color:0xf7ecd4,roughness:.35});
  box(phone,bakelite,0,.045,0,.28,.09,.25);
  box(phone,bakelite,0,.11,-.02,.24,.09,.2);
  box(phone,bakelite,0,.17,-.04,.2,.06,.14);
  // Brass cradle prongs & curved vintage handset.
  for(const s of sides) {
    box(phone,gilt,s*.07,.215,-.04,.02,.05,.024);
    box(phone,gilt,s*.07,.24,-.04,.022,.018,.06);
  }
  const handset=node(phone,0,.262,-.04);
  mesh(handset,new T.CylinderGeometry(.024,.024,.23,14),bakelite,0,0,0).rotation.z=pi/2;
  for(const s of sides) {
    const cup=node(handset,s*.135,-.018,.012);
    cup.rotation.z=-s*.35;
    mesh(cup,new T.CylinderGeometry(.044,.03,.058,18),bakelite,0,0,0);
    mesh(cup,new T.CylinderGeometry(.038,.038,.01,18),trim,0,-.03,0);
  }
  // Angled rotary dial wheel that spins and clicks back in update().
  const dialMount=node(phone,0,.122,.108);
  dialMount.rotation.x=-.62;
  mesh(dialMount,new T.CylinderGeometry(.078,.082,.016,28),gilt,0,0,0).rotation.x=pi/2;
  mesh(dialMount,new T.CylinderGeometry(.072,.072,.018,28),dialIvory,0,0,.004).rotation.x=pi/2;
  const dialWheel=node(dialMount,0,0,.016);
  mesh(dialWheel,new T.TorusGeometry(.054,.017,10,32),gilt,0,0,0);
  for(let i=0;i<10;i++) {
    const a=.35+i*.44;
    mesh(dialWheel,new T.CylinderGeometry(.011,.011,.012,12),trim,.053*Math.cos(a),.053*Math.sin(a),.006).rotation.x=pi/2;
  }
  mesh(dialMount,new T.CylinderGeometry(.026,.026,.022,18),dialIvory,0,0,.012).rotation.x=pi/2;
  box(dialMount,gilt,.056,-.026,.024,.045,.012,.014).rotation.z=.45;

  // Printed Business Card resting beside the rotary phone.
  const bcardTex=paint(512,300,(c,w,h)=>{
    c.fillStyle='#fbf6e9'; c.fillRect(0,0,w,h);
    c.strokeStyle='#c99249'; c.lineWidth=6; c.strokeRect(12,12,w-24,h-24);
    c.fillStyle='#1f1916'; c.font='800 38px Georgia, serif'; c.fillText('ABHIRAM SHARMA',36,86);
    c.fillStyle='#a65b2a'; c.font='700 22px Inter, sans-serif'; c.fillText('ML ENGINEER II · INFERENCE & AI',36,126);
    c.fillStyle='#d8cbb2'; c.fillRect(36,148,w-72,2);
    c.fillStyle='#3b342e'; c.font='600 21px monospace';
    c.fillText('sharmaabhiram1809@gmail.com',36,196);
    c.fillText('abhiramsharma.com',36,232);
    c.fillStyle='#b8292f'; c.font='700 19px Inter, sans-serif';
    c.fillText('▶ youtube.com/@abhiramsharma7464',36,268);
  });
  const bcard=node(phoneTable,.24,.83,.2);
  bcard.rotation.y=-.34;
  box(bcard,0xe8dcc2,0,0,0,.22,.006,.13);
  panel(bcard,bcardTex,0,.004,0,.216,.126).rotation.x=-pi/2;

  // Miniature framed YouTube channel stand on the round table.
  const ytStand=node(phoneTable,.26,.95,-.19);
  ytStand.rotation.y=-.48;
  box(ytStand,trim,0,0,0,.32,.21,.028);
  box(ytStand,gilt,0,-.108,.01,.22,.016,.07);
  const ytTex=paint(512,320,(c,w,h)=>{
    c.fillStyle='#18141a'; c.fillRect(0,0,w,h);
    c.strokeStyle='#e04242'; c.lineWidth=6; c.strokeRect(10,10,w-20,h-20);
    c.fillStyle='#e52d27';
    c.beginPath(); c.roundRect(190,44,132,92,22); c.fill();
    c.fillStyle='#ffffff';
    c.beginPath(); c.moveTo(242,69); c.lineTo(242,111); c.lineTo(282,90); c.closePath(); c.fill();
    c.textAlign='center';
    c.fillStyle='#fff4e2'; c.font='800 32px Inter, sans-serif'; c.fillText('YouTube Channel',w/2,196);
    c.fillStyle='#f09458'; c.font='700 26px monospace'; c.fillText('@abhiramsharma7464',w/2,246);
  });
  panel(ytStand,ytTex,0,0,.016,.295,.185);
  target(phoneTable,'contact_phone','contact','Contact & Business Card','Pick up Telephone & Business Card',-4.65,1.05,4.45,3.1);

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
  const badgeRecords=[];
  let heldBadgeIndex=-1, highlightedBadgeIndex=-1;
  EXPERIENCE_CARDS.forEach((card,i)=>{
    const p=node(rail,(i-1.5)*.89,0,.22);
    const age=Number(card.age||0);
    badges.push(p);
    const strapColor=age>0?new T.Color(card.accentColor).lerp(new T.Color(0x6e6252),.35+age*.35):card.accentColor;
    for(const s of sides) box(p,strapColor,s*.062,-.156,0,.045,.333,.025).rotation.z=s*.38;
    box(p,age>.5?0x8a7548:brass,0,-.326,0,.09,.083,.05);
    const backing=age>=.9?0xb8a88a:age>=.5?0xc8bca2:age>0?0xdad2be:0xf0f4f7;
    box(p,backing,0,-.773,0,.58,.86,.042);
    const badgeTexture=createIdBadgeTexture(card);
    const faceMat=new T.MeshStandardMaterial({
      map:badgeTexture,
      roughness:age>0?.52+age*.34:.16,
      metalness:age>0?.02:.08
    });
    const face=mesh(p,flat,faceMat,0,-.773,.023);
    face.scale.set(.56,.84,1);
    const cardZ=.2-(i-1.5)*.89;
    const cardTarget=target(
      p,
      'id_card_'+card.id,
      'experience',
      card.company+' · Employee ID',
      `Pick up ${card.company} ID Card${card.active?' (Current Employer)':''}`,
      -7.08,
      .92,
      cardZ,
      3.6
    );
    cardTarget.cardIndex=i;
    cardTarget.card=card;
    cardTarget.badgeTexture=badgeTexture;
    badgeRecords.push({group:p,faceMat,card,texture:badgeTexture,baseZ:.22,lift:0});
  });
  function setHeldBadge(index=-1) {
    heldBadgeIndex=index;
    badgeRecords.forEach((rec,i)=>{ rec.group.visible=i!==heldBadgeIndex; });
  }
  function setHighlightedBadge(index=-1) {
    highlightedBadgeIndex=index;
  }
  plaque(rail,'ID CARDS · WORK EXPERIENCE',0,-1.38,.19,2.48,.21);
  light(interior,-5.76,2.36,.2,5,4,0xffddae);
  // Warm accent light that highlights whichever career ID badge is dialed on the rotary telephone.
  const badgeDialLight=light(interior,-6.3,1.35,1.535,0,3.2,0xffcc72);
  badgeDialLight.visible=false;
  let dialAnim={active:false,time:0,duration:1.4,maxAngle:2.6};
  let dialedBadgeIndex=-1, dialGlowTimer=0;
  function dialCareerEra(index=0) {
    const idx=T.MathUtils.clamp(index,0,badgeRecords.length-1);
    dialedBadgeIndex=idx;
    dialGlowTimer=7.5;
    dialAnim={active:true,time:0,duration:1.35,maxAngle:1.7+idx*.45};
    const cardZ=.2-(idx-1.5)*.89;
    badgeDialLight.position.set(-6.35,1.32,cardZ);
  }

  const windowFrame=node(interior,7.42,2.2,-.9);
  windowFrame.rotation.y=-pi/2;
  const glass=new T.MeshStandardMaterial({color:0x9ec5ff,transparent:true,
    opacity:.13,roughness:.08,depthWrite:false,side:T.DoubleSide});
  mesh(windowFrame,flat,glass,0,0,-.08).scale.set(2.6,1.9,1);
  // Subtle warm fireplace reflection shimmering on the east observatory glass.
  const fireReflTex=paint(256,256,c=>{
    const g=c.createRadialGradient(118,165,12,128,145,120);
    g.addColorStop(0,'rgba(255,176,92,0.52)');
    g.addColorStop(.45,'rgba(255,112,48,0.18)');
    g.addColorStop(1,'rgba(255,90,30,0)');
    c.fillStyle=g; c.fillRect(0,0,256,256);
  });
  const fireReflMat=new T.MeshBasicMaterial({map:fireReflTex,transparent:true,opacity:.22,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  mesh(windowFrame,flat,fireReflMat,0,0,-.06).scale.set(2.45,1.75,1);
  box(windowFrame,oak,0,-.99,.09,2.94,.12,.49);
  for(const a of [-1,0,1]) {
    box(windowFrame,walnut,a*1.3,0,.1,a?.12:.06,2,.15);
    box(windowFrame,walnut,0,a*.95,.1,2.72,a?.12:.06,.15);
  }
  const windowLight=light(windowFrame,0,0,.55,3.8,6.5,0x80afff);

  // Feathered celestial light patch & sweeping meteor ribbon cast indoors onto the Main Hall floor.
  const floorLightTex=paint(256,256,c=>{
    const g=c.createRadialGradient(168,128,18,128,128,126);
    g.addColorStop(0,'rgba(148,204,255,0.55)');
    g.addColorStop(.55,'rgba(98,154,232,0.22)');
    g.addColorStop(1,'rgba(72,118,195,0)');
    c.fillStyle=g; c.fillRect(0,0,256,256);
  });
  const floorLightMat=new T.MeshBasicMaterial({map:floorLightTex,transparent:true,opacity:.24,
    depthWrite:false,blending:T.AdditiveBlending});
  const floorPatch=mesh(interior,flat,floorLightMat,4.7,.014,-.9);
  floorPatch.rotation.x=-pi/2;
  floorPatch.scale.set(5.4,3.1,1);
  const meteorRibbonTex=paint(256,64,c=>{
    const g=c.createLinearGradient(0,0,256,0);
    g.addColorStop(0,'rgba(170,235,255,0)');
    g.addColorStop(.5,'rgba(210,248,255,0.75)');
    g.addColorStop(1,'rgba(170,235,255,0)');
    c.fillStyle=g; c.fillRect(0,12,256,40);
  });
  const meteorRibbonMat=new T.MeshBasicMaterial({map:meteorRibbonTex,transparent:true,opacity:0,
    depthWrite:false,blending:T.AdditiveBlending});
  const meteorRibbon=mesh(interior,flat,meteorRibbonMat,4.6,.016,-.9);
  meteorRibbon.rotation.set(-pi/2,0,-.18);
  meteorRibbon.scale.set(4.8,1.15,1);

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

  // Batch static cube meshes inside porch & interior into InstancedMeshes to slash WebGL draw calls.
  const skipBatch=new Set([
    porchSeasons.group,chandelier,fire.group,dialWheel,resumePageTurn,
    ...doors.map(d=>d.object),...badges
  ]);
  function batchStaticCubes(root) {
    root.updateWorldMatrix(true,true);
    const inv=root.matrixWorld.clone().invert();
    const groups=new Map();
    function walk(obj) {
      if(skipBatch.has(obj)) return;
      if(obj.isMesh && !obj.isInstancedMesh && obj.geometry===cube && obj.material && !obj.material.transparent) {
        const key=obj.material.id;
        if(!groups.has(key)) groups.set(key,{mat:obj.material,list:[]});
        groups.get(key).list.push(obj);
      }
      for(const c of obj.children) walk(c);
    }
    for(const c of root.children) walk(c);
    const local=new T.Matrix4();
    for(const {mat,list} of groups.values()) {
      if(list.length<3) continue;
      const inst=new T.InstancedMesh(cube,mat,list.length);
      list.forEach((m,i)=>{
        inst.setMatrixAt(i,local.multiplyMatrices(inv,m.matrixWorld));
        m.removeFromParent();
      });
      inst.instanceMatrix.needsUpdate=true;
      inst.matrixAutoUpdate=false;
      inst.updateMatrix();
      root.add(inst);
    }
  }
  batchStaticCubes(porch);
  batchStaticCubes(interior);
  batchStaticCubes(doorways);

  let cosmicShock=0, prevImpact=0;
  function update(dt,elapsed,playerState) {
    if(cosmos.group.visible) cosmos.update(dt,elapsed);
    if(porch.visible) porchSeasons.update(dt,elapsed,playerState);
    for(const door of doors) {
      if(door.swingDelay>0) {
        door.swingDelay=Math.max(0,door.swingDelay-dt);
        continue;
      }
      door.object.rotation.y=T.MathUtils.damp(door.object.rotation.y,door.open?pi*5/9:0,9,dt);
    }
    if(!interior.visible) return;
    const ev=cosmos.group.visible?cosmos.getEvents():{meteorIntensity:0,meteorProgress:0,impactIntensity:0,flareIntensity:0};
    if(ev.impactIntensity>.45 && prevImpact<=.45) onSpaceImpact?.();
    prevImpact=ev.impactIntensity;
    cosmicShock=T.MathUtils.damp(cosmicShock,ev.impactIntensity*.9+ev.flareIntensity*.25,4.2,dt);

    fire.update(dt,elapsed,cosmicShock);
    chandelier.rotation.z=.006*Math.sin(elapsed*.7)+cosmicShock*.032*Math.sin(elapsed*4.4);
    chandelier.rotation.x=cosmicShock*.018*Math.cos(elapsed*3.6);

    // Space reaches indoors through the observatory window.
    windowLight.intensity=3.6+ev.flareIntensity*1.8+ev.impactIntensity*2.4+ev.meteorIntensity*1.4;
    floorLightMat.opacity=.2+ev.flareIntensity*.16+ev.impactIntensity*.22;
    meteorRibbonMat.opacity=ev.meteorIntensity*.38;
    meteorRibbon.position.x=6.2-ev.meteorProgress*4.4;
    meteorRibbon.position.z=-1.6+ev.meteorProgress*1.5;
    fireReflMat.opacity=.18+.06*Math.sin(elapsed*6.3)+.04*Math.sin(elapsed*14.2);

    // Gentle drifting dust motes.
    const posAttr=moteGeo.getAttribute('position');
    for(let i=0;i<moteCount;i++) {
      const s=moteSeeds[i];
      posAttr.setXYZ(
        i,
        s.bx+Math.sin(elapsed*s.sp+s.ph)*.32,
        s.by+Math.cos(elapsed*s.sp*.7+s.ph)*.22,
        s.bz+Math.sin(elapsed*s.sp*.85+s.ph*1.4)*.28
      );
    }
    posAttr.needsUpdate=true;

    // Resume Diary smooth page turn (triggered on inspect or gently every ~18s).
    if(resumeFlip>0) {
      resumeFlip+=dt*1.05;
      if(resumeFlip>=1) {
        resumeFlip=0;
        resumePageTurn.visible=false;
      } else {
        resumePageTurn.visible=true;
        resumePageTurn.rotation.z=T.MathUtils.smoothstep(resumeFlip,0,1)*pi;
      }
    } else if(Math.floor(elapsed/18)>Math.floor((elapsed-dt)/18) && elapsed>4) {
      resumeFlip=.001;
    }

    // Rotary dial animation & wall badge spotlight when a career era is dialed.
    if(dialGlowTimer>0) {
      dialGlowTimer=Math.max(0,dialGlowTimer-dt);
      if(dialGlowTimer===0) dialedBadgeIndex=-1;
    }
    badgeDialLight.intensity=T.MathUtils.damp(badgeDialLight.intensity,dialGlowTimer>0?4.6:0,7,dt);
    badgeDialLight.visible=badgeDialLight.intensity>.02;
    if(dialAnim.active) {
      dialAnim.time+=dt;
      const u=Math.min(1,dialAnim.time/dialAnim.duration);
      dialWheel.rotation.z=u<.42
        ?-dialAnim.maxAngle*Math.sin((u/.42)*pi/2)
        :-dialAnim.maxAngle*(1-(u-.42)/.58);
      if(u>=1) { dialAnim.active=false; dialWheel.rotation.z=0; }
    } else {
      dialWheel.rotation.z=T.MathUtils.damp(dialWheel.rotation.z,0,10,dt);
    }

    badgeRecords.forEach((rec,i)=>{
      const p=rec.group;
      const focused=(i===highlightedBadgeIndex || i===dialedBadgeIndex) && i!==heldBadgeIndex;
      rec.lift=T.MathUtils.damp(rec.lift,focused?1:0,12,dt);
      p.position.z=rec.baseZ+rec.lift*.055;
      p.position.y=rec.lift*.025;
      const sway=.029*Math.sin(elapsed*(2.3+i*.08)+i*1.7)+cosmicShock*.075*Math.sin(elapsed*4.8+i*.35);
      p.rotation.z=sway*(1-rec.lift*.5);
      p.rotation.x=-rec.lift*.08-cosmicShock*.04*Math.cos(elapsed*3.6);
      rec.faceMat.emissive.setHex(i===dialedBadgeIndex?0x483114:0x281e10);
      rec.faceMat.emissiveIntensity=rec.lift*(i===dialedBadgeIndex?.75:.45);
    });
  }
  return {
    group,porch,interior,doorways,cosmos:cosmos.group,colliders,doors,interactables,fireplacePosition,
    badgeRecords,setHeldBadge,setHighlightedBadge,dialCareerEra,triggerResumeFlip,
    getPorchTheme:porchSeasons.getTheme,
    getPorchThemes:porchSeasons.getThemes,
    setPorchTheme,getSkyFocus:cosmos.getSkyFocus,
    getAutoPorchThemeId:porchSeasons.getAutoThemeId,
    update
  };
}
