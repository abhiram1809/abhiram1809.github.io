import * as T from '../vendor/three.module.min.js';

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

  const giant=planet(38,3.6,-12,4.4,'gas',[0x61334b,0xb76349,0xe7a76e,0xffe1b3,0xfff3db]);
  giant.rotation.order='ZXY';
  giant.rotation.z=.29;
  giant.rotation.x=-.33;
  const rings=new T.RingGeometry(1.21,1.91,160);
  const pos=rings.attributes.position;
  for(let i=0;i<pos.count;i++)
    rings.attributes.uv.setXY(i,.5,(Math.hypot(pos.getX(i),pos.getY(i))-1.21)/.7);
  const bands=texture(8,512,c=>{
    for(let i=0;i<512;i++) {
      if((i>322&&i<353)||(i>420&&i<427)) continue;
      c.globalAlpha=(.42+.3*random()+.21*sin(i*.083))*Math.min(1,i/60,(512-i)/38);
      c.fillStyle=i<322?'#ffdbac':'#e8b097';
      c.fillRect(0,i,8,1);
    }
  });
  place(new T.Mesh(rings,new T.MeshBasicMaterial({map:bands,side:T.DoubleSide,
    transparent:true,depthWrite:false,fog:false})),0,0,0,giant).rotation.x=Math.PI/2;
  const ice=planet(32,2.4,-6,1.15,'rock',[0x096994,0x61d9fa,0xebffff],.55);
  aura(ice,0x4deeff,4,.6);
  const dwarf=planet(52,5.2,-5.5,1.55,'fire',fire,1.25);
  aura(dwarf,0xff9852,8,.85);
  const ocean=planet(28,12,42,5.4,'ocean',[0x071843,0x12478a,0x119597,0x77ccaf,0xeaffff]);
  aura(ocean,0x55cfff,3.1,.42);
  const moon=planet(36,12,42,.85,'rock',[0x53566e,0xdedbeb]);
  planet(-26,4,24,3.6,'rock',[0x48192f,0xa63526,0xe96b32,0xffbb62]);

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
  function update(dt,elapsed) {
    starlight.uniforms.time.value=elapsed;
    bodies.forEach((body,i)=>body.rotation.y+=dt*(.025+i*.006));
    const a=elapsed*.065;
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
  return {group,update};
}
