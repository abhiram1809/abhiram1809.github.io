// The sky is measured from the porch. Azimuth increases from north through east.
const {PI,sin,cos,sqrt}=Math, tau=2*PI;
const gold='#ffd878', ivory='#fff7ce', ink='#270e29';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{ const u=clamp(x); return u*u*(3-2*u); };
const envelope=(t,start,end,rise=1,fall=2)=>smooth((t-start)/rise)*smooth((end-t)/fall);
const seed=i=>{ const x=sin(i*137.37+4.7)*43758.55; return x-Math.floor(x); };

function path(c,d,fill,stroke,width=2) {
  const p=new Path2D(d);
  if(fill) { c.fillStyle=fill; c.fill(p); }
  if(stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
}
function dot(c,x,y,r,fill) {
  c.fillStyle=fill; c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(.35,color+'77'); g.addColorStop(1,color+'00');
  c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
}
function sparkle(c,x,y,r,color=ivory) {
  c.save(); c.translate(x,y); c.scale(r,r);
  path(c,'M0 -1 Q.08 -.08 .76 0 Q.08 .08 0 1 Q-.08 .08 -.76 0 Q-.08 -.08 0 -1',color);
  c.restore();
}
function picture(ctx,draw,res=512) {
  return ctx.texture(res,res,c=>{
    c.scale(res/512,res/512);
    c.lineCap=c.lineJoin='round';
    draw(c);
  });
}
function orbit(p,a,e,r=46) {
  return p.set(r*cos(e)*sin(a),1.85+r*sin(e),12-r*cos(e)*cos(a));
}
function face(node,a,e,r) {
  orbit(node.position,a,e,r);
  node.rotation.set(e,-a,0,'YXZ');
}
function stage(T) {
  const group=new T.Group();
  group.userData.skyFocus=new T.Vector3();
  return group;
}
const luminous={fog:false,toneMapped:false,transparent:true,depthWrite:false};
function panel(T,parent,map,size,order,additive=false) {
  const m=new T.MeshBasicMaterial({...luminous,map,
    blending:additive?T.AdditiveBlending:T.NormalBlending});
  const mesh=new T.Mesh(new T.PlaneGeometry(size,size),m);
  mesh.renderOrder=order;
  parent.add(mesh);
  return mesh;
}

// One dynamic point buffer per particle system. Each write reuses a single scratch vector.
function sparks({T,haloMap},parent,count,size,palette,order=3) {
  const geo=new T.BufferGeometry(), p=new T.Vector3(), color=new T.Color();
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const rgb=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const colors=palette.map(hex=>new T.Color(hex));
  geo.setAttribute('position',pos); geo.setAttribute('color',rgb);
  const points=new T.Points(geo,new T.PointsMaterial({...luminous,map:haloMap,size,
    vertexColors:true,blending:T.AdditiveBlending}));
  points.frustumCulled=false;
  points.renderOrder=order;
  parent.add(points);
  return (opacity,write)=>{
    points.visible=opacity>.001;
    if(!points.visible) return;
    points.material.opacity=opacity;
    for(let i=0;i<count;i++) {
      const brightness=write(p,i,i/count);
      pos.setXYZ(i,p.x,p.y,p.z);
      color.copy(colors[i%colors.length]).multiplyScalar(brightness);
      rgb.setXYZ(i,color.r,color.g,color.b);
    }
    pos.needsUpdate=rgb.needsUpdate=true;
  };
}

// Follow the local tangent from the eastern balcony up over the southern planets.
function flight(t,period) {
  return 1.08+.068*t+2.42*smooth((t-4)/(period-6));
}
function altitude(a) {
  return .41+.51*sin((a-1.25)*.86)+.06*sin(a*3-.9);
}
function wake(ctx,group,palette) {
  const dust=sparks(ctx,group,460,.54,palette);
  return (t,a,opacity,elevation)=>{
    dust(opacity,(p,i,u)=>{
      const angle=a-Math.min(.73,a-.39)*u;
      const spread=.005+u*.057;
      orbit(p,angle,elevation(angle)+spread*(sin(17*u+t+i%3)+(seed(i)-.5)*1.8),46+sin(i*38)*u);
      return (.5+.5*cos(i*5+4*t))*(1-u)**2;
    });
  };
}
function lanterns(ctx,group) {
  const rise=sparks(ctx,group,115,.68,[0xff9327,0xffd479,0xff6535]);
  return (t,a,opacity)=>rise(opacity,(p,i)=>{
    const v=(seed(i)+t*(.018+.01*seed(i+10)))%1;
    const spread=Math.min(.83,a-.39,tau-.39-a);
    orbit(p,a+spread*(2*seed(i+3)-1)+.03*sin(t+i),-.12+v*.99,51+18*seed(i+20));
    return sin(PI*v)*(.68+.28*cos(t*2+i));
  });
}

function paintSleigh(c) {
  // Sack, parcels, fur-trimmed coat, cap and flowing beard.
  path(c,'M75 311 Q25 237 129 185 L112 149 L161 167 L182 135 L173 192 Q233 230 215 310Z','#103d44',gold,5);
  path(c,'M106 190L178 193 M133 215Q89 229 89 265',null,'#6ee5aa',6);
  path(c,'M155 273L137 215L205 193L228 254Z','#992444',gold,4);
  path(c,'M175 205L194 259',null,gold,10);
  path(c,'M190 307Q182 190 265 171Q302 175 321 245L390 249L390 275L295 286Z','#da2434',gold,6);
  path(c,'M207 227Q218 186 260 182L292 217L247 236Z',ivory);
  dot(c,277,157,44,'#f59a67');
  path(c,'M225 151Q188 71 133 121Q185 18 298 100L315 125Z','#d52238',gold,4);
  path(c,'M225 151Q257 134 311 121',null,ivory,20);
  dot(c,132,117,15,ivory); dot(c,314,162,13,'#ff9960'); dot(c,296,149,4,ink);
  path(c,'M305 173Q341 174 334 220L348 230Q247 230 241 162Q269 181 305 173Z',ivory);
  path(c,'M312 179Q290 155 265 184L300 176Q323 191 330 175Z','#fff');
  path(c,'M343 248L354 274',null,ivory,16);
  // Gilt scrollwork and runners.
  path(c,'M27 234Q92 274 168 261Q239 310 313 276Q346 236 446 270Q411 360 351 365H112Q58 339 27 234Z','#a10931',gold,9);
  path(c,'M56 285Q174 337 273 310Q354 268 404 294L350 347H119Z','#581137');
  path(c,'M105 311Q167 369 205 324C211 290 168 306 189 322 M351 313Q327 363 252 326',null,gold,6);
  sparkle(c,229,324,29);
  path(c,'M144 368L124 403 M329 369L353 402 M49 391Q80 410 126 407H364C491 406 488 308 444 330Q428 345 451 354',null,gold,10);
  path(c,'M379 261L387 174L411 174',null,gold,5);
  glow(c,412,210,70,'#ff9418');
  path(c,'M396 192L412 173L428 192L423 228L401 228Z',ivory,gold,5);
}

function paintStag(c) {
  path(c,'M88 305Q25 279 36 248L103 269C138 230 235 262 268 260Q318 243 332 164L373 154L414 195L473 211L464 244L390 238Q351 357 275 336Q120 369 88 305Z','#37142c','#ffca69',7);
  path(c,'M280 312Q348 286 355 202L386 231Q353 329 280 312Z','#f3b461');
  path(c,'M340 188L287 171L272 137Q327 144 340 188Z',ink,gold,5);
  path(c,'M357 173Q277 116 213 106L168 63 M235 112L212 58 M282 122L263 68 M323 151L313 104 M363 166Q414 102 379 47 M394 108L430 73 M368 149L355 93',null,gold,10);
  path(c,'M310 223L361 249',null,'#ff4347',14);
  dot(c,329,249,10,gold); dot(c,396,197,6,ivory);
}

function christmas_newyear(ctx) {
  const {T}=ctx, group=stage(T), team=new T.Group();
  group.add(team);
  const sleigh=panel(T,team,picture(ctx,paintSleigh),9.6,5);
  sleigh.position.set(-8.4,-.45,0);
  const stag=picture(ctx,paintStag);
  const deer=Array.from({length:3},(_,i)=>{
    const o=panel(T,team,stag,5.65,5);
    o.position.x=-1.7+5.6*i;
    return o;
  });
  const nose=panel(T,team,ctx.haloMap,2.15,6,true);
  nose.material.color.set(0xff3021);
  const legs=new T.InstancedMesh(new T.CylinderGeometry(.072,.12,1,6),
    new T.MeshBasicMaterial({...luminous,color:0xc78d52}),24);
  legs.frustumCulled=false; legs.renderOrder=4; team.add(legs);
  const limb=new T.Object3D();
  function bone(i,x,y,z,angle,len) {
    limb.position.set(x+.5*len*sin(angle),y-.5*len*cos(angle),z);
    limb.scale.y=len;
    limb.rotation.z=angle;
    limb.updateMatrix();
    legs.setMatrixAt(i,limb.matrix);
  }
  const lineGeo=new T.BufferGeometry(), cord=new T.BufferAttribute(new Float32Array(3*49),3);
  lineGeo.setAttribute('position',cord);
  const reins=new T.Line(lineGeo,new T.LineBasicMaterial({...luminous,color:0xffbf55}));
  reins.frustumCulled=false; reins.renderOrder=6; team.add(reins);
  const trail=wake(ctx,group,[0xffcf58,0xffeb95,0xaadfff]);
  return {group,update(dt,elapsed,local,reduced) {
    const t=reduced?3:local%26, a=flight(t,26), e=altitude(a);
    const fade=envelope(t,1.5,25.8);
    face(team,a,e,46);
    group.userData.skyFocus.copy(team.position);
    team.visible=fade>0;
    trail(t,a-.234,fade,altitude);
    if(!team.visible) return;
    team.rotation.z=.12+.13*cos(a*2);
    sleigh.material.opacity=legs.material.opacity=reins.material.opacity=fade;
    let x0=-6.2, y0=-.32;
    for(let i=0;i<3;i++) {
      const o=deer[i], phase=t*5+i*1.8;
      o.position.y=.16*sin(phase)+.18*i;
      o.material.opacity=fade;
      for(let j=0;j<4;j++) {
        const front=j<2, side=j%2, stride=sin(phase+side*.65);
        const x=o.position.x+(front?.24:-1.44)+side*.13, y=o.position.y-.69;
        const angle=(front?1:-1)*(.52+.67*stride), k=8*i+2*j;
        bone(k,x,y,-.18*side,angle,.73);
        bone(k+1,x+.73*sin(angle),y-.73*cos(angle),-.18*side,angle-(front?.8:-.6)*(1-stride),.74);
      }
      const x1=o.position.x+.77, y1=o.position.y+.11;
      for(let j=0;j<=16;j++) {
        const f=j/16;
        cord.setXYZ(i*16+j,x0+(x1-x0)*f,y0+(y1-y0)*f-.38*sin(PI*f),.16);
      }
      x0=x1; y0=y1;
    }
    nose.position.set(deer[2].position.x+2.34,deer[2].position.y+.33,.2);
    nose.material.opacity=fade*(.9+.1*sin(4*t));
    cord.needsUpdate=legs.instanceMatrix.needsUpdate=true;
  }};
}

// Layered wisps and stars are painted just once. The veils can then turn independently.
function veil(c,palette) {
  c.globalCompositeOperation='lighter';
  for(let i=0;i<380;i++) {
    const a=seed(i)*tau, r=165*sqrt(seed(i+81)), spread=10+seed(i+1)*46;
    c.globalAlpha=.03+.08*seed(i+32);
    glow(c,256+r*cos(a),256+r*sin(a)*.65+30*sin(3*a+r*.03),spread,palette[i%3]);
  }
  for(let i=0;i<1200;i++) {
    const a=i*2.4,r=236*sqrt(seed(i)),x=256+r*cos(a),y=256+r*sin(a);
    c.globalAlpha=(.25+.7*seed(i+43))*(1-r/246);
    if(i%23===0) sparkle(c,x,y,4+8*seed(i+27));
    else dot(c,x,y,.4+seed(i+7),ivory);
  }
  c.globalAlpha=1;
}

function rosette(c) {
  c.translate(256,256);
  for(let i=0;i<8;i++) {
    c.rotate(PI/4);
    path(c,'M0 -238L61 -148L0 -62L-61 -148Z M0 -238L0 -62 M-61 -148L61 -148',null,gold,2.2);
    path(c,'M0 -238L148 -61L61 148L-148 61Z',null,'#ffecb5',1.3);
    path(c,'M0 -218Q-24 -166 0 -128Q24 -166 0 -218Z',null,'#79f8dc',2);
    for(const [x,y] of [[0,-238],[61,-148],[0,-62]]) {
      glow(c,x,y,17,'#ffab37'); sparkle(c,x,y,11);
    }
  }
}
function hilal(c) {
  glow(c,256,254,235,'#127899');
  c.save();
  c.beginPath(); c.arc(251,251,160,0,tau);
  c.clip();
  const g=c.createLinearGradient(93,122,392,386);
  g.addColorStop(0,'#ffca52'); g.addColorStop(.43,'#ffface'); g.addColorStop(.8,'#ffdea0'); g.addColorStop(1,'#ff991b');
  c.fillStyle=g; c.fillRect(0,0,512,512);
  for(let i=0;i<640;i++) dot(c,80+seed(i)*342,80+seed(i+9)*342,seed(i+18)*5,'#c17a222a');
  c.globalCompositeOperation='destination-out';
  dot(c,312,209,151,'#fff');
  c.restore();
  sparkle(c,309,223,44); glow(c,309,223,49,'#ffbd3d'); sparkle(c,309,223,32);
}
function eid_starlight(ctx) {
  const {T}=ctx, group=stage(T), sky=new T.Group();
  group.add(sky);
  const mist=panel(T,sky,picture(ctx,c=>veil(c,['#165aea','#18bdad','#0263a2']),768),55,1,true);
  const filigree=picture(ctx,rosette,1024);
  const outer=panel(T,sky,filigree,34,2,true), inner=panel(T,sky,filigree,23,3,true);
  const crescent=panel(T,sky,picture(ctx,hilal,768),21,4);
  const gems=sparks(ctx,sky,24,1.4,[0xffdf78,0xf9ffed,0x8fffee],5);
  const embers=lanterns(ctx,group);
  return {group,update(dt,elapsed,local,reduced) {
    const t=reduced?4:local%28, opacity=envelope(t,1.5,27.9,1.6,3);
    const a=1.24+.024*(t-3)+1.87*smooth((t-8)/18);
    face(sky,a,.41+.45*sin(PI*smooth((t-4)/22)),49);
    group.userData.skyFocus.copy(sky.position);
    sky.visible=opacity>0;
    mist.material.opacity=opacity*.82;
    outer.material.opacity=opacity*.8; inner.material.opacity=opacity*.63;
    crescent.material.opacity=opacity;
    outer.rotation.z=t*.043; inner.rotation.z=-t*.067;
    gems(opacity,(p,i)=>{
      const angle=i*PI/4+(i<16?outer:inner).rotation.z+(i>=8&&i<16?PI/8:0);
      const r=i<8?15.8:i<16?10.63:10.69;
      p.set(r*cos(angle),r*sin(angle),.1);
      return .46+.44*sin(2*t+i*7);
    });
    embers(t,a,opacity);
  }};
}

function chakra(c) {
  c.translate(256,256);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<1440;i++) {
    const u=seed(i)*.96, a=i%4*PI/2+u*4+seed(i+7)*.37;
    dot(c,201*u*cos(a),201*u*sin(a),seed(i+1)*1.6+.45,i%2?'#fffbb4b0':'#f7743990');
  }
  for(let i=0;i<32;i++) {
    c.rotate(PI/16);
    path(c,'M0 -209 Q21 -224 19 -242 Q-22 -222 -19 -209Z','#f98b2866',gold,1.5);
    path(c,'M0 -200 Q-24 -150 0 -88 Q24 -150 0 -200L0 -88',null,'#ffb440b0',1.25);
    sparkle(c,0,-200,7);
  }
  for(const r of [90,97,192,201,209]) {
    c.strokeStyle=gold; c.lineWidth=r===201?3:1.4;
    c.beginPath(); c.arc(0,0,r,0,tau); c.stroke();
  }
}

function vishnu(c) {
  // Half paths mirror around the tilak; the constellations are clipped to the robe and face.
  c.translate(256,0);
  const skin=c.createLinearGradient(0,149,0,443);
  skin.addColorStop(0,'#0a1447'); skin.addColorStop(.48,'#334ba0'); skin.addColorStop(1,'#130d43');
  const body='M-61 180Q-76 161 -89 222L-77 270Q-66 278 -54 249L-40 265L-41 302Q-45 319 -121 331Q-190 337 -215 460H215Q190 337 121 331Q45 319 41 302L40 265L54 249Q66 278 77 270L89 222Q76 161 61 180Z';
  const face='M0 123Q77 117 70 198L60 251Q56 274 18 295Q0 303 -18 295Q-56 274 -60 251L-70 198Q-77 117 0 123Z';
  const mirrored=draw=>{for(const s of [-1,1]) { c.save(); c.scale(s,1); draw(); c.restore(); }};
  mirrored(()=>{
    path(c,'M37 132Q108 134 98 220Q89 279 152 315Q88 317 57 292L18 226Z','#110e38','#a58066');
    path(c,'M88 224Q80 285 128 305M92 236Q93 257 135 277',null,'#9861ac',1.6);
  });
  path(c,body,skin,gold,3);
  path(c,face,skin,'#a9e6ff',2);
  c.save();
  c.clip(new Path2D(body+face));
  glow(c,-43,224,74,'#3555b0'); glow(c,88,373,95,'#763793');
  for(let i=0;i<1650;i++) {
    const x=seed(i)*440-220,y=144+318*seed(i+60);
    if(y<270 && Math.abs(x)<44) continue;
    dot(c,x,y,.35+seed(i+6),i%4?'#cff9ff9c':gold);
  }
  c.restore();
  mirrored(()=>{
    // Arched brows, lowered eyelids, earrings, layered chains and shoulder silk.
    path(c,'M9 209Q28 185 58 204Q31 196 9 213Z','#0d1239');
    path(c,'M11 218Q30 226 53 211Q38 234 11 218Z',ivory);
    path(c,'M8 213L7 241L14 248L4 251',null,'#97dbed',1.6);
    path(c,'M65 249Q39 294 70 305Q102 294 65 249Z','#d08222',gold,3);
    dot(c,69,286,9,'#2de3d0'); dot(c,69,309,5,ivory);
    path(c,'M174 347Q153 413 205 463L70 475L132 332Z','#b44543',gold,4);
    path(c,'M125 333Q105 409 0 434M114 328Q94 395 0 420M145 344Q117 429 0 447',null,gold,3);
    for(let i=0;i<18;i++) {
      const a=i*PI/36;
      dot(c,106*cos(a),330+76*sin(a),4,i%2?gold:ivory);
    }
    path(c,'M92 323Q67 385 0 386L0 360Q51 360 68 318Z','#aa571c',gold,3);
    for(let j=0;j<7;j++) dot(c,12*j,373-j*j,4,'#65edd3');
  });
  path(c,'M-15 173Q-13 203 0 207Q13 203 15 173',null,ivory,5);
  path(c,'M0 165L4 188L0 198L-4 188Z','#ff6c36');
  path(c,'M-20 264Q-8 257 0 260Q8 257 20 264Q0 278 -20 264Z','#ab5779');
  path(c,'M-19 264Q0 268 19 264',null,ivory,1.5);
  // Tapered mukuta with engraved bands and inset gems.
  path(c,'M-76 186L-82 142L-60 138L-62 110L-39 102L-43 81L-17 65L0 22L17 65L43 81L39 102L62 110L60 138L82 142L76 186Q0 152 -76 186Z','#995219',gold,4);
  mirrored(()=>{
    path(c,'M0 43Q13 100 69 158L58 167Q14 127 0 43Z','#ffb334',ivory);
    for(let i=0;i<3;i++) {
      const x=40+i*20,y=88+28*i;
      path(c,`M0 ${y-12}Q${x/2} ${y-12} ${x} ${y}`,null,gold,5);
      for(let j=1;j<=4;j++) dot(c,x*j/5,y-6+9*(j/5)**2,3.6,ivory);
    }
    path(c,'M0 151Q42 141 76 167',null,ivory,4);
  });
  path(c,'M0 104Q40 140 0 169Q-40 140 0 104Z','#11afc8',gold,5);
  sparkle(c,0,135,16); sparkle(c,0,30,25);
  dot(c,0,401,15,gold); dot(c,0,401,10,'#37dcd3'); sparkle(c,0,402,9);
  const fade=c.createLinearGradient(0,379,0,458);
  fade.addColorStop(0,'#0000'); fade.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-out';
  c.fillStyle=fade; c.fillRect(-256,379,512,134);
}

function rama(c) {
  c.shadowBlur=12; c.shadowColor='#eda437';
  path(c,'M127 260L33 82L72 69L156 222Z','#561f37',gold,4);
  path(c,'M102 91Q63 81 93 52Q119 36 136 76Q178 75 170 126L187 137L167 141L159 166L143 164L155 187L244 187L359 173L362 197L237 220L176 215L155 281L210 361L337 418L357 450L184 406L113 336L83 438L30 461L50 428L65 324L88 264L74 205L92 153L114 159L112 139Q85 129 102 91Z','#243778',gold,5);
  path(c,'M102 92Q88 146 58 168Q102 165 121 133L139 98L169 92',ink,gold,4);
  path(c,'M81 267Q52 292 49 363L116 340L171 397L238 382L158 267Z','#db641e',gold,4);
  path(c,'M60 322L141 283L94 344M112 338L156 280L183 377',null,ivory,3);
  path(c,'M332 19Q447 140 353 183Q444 231 342 415',null,ivory,9);
  for(const [x,y] of [[332,19],[342,415],[354,183],[87,268],[95,66]]) sparkle(c,x,y,19);
}
function ravana(c) {
  c.shadowBlur=10; c.shadowColor='#ff380c';
  // Mantle, shoulder guards and gilded armour turned toward the archer.
  path(c,'M111 452L143 346L67 366L18 288L59 268L98 301L134 253L52 214L256 136L460 214L394 251L480 313L417 332L449 452Z','#250e2a','#ff6040',7);
  path(c,'M101 302L162 232L391 241L473 312L408 302L373 418L141 418L152 300Z','#541333','#ff9840',5);
  path(c,'M132 261Q229 352 399 251M146 282Q219 383 388 280M147 387L228 364L376 387M31 307L68 288',null,gold,6);
  for(let j=0;j<11;j++) dot(c,164+j*20,306+31*sin(j*PI/10),5,ivory);
  sparkle(c,227,329,36,'#ffb44c');
  // Ten separately crowned heads, rising to a central pair.
  for(let j=0;j<10;j++) {
    const i=j%5, s=j<5?-1:1;
    c.save(); c.translate(256+s*(4.5-i)*48,203-i*13); c.rotate(s*(4-i)*.04);
    c.scale(.82+.04*i,1.12);
    path(c,'M-23 -14L-23 19L0 40L23 19L23 -14L26 -49L12 -40L0 -74L-12 -40L-26 -49Z','#2c1028','#ff6932',5);
    path(c,'M-23 -14L23 -14M-20 -5L-7 2M15 -5L2 2',null,ivory,5);
    sparkle(c,0,-35,12,gold);
    path(c,'M0 15Q-9 6 -22 16Q-23 27 0 17Q23 27 22 16Q9 6 0 15',null,'#ff784a',3);
    c.restore();
  }
}
function diwali(ctx) {
  const {T}=ctx, group=stage(T), deity=new T.Group(), archer=new T.Group(), target=new T.Group();
  group.add(deity,archer,target);
  // Leave a margin beyond the eave at the left of the eastern vista.
  const left=1.14, right=1.74;
  face(deity,1.25,.4,51); face(archer,left,.4,46); face(target,right,.4,46);
  const cloud=panel(T,deity,picture(ctx,c=>veil(c,['#7841e7','#296bef','#f48931']),1024),54,1,true);
  const ring=panel(T,deity,picture(ctx,chakra,1024),28,2,true);
  ring.position.y=4.7;
  const figure=panel(T,deity,picture(ctx,vishnu,1024),30,3);
  const rays=panel(T,deity,picture(ctx,c=>{
    c.translate(256,256);
    for(let i=0;i<116;i++) {
      c.rotate(tau/116);
      const length=170+81*seed(i);
      path(c,`M-1 -87L0 -${length}L1 -87Z`,i%3?'#ffcf7644':'#ffb84e99');
    }
  }),43,1,true);
  rays.position.y=4.7;
  const glitter=sparks(ctx,deity,360,.62,[0xffcc79,0x96dfff,0xfff3b7],5);
  const hero=panel(T,archer,picture(ctx,rama,768),19,3);
  // Articulate the drawing arm in the archer's local plane. The nock and string
  // share a position until release, then the arrow takes its own celestial orbit.
  const arm=new T.InstancedMesh(new T.CylinderGeometry(.24,.31,1,8),
    new T.MeshBasicMaterial({...luminous,color:0xffcf69}),2);
  const joint=new T.Object3D();
  arm.renderOrder=4; arm.frustumCulled=false;
  const bowGeo=new T.BufferGeometry();
  const cord=new T.Float32BufferAttribute([2.82,8.8,0, 0,0,0, 3.19,-5.9,0],3);
  bowGeo.setAttribute('position',cord);
  const string=new T.Line(bowGeo,new T.LineBasicMaterial({...luminous,color:0xffc248}));
  string.renderOrder=4; string.frustumCulled=false;
  archer.add(arm,string);
  function drawArm(x,y) {
    const dx=x+4.1, dy=y-1.86, d=Math.hypot(dx,dy);
    const h=sqrt(Math.max(0,3.7**2-d*d/4));
    const ex=-4.1+dx/2-dy*h/d, ey=1.86+dy/2+dx*h/d;
    for(let i=0;i<2;i++) {
      const px=i?x:-4.1, py=i?y:1.86;
      joint.position.set((ex+px)/2,(ey+py)/2,.1);
      joint.scale.y=Math.hypot(ex-px,ey-py);
      joint.rotation.z=Math.atan2(px-ex,ey-py);
      joint.updateMatrix(); arm.setMatrixAt(i,joint.matrix);
    }
    arm.instanceMatrix.needsUpdate=true;
  }
  const enemy=panel(T,target,picture(ctx,ravana,768),21,3);
  const arrow=panel(T,group,picture(ctx,c=>{
    glow(c,322,256,127,'#ff952e');
    path(c,'M8 256L367 246L342 216L466 256L342 296L367 266Z',ivory,gold,5);
    sparkle(c,391,256,45);
  }),11,5,true);
  const fire=sparks(ctx,group,300,.84,[0xff801a,0xffbb35,0xfff6a2],4);
  const burst=sparks(ctx,target,720,.69,[0xffae3d,0xffea82,0xff7541,0xffefc2],5);
  const flash=panel(T,target,ctx.haloMap,28,6,true);
  flash.material.color.set(0xffbc53);
  // The leading tip reaches the breastplate at the end of the arc.
  const span=right-left-.125;
  const az=u=>left+.025+span*u, elevation=u=>.465-.075*u+.077*sin(u*PI);
  return {group,update(dt,elapsed,local,reduced) {
    const t=reduced?5:local%30;
    const reveal=envelope(t,1.55,13,2.35,3);
    deity.visible=reveal>0;
    figure.material.opacity=ring.material.opacity=reveal;
    cloud.material.opacity=.83*reveal; rays.material.opacity=.66*reveal;
    ring.rotation.z=t*.096; rays.rotation.z=-t*.06;
    glitter(reveal,(p,i,u)=>{
      const r=(.5+seed(i))*9*(1+.74*(1-reveal));
      p.set(r*cos(u*tau*7),r*sin(u*tau*7)+2,1);
      return (.5+.48*sin(3*t+i))*(1-.6*reveal);
    });
    hero.material.opacity=arm.material.opacity=string.material.opacity=envelope(t,12.5,28.7,1.35,2.7);
    archer.visible=hero.material.opacity>0;
    const draw=smooth((t-13)/4.5), handX=-3.35-.85*draw, handY=3.16+.41*draw;
    const release=smooth((t-17.5)/.17);
    if(archer.visible) {
      drawArm(handX,handY);
      cord.setXYZ(1,handX+(3-handX)*release,handY-release*1.1,.1);
      cord.needsUpdate=true;
    }
    target.visible=t>12.5 && t<28.5;
    enemy.material.opacity=envelope(t,12.5,21.6,1.65,.6);
    const u=clamp((t-17.5)/3);
    const azimuth=az(u), elev=elevation(u);
    // Hold both silhouettes in the same composition even during the arrow flight.
    const duel=envelope(t,11,30,1.6,1.6);
    orbit(group.userData.skyFocus,1.25+duel*((left+right)/2-1.25),.4);
    arrow.visible=t>12.5 && t<20.85;
    arrow.material.opacity=hero.material.opacity*(1-smooth((t-20.5)/.35));
    face(arrow,azimuth,elev,46);
    arrow.translateX(handX+4.2); arrow.translateY(handY-3.57);
    const slope=Math.atan2(.077*PI*cos(PI*u)-.075,span*cos(elev));
    arrow.rotation.z=-.1+release*(slope+.1);
    fire(envelope(t,17.5,21,.15,.48),(p,i,v)=>{
      const f=Math.max(0,u-v*.42);
      orbit(p,az(f),elevation(f)+.032*v*sin(i),46+1.2*v*cos(i));
      return (1-v)*(.6+.4*sin(i+t*6));
    });
    flash.material.opacity=envelope(t,20.5,21.65,.22,.9);
    burst(envelope(t,21,28.5,.28,2.5),(p,i)=>{
      // Twelve samples along each ballistic streamer form tapering, falling trails.
      const branch=Math.floor(i/12), v=(i%12)/12;
      const age=Math.max(0,t-21-v*.6);
      const r=(1-Math.exp(-age*.9))*(6+6*seed(branch));
      p.set(r*cos(2.4*branch),r*sin(2.4*branch)-age*age*.34,r*.36*cos(branch));
      return (1-v)*(.7+.3*sin(i+t*4));
    });
  }};
}

function dragonHead(c) {
  // Swept antlers, flame mane, long muzzle and tapering whiskers.
  path(c,'M246 218Q192 69 61 76L132 64L101 17Q171 87 213 93L201 49L245 104L271 68L253 133L288 199Z','#ffb428',ivory,6);
  path(c,'M211 235Q131 102 21 164L95 207L14 246L112 273L31 352L141 334L87 409L230 353L328 279Z','#b8141b',gold,7);
  path(c,'M212 224L75 167L150 244L69 253L169 278L89 324L236 303',null,'#ff7e19',13);
  path(c,'M206 206Q265 123 355 212L381 249Q429 225 461 273L458 308L340 295L419 349L398 379L305 359L196 294Z','#bd1727',gold,7);
  path(c,'M329 288L451 306L441 341L418 304L405 320L397 303L376 315Z',ivory);
  path(c,'M281 328Q307 350 396 364Q346 385 347 452L310 400L250 443L273 384L205 407Z','#fb852d',gold,5);
  path(c,'M326 279Q235 232 175 300Q115 375 48 277Q85 368 161 354Q247 284 326 279Z','#ffca4e');
  path(c,'M373 278C447 200 390 122 498 97C382 124 420 188 344 268M391 316C462 326 485 426 398 428Q336 422 380 389',null,ivory,5);
  path(c,'M223 201Q261 219 324 207L292 181Q203 194 173 136Z',gold,ivory,4);
  path(c,'M257 219Q284 265 333 239L318 218Z',ink,ivory,5);
  dot(c,299,232,13,'#7fffc7'); dot(c,302,232,6,ink); dot(c,432,267,9,ink);
  sparkle(c,299,232,19);
}

// A swept, tapered tube keeps the scale rows attached as the spine undulates in 3D.
function dragonBody(ctx,group) {
  const {T}=ctx, rows=64, sides=12;
  const map=picture(ctx,c=>{
    const g=c.createLinearGradient(0,0,0,512);
    for(const [y,color] of [[0,'#ff9812'],[.2,'#d82525'],[.38,'#8b0625'],[.5,'#ffb136'],[.8,'#dd2130'],[1,'#ff9812']]) g.addColorStop(y,color);
    c.fillStyle=g; c.fillRect(0,0,512,512);
  c.strokeStyle='#ffcf65'; c.lineWidth=2;
    for(let j=0;j<16;j++) for(let i=0;i<25;i++) {
      c.beginPath(); c.arc(21*i+(j%2)*10,32*j+16,15,-PI/2,PI/2); c.stroke();
    }
  },1024);
  const geo=new T.BufferGeometry(), uv=[], index=[];
  for(let i=0;i<=rows;i++) for(let j=0;j<=sides;j++) {
    uv.push(i/rows,j/sides);
    if(i===rows||j===sides) continue;
    const k=i*(sides+1)+j, next=k+sides+1;
    index.push(k,next,k+1,next,next+1,k+1);
  }
  const pos=new T.BufferAttribute(new Float32Array(uv.length*1.5),3).setUsage(T.DynamicDrawUsage);
  geo.setIndex(index); geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); geo.setAttribute('position',pos);
  const body=new T.Mesh(geo,new T.MeshBasicMaterial({...luminous,map}));
  const spines=new T.InstancedMesh(new T.ConeGeometry(.41,1.2,5),
    new T.MeshBasicMaterial({...luminous,color:0xffad29}),rows/2);
  body.frustumCulled=spines.frustumCulled=false;
  body.renderOrder=3; spines.renderOrder=2; group.add(body,spines);
  const spine=Array.from({length:rows+1},()=>new T.Vector3());
  const forward=new T.Vector3(), up=new T.Vector3(), towards=new T.Vector3(), v=new T.Vector3();
  const eye=new T.Vector3(0,1.85,12), yAxis=new T.Vector3(0,1,0), fin=new T.Object3D();
  return (opacity,pointAt)=>{
    body.visible=spines.visible=opacity>0;
    if(!body.visible) return;
    body.material.opacity=spines.material.opacity=opacity;
    for(let i=0;i<=rows;i++) pointAt(spine[i],i/rows);
    for(let i=0;i<=rows;i++) {
      const r=1.58*(1-.96*(i/rows)**2);
      forward.subVectors(spine[Math.max(i-1,0)],spine[Math.min(i+1,rows)]).normalize();
      towards.subVectors(eye,spine[i]);
      up.crossVectors(towards,forward).normalize();
      towards.crossVectors(forward,up);
      for(let j=0;j<=sides;j++) {
        const angle=tau*j/sides;
        v.copy(spine[i]).addScaledVector(up,r*cos(angle)).addScaledVector(towards,r*sin(angle));
        pos.setXYZ(i*(sides+1)+j,v.x,v.y,v.z);
      }
      if(i%2===0 && i<rows) {
        fin.position.copy(spine[i]).addScaledVector(up,r*1.18);
        fin.quaternion.setFromUnitVectors(yAxis,v.copy(up).addScaledVector(forward,-.65).normalize());
        fin.scale.setScalar(r*.79); fin.updateMatrix();
        spines.setMatrixAt(i/2,fin.matrix);
      }
    }
    pos.needsUpdate=spines.instanceMatrix.needsUpdate=true;
  };
}
function lunar_newyear(ctx) {
  const {T}=ctx, group=stage(T);
  const head=panel(T,group,picture(ctx,dragonHead,768),8.1,5);
  const pearl=panel(T,group,picture(ctx,c=>{
    glow(c,256,256,249,'#ff7226'); glow(c,256,256,148,'#ffbd33');
    dot(c,256,256,48,gold); dot(c,248,246,36,ivory);
    sparkle(c,231,230,89,'#fff');
  }),8,6,true);
  const body=dragonBody(ctx,group);
  const embers=lanterns(ctx,group), trail=wake(ctx,group,[0xf73221,0xff931e,0xffda75]);
  return {group,update(dt,elapsed,local,reduced) {
    const t=reduced?3:local%27, a=flight(t,27), fade=envelope(t,1.6,26.95,1.15);
    const wave=angle=>altitude(a)+.082*sin(15*(angle-a)-1.77*t)+.03*sin(7*angle+t*2);
    const lead=a+.29;
    orbit(group.userData.skyFocus,a,altitude(a));
    face(head,lead,wave(lead),46);
    head.rotation.z=.24*cos(15*(lead-a)-1.77*t);
    face(pearl,lead+.157,wave(lead)+.056*sin(2*t),46);
    pearl.rotation.z=t;
    head.visible=pearl.visible=fade>0;
    head.material.opacity=pearl.material.opacity=fade;
    body(fade,(p,u)=>orbit(p,lead-.022-.68*u,wave(lead-.022-.68*u),46+2*sin(8*u)*sin(t)));
    trail(t,lead-.702,fade,wave);
    embers(t,a,fade);
  }};
}

export const MYTHIC_SPECTACLES = { christmas_newyear, diwali, eid_starlight, lunar_newyear };
