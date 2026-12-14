/* The same design coordinates describe the painted controls and their XR hit targets. */
function makeXRUI(redraw){
  const W=1440,H=1060,canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d'),logo=new Image(),ink='#463729',muted='#6c5950',cream='#fff7e8';
  logo.onload=redraw;
  logo.src='data:image/webp;base64,'+PACKED_LOGO;
  let targets=[],hover='';
  const format=new Intl.NumberFormat('zh-CN');
  const num=n=>format.format(n);
  function grad(y,h,a,b){
    const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function round(x,y,w,h,r,fill,stroke,line=2){
    r=Math.min(r,w/2,h/2);
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}
  }
  function text(s,x,y,size=30,{color=ink,weight=650,align='center',width=W,shadow=false}={}){
    if(!s)return;
    ctx.save();
    if(shadow){ctx.shadowColor='#292319d0';ctx.shadowBlur=12;ctx.shadowOffsetY=3;}
    ctx.font=`${weight} ${size}px system-ui,"PingFang SC","Microsoft YaHei",sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(s,x,y,width);ctx.restore();
  }
  function icon(name,x,y,s,color=ink){
    ctx.save();ctx.translate(x,y);ctx.scale(s/24,s/24);
    ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2.3;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    switch(name){
      case 'play':ctx.moveTo(-5,-8);ctx.quadraticCurveTo(-5,-10,-3,-9);ctx.lineTo(9,-1);ctx.quadraticCurveTo(11,0,9,2);ctx.lineTo(-3,10);ctx.quadraticCurveTo(-5,11,-5,8);ctx.closePath();ctx.fill();break;
      case 'pause':round(-7,-9,5,18,2,color);round(2,-9,5,18,2,color);break;
      case 'book':
        ctx.moveTo(0,8);ctx.bezierCurveTo(-3,5,-7,5,-10,7);ctx.lineTo(-10,-8);ctx.bezierCurveTo(-6,-10,-2,-9,0,-6);ctx.bezierCurveTo(2,-9,6,-10,10,-8);ctx.lineTo(10,7);ctx.bezierCurveTo(6,5,2,5,0,8);ctx.lineTo(0,-6);ctx.stroke();break;
      case 'gear':
        for(let i=0;i<32;i++){const a=i*Math.PI/16,r=(i%4===0||i%4===3)?8.4:11;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.moveTo(4.2,0);ctx.arc(0,0,4.2,0,Math.PI*2);ctx.fill('evenodd');break;
      case 'restart':
        ctx.arc(0,0,8.6,-.66,Math.PI*1.65);ctx.stroke();ctx.beginPath();ctx.moveTo(3,-10);ctx.lineTo(5,-5.6);ctx.lineTo(0,-5.6);ctx.stroke();break;
      case 'exit':
        ctx.moveTo(2,-8.6);ctx.lineTo(-9,-8.6);ctx.lineTo(-9,8.6);ctx.lineTo(2,8.6);ctx.moveTo(-2,0);ctx.lineTo(10,0);ctx.moveTo(5,-5);ctx.lineTo(10,0);ctx.lineTo(5,5);ctx.stroke();break;
      case 'left':case 'right':{const d=name==='left'?-1:1;ctx.moveTo(-d*3,-7.5);ctx.lineTo(d*4.5,0);ctx.lineTo(-d*3,7.5);ctx.stroke();break;}
      case 'bolt':ctx.moveTo(1,-11);ctx.lineTo(-7,1);ctx.lineTo(-1,1);ctx.lineTo(-3,11);ctx.lineTo(8,-2);ctx.lineTo(2,-2);ctx.closePath();ctx.fill();break;
      case 'crown':ctx.moveTo(-10,-6);ctx.lineTo(-5,-2);ctx.lineTo(0,-8);ctx.lineTo(5,-2);ctx.lineTo(10,-6);ctx.lineTo(8,6);ctx.lineTo(-8,6);ctx.closePath();ctx.fill();break;
    }
    ctx.restore();
  }
  function badge(kind,x,y,r,filled=true){
    ctx.save();ctx.translate(x,y);ctx.scale(r/24,r/24);ctx.lineJoin='round';ctx.beginPath();
    if(kind==='heart'){
      ctx.moveTo(0,9);ctx.bezierCurveTo(-5,4,-11,1,-11,-4);ctx.bezierCurveTo(-11,-10,-4,-11,0,-6);
      ctx.bezierCurveTo(4,-11,11,-10,11,-4);ctx.bezierCurveTo(11,1,5,4,0,9);
    }else for(let i=0;i<10;i++){
      const a=i*Math.PI/5-Math.PI/2,depth=i%2?5.3:11;ctx.lineTo(Math.cos(a)*depth,Math.sin(a)*depth);
    }
    ctx.closePath();ctx.shadowColor='rgba(48,33,11,.45)';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    ctx.fillStyle=filled?grad(-10,20,kind==='heart'?'#ffbf91':'#fff2a8',kind==='heart'?'#eb7551':'#f7aa24'):'#345953';
    ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle=filled?(kind==='heart'?'#ffe2ca':'#fff1ae'):'#c3e1d8';ctx.lineWidth=1.45;ctx.stroke();ctx.restore();
  }
  function panel(x,y,w,h){
    ctx.save();ctx.shadowColor='#241e214f';ctx.shadowBlur=44;ctx.shadowOffsetY=16;
    round(x,y,w,h,54,grad(y,h,'#fff5e5','#eddbc5'));ctx.restore();
    round(x+2,y+2,w-4,h-4,52,null,'#fff9ed',4);
    round(x+10,y+10,w-20,h-20,46,null,'#fff7e47d',2);
  }
  function button(id,label,x,y,w,h,{primary=false,symbol,mini=false}={}){
    targets.push({id,x,y,w,h});
    const over=hover===id;
    ctx.save();ctx.shadowColor=primary?'#8d521e55':'#72534443';ctx.shadowBlur=over?22:13;ctx.shadowOffsetY=8;
    round(x,y+4,w,h,h/2,primary?'#d79a3d':'#c0a894');ctx.restore();
    round(x,y,w,h,h/2,grad(y,h,primary?'#fff197':'#fffaf1',primary?'#ffcc53':'#edddc9'),over?'#fffcec':'#fff5e3',over?5:3);
    if(over)round(x+7,y+6,w-14,h-13,(h-13)/2,null,primary?'#ffdc78':'#f4b245',3);
    const color=ink,iconSize=mini?27:40;
    if(symbol)icon(symbol,label?x+Math.min(w*.18,70):x+w/2,y+h/2,iconSize,color);
    text(label,x+w/2+(symbol?23:0),y+h/2+1,mini?26:37,{color,weight:800,width:w-(symbol?104:22)});
  }
  function shade(strength=.58){
    ctx.save();ctx.translate(720,538);ctx.scale(1,.73);
    const g=ctx.createRadialGradient(0,0,70,0,0,705);
    g.addColorStop(0,`rgba(39,48,42,${strength})`);g.addColorStop(.65,`rgba(45,47,36,${strength*.58})`);g.addColorStop(1,'rgba(45,47,36,0)');
    ctx.fillStyle=g;ctx.fillRect(-705,-705,1410,1410);ctx.restore();
  }
  function pill(s,x,y,w,h,{light=false,symbol}={}){
    round(x,y,w,h,h/2,light?grad(y,h,'#fff0b5','#fbd276'):'#284b43ef',light?'#fff2cb':'#a0e1cf77',2);
    if(symbol)icon(symbol,x+37,y+h/2,32,light?'#925421':'#fff4db');
    text(s,x+w/2+(symbol?17:0),y+h/2,28,{color:light?'#704720':'#fff7e8',weight:760,width:w-(symbol?88:28)});
  }
  function ribbon(s){
    for(const side of [-1,1]){
      ctx.save();ctx.translate(720,0);ctx.scale(side,1);ctx.fillStyle=grad(187,64,'#ffe88c','#dfa842');
      ctx.beginPath();ctx.moveTo(180,187);ctx.lineTo(245,187);ctx.lineTo(226,220);ctx.lineTo(241,251);ctx.lineTo(180,251);ctx.closePath();ctx.fill();ctx.restore();
    }
    round(504,180,432,67,23,grad(180,67,'#fff0a6','#ffcd55'),'#fff3c8',3);
    icon('crown',561,212,37,'#925421');
    text(s,737,215,33,{color:'#704720',weight:860,width:326});
  }
  function hud(m,interactive){
    const x=156,y=46,w=1128,h=106;
    ctx.save();ctx.shadowColor='#1a332a61';ctx.shadowBlur=22;ctx.shadowOffsetY=7;
    round(x,y,w,h,53,grad(y,h,'#315c54f5','#244740f5'));ctx.restore();
    round(x,y,w,h,53,null,'#a0ebd9',4);
    round(x+9,y+9,w-18,h-18,44,null,'#baefe34b',1.5);
    round(x+104,y+h-5,w-208,4,2,'#ffe6a7d5');
    if(m.practice)text('练习',x+99,y+53,36,{color:cream,weight:830});
    else for(let i=0;i<3;i++)badge('heart',x+52+i*51,y+53,46,i<m.lives);
    round(548,y+20,344,66,33,'#23453ed6');
    text(m.practice?'教学 '+m.step+' / 3':'阶段 '+num(m.stage),720,y+54,40,{color:cream,weight:830,width:324});
    if(!m.practice){
      badge('star',1021,y+53,52);
      text(num(m.score),1053,y+54,38,{color:cream,weight:830,align:'left',width:interactive?123:188});
    }
    if(interactive)button('pause','',1194,y+15,76,76,{symbol:'pause',mini:true});
  }
  function home(m){
    ctx.save();ctx.translate(720,472);ctx.scale(.97,.86);
    const glow=ctx.createRadialGradient(0,0,80,0,0,638);
    glow.addColorStop(0,'#fffaf0f2');glow.addColorStop(.50,'#fffaf0c7');glow.addColorStop(1,'#fffaf000');
    ctx.fillStyle=glow;ctx.fillRect(-638,-638,1276,1276);ctx.restore();
    if(logo.complete&&logo.naturalWidth)ctx.drawImage(logo,400,126,640,358);
    else text('打砖块',720,305,112,{weight:900});
    // Neutral head aim is around y=599, between the first two controls.
    button('start','开始游戏',448,504,544,84,{primary:true,symbol:'play'});
    button('tutorial','新手教学',492,612,456,80,{symbol:'book'});
    button('settings','设置',492,708,456,80,{symbol:'gear'});
    badge('star',644,816,33);text('最高 '+num(m.best),674,818,25,{align:'left'});
    round(224,839,992,42,21,'#fffaf0e8');
    text(m.control,720,861,25,{color:ink,weight:760,width:950});
  }
  function guidePicture(i,x,y,w){
    round(x,y,w,170,25,grad(y,170,'#e0e4ce','#87b6a8'),'#fff5de',3);
    const c=x+w/2;
    if(i===0){
      round(c-58,y+114,116,22,11,grad(y+114,22,'#ffe68c','#e8a336'),'#fff5d8',4);
      icon('left',c-46,y+54,48,'#fffaf0');icon('right',c+46,y+54,48,'#fffaf0');
    }else if(i===1){
      for(const [j,k,col] of [[-1,0,'#f79b61'],[0,0,'#f2c14c'],[1,0,'#f49c66'],[-.5,-1,'#8ec2cc'],[.5,-1,'#f6d27a']]){
        round(c-23+j*49,y+56+k*33,46,30,7,col,'#fff3ca',2);
      }
      ctx.strokeStyle='#edf6e6b8';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(c-61,y+142);ctx.lineTo(c-11,y+99);ctx.stroke();
      ctx.fillStyle=grad(y+82,33,'#fffdfa','#e6dfce');ctx.beginPath();ctx.arc(c-12,y+100,15,0,Math.PI*2);ctx.fill();
    }else{
      for(let n=0;n<8;n++){const a=n*Math.PI/4;ctx.strokeStyle='#fff2ba';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(c+51*Math.cos(a),y+85+51*Math.sin(a));ctx.lineTo(c+64*Math.cos(a),y+85+64*Math.sin(a));ctx.stroke();}
      badge('star',c,y+85,95);
    }
  }
  function tutorial(m){
    shade(.23);panel(192,199,1056,673);
    text('新手教学',720,268,52,{weight:880});
    text('先看操作，再用普通球速练习',720,329,27,{color:muted});
    for(const [i,[title,line1,line2]] of m.steps.entries()){
      const x=272+i*303,y=366,w=290;
      round(x,y,w,329,32,'#fffaf070','#fff9ed');
      guidePicture(i,x+20,y+18,w-40);
      text(title,x+w/2,y+222,36,{weight:850});
      text(line1,x+w/2,y+268,24,{color:muted,width:w-27});
      text(line2,x+w/2,y+303,24,{color:muted,width:w-27});
    }
    button('home','返回主界面',355,764,258,62,{mini:true});
    button('practice','进入试玩关',633,759,448,70,{primary:true,mini:true});
  }
  function settings(m,flashText){
    if(m.hud)hud(m.hud,false);
    panel(117,184,612,810);
    text('设置',423,245,51,{weight:890});
    text('移动房间和球台 · 实时预览',423,307,29,{color:muted,weight:760});
    for(const [i,[k,label,value,directions]] of m.settings.entries()){
      const y=[350,422,494,608,680,752][i];
      if(i===3){round(154,574,538,2,1,'#c3a98b');text('操作与声音',423,589,24,{color:muted,weight:780});}
      text(label,159,y+26,25,{align:'left',weight:780,width:175});
      text(value,470,y+26,24,{color:'#315d50',weight:820,width:94});
      const labels=directions||['−','＋'];
      button('dec:'+k,labels[0],329,y,90,55,{mini:true});
      button('inc:'+k,labels[1],524,y,90,55,{mini:true});
    }
    button('calibrate','头部校准',156,824,171,60,{mini:true});
    button('mute',m.muted?'恢复声音':'全部静音',338,824,167,60,{mini:true});
    button('default','恢复默认',516,824,174,60,{mini:true});
    text(flashText||'左右平移头部，观察挡板变化',423,907,23,{color:muted,width:528});
    button('back','返回',270,925,306,56,{primary:true,mini:true});
  }
  function modal(page,m,flashText){
    const wide=page==='pause'||page==='end',x=wide?402:365,w=W-2*x,y=246;
    const h=page==='pause'?652:page==='end'?566:page==='learned'?542:476;
    panel(x,y,w,h);
    if(page==='pause'){
      round(666,193,108,108,54,grad(193,108,'#fff6e7','#ead9c4'),'#fff8e8',4);icon('pause',720,247,65);
    }else if(page==='end'||page==='learned'){
      round(668,195,104,104,52,grad(195,104,'#fff6e7','#ead9c4'),'#fff8e8',4);badge('star',720,247,77);
    }
    text(m.title,720,m.totals?345:342,58,{weight:880,width:w-68});
    text(flashText||m.sub,720,410,26,{color:muted,width:w-82});
    let by=page==='pause'?453:page==='end'?605:469;
    if(m.totals){
      const labels=['星星积分','到达阶段','本地最高分'];
      for(let i=0;i<3;i++){
        const cx=530+i*190;round(cx-86,459,172,107,24,'#fff9e79e');
        text(labels[i],cx,487,22,{color:muted});text(num(m.totals[i]),cx,531,40,{weight:870,width:152});
      }
    }
    for(const [i,[id,label,symbol]] of m.opts.entries()){
      button(id,label,475,by,490,82,{primary:i===0,symbol});by+=100;
    }
  }
  function draw(page,m,active,flashText,diagnostics){
    targets=[];hover=active;ctx.clearRect(0,0,W,H);
    if(page==='home')home(m);
    else if(page==='intro')tutorial(m);
    else if(page==='settings')settings(m,flashText);
    else if(page==='play'){
      hud(m.hud,true);
      const feedback=flashText||m.notice;
      if(m.notice?.startsWith('阶段 ')&&!flashText)ribbon(m.notice);
      else if(m.notice?.startsWith('Speed up')&&!flashText)pill('获得加速！  '+m.notice.split(' · ')[1],486,181,468,62,{light:true,symbol:'bolt'});
      else if(feedback)pill(feedback,436,177,568,60,{light:true});
      if(!feedback&&m.hint)pill(m.hint,362,177,716,60);
      if(m.powers.length){
        const width=220,gap=10,y=feedback?266:179,start=(W-m.powers.length*(width+gap)+gap)/2;
        for(const [i,p] of m.powers.entries()){
          const x=start+i*(width+gap);
          round(x,y,width,54,27,'#fff8e8f4','#fff7e8');
          round(x+17,y+17,16,20,7,'#'+p.color.toString(16),'#fff3d6');
          text(`${p.label} · ${p.seconds} 秒`,x+124,y+28,24,{width:167,weight:790});
        }
      }
    }else{
      shade(.53);
      if(m.hud)hud(m.hud,false);
      modal(page,m,flashText);
    }
    if(flashText&&(page==='home'||page==='intro'))pill(flashText,430,65,580,66,{light:true});
    if(diagnostics){
      round(100,994,1240,65,18,'#23453ef3','#c3e1d8');
      for(const [i,line] of diagnostics.entries())text(line,720,1012+i*28,23,{color:cream,width:1190});
    }
  }
  function hit(u,v){
    const x=u*W,y=(1-v)*H;
    return targets.find(t=>x>=t.x&&x<=t.x+t.w&&y>=t.y&&y<=t.y+t.h)?.id;
  }
  return {canvas,draw,hit};
}
