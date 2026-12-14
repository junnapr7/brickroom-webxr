/* Simulation coordinates: +x right, +y up, +z away from player. */
const BrickGame=(()=>{
  const W=1.08,D=2.18,R=.055,P=.23,LIMIT=W-P, SPEED=[0,1.28,1.58,1.88], STEP=1/120;
  // Local surface of the tilted tray, measured from the arena origin (metres).
  const TABLE_Y=-.0055,REST_Y=TABLE_Y+R,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const POWER_TIME=10,MAX_POWER_BRICKS=2,powers={big:{label:'小球变大',color:0xf49b59},slow:{label:'球速减慢',color:0x76a9da},split:{label:'双球',color:0xb48ce2},wide:{label:'挡板变宽',color:0x74c4a0}};
  const powerKeys=Object.keys(powers),makePowerTimers=()=>({big:0,slow:0,split:0,wide:0});
  const tierFor=t=>t>=85?3:t>=36?2:1;
  function seed(w){let n=(w*104729+281)|0; return ()=>{n=(Math.imul(1664525,n)+1013904223)|0;return (n>>>0)/4294967296;};}
  function layout(w,practice=false){
    if(practice)return [-.58,0,.58].map((x,i)=>({id:i,x,y:TABLE_Y+.13,z:1.55,w:.46,h:.26,d:.21,c:[0,2,3][i],alive:true}));
    const rand=seed(w),out=[],rows=Math.min(4,2+(w>1?1:0)+(w>4?1:0));
    for(let row=0;row<rows;row++){
      const cols=(w+row)%3===0?4:5, unit=(W*2-.08)/cols;
      for(let i=0;i<cols;i++)out.push({id:out.length,x:(i-(cols-1)/2)*unit,y:.183,z:1.18+row*.24+.045*Math.sin(i+w),w:unit*(.80+rand()*.13),h:.22+rand()*.03,d:.18,c:(row+i+w+Math.floor(rand()*3))%5,alive:true});
    }
    if(w>=2){const hard=out[Math.floor(rand()*Math.min(4,out.length))];hard.kind='hard';hard.hp=2;}
    // Space ability bricks apart without replacing the hard brick.
    const eligible=out.filter(b=>!b.kind),count=Math.min(w,MAX_POWER_BRICKS,eligible.length);
    for(let i=0;i<count;i++){
      const b=eligible[w===1?2:Math.floor((i+.35)*eligible.length/count)];b.kind='energy';b.c=1;
    }
    for(const b of out)b.y=TABLE_Y+b.h/2;
    return out;
  }
  // Slab intersection. Ignore a separating contact so that one impact scores once.
  function hitBox(b,v,brick,tmax){
    let enter=-Infinity,exit=Infinity,axis='z',side=1;
    for(const [k,dim] of [['x','w'],['y','h'],['z','d']]){
      const delta=b[k]-brick[k],half=brick[dim]/2+b.radius;
      if(Math.abs(v[k])<1e-9){if(Math.abs(delta)>half)return null;continue;}
      let a=(-half-delta)/v[k],c=(half-delta)/v[k],s=-1;
      if(a>c){[a,c]=[c,a];s=1;}
      if(a>enter){enter=a;axis=k;side=s;}exit=Math.min(exit,c);
    }
    return enter>=-1e-7&&enter<=exit&&enter<=tmax?{t:Math.max(0,enter),axis,side}:null;
  }
  class Game{
    constructor(notify=()=>{},random=Math.random){
      this.notify=notify;this.random=random;this.mode='home';this.paddle=0;this.acc=0;this.round=1;this.level=1;this.score=0;this.lives=3;
      this.bricks=layout(1);this.effects=makePowerTimers();this.nextBall=0;this.balls=[this.ballAt(0,.12,0,1)];this.notice='';this.noticeTime=0;this.phase='';this.tutorial=false;
    }
    get radius(){return this.effects.big>0?R*1.6:R;}
    get paddleWidth(){return this.effects.wide>0?P*1.4:P;}
    get activePowers(){return powerKeys.filter(k=>this.effects[k]>0).map(k=>({key:k,...powers[k],seconds:Math.ceil(this.effects[k])}));}
    ballAt(x,z,vx,vz){const radius=this.radius;return {id:++this.nextBall,x,y:TABLE_Y+radius,z,radius,lift:0,v:{x:vx,y:0,z:vz}};}
    event(type,extra={}){this.notify(type,extra);}
    start(tutorial=false){
      Object.assign(this,{tutorial,mode:'active',round:1,level:1,speed:SPEED[1],score:0,lives:3,clock:0,acc:0,step:tutorial?1:0,left:false,right:false,notice:'',noticeTime:0,paddle:0,effects:makePowerTimers(),bricks:tutorial?[]:layout(1),phase:tutorial?'move':'serve',timer:1.35,serves:0});
      this.balls=[this.ballAt(0,.12,0,1)];this.event('layout');this.event('state');
    }
    toast(s,d=1.6){this.notice=s;this.noticeTime=d;this.event('notice');}
    launch(){
      this.phase='flight';this.serves++;const x=.11*Math.sin(this.serves*2.4+this.round);
      const b=this.ballAt(this.paddle,.12,x,Math.sqrt(1-x*x));this.balls=[b];
      if(this.effects.split>0)this.splitBall(b);
      this.event('serve');
    }
    incoming(){this.phase='flight';this.balls=[this.ballAt(.26,1.35,0,-1)];this.event('state');}
    splitBall(b){
      if(this.balls.length!==1)return;
      const sign=b.v.z<0?-1:1,angle=Math.asin(clamp(b.v.x,-1,1)),turn=angle>0?-.42:.42;
      const a=clamp(angle+turn,-1.34,1.34);
      const other=this.ballAt(b.x,b.z,Math.sin(a),sign*Math.cos(a));
      other.y=b.y+other.radius-b.radius;other.lift=b.lift;this.balls.push(other);
    }
    grantPower(brick,ball){
      const key=powerKeys[Math.floor(this.random()*powerKeys.length)];
      this.effects[key]+=POWER_TIME;
      if(key==='split')this.splitBall(ball);
      this.event('power',{key,brick});
    }
    resizeBall(b){
      const r=this.radius,old=b.radius;
      if(r===old)return;
      b.y+=r-old;b.radius=r;
      const within=(a,n)=>a==='x'?n>=-W+r&&n<=W-r:n>=r&&n<=D-r;
      b.x=clamp(b.x,-W+r,W-r);b.z=clamp(b.z,r,D-r);
      if(r<old)return;
      // Growing against a brick can embed the sphere in its expanded hit box.
      for(let i=0;i<4;i++){
        const q=this.bricks.find(q=>q.alive&&Math.abs(b.x-q.x)<q.w/2+r&&Math.abs(b.z-q.z)<q.d/2+r);
        if(!q)break;
        const exits=[['x',q.x-q.w/2-r-.0002],['x',q.x+q.w/2+r+.0002],['z',q.z-q.d/2-r-.0002],['z',q.z+q.d/2+r+.0002]];
        const e=exits.filter(([a,n])=>within(a,n)).sort(([a,n],[c,m])=>Math.abs(b[a]-n)-Math.abs(b[c]-m))[0];
        if(!e)break;
        const [a,n]=e;if((n-b[a])*b.v[a]<0)b.v[a]*=-1;b[a]=n;
      }
    }
    tick(dt,target){
      if(this.mode!=='active')return;
      this.acc+=Math.min(dt,.09);
      while(this.acc>=STEP&&this.mode==='active'){this.acc-=STEP;this.sim(STEP,target);}
    }
    sim(dt,target){
      const width=this.paddleWidth;
      this.paddle=clamp(this.paddle+(clamp(target,-W+width,W-width)-this.paddle)*(1-Math.exp(-dt*26)),-W+width,W-width);
      if(this.noticeTime>0){this.noticeTime-=dt;if(this.noticeTime<=0){this.notice='';this.event('notice');}}
      if(this.phase==='move'){
        if(this.paddle<-.32)this.left=true;if(this.paddle>.32)this.right=true;
        if(this.left&&this.right){this.step=2;this.incoming();}return;
      }
      if(this.phase==='wave'||this.phase==='serve'){
        this.timer-=dt;if(this.phase==='serve')this.balls[0].x=this.paddle;
        if(this.timer<=0){
          if(this.phase==='wave'){this.round++;this.bricks=layout(this.round);this.phase='serve';this.timer=1;this.balls=[this.ballAt(this.paddle,.12,0,1)];this.event('layout');}
          else if(this.tutorial&&this.step===2)this.incoming();else this.launch();
        }return;
      }
      if(this.phase!=='flight')return;
      if(!this.tutorial)this.clock+=dt;
      const splitWasActive=this.effects.split>0;
      for(const k of powerKeys)if(this.effects[k]>0)this.effects[k]=this.effects[k]-dt>1e-9?this.effects[k]-dt:0;
      if(splitWasActive&&!this.effects.split&&this.balls.length>1)this.balls.splice(1);
      this.speed+=(SPEED[this.level]-this.speed)*(1-Math.exp(-dt*1.25));
      for(const b of [...this.balls]){
        this.resizeBall(b);
        if(!this.moveBall(b,dt,width))this.balls.splice(this.balls.indexOf(b),1);
        if(this.phase!=='flight'||this.mode!=='active')return;
      }
      if(!this.balls.length)this.miss();
    }
    moveBall(b,dt,width){
      const floor=TABLE_Y+b.radius,r=b.radius;
      if(b.lift>0||b.y>floor){
        b.y+=b.lift*dt-2.45*dt*dt;b.lift-=4.9*dt;
        if(b.y<=floor){b.y=floor;b.lift=0;}
      }
      let remain=dt;
      for(let i=0;i<5&&remain>1e-7&&this.phase==='flight'&&this.mode==='active';i++){
        const u=b.v,speed=this.speed*(this.effects.slow>0?.72:1),v={x:u.x*speed,y:u.y*speed,z:u.z*speed};
        let e=null;
        const offer=(t,kind,axis,side,brick)=>{if(t>=-1e-7&&t<=remain&&(!e||t<e.t))e={t:Math.max(0,t),kind,axis,side,brick};};
        if(v.x>0)offer((W-r-b.x)/v.x,'wall','x',-1);else if(v.x<0)offer((-W+r-b.x)/v.x,'wall','x',1);
        if(v.z>0)offer((D-r-b.z)/v.z,'wall','z',-1);else if(v.z<0)offer((r-b.z)/v.z,'paddle','z',1);
        for(const brick of this.bricks){if(!brick.alive)continue;const h=hitBox(b,v,brick,remain);if(h)offer(h.t,'brick',h.axis,h.side,brick);}
        const t=e?e.t:remain;b.x+=v.x*t;b.y+=v.y*t;b.z+=v.z*t;remain-=t;
        if(!e)break;b[e.axis]+=e.side*.00012;
        if(e.kind==='paddle'){
          const off=b.x-this.paddle;
          if(Math.abs(off)>width+r)return false;
          const angle=clamp(off/width,-1,1)*.99;
          u.x=Math.sin(angle);u.y=0;u.z=Math.cos(angle);b.lift=.21;
          this.event('catch',{x:b.x});
          if(this.tutorial&&this.step===2){this.step=3;this.bricks=layout(1,true);this.event('layout');this.toast('接住了！现在清空三块积木。');}
          if(!this.tutorial&&tierFor(this.clock)>this.level){this.level++;this.toast('Speed up · Lv.'+this.level,2.1);this.event('speed');}
        }else{
          u[e.axis]*=-1;
          if(e.kind==='brick'){
            b.lift=.14;const brick=e.brick;brick.hp=(brick.hp||1)-1;brick.alive=brick.hp>0;const points=[0,3,5,7][this.level];if(!this.tutorial)this.score+=points;
            this.event('hit',{brick,points});
            if(brick.kind==='energy'&&!brick.alive)this.grantPower(brick,b);
            if(!this.bricks.some(q=>q.alive)){
              if(this.tutorial){this.mode='learned';this.event('complete');}
              else{this.phase='wave';this.timer=1.6;this.toast('阶段 '+this.round+' 完成！',1.55);this.event('clear');}return true;
            }
          }else if(e.axis!=='y')this.event('wall',{x:b.x});
        }
      }
      return true;
    }
    miss(){
      if(!this.tutorial)this.lives--;
      this.event('miss');if(!this.tutorial&&this.lives===0){this.mode='end';this.event('end');return;}
      this.phase='serve';this.timer=1.15;this.balls=[this.ballAt(this.paddle,.12,0,1)];this.toast(this.tutorial?'再试一次，接住落点光圈处的球':'漏接 · 剩余 '+this.lives+' 条生命',1.15);
    }
    predicted(b){const a=W-b.radius,raw=b.x+b.v.x*((b.radius-b.z)/b.v.z);
      const m=((raw+a)%(4*a)+4*a)%(4*a);return m<=2*a?m-a:3*a-m;}
  }
  return {Game,layout,powers,W,D,R,P,LIMIT,SPEED,TABLE_Y,REST_Y,clamp};
})();
