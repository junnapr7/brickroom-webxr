/* Original toy-room geometry: all scenery is rendered locally, in both eyes. */
function makeRoom(T,renderer){
  const scene=new T.Scene(),room=new T.Group(),decor=new T.Group();
  scene.background=new T.Color(0xece3cb);scene.add(room);room.add(decor);
  const palette=[0x81c4ae,0xf4bc60,0xe99279,0x94c4ce,0xb9a6ca];
  const mint=0x86bdae,cream=0xffeccc,wood=0xc69465,pine=0xecd0a2,green=0x38695f,ink=0x394d48;
  const mats=new Map(),geos=new Map(),batches=new Map(),dummy=new T.Object3D();
  const pitch=.17,deckTilt=new T.Matrix4().makeTranslation(0,-.42,-1.75).multiply(new T.Matrix4().makeRotationX(pitch)).multiply(new T.Matrix4().makeTranslation(0,.42,1.75));let onDeck=false;
  const mat=(c)=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}));return mats.get(c);};
  function rounded(w,h,d,r){
    r=Math.max(.001,Math.min(r,w*.48,h*.48,d*.48));const key=[w,h,d,r].map(n=>n.toFixed(3)).join('/');
    if(geos.has(key))return geos.get(key);
    // Subdivide only the bevels; long flat faces keep a constant physical radius.
    const geo=new T.BoxGeometry(1,1,1,7,7,7),pos=geo.attributes.position,norm=geo.attributes.normal;
    const a=[w/2,h/2,d/2],v=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
    const map=(x,l)=>{const k=Math.round((x+.5)*7);return k<=3?-l+r*k/3:l-r*(7-k)/3;};
    for(let i=0;i<pos.count;i++){v.set(map(pos.getX(i),a[0]),map(pos.getY(i),a[1]),map(pos.getZ(i),a[2]));c.set(...[v.x,v.y,v.z].map((x,j)=>T.MathUtils.clamp(x,-a[j]+r,a[j]-r)));n.copy(v).sub(c).normalize();v.copy(c).addScaledVector(n,r);pos.setXYZ(i,v.x,v.y,v.z);norm.setXYZ(i,n.x,n.y,n.z);}
    geos.set(key,geo);return geo;
  }
  const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,16,12),cyl=new T.CylinderGeometry(1,1,1,24),cone=new T.CylinderGeometry(.82,1,1,24),pot=new T.CylinderGeometry(1,.77,1,24);
  function add(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
    const key=g.uuid;if(!batches.has(key))batches.set(key,{g,list:[]});dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();const matrix=dummy.matrix.clone();if(onDeck)matrix.premultiply(deckTilt);batches.get(key).list.push([matrix,new T.Color(c)]);
  }
  const box=(x,y,z,w,h,d,c,r=0,rx=0,ry=0,rz=0)=>r?add(rounded(w,h,d,r),c,x,y,z,1,1,1,rx,ry,rz):add(cube,c,x,y,z,w,h,d,rx,ry,rz);
  const ball=(x,y,z,rx,ry,rz,c,tilt=0)=>add(sphere,c,x,y,z,rx,ry,rz,0,0,tilt);
  const cylinder=(x,y,z,r,h,c,g=cyl,rx=0)=>add(g,c,x,y,z,r,h,r,rx);
  // Open diorama with two walls, wainscoting, floorboards and window.
  box(0,-1.47,-3.48,6.45,.16,4.65,cream,.07);
  for(let iz=0;iz<13;iz++)for(let ix=0;ix<5;ix++){
    const z=-5.67+iz*.35,x=-2.54+ix*1.27;
    box(x,-1.373,z,1.26,.04,.343,[0xd0a477,0xd8af81,0xe0b98b,0xd3ad81][(iz*3+ix)%4],.009);
  }
  box(0,.04,-5.82,6.48,2.96,.14,0xffefcf);box(-3.21,.04,-3.5,.14,2.96,4.66,0xf5e5c4);
  box(0,-.88,-5.70,6.33,.91,.09,mint);box(-3.11,-.88,-3.53,.09,.91,4.42,mint);
  for(let i=0;i<17;i++)box(-3.03+i*.38,-.9,-5.633,.022,.83,.04,0x70aa9b);
  for(let i=0;i<12;i++)box(-3.047,-.9,-5.60+i*.38,.04,.83,.024,0x70aa9b);
  box(0,-.40,-5.63,6.28,.09,.14,0xa2cfc1,.02);box(-3.05,-.40,-3.51,.14,.09,4.48,0xa2cfc1,.02);
  box(0,1.54,-5.8,6.53,.12,.23,cream,.022);box(-3.2,1.54,-3.5,.22,.12,4.75,cream,.022);
  // Recessed mint window, pale sky, distant hills, muntins and slatted blind.
  box(.60,.52,-5.68,2.72,1.56,.14,green,.03);box(.60,.52,-5.59,2.60,1.44,.06,0xb9dcd3);
  for(let i=0;i<5;i++)ball(-.42+i*.48,.14+.08*Math.sin(i),-5.54,.36,.16,.035,[0x99c5ae,0xaacaac][i%2]);
  for(const x of [-.74,.60,1.94])box(x,.51,-5.47,.065,1.61,.10,mint,.013);
  for(const y of [-.27,.50,1.30])box(.60,y,-5.47,2.75,.074,.11,mint,.012);
  for(let i=0;i<4;i++)box(.60,1.28-i*.079,-5.39,2.73,.045,.12,0xe6d7b3,.012,-.17);
  box(.60,-.31,-5.46,2.93,.11,.32,pine,.026);
  // Framed botanical prints on the side wall, drawn as low-relief toy shapes.
  for(let i=0;i<2;i++){
    const z=-3.15+i*.62,y=.58-i*.17;
    box(-3.095,y,z,.065,.62,.45,wood,.014);box(-3.054,y,z,.021,.55,.38,0xf8eccd,.009);
    box(-3.036,y-.046,z,.012,.30,.012,green);
    for(let j=0;j<4;j++){const side=j%2===0?-1:1;add(sphere,[0x72987c,0x9db079][i],-3.025,y-.09+j*.058,z+side*.045,.012,.058,.03,side*.68,0,0);}
    add(sphere,i?0xd88f70:0xe9b45e,-3.023,y+.134,z,.014,.047,.047);
  }
  // Low bookcase, individual book jackets and spines.
  const bookC=[0x678d89,0xd79b71,0xe2c285,0xabafa0,0x71888c,0xe8cc9f,0xb58d86];
  box(-2.37,-.46,-5.37,1.03,1.78,.13,0xbc936c);
  for(const x of [-2.92,-1.82])box(x,-.46,-5.21,.095,1.83,.51,pine,.022);
  for(const y of [-1.31,-.77,-.20,.43])box(-2.37,y,-5.19,1.20,.084,.56,pine,.022);
  for(let row=0;row<3;row++)for(let i=0;i<7;i++){
    const x=-2.81+i*.14,y=-1.25+row*.555,h=.29+.11*(.5+.5*Math.sin(i*7+row));const c=bookC[(i+row*2)%7];
    box(x,y+h/2,-5.11,.105,h,.27,c,.013,0,0,(i===6?-.13:0));box(x,y+h*.22,-4.969,.08,.017,.011,cream);
  }
  // Rounded two-seat sofa and cushions.
  const sofa=0xaac186;
  for(const x of [.43,1.87])for(const z of [-5.05,-4.52])cylinder(x,-1.22,z,.065,.25,wood);
  box(1.15,-.93,-4.80,1.88,.35,.74,sofa,.14);box(1.15,-.62,-5.10,1.66,.59,.24,sofa,.11);
  for(const x of [.29,2.01])box(x,-.69,-4.84,.24,.52,.75,sofa,.11);
  for(const x of [.76,1.53])box(x,-.71,-4.76,.71,.15,.56,0xc6d397,.07);
  box(.76,-.52,-4.95,.39,.33,.16,0xf4cd66,.07,-.15,.12,-.12);box(1.61,-.49,-4.96,.36,.36,.16,0x87b9a6,.07,-.19,-.11,.18);
  // Plant with individually tilted leaves.
  function plant(x,y,z,sz){
    cylinder(x,y+.14*sz,z,.205*sz,.28*sz,cream,pot);cylinder(x,y+.285*sz,z,.179*sz,.02*sz,0x665341);
    for(let i=0;i<9;i++){const a=i*2.4,k=sz*(.26+.09*Math.sin(i*3.7));const px=x+Math.cos(a)*.13*sz,pz=z+Math.sin(a)*.13*sz;
      add(sphere,[0x548e64,0x7d9c55,0x9fb858,0x658956][i%4],px,y+.48*sz+i%3*.055*sz,pz,.068*sz,k,.036*sz,.40*Math.sin(a),a,.52*Math.cos(a));}
  }
  plant(2.57,-1.34,-4.63,1.6);plant(-2.32,.48,-5.16,.82);plant(1.44,-.246,-5.39,.42);
  // Wall clock with hour dots and separate hands.
  cylinder(-1.30,.76,-5.61,.29,.11,0xd5a749,cyl,Math.PI/2);cylinder(-1.30,.76,-5.536,.252,.045,cream,cyl,Math.PI/2);
  for(let i=0;i<12;i++)ball(-1.30+.211*Math.sin(i*Math.PI/6),.76+.211*Math.cos(i*Math.PI/6),-5.50,.012,.012,.007,ink);
  box(-1.34,.811,-5.49,.028,.145,.012,ink,.006,0,0,.60);box(-1.24,.806,-5.482,.021,.18,.012,ink,.006,0,0,-.92);
  // Side table, retro monitor with screen, keyboard, little drawers.
  box(-2.29,-.70,-3.63,1.38,.12,.85,pine,.04);
  for(const x of [-2.85,-1.73])for(const z of [-3.92,-3.33])box(x,-1.03,z,.083,.60,.083,wood,.012);
  box(-2.44,-.39,-3.73,.52,.47,.39,cream,.05);box(-2.44,-.386,-3.522,.417,.349,.035,0xb5b9a0,.018);
  box(-2.44,-.375,-3.499,.353,.284,.025,0x5f7c75,.04);box(-2.42,-.627,-3.37,.51,.05,.18,cream,.017);
  for(let j=0;j<3;j++)for(let i=0;i<8;i++)box(-2.61+i*.055,-.595,-3.41+j*.043,.042,.012,.028,0xb8ae94);
  cylinder(-1.86,-.52,-3.67,.09,.18,0xedb978,pot);for(let i=0;i<3;i++)box(-1.9+.035*i,-.36,-3.66,.015,.25,.015,bookC[i]);
  // A play table inside the room, simple carved legs and a softly rounded tray.
  for(const x of [-1.04,1.04])for(const z of [-3.88,-1.83]){const top=-.586+(-z-1.75)*Math.tan(pitch);box(x,(top-1.353)/2,z,.13,top+1.353,.13,wood,.02);}
  onDeck=true;
  box(0,-.596,-2.83,2.49,.12,2.58,wood,.055);box(0,-.519,-2.83,2.43,.09,2.54,pine,.036);
  box(0,-.458,-2.83,2.20,.065,2.31,0xc2d5b8,.023);
  for(const x of [-1.136,1.136])box(x,-.414,-2.83,.083,.13,2.36,mint,.024);
  box(0,-.414,-3.997,2.30,.13,.08,mint,.024);box(0,-.421,-1.69,2.26,.08,.052,cream,.018);
  for(const x of [-.54,0,.54])for(let j=0;j<11;j++)box(x,-.423,-1.84-j*.19,.012,.003,.054,0xe0e7cf);
  for(let i=0;i<9;i++)box(-.99+i*.245,-.463,-1.61,.018,.008,i%2?.052:.09,0xaa8b65);
  onDeck=false;
  // Ground plane below the miniature and a striped rug.
  box(0,-1.581,-3,160,.06,160,0xe8dfc6);
  box(.01,-1.331,-2.9,2.85,.021,2.94,0x93baaa,.01);
  for(let i=0;i<9;i++)box(.01,-1.315,-4.19+i*.32,2.79,.008,.15,0xe5d9ab);
  // Merge one-off furniture geometries; retain instancing for repeated shapes.
  const baked={pos:[],normal:[],color:[],idx:[]},p0=new T.Vector3(),n0=new T.Vector3(),normalMatrix=new T.Matrix3();
  for(const {g,list} of batches.values()){
    if(list.length<8){
      const p=g.attributes.position,n=g.attributes.normal;
      for(const [matrix,c] of list){const first=baked.pos.length/3;normalMatrix.getNormalMatrix(matrix);
        for(let i=0;i<p.count;i++){p0.fromBufferAttribute(p,i).applyMatrix4(matrix);n0.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);baked.pos.push(p0.x,p0.y,p0.z);baked.normal.push(n0.x,n0.y,n0.z);baked.color.push(c.r,c.g,c.b);}
        for(let i=0;i<g.index.count;i++)baked.idx.push(first+g.index.getX(i));
      }continue;
    }
    const mesh=new T.InstancedMesh(g,mat(0xffffff),list.length);list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    mesh.castShadow=true;mesh.receiveShadow=true;decor.add(mesh);
  }
  {const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(baked.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(baked.normal,3));geo.setAttribute('color',new T.Float32BufferAttribute(baked.color,3));geo.setIndex(baked.idx);
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.78}));m.castShadow=m.receiveShadow=true;decor.add(m);}
  scene.add(new T.HemisphereLight(0xfff5e1,0xe1cab3,1.63));
  const sun=new T.DirectionalLight(0xffedc9,2.65);sun.position.set(-2.2,7,2);sun.target.position.set(0,-.5,-3.4);room.add(sun,sun.target);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:17});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.015;
  const fill=new T.DirectionalLight(0xd9eee8,.70);fill.position.set(4,2,-2);room.add(fill);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const arena=new T.Group();arena.position.set(0,-.42,-1.75);arena.rotation.x=pitch;room.add(arena);
  arena.updateMatrix();
  const base=new T.Vector3(),orientation=new T.Quaternion();
  function anchor(position,rotation){base.copy(position);orientation.copy(rotation);}
  function place(prefs){
    room.quaternion.copy(orientation);
    room.position.set(prefs.worldX,prefs.worldY,-prefs.worldDepth).applyQuaternion(orientation).add(base);
    room.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;
  }
  const p=new T.Group();arena.add(p);
  function mesh(g,c,group=arena){const m=new T.Mesh(g,mat(c));group.add(m);return m;}
  const floorY=BrickGame.TABLE_Y;
  p.position.z=.049;
  const paddle=mesh(rounded(.46,.145,.098,.032),0x337966,p);paddle.position.y=floorY+.0725;
  const cap=mesh(rounded(.36,.023,.09,.01),0xa9d7ae,p);cap.position.y=floorY+.147;
  const ballGeo=new T.SphereGeometry(BrickGame.R,32,32),colors=[],orange=new T.Color(0xf58148),band=new T.Color(0xffe3aa);
  for(let i=0;i<ballGeo.attributes.position.count;i++){const lat=ballGeo.attributes.position.getY(i)/BrickGame.R;const c=(lat>.18&&lat<.31)?band:orange;colors.push(c.r,c.g,c.b);}
  ballGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(44,54,35,.78)');grad.addColorStop(.35,'rgba(52,60,38,.52)');grad.addColorStop(.72,'rgba(65,65,43,.15)');grad.addColorStop(1,'rgba(65,65,43,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  const shadowTex=new T.CanvasTexture(shadowCanvas);shadowTex.colorSpace=T.SRGBColorSpace;
  const bg=BrickGame,ballMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.44}),secondMat=new T.MeshStandardMaterial({color:0xd6d9ff,roughness:.38});
  const shadowGeo=new T.PlaneGeometry(.141,.128),shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const markGeo=new T.RingGeometry(.057,.077,28),markMat=new T.MeshBasicMaterial({color:0xfdf6d7,side:T.DoubleSide}),secondMark=new T.MeshBasicMaterial({color:0xc6e4ff,side:T.DoubleSide});
  const ballModels=[ballMat,secondMat].map((mat,i)=>{
    const ball=new T.Mesh(ballGeo,mat),shadow=new T.Mesh(shadowGeo,shadowMat),mark=new T.Mesh(markGeo,i?secondMark:markMat);
    shadow.rotation.x=mark.rotation.x=-Math.PI/2;shadow.position.y=floorY+.0055;mark.position.set(0,.004,-.072);arena.add(ball,shadow,mark);
    return {ball,shadow,mark,id:null};
  });
  const rollAxis=new T.Vector3(),rollQ=new T.Quaternion();
  const rewardGeo=new T.OctahedronGeometry(.064),rewards=Object.fromEntries(Object.entries(bg.powers).map(([key,power])=>{
    const m=new T.Mesh(rewardGeo,new T.MeshStandardMaterial({color:power.color,emissive:power.color,emissiveIntensity:.40,roughness:.38}));
    m.visible=false;arena.add(m);return [key,{m,time:0,y:0}];
  }));
  function reward(key,brick){const item=rewards[key];item.time=.85;item.y=brick.y+.22;item.m.position.set(brick.x,item.y,-brick.z);item.m.visible=true;}
  const bricks=[],chipGeo=new T.BoxGeometry(.04,.025,.036),chips=[];
  for(let i=0;i<24;i++){const m=mesh(chipGeo,palette[i%5]);m.visible=false;chips.push({m,life:0});}
  const brickGeos=new Map(),shGeo=new T.PlaneGeometry(1,1),shMat=new T.MeshBasicMaterial({color:0x55644d,opacity:.16,transparent:true,depthWrite:false});
  function rebuild(list){
    for(const b of bricks){arena.remove(b.m,b.s);}bricks.length=0;
    for(const b of list){const key=Math.round(b.w*100);if(!brickGeos.has(key))brickGeos.set(key,rounded(key/100,.235,.18,.046));
      const m=mesh(brickGeos.get(key),palette[b.c]);m.scale.set(1,b.h/.235,b.d/.18);m.position.set(b.x,b.y,-b.z);
      const s=new T.Mesh(shGeo,shMat);s.rotation.x=-Math.PI/2;s.position.set(b.x+.012,.005,-b.z+.014);s.scale.set(b.w*.97,b.d*.98,1);arena.add(s);
      const badge=new T.Group();m.add(badge);if(b.kind==='hard'){for(const x of [-.049,.049]){const bar=mesh(rounded(.032,.010,.111,.004),0x4b6860,badge);bar.position.set(x,.119,0);}}
      if(b.kind==='energy'){const tag=mesh(rounded(.08,.011,.08,.008),0xfff4c9,badge);tag.position.y=.119;tag.rotation.y=Math.PI/4;}
      bricks.push({m,s,b,badge});}
  }
  let chipN=0;function burst(b){for(let i=0;i<5;i++){const c=chips[chipN++%chips.length];c.life=.32+i*.025;c.m.visible=true;c.m.material=mat(palette[b.c]);c.m.position.set(b.x,b.y,-b.z);c.v=[Math.sin(i*3.3)*.63,.4+i*.075,Math.cos(i*2.8)*.58];}}
  function draw(g,dt,t,preview,target){
    const home=g.mode==='home',px=preview?target:home?.25*Math.sin(t*.6):g.paddle;
    p.position.x=px;p.scale.x=home?1:g.paddleWidth/bg.P;
    for(const [i,model] of ballModels.entries()){
      const {ball,shadow,mark}=model,b=g.balls[i],show=home?i===0:!!b&&!['wave','move'].includes(g.phase)&&!['learned','end'].includes(g.mode);
      ball.visible=shadow.visible=show;
      mark.visible=show&&!home&&g.mode==='active'&&g.phase==='flight'&&b.v.z<-.001;
      if(!show){model.id=null;continue;}
      const id=home?'demo':b.id,r=home?bg.R:b.radius,scale=r/bg.R;
      const x=home?.30*Math.sin(t*.65):b.x,z=home?-.72-.13*Math.cos(t*.8):-b.z;
      const dx=x-ball.position.x,dz=z-ball.position.z,dist=Math.hypot(dx,dz);
      if(model.id!==id)ball.rotation.set(0,0,i?-.65:.55);
      else if(dist>0&&dist<.19){rollAxis.set(dz/dist,0,-dx/dist);ball.quaternion.premultiply(rollQ.setFromAxisAngle(rollAxis,dist/r));}
      model.id=id;ball.position.set(x,home?bg.REST_Y:b.y,z);ball.scale.setScalar(scale);
      shadow.position.x=x+.003;shadow.position.z=z+.002;shadow.scale.set(scale,scale,1);
      if(mark.visible){mark.position.x=g.predicted(b);mark.scale.set(scale,scale,1);mark.position.z=-b.radius-.017;}
    }
    for(const item of Object.values(rewards)){
      if(home||g.mode==='end')item.time=0;
      if(item.time<=0){item.m.visible=false;continue;}
      item.time=Math.max(0,item.time-dt);const progress=1-item.time/.85;
      item.m.position.y=item.y+(floorY+.06-item.y)*progress*progress;
      item.m.rotation.y+=dt*4;item.m.scale.setScalar(Math.min(1,item.time*7));
    }
    for(const o of bricks){o.m.visible=o.s.visible=o.b.alive;if(o.b.kind==='hard'&&o.b.hp===1){o.m.material=mat(0xd9cdb8);if(o.badge.children[1])o.badge.children[1].visible=false;}}
    for(const c of chips){if(c.life<=0)continue;c.life-=dt;c.m.visible=c.life>0;c.v[1]-=dt*2;c.m.position.x+=c.v[0]*dt;c.m.position.y+=c.v[1]*dt;c.m.position.z+=c.v[2]*dt;c.m.rotation.z+=dt*5;}
  }
  return {scene,room,arena,anchor,place,rebuild,burst,reward,draw};
}
