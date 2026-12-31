import * as T from '../vendor/three.module.min.js';
import { MYTHIC_SPECTACLES } from './cosmos-spectacles-mythic.js?v=2';
import { SEASONAL_SPECTACLES } from './cosmos-spectacles-seasonal.js?v=2';

const tau = Math.PI * 2;
const { sin, cos } = Math;
const random = Math.random;

function texture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  return map;
}

// Periodic value noise keeps the longitude seam continuous.
const lattice = Float32Array.from({length:65536}, random);
function noise(x,y,period) {
  const i=Math.floor(x), j=Math.floor(y);
  const a=x-i, b=y-j, u=a*a*(3-2*a), v=b*b*(3-2*b);
  const left=(i%period+period)%period, right=(left+1)%period;
  const top=(j&255)*256, bottom=((j+1)&255)*256;
  return (1-v)*((1-u)*lattice[top+left]+u*lattice[top+right])
    + v*((1-u)*lattice[bottom+left]+u*lattice[bottom+right]);
}

function clouds(x,y,scale) {
  let value=0;
  for(let k=1;k<=32;k*=2) value+=noise(x*k,y*k,scale*k)/k;
  return value*.51;
}

function paintedField(c,w,h,sample) {
  const pixels=c.createImageData(w,h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=4*(y*w+x);
    sample(x/w,y/h,pixels.data,i);
    pixels.data[i+3]=255;
  }
  c.putImageData(pixels,0,0);
}

function nebula(c,w,h) {
  const layer=document.createElement('canvas');
  layer.width=1024;
  layer.height=512;
  paintedField(layer.getContext('2d'),1024,512,(u,v,p,i)=>{
    const n=clouds(u*8,v*4,8);
    const dust=clouds(u*8+n*.7,v*9+n*2,8);
    const d=v-.5+.12*sin(u*tau*2)+.24*(n-.5);
    const veil=Math.exp(-48*d*d)*Math.pow(dust,3)*4;
    const filaments=veil*Math.exp(-32*Math.abs(d+.11*(dust-.5)));
    const teal=Math.max(0,sin(u*tau*3)), amber=Math.max(0,cos(u*tau*5));
    p[i]=3+veil*(64-51*teal)+filaments*amber*122;
    p[i+1]=5+veil*(31+62*teal)+filaments*amber*58;
    p[i+2]=16+veil*122+filaments*30;
  });
  c.drawImage(layer,0,0,w,h);
  for(let i=0;i<52000;i++) {
    const u=random(), v=i%2?random():.5-.12*sin(u*tau*2)+(random()-random())*.22;
    const size=.4+random()**6*1.7;
    c.globalAlpha=(.2+random()*.75)*sin(Math.PI*v);
    c.fillStyle=['#c1dfff','#ffdfb9','#eee6ff'][i%3];
    c.fillRect(u*w,v*h,size,size);
  }
}

function surface(kind,colors) {
  const palette=colors.map(hex=>[hex>>16,(hex>>8)&255,hex&255]);
  return texture(768,384,(c,w,h)=>{
    paintedField(c,w,h,(u,v,p,i)=>{
      const n=clouds(8*u,4*v,8);
      const swirl=clouds(8*u+n,6*v+n,8);
      let t=swirl;
      if(kind==='gas') {
        const y=v+.029*(n-.5)+.007*sin(tau*u*3);
        t=.48+.21*sin(53*y)+.12*sin(176*y)+.064*sin(550*y)+.31*(swirl-.5);
      }
      if(kind==='ocean') t=swirl>.62?.91+(swirl-.62):n;
      const f=T.MathUtils.clamp((t-.2)*1.65,0,.999)*(palette.length-1);
      const j=Math.floor(f);
      for(let k=0;k<3;k++) p[i+k]=T.MathUtils.lerp(palette[j][k],palette[j+1][k],f-j);
    });
    if(kind==='rock') for(let i=0;i<180;i++) {
      const r=1+random()**4*15, x=r+random()*(w-2*r), y=random()*h;
      const g=c.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);
      g.addColorStop(0,'#210e2444'); g.addColorStop(.78,'#240d2540');
      g.addColorStop(.9,'#ffdaa04a'); g.addColorStop(1,'#ffffff00');
      c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
    }
  });
}

export function createSpaceCosmos() {
  const group=new T.Group();
  const sphere=new T.SphereGeometry(1,64,40);
  function place(obj,x,y,z,parent=group) {
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  // Project the distant sky at the depth limit even on short indoor cameras.
  const sky=new T.ShaderMaterial({
    side:T.BackSide, fog:false, depthWrite:false,
    uniforms:{skyMap:{value:texture(4096,2048,nebula)}},
    vertexShader:`varying vec2 tex;
      void main(){
        tex=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`uniform sampler2D skyMap; varying vec2 tex;
      void main(){
        gl_FragColor=texture2D(skyMap,tex);
        #include <colorspace_fragment>
      }`
  });
  const dome=place(new T.Mesh(sphere,sky),0,0,0);
  dome.scale.setScalar(155);
  dome.renderOrder=-10;

  const stars=new T.BufferGeometry(), positions=[], colors=[];
  const tints=[0xffffff,0xffdea2,0xb6dfff,0xffbc89];
  for(let i=0;i<1400;i++) {
    positions.push(...new T.Vector3().randomDirection().multiplyScalar(60+75*random()).toArray());
    colors.push(...new T.Color(tints[i%4]).toArray());
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  stars.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const starlight=new T.ShaderMaterial({
    fog:false,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0}},
    vertexShader:`uniform float time; varying vec3 tint;
      void main(){
        float pulse=.72+.28*sin(position.x+time*(1.5+.008*position.z));
        tint=color*pulse;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=min(gl_Position.z,gl_Position.w);
        gl_PointSize=2.+pulse*3.;
      }`,
    fragmentShader:`varying vec3 tint;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,1.-smoothstep(.02,.5,r));
        #include <colorspace_fragment>
      }`
  });
  group.add(new T.Points(stars,starlight));

  const halo=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    for(const [r,a] of [[0,1],[.25,.65],[.45,.2],[.75,.045],[1,0]])
      g.addColorStop(r,'rgba(255,255,255,'+a+')');
    c.fillStyle=g; c.fillRect(0,0,256,256);
  });
  function aura(body,color,size,opacity) {
    const sprite=place(new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,
      fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})),0,0,0,body);
    sprite.scale.set(size,size,1);
  }
  const bodies=[];
  function planet(x,y,z,r,kind,palette,emission=.22) {
    const map=surface(kind,palette);
    const mat=new T.MeshStandardMaterial({map,fog:false,roughness:.84,
      emissive:0xffffff,emissiveMap:map,emissiveIntensity:emission,toneMapped:false});
    const body=place(new T.Mesh(sphere,mat),x,y,z);
    body.scale.setScalar(r);
    bodies.push(body);
    return body;
  }
  const fire=[0xe84508,0xff9212,0xffd449,0xfff8c6,0xffffff];
  const sun=planet(-32,18,48,5.3,'fire',fire,1.6);
  aura(sun,0xffcf54,5,.95);
  aura(sun,0xff741e,12,.61);
  place(new T.DirectionalLight(0xffd5a3,.78),-32,18,48);

  // Periodic solar flares erupting from the Sun's limb.
  const flarePivot=place(new T.Group(),-32,18,48);
  const flares=Array.from({length:3},(_,i)=>{
    const arm=new T.Group();
    arm.rotation.set(i*1.1-.4,i*2.05,i*.9);
    const mat=new T.MeshBasicMaterial({color:i%2?0xffa438:0xffe27a,fog:false,
      transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const arc=new T.Mesh(new T.TorusGeometry(2.6,.22,10,36,Math.PI*1.08),mat);
    arc.position.set(4.55,0,0);
    arc.rotation.z=-Math.PI*.54;
    arm.add(arc);
    const burst=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xff9830,opacity:0,
      fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    burst.position.set(5.9,0,0);
    burst.scale.set(9,9,1);
    arm.add(burst);
    flarePivot.add(arm);
    return {arm,arc,mat,burst,period:8.5+i*3.4,offset:i*2.9};
  });

  // Saturn-like ringed gas giant with dynamically rotating & precessing rings + ice motes.
  const giant=planet(38,3.6,-12,4.4,'gas',[0x61334b,0xb76349,0xe7a76e,0xffe1b3,0xfff3db]);
  giant.rotation.order='ZXY';
  giant.rotation.z=.29;
  giant.rotation.x=-.33;
  const rings=new T.RingGeometry(1.21,1.98,160);
  const pos=rings.attributes.position;
  for(let i=0;i<pos.count;i++)
    rings.attributes.uv.setXY(i,.5,(Math.hypot(pos.getX(i),pos.getY(i))-1.21)/.77);
  const bands=texture(32,512,c=>{
    for(let i=0;i<512;i++) {
      if((i>322&&i<353)||(i>420&&i<427)) continue;
      c.globalAlpha=(.45+.3*random()+.2*sin(i*.083))*Math.min(1,i/56,(512-i)/34);
      c.fillStyle=i<322?'#ffdbac':'#e8b097';
      c.fillRect(0,i,32,1);
    }
    // Subtle azimuthal density ripples so ring rotation is visibly readable.
    for(let k=0;k<48;k++) {
      c.globalAlpha=.18;
      c.fillStyle='#fff6dc';
      c.fillRect(random()*28,random()*512,4,6);
    }
  });
  const ringPivot=place(new T.Group(),0,0,0,giant);
  const ringMesh=place(new T.Mesh(rings,new T.MeshBasicMaterial({map:bands,side:T.DoubleSide,
    transparent:true,depthWrite:false,fog:false})),0,0,0,ringPivot);
  ringMesh.rotation.x=Math.PI/2;
  const ringDustGeo=new T.BufferGeometry(), ringDustPos=[];
  for(let i=0;i<110;i++) {
    const a=random()*tau, rr=1.24+random()*.72;
    ringDustPos.push(rr*cos(a),(random()-.5)*.03,rr*sin(a));
  }
  ringDustGeo.setAttribute('position',new T.Float32BufferAttribute(ringDustPos,3));
  ringPivot.add(new T.Points(ringDustGeo,new T.PointsMaterial({color:0xfff1d2,size:.28,
    fog:false,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})));

  // Distant Gargantua-style Black Hole with glowing accretion disk & gravitational lensing arcs.
  const bh=place(new T.Group(),-52,20,26);
  bh.lookAt(0,2,10);
  const horizon=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0x020104,fog:false,toneMapped:false}));
  horizon.scale.setScalar(3.3);
  bh.add(horizon);
  const photonRing=new T.Mesh(new T.RingGeometry(3.34,3.82,128),new T.MeshBasicMaterial({
    color:0xfff0c4,side:T.DoubleSide,fog:false,transparent:true,opacity:.95,
    blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  bh.add(photonRing);
  const diskTex=texture(512,512,c=>{
    const cx=256,cy=256;
    const g=c.createRadialGradient(cx,cy,88,cx,cy,252);
    g.addColorStop(0,'rgba(255,250,224,0)');
    g.addColorStop(.08,'rgba(255,248,220,.98)');
    g.addColorStop(.26,'rgba(255,176,72,.92)');
    g.addColorStop(.58,'rgba(220,92,28,.55)');
    g.addColorStop(.86,'rgba(120,40,18,.18)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=g; c.fillRect(0,0,512,512);
    // Swirling plasma streaks inside accretion disk.
    for(let i=0;i<180;i++) {
      const a=random()*tau, r=105+random()*135, span=.3+random()*.7;
      c.strokeStyle=i%3?'rgba(255,235,175,.34)':'rgba(255,126,38,.28)';
      c.lineWidth=1.5+random()*3.5;
      c.beginPath(); c.arc(cx,cy,r,a,a+span); c.stroke();
    }
  });
  const diskMat=new T.MeshBasicMaterial({map:diskTex,side:T.DoubleSide,fog:false,transparent:true,
    opacity:.96,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const disk=new T.Mesh(new T.PlaneGeometry(21,21),diskMat);
  disk.rotation.x=Math.PI*.41;
  disk.rotation.y=-.18;
  bh.add(disk);
  const lensTop=new T.Mesh(new T.TorusGeometry(4.05,.24,14,96,Math.PI),new T.MeshBasicMaterial({
    color:0xffb85c,fog:false,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  lensTop.scale.set(1.12,.92,1);
  bh.add(lensTop);
  const lensBottom=new T.Mesh(new T.TorusGeometry(3.85,.18,12,96,Math.PI),new T.MeshBasicMaterial({
    color:0xff8f3d,fog:false,transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  lensBottom.rotation.z=Math.PI;
  lensBottom.scale.set(1.06,.78,1);
  bh.add(lensBottom);
  aura(bh,0xff9c38,24,.38);

  const ice=planet(32,2.4,-6,1.15,'rock',[0x096994,0x61d9fa,0xebffff],.55);
  aura(ice,0x4deeff,4,.6);
  const dwarf=planet(52,5.2,-5.5,1.55,'fire',fire,1.25);
  aura(dwarf,0xff9852,8,.85);
  const ocean=planet(28,12,42,5.4,'ocean',[0x071843,0x12478a,0x119597,0x77ccaf,0xeaffff]);
  aura(ocean,0x55cfff,3.1,.42);
  const moon=planet(36,12,42,.85,'rock',[0x53566e,0xdedbeb]);
  const crimson=planet(-26,4,24,3.6,'rock',[0x48192f,0xa63526,0xe96b32,0xffbb62]);

  // Shooting meteors & occasional meteor impacts on nearby planets with flash shockwaves!
  const tailGeo=new T.ConeGeometry(.14,5.4,8);
  tailGeo.rotateX(Math.PI/2);
  tailGeo.translate(0,0,-2.7);
  const meteorPool=Array.from({length:5},(_,i)=>{
    const g=new T.Group();
    const head=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0xfff9e2,fog:false,toneMapped:false}));
    head.scale.setScalar(.22);
    const tailMat=new T.MeshBasicMaterial({color:i%2?0xffa042:0x9be7ff,fog:false,
      transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const tail=new T.Mesh(tailGeo,tailMat);
    g.add(head,tail);
    aura(g,i%2?0xff9436:0x8be2ff,2.4,.8);
    group.add(g);
    return {g,tailMat,period:6.2+i*2.3,offset:i*1.7,
      start:new T.Vector3(i%2?54:-58,22+i*5,i<2?-16:48),
      end:new T.Vector3(i%2?18:22,-4+i*3,i<2?12:18)};
  });

  // Crashing meteoroid that strikes the crimson planet & ocean planet with impact flash!
  const impactTargets=[
    {center:new T.Vector3(-26,4,24),r:3.6,from:new T.Vector3(-44,24,42)},
    {center:new T.Vector3(28,12,42),r:5.4,from:new T.Vector3(48,30,26)},
    {center:new T.Vector3(38,3.6,-12),r:4.4,from:new T.Vector3(56,22,-22)},
  ];
  const crasher=new T.Group();
  const crashHead=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0xffffff,fog:false,toneMapped:false}));
  crashHead.scale.setScalar(.28);
  const crashTail=new T.Mesh(tailGeo,new T.MeshBasicMaterial({color:0xff7b29,fog:false,
    transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  crasher.add(crashHead,crashTail);
  aura(crasher,0xff8e36,3.2,.95);
  group.add(crasher);
  const shockMat=new T.MeshBasicMaterial({color:0xffb85c,side:T.DoubleSide,fog:false,
    transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const shockRing=new T.Mesh(new T.RingGeometry(.45,.95,40),shockMat);
  const impactFlash=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffe296,opacity:0,
    fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  group.add(shockRing,impactFlash);

  const rock=new T.DodecahedronGeometry(1);
  const vertices=rock.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    const v=new T.Vector3().fromBufferAttribute(vertices,i);
    // Identical face corners must receive identical displacements.
    v.multiplyScalar(1+.22*sin(17*v.x+29*v.y+43*v.z));
    vertices.setXYZ(i,v.x,v.y,v.z);
  }
  rock.computeVertexNormals();
  const belt=new T.InstancedMesh(rock,new T.MeshStandardMaterial({
    fog:false,flatShading:true,roughness:1}),45);
  belt.instanceMatrix.setUsage(T.DynamicDrawUsage);
  belt.boundingSphere=new T.Sphere(new T.Vector3(),76);
  group.add(belt);
  const orbits=Array.from({length:belt.count},(_,i)=>{
    const obj=new T.Object3D(), size=.18+.72*random()**2;
    obj.scale.set(size*1.4,size,size*.85);
    belt.setColorAt(i,new T.Color([0x887786,0xb38b78,0x756779][i%3]));
    const x=16+32*random(), z=18+37*random();
    return {obj,r:i<13?26+21*random():Math.hypot(x,z),
      angle:i<13?(random()-.5)*.7:i%2?Math.atan2(z,x):Math.atan2(z,-x),
      y:i<6?-.8+i*.75:random()*22-9,speed:.001+random()*.004};
  });
  const tmpDir=new T.Vector3(), tmpHit=new T.Vector3();
  const events={meteorIntensity:0,meteorProgress:0,impactIntensity:0,flareIntensity:0};
  const builders={...MYTHIC_SPECTACLES,...SEASONAL_SPECTACLES};
  const cache=new Map();
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  // Read the live query on each frame, including OS changes while the picker is open.
  const ctx={
    T, haloMap:halo, sunPos:sun.position.clone(), blackHolePos:bh.position.clone(),
    texture(w,h,draw) {
      const canvas=document.createElement('canvas');
      canvas.width=w; canvas.height=h;
      draw(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
      return map;
    }
  };
  let activeSpectacle=null, localElapsed=0;
  function setTheme(id) {
    if(!Object.hasOwn(builders,id)) return;
    if(!cache.has(id)) cache.set(id,builders[id](ctx));
    const next=cache.get(id);
    if(next===activeSpectacle) return;
    if(activeSpectacle) group.remove(activeSpectacle.group);
    activeSpectacle=next;
    localElapsed=0;
    next.group.name=id;
    group.add(next.group);
  }
  function update(dt,elapsed) {
    if(activeSpectacle) {
      localElapsed+=dt;
      activeSpectacle.update(dt,elapsed,localElapsed,motion?.matches ?? false);
    }
    starlight.uniforms.time.value=elapsed;
    bodies.forEach((body,i)=>body.rotation.y+=dt*(.025+i*.006));
    const a=elapsed*.065;

    // Saturn ring spin & gentle cosmic precession.
    ringPivot.rotation.y=elapsed*.34;
    giant.rotation.x=-.33+.09*sin(elapsed*.22);
    giant.rotation.z=.29+.06*cos(elapsed*.17);

    // Black hole accretion disk swirl & photon shimmer.
    disk.rotation.z=elapsed*.48;
    photonRing.material.opacity=.84+.14*sin(elapsed*3.1);

    // Periodic solar flares erupting from the Sun.
    flarePivot.rotation.y=elapsed*.08;
    let maxFlare=0;
    flares.forEach(f=>{
      const cyc=((elapsed+f.offset)%f.period)/f.period;
      if(cyc<.34) {
        const p=cyc/.34, env=sin(p*Math.PI);
        if(env>maxFlare) maxFlare=env;
        f.arm.visible=true;
        f.arc.scale.setScalar(.45+.95*env);
        f.mat.opacity=.88*env;
        f.burst.material.opacity=.72*env;
        f.burst.scale.setScalar(4+9*env);
      } else {
        f.arm.visible=false;
      }
    });
    events.flareIntensity=maxFlare;

    // Shooting meteors streaking across deep space.
    let maxMeteor=0, meteorProg=0;
    meteorPool.forEach(m=>{
      const cyc=((elapsed+m.offset)%m.period)/m.period;
      if(cyc<.22) {
        const p=cyc/.22;
        const env=sin(p*Math.PI);
        if(env>maxMeteor) { maxMeteor=env; meteorProg=p; }
        m.g.visible=true;
        m.g.position.lerpVectors(m.start,m.end,p);
        m.g.lookAt(m.end);
        m.tailMat.opacity=.88*env;
      } else {
        m.g.visible=false;
      }
    });
    events.meteorIntensity=maxMeteor;
    events.meteorProgress=meteorProg;

    // Crashing meteoroid striking planets with an expanding impact shockwave!
    const crashPeriod=9.5;
    const crashIdx=Math.floor(elapsed/crashPeriod)%impactTargets.length;
    const crashT=(elapsed%crashPeriod)/crashPeriod;
    const tgt=impactTargets[crashIdx];
    tmpDir.subVectors(tgt.from,tgt.center).normalize();
    tmpHit.copy(tgt.center).addScaledVector(tmpDir,tgt.r*1.02);
    if(crashT<.18) {
      const p=crashT/.18;
      crasher.visible=true;
      crasher.position.lerpVectors(tgt.from,tmpHit,p);
      crasher.lookAt(tmpHit);
      shockMat.opacity=0; impactFlash.material.opacity=0;
      events.impactIntensity=0;
    } else if(crashT<.38) {
      const p=(crashT-.18)/.2;
      crasher.visible=false;
      shockRing.position.copy(tmpHit);
      shockRing.lookAt(tgt.from);
      shockRing.scale.setScalar(.8+p*4.8);
      shockMat.opacity=(1-p)*.92;
      impactFlash.position.copy(tmpHit);
      impactFlash.scale.setScalar(2.4+p*7.2);
      impactFlash.material.opacity=(1-p)*.95;
      events.impactIntensity=(1-p)*(1-p);
    } else {
      crasher.visible=false;
      shockMat.opacity=0; impactFlash.material.opacity=0;
      events.impactIntensity=0;
    }

    ice.position.set(38-7*cos(a)-6*sin(a),2.8+1.4*sin(a),-12+6*cos(a)-7*sin(a));
    moon.position.set(28+8*cos(a),12+3*sin(a),42+7*sin(a));
    orbits.forEach(({obj,r,angle,y,speed},i)=>{
      const phase=angle+elapsed*speed;
      obj.position.set(r*cos(phase),y+.6*sin(phase*6),r*sin(phase));
      obj.rotation.set(i+a,i*3+elapsed*speed*22,a*.6);
      obj.updateMatrix();
      belt.setMatrixAt(i,obj.matrix);
    });
    belt.instanceMatrix.needsUpdate=true;
  }
  update(0,0);
  return {group,update,getEvents:()=>events,setTheme,
    getSkyFocus:()=>activeSpectacle?.group.userData.skyFocus};
}
