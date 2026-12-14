function makeXR({T,renderer,room,camera,prefs,menuModel,action,pause,interfaceRoot,onDiagnostics,onExit,onVisibility,getPage}){
  const ui=makeXRUI(()=>{if(seeded)draw();});
  const tex=new T.CanvasTexture(ui.canvas);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const layer=new T.Group(),panel=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));panel.renderOrder=5;layer.add(panel);room.scene.add(layer);layer.visible=false;layer.name='XR menu';
  const pointerGroup=new T.Group();room.scene.add(pointerGroup);
  const lines=[],orig=new T.Vector3(),dir=new T.Vector3(),q=new T.Quaternion(),ray=new T.Raycaster();
  const posePos=new T.Vector3(),poseQ=new T.Quaternion(),center=new T.Vector3(),right=new T.Vector3(1,0,0),uiBase=new T.Vector3(),uiQ=new T.Quaternion(),up=new T.Vector3(0,1,0),offset=new T.Vector3();
  let session=null,ref=null,seeded=false,starting=false,tracked=false,displacement=0,flashText='',flashTimer=0,hover='',lost=0,panelPage='',panelVersion=0;
  const check=new URLSearchParams(location.search).get('input-check')==='1';
  let stats,diagnostics,diagnosticKey='',handSeen=false;
  const presses=new Map(),gestures=new Map(),recentNative=new Map(),recentFallback=new Map();
  const pinchClose=.022,pinchOpen=.036,nativeGrace=160,pairWindow=400;
  const dwellTime=1200,dwell={id:'',since:0,version:-1,locked:false};
  const head=new T.Group(),headDir=new T.Vector3();
  const cursorMaterial=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,depthWrite:false,depthTest:false,toneMapped:false});
  const dot=new T.Mesh(new T.CircleGeometry(.006,20),cursorMaterial(0xffedb0));
  const ring=new T.Mesh(new T.RingGeometry(.012,.016,48),cursorMaterial(0x335950));
  const progress=new T.Mesh(new T.RingGeometry(.011,.015,48,1,Math.PI/2,-Math.PI*2),cursorMaterial(0xffcf5f));
  dot.renderOrder=10;ring.renderOrder=10;progress.renderOrder=11;head.add(dot,ring,progress);room.scene.add(head);head.visible=false;
  for(let i=0;i<2;i++){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const l=new T.Line(g,new T.LineBasicMaterial({color:0xb1dac2,transparent:true,opacity:.7}));
    l.frustumCulled=false;const d=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:0xffcf6c,transparent:true,depthTest:false,depthWrite:false}));d.renderOrder=7;l.renderOrder=6;pointerGroup.add(l,d);l.visible=d.visible=false;lines.push({l,d});
  }
  function report(state){
    if(!check)return false;
    const {modes,starts,selects,ends,hits,misses,pinches,fallback,dwells}=stats;
    const next=[
      `VR 输入 · ${state} · ${[...modes].join(' / ')||'无输入源'} · 手部关节 ${handSeen?'有':'无'} · 头显定位 ${tracked?'有':'无'}`,
      `按下 ${starts} / 确认 ${selects} / 松开 ${ends} · 3D 命中 ${hits} / 未中 ${misses} · 手捏 ${pinches} / 命中 ${fallback} · 头控 ${dwells}`
    ];
    if(next.join('|')===diagnosticKey)return false;
    diagnosticKey=next.join('|');diagnostics=next;onDiagnostics(next);return true;
  }
  function resetInputs(){
    presses.clear();gestures.clear();recentNative.clear();recentFallback.clear();hover='';head.visible=false;dwell.version=-1;dwell.id='';
  }
  function calibrate(){if(seeded)center.copy(posePos);displacement=0;}
  function layout(){
    const f=offset.set(0,0,-1).applyQuaternion(poseQ);
    uiBase.copy(posePos);uiQ.setFromAxisAngle(up,Math.atan2(-f.x,-f.z));
    const w=2.72;
    panel.scale.set(w,w*ui.canvas.height/ui.canvas.width,1);layer.quaternion.copy(uiQ);
    layer.position.set(0,.13,-2.35).applyQuaternion(uiQ).add(uiBase);layer.updateMatrixWorld(true);
  }
  function draw(){
    if(panelPage!==getPage()){panelPage=getPage();panelVersion++;hover='';clearTimeout(flashTimer);flashText='';}
    ui.draw(panelPage,menuModel(),hover,flashText,diagnostics);
    tex.needsUpdate=true;
  }
  function cast(origin,direction){
    ray.set(origin,direction);const h=ray.intersectObject(panel,false)[0];return h?{id:ui.hit(h.uv.x,h.uv.y),point:h.point}:null;
  }
  function pick(src,frame){
    if(!src?.targetRaySpace||!ref||!frame)return undefined;let pose;
    try{pose=frame.getPose(src.targetRaySpace,ref);}catch{return undefined;}if(!pose)return undefined;
    orig.copy(pose.transform.position);q.copy(pose.transform.orientation);dir.set(0,0,-1).applyQuaternion(q);
    return cast(orig,dir);
  }
  const natural=src=>['transient-pointer','gaze','screen'].includes(src.targetRayMode);
  const handKey=src=>src.handedness&&src.handedness!=='none'?src.handedness:src.hand?src:'any';
  const handSelect=src=>!!src.hand||natural(src);
  const canSelect=()=>seeded&&session?.visibilityState==='visible';
  function source(src){
    if(check)stats.modes.add(src.targetRayMode+(src.hand?'+hand':'')+(src.handedness&&src.handedness!=='none'?'/'+src.handedness:''));
  }
  function activate(id,now){
    dwell.since=now;dwell.locked=true;head.visible=false;
    action(id);draw();
  }
  function headInput(now,gesturing){
    head.visible=false;
    if(!canSelect()){dwell.version=-1;return '';}
    const h=cast(posePos,headDir.set(0,0,-1).applyQuaternion(poseQ)),id=h?.id||'';
    if(dwell.version!==panelVersion){
      dwell.version=panelVersion;dwell.id=id;dwell.since=now;dwell.locked=!!id;
    }else if(id!==dwell.id){
      dwell.id=id;dwell.since=now;dwell.locked=false;
    }
    if(gesturing)dwell.since=now;
    if(h&&(panelPage!=='play'||id)){
      head.visible=true;head.position.copy(h.point);head.quaternion.copy(uiQ);
      ring.visible=progress.visible=!!id&&!dwell.locked&&!gesturing;
      if(ring.visible){
        const p=(now-dwell.since)/dwellTime;
        progress.geometry.setDrawRange(0,6*Math.min(48,Math.floor(48*p)));
        if(p>=1){if(check)stats.dwells++;activate(id,now);return '';}
      }
    }
    return dwell.locked?'':id;
  }
  function paired(map,key,now,min=-Infinity){
    for(const [who,at] of map)if(now-at<=pairWindow&&at>=min&&(who===key||who==='any'||key==='any'))return true;
    return false;
  }
  function selectStart(e){
    source(e.inputSource);if(check)stats.starts++;
    if(!canSelect())return;
    const src=e.inputSource;
    // Transient and hand rays can vanish as fingers open. Keep the hit from the press.
    presses.set(src,{version:panelVersion,hit:pick(src,e.frame),at:performance.now()});
  }
  function select(e){
    const src=e.inputSource;source(src);if(check)stats.selects++;
    const press=presses.get(src),now=performance.now(),key=handKey(src);
    presses.delete(src);
    if(!canSelect()||(press&&press.version!==panelVersion))return;
    // Suppress the duplicate if this pinch already went through the joint fallback.
    if(handSelect(src)&&paired(recentFallback,key,now,press?.at))return;
    const live=natural(src)&&press?.hit!==undefined?press.hit:pick(src,e.frame);
    const h=live===undefined?press?.hit:live;
    if(!h?.id){if(check)stats.misses++;return;}
    if(handSelect(src)){
      recentNative.set(key,now);
      for(const [who,g] of gestures){
        if(who!==key&&key!=='any')continue;
        if(g.press?.version===panelVersion&&g.press.id===h.id)g.press=null;
        if(g.pending?.version===panelVersion&&g.pending.id===h.id)g.pending=null;
      }
    }
    if(check)stats.hits++;
    activate(h.id,now);
  }
  function selectEnd(e){source(e.inputSource);if(check)stats.ends++;presses.delete(e.inputSource);}
  function joint(frame,src,name){
    const space=src.hand?.get(name);if(!space||!frame.getJointPose)return null;
    try{return frame.getJointPose(space,ref)?.transform.position||null;}catch{return null;}
  }
  function processInputs(frame){
    let idx=0,nextHover='';const now=performance.now(),sources=Array.from(session.inputSources),seenHands=new Set();
    for(const pair of lines)pair.l.visible=pair.d.visible=false;
    for(const src of sources){
      source(src);
      const finger=joint(frame,src,'index-finger-tip'),thumb=joint(frame,src,'thumb-tip');
      if(finger&&thumb)handSeen=true;
      if(!canSelect())continue;
      const press=presses.get(src);let h;
      if(natural(src)){
        if(press?.version===panelVersion){if(press.hit===undefined)press.hit=pick(src,frame);nextHover=press.hit?.id||nextHover;}
        if(!finger||!thumb)continue;
      }
      h=pick(src,frame);
      if(press?.hit===undefined&&press?.version===panelVersion)press.hit=h;
      if(finger&&thumb){
        const key=handKey(src),d=Math.hypot(finger.x-thumb.x,finger.y-thumb.y,finger.z-thumb.z);
        seenHands.add(key);
        // If the browser has joint poses but no usable hand ray, aim through the index fingertip.
        if(!h?.id){orig.copy(posePos);dir.copy(finger).sub(orig);if(dir.lengthSq()>.01)h=cast(orig,dir.normalize());}
        let g=gestures.get(key);
        if(!g){g={open:false,press:null,pending:null};gestures.set(key,g);}
        if(d>=pinchOpen){
          if(g.press?.id&&g.press.version===panelVersion)g.pending={...g.press,atRelease:now};
          g.open=true;g.press=null;
        }else if(d<=pinchClose&&g.open){
          g.open=false;g.press={id:h?.id,at:now,version:panelVersion};
          if(check)stats.pinches++;
        }
        if(g.pending&&now-g.pending.atRelease>=nativeGrace){
          const p=g.pending;g.pending=null;
          if(p.version===panelVersion&&!paired(recentNative,key,now,p.at-50)){
            recentFallback.set(key,now);if(check)stats.fallback++;
            activate(p.id,now);return;
          }
        }
      }
      if(h?.id){
        nextHover=nextHover||h.id;
        if(idx<lines.length){const pair=lines[idx++],a=pair.l.geometry.attributes.position;a.setXYZ(0,orig.x,orig.y,orig.z);a.setXYZ(1,h.point.x,h.point.y,h.point.z);a.needsUpdate=true;pair.d.position.copy(h.point);pair.d.visible=pair.l.visible=true;}
      }
    }
    for(const key of gestures.keys())if(!seenHands.has(key))gestures.delete(key);
    for(const [src,press] of presses)if(now-press.at>3000&&!sources.includes(src))presses.delete(src);
    for(const map of [recentNative,recentFallback])for(const [key,at] of map)if(now-at>pairWindow)map.delete(key);
    const gesturing=presses.size>0||[...gestures.values()].some(g=>g.press?.id||g.pending);
    const headHover=headInput(now,gesturing);
    nextHover=nextHover||headHover;
    if(nextHover!==hover){hover=nextHover;draw();}
  }
  function resetSpace(){seeded=false;tracked=false;layer.visible=false;panelVersion++;resetInputs();pause('追踪空间已重置，请坐稳后继续。');}
  function update(frame){
    if(!ref||!session)return;
    const pose=frame.getViewerPose(ref);
    if(!pose){
      tracked=false;if(++lost>8){resetInputs();pause('位置追踪中断，已暂停。');}
      head.visible=false;dwell.version=-1;
      if(report('3D 菜单'))draw();
      return;
    }
    tracked=!pose.emulatedPosition;posePos.copy(pose.transform.position);poseQ.copy(pose.transform.orientation);
    if(!seeded){
      seeded=true;layout();room.anchor(posePos,uiQ);room.place(prefs);right.set(1,0,0).applyQuaternion(uiQ);
      calibrate();layer.visible=true;draw();
    }
    if(!tracked){if(++lost>8)pause('需要六自由度位置追踪，请恢复追踪后继续。');}
    else{if(lost>8)calibrate();lost=0;displacement=offset.copy(posePos).sub(center).dot(right);}
    if(panelPage!==getPage())draw();
    const handHint=handSeen;
    processInputs(frame);
    if(report('3D 菜单')||handHint!==handSeen)draw();
  }
  function ended(){
    report('已退出');ref?.removeEventListener('reset',resetSpace);ref=null;session=null;seeded=tracked=false;lost=0;panelVersion++;resetInputs();displacement=0;layer.visible=false;clearTimeout(flashTimer);flashText='';for(const {l,d} of lines)l.visible=d.visible=false;
    interfaceRoot.classList.remove('xr-space');
    room.anchor(orig.set(0,0,0),q.identity());room.place(prefs);pause('已离开 VR，游戏暂停。');queueMicrotask(onExit);
  }
  async function enter(){
    if(session||starting)return;starting=true;let s=null;
    stats={modes:new Set(),starts:0,selects:0,ends:0,hits:0,misses:0,pinches:0,fallback:0,dwells:0};diagnostics=null;diagnosticKey='';handSeen=false;
    try{
      // Keep the menu in the VR scene so head pointing works independently of browser overlays.
      s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','hand-tracking']});
      session=s;interfaceRoot.classList.add('xr-space');
      s.addEventListener('end',ended,{once:true});seeded=false;layer.visible=false;
      pause('已进入 VR，准备好后继续。');camera.clearViewOffset();camera.position.set(0,0,0);camera.quaternion.identity();camera.updateMatrixWorld(true);
      await renderer.xr.setSession(s);ref=renderer.xr.getReferenceSpace();ref.addEventListener('reset',resetSpace);
      s.addEventListener('selectstart',selectStart);s.addEventListener('select',select);s.addEventListener('selectend',selectEnd);
      s.addEventListener('visibilitychange',()=>{if(s.visibilityState!=='visible'){panelVersion++;resetInputs();pause('系统界面已打开，游戏暂停。');draw();}onVisibility?.();});
    }catch(e){if(s){try{await s.end();}catch{}if(session===s)ended();}report('未进入：'+e.name);throw e;}finally{starting=false;}
  }
  function flash(s){if(panelPage!==getPage())draw();flashText=s;clearTimeout(flashTimer);draw();flashTimer=setTimeout(()=>{flashText='';if(session)draw();},1600);}
  return {enter,update,draw,calibrate,flash,get useHandRay(){return handSeen;},get presenting(){return !!session;},get visible(){return session?.visibilityState==='visible';},get displacement(){return displacement;},get tracked(){return tracked;},get flashText(){return flashText;}};
}
