(() => {
'use strict';
const $=id=>document.getElementById(id),T=THREE,G=BrickGame,clamp=G.clamp;
const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const storageKey='pocket-brickroom.v1',defaults={worldDepth:0,worldY:0,worldX:0,sens:1,vol:.65,music:.35,muted:false};
const ranges={worldDepth:['场景距离',-.35,.70,.05],worldY:['场景高度',-.35,.35,.05],worldX:['场景左右',-.45,.45,.05],sens:['头部灵敏度',.5,2,.1],vol:['音效音量',0,1,.05],music:['背景音乐',0,1,.05]};
const worldDirections={worldDepth:['靠近','远离'],worldY:['下移','上移'],worldX:['左移','右移']};
let prefs={...defaults},records=[],saveWarn=false;
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');for(const k in ranges)if(Number.isFinite(saved.prefs?.[k]))prefs[k]=clamp(saved.prefs[k],ranges[k][1],ranges[k][2]);
  prefs.muted=saved.prefs?.muted===true;if(Array.isArray(saved.records))records=saved.records.filter(r=>Number.isFinite(r.score)&&Number.isFinite(r.round)).slice(0,50);}catch{}
let best=0;try{best=Math.max(Number(localStorage.getItem(storageKey+'.best'))||0,0,...records.map(r=>r.score));}catch{}
let bubbleTimer;function bubble(s){$('message').textContent=s;$('message').hidden=false;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>$('message').hidden=true,3500);}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({prefs,records}));localStorage.setItem(storageKey+'.best',String(best));}catch{if(!saveWarn){saveWarn=true;bubble('当前浏览器无法保存到本地，本次游戏仍可继续。');}}}
let ac,buf={},master,musicGain,musicSource,away=false;
function syncMix(){if(!ac)return;const now=ac.currentTime,quiet=['pause','restart','settings'].includes(page);
  // An idle effects bus may not render automation until its next short sound.
  // Set its volume immediately, while the continuously playing score fades.
  master.gain.value=prefs.muted?0:prefs.vol*.55;
  musicGain.gain.setTargetAtTime(prefs.muted||away?0:prefs.music*(quiet?.23:.47),now,.12);}
function audioOn(){try{if(!ac){ac=new AudioContext();master=ac.createGain();musicGain=ac.createGain();master.gain.value=musicGain.gain.value=0;master.connect(ac.destination);musicGain.connect(ac.destination);
    for(const [key,data] of Object.entries(PACKED_AUDIO)){const a=Uint8Array.from(atob(data),v=>v.charCodeAt(0));ac.decodeAudioData(a.buffer).then(v=>buf[key]=v).catch(()=>{});}
    ac.decodeAudioData(Uint8Array.from(atob(PACKED_BGM),v=>v.charCodeAt(0)).buffer).then(b=>{
      musicSource=ac.createBufferSource();musicSource.buffer=b;musicSource.loop=true;musicSource.connect(musicGain);musicSource.start();syncMix();
    }).catch(()=>feedback('此浏览器未能解码背景音乐。'));syncMix();}
    if(ac.state==='suspended')ac.resume().catch(()=>{});}catch{}}
function sound(key,rate=1,pan=0,vol=1){if(!ac||!buf[key]||!prefs.vol||prefs.muted)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[key];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-.8,.8);g.connect(p);p.connect(master);}else g.connect(master);s.start();}
function volumeUI(){syncMix();$('audio-btn').innerHTML=icon(prefs.muted?'mute':'sound');$('audio-btn').title=prefs.muted?'恢复声音':'全部静音';$('audio-btn').setAttribute('aria-label',$('audio-btn').title);$('audio-btn').setAttribute('aria-pressed',String(prefs.muted));}
function toggleMute(){prefs.muted=!prefs.muted;audioOn();volumeUI();const b=$('copy').querySelector('[data-act=mute]');if(b)b.textContent=prefs.muted?'恢复声音':'全部静音';save();uiDirty++;if(!prefs.muted)sound('click_001');}
volumeUI();$('audio-btn').onclick=toggleMute;
const fullButton=$('full-btn'),fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
function fullIcon(){const on=!!fullscreenElement(),s=on?'退出全屏':'进入全屏';fullButton.title=s;fullButton.setAttribute('aria-label',s);fullButton.setAttribute('aria-pressed',String(on));fullButton.innerHTML=icon(on?'shrink':'expand');}
fullButton.onclick=async()=>{audioOn();try{if(fullscreenElement()){await (document.exitFullscreen||document.webkitExitFullscreen).call(document);}else{const el=document.documentElement,fn=el.requestFullscreen||el.webkitRequestFullscreen;if(!fn){bubble('当前浏览器仅支持铺满视口。');return;}await fn.call(el);}}catch{bubble('浏览器未允许切换全屏。');}fullIcon();};
document.addEventListener('fullscreenchange',fullIcon);document.addEventListener('webkitfullscreenchange',fullIcon);
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false,powerPreference:'high-performance'});}catch{
  $('shell').classList.add('error');$('copy').innerHTML='<div class="fatal"><h1>3D 球台尚未开启</h1><p>请开启浏览器硬件加速，或在支持 WebGL 的 Chrome / PICO 浏览器中重新打开。</p></div>';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
const room=makeRoom(T,renderer),camera=new T.PerspectiveCamera(39,1,.035,140),scene=room.scene;
let page='home',back='home',deskPhysical=0,deskZero=0,target=0,preview=0,keyDir=0,prevStamp=null,lastDOM='',lastHUD='',lastXR='',uiDirty=0,reported=false,introReason='',xr;
const guideSteps=[
  ['移动挡板','头部向左或向右平移','带动远处的挡板'],
  ['接球击砖','移到落点光圈接球','用挡板边缘改变回球方向'],
  ['完成阶段','清空本阶段所有积木','自动进入下一阶段']
];
const desktopMove='鼠标、触屏拖动或 ← → 移动挡板';
const putLogo=()=>{const img=$('wordmark');if(img)img.src='data:image/webp;base64,'+PACKED_LOGO;};
const game=new G.Game(onEvent);room.rebuild(game.bricks);room.place(prefs);
function onEvent(type,data){
  switch(type){
    case 'layout':room.rebuild(game.bricks);break;
    case 'hit':room.burst(data.brick);sound('impactGlass_light_001',1+.06*(game.score%5),data.brick.x,.58);break;
    case 'power':room.reward(data.key,data.brick);sound('highUp',1.08,data.brick.x,.62);break;
    case 'catch':sound('impactWood_light_000',1,data.x,.85);break;
    case 'wall':sound('impactGeneric_light_000',1.15,data.x,.19);break;
    case 'miss':sound('lowDown',1,0,.65);break;
    case 'clear':case 'complete':sound('confirmation_002',1.08);if(type==='complete'){page='learned';paint();}break;
    case 'speed':sound('highUp',.95,0,.65);break;
    case 'serve':sound('click_001',1.16,0,.44);break;
    case 'end':endRound('生命耗尽');break;
  }
  uiDirty++;
}
function recordRound(why){
  if(!game.tutorial&&!reported){records.unshift({score:game.score,round:game.round,level:game.level,reason:why,at:Date.now()});records=records.slice(0,50);best=Math.max(best,game.score);save();reported=true;}
}
function endRound(why){
  recordRound(why);
  game.mode='end';page='end';introReason=why;paint();
}
function home(){page='home';game.mode='home';game.tutorial=false;game.phase='';game.notice='';game.bricks=G.layout(1);room.rebuild(game.bricks);introReason='';keyDir=0;paint();}
function start(practice){if(xr?.presenting&&!xr.tracked){feedback('请先恢复头显位置追踪');return;}reported=false;calibrate();page='play';game.start(practice);paint();}
function pause(reason=''){if(page!=='play')return;page='pause';game.mode='paused';introReason=reason;keyDir=0;paint();}
function calibrate(){deskZero=0;deskPhysical=0;if(xr?.presenting)xr.calibrate();target=0;preview=0;}
function action(id){
  audioOn();if(id!=='soundtest')sound('click_001',1,0,.45);
  if(id.startsWith('inc:')||id.startsWith('dec:')){const [op,k]=id.split(':');setPref(k,prefs[k]+(op==='inc'?1:-1)*ranges[k][3]);return;}
  switch(id){
    case 'start':start(false);break;case 'tutorial':page='intro';paint();break;case 'practice':start(true);break;
    case 'settings':back=page;page='settings';preview=0;paint();break;
    case 'back':page=back;paint();break;case 'home':home();break;
    case 'pause':pause();break;case 'resume':if(xr?.presenting&&!xr.tracked){introReason='请先恢复头显位置追踪，再继续。';paint();break;}page='play';game.mode='active';introReason='';paint();break;
    case 'cancelrestart':page='pause';paint();break;
    case 'askrestart':page='restart';paint();break;
    case 'restart':if(xr?.presenting&&!xr.tracked){feedback('请先恢复头显位置追踪');break;}recordRound('重新开始');start(game.tutorial);break;
    case 'calibrate':calibrate();feedback('当前位置已设为挡板中心');break;
    case 'default':Object.assign(prefs,defaults);room.place(prefs);save();volumeUI();paint();feedback('已恢复默认设置');break;
    case 'mute':toggleMute();break;
  }
}
function feedback(msg){if(xr?.presenting){xr.flash(msg);uiDirty++;}else bubble(msg);}
function fmt(k){const v=prefs[k];return worldDirections[k]?(v?worldDirections[k][+(v>0)]+' '+Math.round(Math.abs(v)*100)+' cm':'默认'):k==='sens'?v.toFixed(1)+'×':Math.round(v*100)+'%';}
function setPref(k,value){
  const [,min,max,step]=ranges[k];prefs[k]=+clamp(min+Math.round((value-min)/step)*step,min,max).toFixed(3);save();volumeUI();
  if(worldDirections[k])room.place(prefs);
  if(page==='settings'){const out=$('val-'+k);if(out)out.textContent=fmt(k);}
  uiDirty++;
}
const btn=(id,text,{primary=false,ico='',label=''}={})=>`<button type="button" class="btn${primary?' primary':''}" data-act="${id}"${label?` aria-label="${label}"`:''}>${ico?icon(ico):''}${text}</button>`;
const num=new Intl.NumberFormat('zh-CN');
const sectionTitle=(title,sub)=>`<h1>${title}</h1><p class="sub">${sub}</p>`;
const guideArt=[
  '<div class="guide-arrows">'+icon('left')+icon('right')+'</div><div class="guide-paddle"></div>',
  '<div class="guide-bricks"><i></i><i></i><i></i><i></i><i></i></div><div class="guide-ball"></div>',
  '<div class="guide-star">'+icon('star')+'</div>'
];
function trainingHint(){
  if(game.step===1){
    const control=xr?.presenting?'头部':'挡板';
    const move=xr?.presenting?'平移':'移动';
    return !game.left&&!game.right?`${control}先向左、再向右${move}。`:game.left?`左侧已到达，再向右${move}。`:`右侧已到达，再向左${move}。`;
  }
  if(game.step===2)return '把挡板移到白色落点圈，接住回来的球。';
  return '用挡板边缘接球可改变角度。击碎剩余 '+game.bricks.filter(b=>b.alive).length+' 块积木。';
}
function html(){
  const m=menuModel(),immersive=!!xr?.presenting;
  const hud=m.hud?`<div class="hud-bar"><div class="hearts">${m.hud.practice?'练习':`<span aria-label="剩余 ${m.hud.lives} 条生命">${Array.from({length:3},(_,i)=>`<span class="${i<m.hud.lives?'heart':'empty-heart'}">${icon('heart')}</span>`).join('')}</span>`}</div><strong id="hud-stage">${m.hud.practice?'教学 '+m.hud.step+' / 3':'阶段 '+num.format(m.hud.stage)}</strong><div class="hud-right">${m.hud.practice?'':`<b aria-label="${m.hud.score} 星星积分">${icon('star')}<span>${num.format(m.hud.score)}</span></b>`}${page==='play'?btn('pause','',{ico:'pause',label:'暂停'}):''}</div></div>`:'';
  if(page==='home')return `<div class="home-menu"><h1><img id="wordmark" alt="打砖块"></h1><div class="menu-actions">${btn('start','开始游戏',{primary:true,ico:'play'})}${btn('tutorial','新手教学',{ico:'book'})}${btn('settings','设置',{ico:'gear'})}</div><p class="record">${icon('star')} 最高 ${num.format(m.best)}</p><p class="control-tip">${desktopMove}</p></div>`;
  if(page==='intro'){
    const cards=m.steps.map(([title,l1,l2],i)=>`<article class="guide-card"><div class="guide-art" aria-hidden="true">${guideArt[i]}</div><div><h2>${title}</h2><p>${l1}<br>${l2}</p></div></article>`).join('');
    return `<div class="card tutorial">${sectionTitle('新手教学','先看操作，再用普通球速练习')}<div class="guide-grid">${cards}</div><div class="actions">${btn('home','返回主界面')}${btn('practice','进入试玩关',{primary:true})}</div></div>`;
  }
  if(page==='settings'){
    const previewText=immersive?'左右平移头部，观察挡板变化':'移动鼠标或按 ← →，观察挡板变化';
    const rows=m.settings.map(([k,label,value,directions],i)=>{
      const [lo,hi]=directions||['−','＋'];
      return (i===3?'<p class="settings-divider">操作与声音</p>':'')+`<div class="settings-row"><strong>${label}</strong>${btn('dec:'+k,lo,{label:label+'：'+lo})}<output id="val-${k}">${value}</output>${btn('inc:'+k,hi,{label:label+'：'+hi})}</div>`;
    }).join('');
    return `${hud}<div class="card settings">${sectionTitle('设置','移动房间和球台 · 实时预览')}<div class="rows">${rows}</div><div class="actions">${btn('calibrate','头部校准')}${btn('mute',m.muted?'恢复声音':'全部静音')}${btn('default','恢复默认')}</div><div class="track" aria-hidden="true"><i id="preview-dot"></i></div><p class="preview-tip">${previewText}</p>${btn('back','返回',{primary:true})}</div>`;
  }
  if(page==='play')return hud;
  const badge=page==='pause'?icon('pause'):['end','learned'].includes(page)?icon('star'):'';
  const totals=m.totals?`<div class="stats">${['星星积分','到达阶段','本地最高分'].map((label,i)=>`<div><small>${label}</small><b>${num.format(m.totals[i])}</b></div>`).join('')}</div>`:'';
  return `${hud}<div class="card modal">${badge?`<div class="medallion" aria-hidden="true">${badge}</div>`:''}${sectionTitle(m.title,m.sub)}${totals}<div class="menu-actions">${m.opts.map(([id,label,ico],i)=>btn(id,label,{primary:i===0,ico})).join('')}</div></div>`;
}
function paint(){
  clearTimeout(bubbleTimer);$('message').hidden=true;
  $('stage').dataset.page=page;$('interface').dataset.page=page;lastDOM=html();$('copy').innerHTML=lastDOM;putLogo();syncMix();
  $('stage-msg').textContent='';$('power-strip').replaceChildren();$('power-strip').dataset.active='';$('footer-tip').textContent=page==='play'?'Esc 暂停　·　'+desktopMove:desktopMove;
  uiDirty++;camLayout();
}
$('copy').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!xr?.presenting)action(b.dataset.act);});
const nearView=()=>['play','pause','restart','end','learned','settings'].includes(page);
function camLayout(){
  if(renderer.xr.isPresenting)return;
  const el=$('stage'),w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  camera.clearViewOffset();
  if(nearView()){
    camera.position.set(0,2.32,.98);camera.lookAt(0,-.17,-2.83);camera.updateMatrixWorld(true);
    let tan=.23;for(const x of [-1.27,1.27])for(const z of [.18,-2.33])for(const y of [-.11,.29]){const a=camera.worldToLocal(new T.Vector3(x,y,z).applyMatrix4(room.arena.matrix));tan=Math.max(tan,Math.abs(a.x)/(-a.z*camera.aspect*.91),Math.abs(a.y)/(-a.z*.76));}
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(tan));
  }else{
    const aim=new T.Vector3(-.10,-.09,-3.43),dir=new T.Vector3(4.1,3.05,5.9).normalize();
    const d=w<700?7.0:6.7;camera.fov=w<700?45:35;camera.position.copy(aim).addScaledVector(dir,d);camera.lookAt(aim);
    if(w<700)camera.setViewOffset(w,h,0,.04*h,w,h);
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
new ResizeObserver(()=>camLayout()).observe($('stage'));
function physicalMap(meters){const a=Math.max(0,Math.abs(meters)-.002);return clamp(Math.sign(meters)*a*7.6*prefs.sens,-G.LIMIT,G.LIMIT);}
function pointer(e){if(xr?.presenting||!['play','settings'].includes(page)||e.target.closest('button,input'))return;const r=$('stage').getBoundingClientRect();deskPhysical=clamp(((e.clientX-r.left)/r.width-.5)*.28,-.14,.14);}
$('stage').addEventListener('pointermove',pointer);$('stage').addEventListener('pointerdown',e=>{pointer(e);if(e.pointerType==='touch'&&e.target===$('world'))e.target.setPointerCapture(e.pointerId);});
addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Escape'){if(page==='play')pause();else if(page==='pause')action('resume');else if(page==='settings')action('back');return;}
  if(!['play','settings'].includes(page)||xr?.presenting)return;if(['ArrowLeft','KeyA','ArrowRight','KeyD'].includes(e.code)){keyDir=['ArrowLeft','KeyA'].includes(e.code)?-1:1;e.preventDefault();}});
addEventListener('keyup',e=>{if(['ArrowLeft','KeyA','ArrowRight','KeyD'].includes(e.code))keyDir=0;});
function visibilityAudio(){away=xr?.presenting?!xr.visible:document.hidden;syncMix();if(ac){if(away)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{});}}
addEventListener('blur',()=>{keyDir=0;if(!xr?.presenting)pause('窗口失去焦点，已自动暂停。');});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('游戏已自动暂停。');visibilityAudio();});
function menuModel(){
  const hud={practice:game.tutorial,step:game.step,stage:game.round,score:game.score,lives:game.lives};
  if(page==='home')return {best,control:xr?.useHandRay?'转头用圆点对准按钮，停留确认 · 也可指向按钮捏合':'转头用圆点对准按钮，停留 1.2 秒确认'};
  if(page==='intro')return {steps:xr?.presenting?guideSteps:guideSteps.map((s,i)=>i?s:[s[0],'移动鼠标、触屏拖动或按 ← →',s[2]])};
  if(page==='settings')return {hud:back==='pause'?hud:null,settings:Object.entries(ranges).map(([k,[label]])=>[k,label,fmt(k),worldDirections[k]]),muted:prefs.muted};
  if(page==='play')return {hud,powers:game.activePowers,notice:game.notice||(game.phase==='serve'?'准备发球…':''),hint:game.tutorial?trainingHint():''};
  if(page==='pause')return {hud,title:'游戏暂停',sub:introReason||'准备好后继续。',opts:[['resume','继续游戏','play'],['askrestart','重新开始','restart'],['settings','设置','gear'],['home','返回主界面','exit']]};
  if(page==='restart')return {hud,title:game.tutorial?'重新开始教学？':'重新开始挑战？',sub:game.tutorial?'回到移动挡板的练习。':'本局积分会保存，新一局从阶段 1 开始。',opts:[['cancelrestart','返回暂停'],['restart','确认重新开始','restart']]};
  if(page==='learned')return {title:'练习完成',sub:'移动头部、接球、击碎积木，你都学会了。',opts:[['start','开始游戏','play'],['practice','再练一次','restart'],['home','返回主界面','exit']]};
  return {title:'挑战结算',sub:introReason+' · '+(saveWarn?'本次成绩':'成绩已记录'),totals:[game.score,game.round,best],opts:[['start','再来一局','play'],['home','返回主界面','exit']]};
}
xr=makeXR({T,renderer,room,camera,prefs,menuModel,action,pause,interfaceRoot:$('interface'),
  onDiagnostics:report=>{const el=$('input-status');el.hidden=false;el.textContent=report.join('\n');},
  onVisibility:visibilityAudio,onExit:()=>{prevStamp=null;visibilityAudio();paint();},getPage:()=>page});
async function enterVR(){
  audioOn();if(!isSecureContext){bubble('请用 PICO 浏览器打开 HTTPS 游戏地址，再进入 VR。');return;}
  if(!navigator.xr){bubble('此浏览器未提供沉浸式 VR。电脑可直接点击「开始游戏」试玩。');return;}
  try{await xr.enter();paint();}catch(e){bubble(e.name==='NotSupportedError'?'此设备或浏览器不支持沉浸式 VR。':e.name==='NotAllowedError'?'未进入 VR，可再次点击进入。':'无法进入 VR：'+e.message);}
}
$('vr-btn').onclick=enterVR;
paint();
renderer.setAnimationLoop((stamp,frame)=>{
  const dt=prevStamp===null?0:Math.min(.085,Math.max(0,(stamp-prevStamp)/1000));prevStamp=stamp;
  if(xr.presenting&&frame){xr.update(frame);target=physicalMap(xr.displacement);}
  else{if(keyDir)deskPhysical=clamp(deskPhysical+keyDir*dt*.22,-.23,.23);target=physicalMap(deskPhysical-deskZero);}
  preview+=(target-preview)*(1-Math.exp(-dt*26));if(page==='play')game.tick(dt,target);
  if(page==='settings'){const dot=$('preview-dot');if(dot)dot.style.left=(50+preview/G.LIMIT*46)+'%';}
  room.draw(game,['pause','restart','settings'].includes(page)?0:dt,stamp*.001,page==='settings',preview);
  if(page==='play'){
    const sig=[page,game.round,game.step,game.score,game.lives,game.level].join('|');
    if(sig!==lastHUD){
      lastHUD=sig;const h=html();
      if(lastDOM!==h){
        lastDOM=h;const current=$('copy'),next=document.createElement('div');next.innerHTML=h;
        for(const sel of ['.hearts','#hud-stage','.hud-right b']){
          const a=current.querySelector(sel),b=next.querySelector(sel);
          if(a&&b&&!a.isEqualNode(b))a.replaceWith(b);
        }
      }
    }
    const note=game.notice|| (game.phase==='serve'?'准备发球…':'');
    const msg=note.startsWith('Speed up')?'获得加速！ '+note.split(' · ')[1]:note||(game.tutorial?trainingHint():'');
    const el=$('stage-msg');if(el.textContent!==msg){el.textContent=msg;el.dataset.style=note.startsWith('阶段 ')?'ribbon':note?'gold':'hint';}
  }
  const powers=page==='play'?game.activePowers:[],powerKey=powers.map(p=>p.key+':'+p.seconds).join('|'),strip=$('power-strip');
  if(strip.dataset.active!==powerKey){strip.dataset.active=powerKey;strip.innerHTML=powers.map(p=>`<span style="--gem:#${p.color.toString(16)}">${p.label} · ${p.seconds} 秒</span>`).join('');}
  if(xr.presenting){const key=[uiDirty,page,game.left,game.right,game.phase,game.step,xr.flashText,powerKey].join('|');if(key!==lastXR){lastXR=key;xr.draw();}}else lastXR='';
  renderer.render(scene,camera);
});
})();
