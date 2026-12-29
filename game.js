'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('field'),ctx=canvas.getContext('2d'),hero=$('hero').firstElementChild;
const PI=Math.PI,T=PI*2,sin=Math.sin,cos=Math.cos,floor=Math.floor,sqrt=Math.sqrt,min=Math.min,max=Math.max;
const clamp=(n,a,b)=>max(a,min(b,n)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const text={
 tag:['Circle the stars. Dodge the storms.','Taare ghero. Toofaan se bacho.'],
 start:['Play','Khelo'],how:['How to play','Kaise khelein'],best:['Best','Best'],score:['Score','Score'],
 first:['Drag a loop around the stars, then release!','Taaron ke chaaron taraf loop banao, phir chhodo!'],
 startHint:['Tap one star or draw a loop to catch more.','Ek taara tap karo ya loop bana ke kai pakdo.'],
 firstMistake:['Try a bigger loop around the stars','Taaron ke aas-paas bada loop banao'],
 avoid:['Avoid storm clouds!','Toofaan se bacho!'],miss:['Miss!','Chook gaye!'],zap:['Storm!','Toofaan!'],
 gold:['Star rush!','Star rush!'],last:['Final 10 seconds!','Aakhri 10 second!'],
 fever:['Fever','Fever'],feverOn:['Fever ×2','Fever ×2'],eight:['Infinity ×2','Infinity ×2'],
 pause:['Paused','Game ruka hai'],resume:['Resume','Jaari rakho'],home:['Main menu','Main menu'],
 rules1:['Drag a loop and release to catch stars. A tap catches one for 50 points. First catch starts the <b>60-second</b> clock.','Loop banao aur chhodo. Ek taara tap karne par 50 points milenge. Pehli catch se <b>60 second</b> shuru.'],
 rules2:['Storm clouds break your combo. Catch <b>10 stars</b> to turn clouds into bonus stars for 6 seconds.','Toofaan se combo tootega. <b>10 taare</b> pakdo aur 6 second ke liye baadal bhi taare ban jaayenge.'],
 rules3:['Draw a figure <b>8</b> with stars in both loops for <b>double points</b>.','Ek hi stroke mein <b>8</b> banao. Dono loops mein taare pakdo aur <b>double points</b> paao.'],
 devices:['Chase a high score with a mouse, trackpad or touchscreen in a modern browser. Esc pauses.','Phone ya computer ke browser mein touch, mouse ya trackpad se high score banao. Esc se pause karo.'],
 stormHint:['Loop around stars only','Sirf taare ghero'],infHint:['Try an 8 around two groups for double points!','Do groups ke aas-paas 8 banao, double points paao!'],
 end:['Time’s up!','Time khatam!'],record:['New best!','Naya record!'],beat:['Challenge won!','Jeet gaye!'],
 again:['Play again','Phir khelo'],stars:['Stars','Taare'],maxCombo:['Best combo','Best combo'],eights:['Figure 8s','8 loops'],
 challenge:['Copy challenge link','Challenge link copy karo'],copied:['Challenge link copied!','Challenge link copy ho gaya!'],
 copy:['Copy your score','Score copy karo'],copiedScore:['Score copied!','Score copy ho gaya!'],target:['Beat','Harao'],
 mm:['Play for 60 seconds. Draw an 8 for double points.','60 second tak khelo. 8 banao, double points paao.'],
 sound:['Sound','Awaaz'],full:['Fullscreen','Full screen'],close:['Close','Band karo'],pauseBtn:['Pause','Pause'],ready:['Go!','Chalo!']
};
function read(k,fb){try{return localStorage.getItem('looptail.'+k)||fb}catch{return fb}}
function write(k,v){try{localStorage.setItem('looptail.'+k,v)}catch{}}
let lang=read('lang','en')==='hi'?1:0,sound=read('sound','on')==='on',best=Number(read('best','0'))||0;
const tr=k=>text[k][lang],fmt=n=>n.toLocaleString('en-US');
let challenge,goal,mode='home',W=0,H=0,D=1,R=25,t=0,animate=0,old=0,fireAt=0,pointer=null,trail=[];
let items=[],fx=[],rings=[],words=[],stars=[],flags=[],guide,ready,score,chain,peak,caught,eights,energy,fever,chainTime,time,seed,rng,elapsed,nextStar,shaker,flash,flashColor,champion,notices,nextHint,feverC,streak,bannerTimer,toastTimer;
function getChallenge(){
 const u=new URLSearchParams(location.search);
 challenge=Number(u.get('fly'))>>>0;goal=clamp(parseInt(u.get('beat'),10)||0,0,99999999);
}
getChallenge();
function names(){
 document.documentElement.lang=lang?'hi-Latn':'en';
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));
 $('language').textContent=lang?'HI':'EN';
 $('language').setAttribute('aria-label',lang?'Switch to English':'Switch to Hinglish');
 $('language').title=lang?'English':'Hinglish';
 $('bestScore').textContent=fmt(best);
 if(challenge&&goal)$('tag').textContent=tr('target')+' '+fmt(goal)+'  •  60s';
 for(const [id,key] of [['pause','pauseBtn'],['audio','sound'],['fullscreen','full'],['close','close']]){
  $(id).title=tr(key);$(id).setAttribute('aria-label',tr(key));
 }
 $('field').setAttribute('aria-label',tr('first'));
 $('audio').setAttribute('aria-pressed',sound);
 $('audio').querySelector('use').setAttribute('href',sound?'#volume':'#muteIcon');
}
names();
function randomGen(n){return ()=>{n|=0;n=n+0x6D2B79F5|0;let a=Math.imul(n^n>>>15,1|n);a=a+Math.imul(a^a>>>7,61|a)^a;return ((a^a>>>14)>>>0)/4294967296}}
const rot=(a,r)=>({x:cos(a)*r,y:sin(a)*r});
const rnd=(a,b)=>a+Math.random()*(b-a);
let ac,bus,beat=0,nextNote=0;
function wake(){
 if(!sound)return;
 try{
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();bus=ac.createGain();bus.gain.value=.37;bus.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume().catch(()=>{});
 bus.gain.setTargetAtTime(.37,ac.currentTime,.02)
 }catch{}
}
function note(hz,dur=.2,vol=.25,delay=0,type='sine',end){
 if(!ac||!sound)return;
 const a=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.setValueAtTime(hz,a);
 if(end)o.frequency.exponentialRampToValueAtTime(end,a+dur*.83);
 g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(vol,a+.009);g.gain.exponentialRampToValueAtTime(.0001,a+dur);
 o.connect(g);g.connect(bus);o.start(a);o.stop(a+dur+.02);
}
const pitch=n=>220*2**(n/12);
function chime(notes,tempo=.08,v=.28){notes.forEach((n,i)=>{note(pitch(n),.44,v,i*tempo);note(pitch(n+12),.21,v*.27,i*tempo,'triangle')})}
function music(){
 if(!ac||!sound||!ready)return;
 if(nextNote<ac.currentTime-.15)nextNote=ac.currentTime;
 while(nextNote<ac.currentTime+.08){
  let d=max(0,nextNote-ac.currentTime),p=beat%16,root=[0,5,7,3][floor(beat/16)%4];
  if(p%4===0){note(136,.19,.28,d,'sine',45);note(pitch(root-12),.46,.15,d,'triangle')}
  if(p%8===4)note(365,.12,.11,d,'triangle',144);
  if(p%4===2)note(1600,.06,.028,d,'square',830);
  let n=[12,0,15,19,0,17,15,0,10,0,12,0,7,10,0,7][p];
  if(n)note(pitch(n+root),.27,.09,d,'triangle');
  if(fever>0&&p%2)note(pitch([19,24,27,31][p%5%4]+root),.15,.08,d);
  nextNote+=fever>0?.106:time<10?.112:.137;beat++;
 }
}
function resize(){
 let w=W,h=H;
 W=canvas.clientWidth;H=canvas.clientHeight;D=min(2,devicePixelRatio||1,Math.sqrt(3400000/(W*H)));
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);
 R=clamp(min(W,H)*.045,16,48);
 const pr=randomGen(3271);
 stars=Array.from({length:floor(clamp(W*H/12500,30,150))},()=>({x:pr()*W,y:pr()*H*.85,r:pr()**3*2.9+.6,a:pr()*T}));
 flags=Array.from({length:13},(_,i)=>({x:[.05,.93,.17,.47,.89,.59,.32,.1,.76,.97,.41,.64,.25][i],y:[.28,.66,.78,.13,.8,.69,.73,.64,.81,.36,.79,.08,.08][i],r:pr()*.6+.34,a:pr()*T}));
 if(w&&items.length&&(w!==W||h!==H)){
  pointer=null;trail=[];fx=[];words=[];rings=[];
  for(let s of items){s.x=s.x/w*W;s.y=s.y/h*H;confine(s)}
  separate();if(mode==='run'&&!ready)intro();
 }
}
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,max(0,r),0,T);c.fillStyle=fill;c.fill()}
function path(c,points,close=true){c.beginPath();for(let p of points)c.lineTo(p.x,p.y);if(close)c.closePath()}
function stroke(c,color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function fill(c,color){c.fillStyle=color;c.fill()}
function shine(c,x,y,r,color='#fffbd8'){
 c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+r*.08,y-r*.09,x+r*.74,y);c.quadraticCurveTo(x+r*.1,y+r*.09,x,y+r);c.quadraticCurveTo(x-r*.1,y+r*.09,x-r*.74,y);c.quadraticCurveTo(x-r*.1,y-r*.09,x,y-r);fill(c,color);
}
function halo(c,x,y,r,color){
 let g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(255,187,75,0)');circle(c,x,y,r,g)
}
function star(c,x,y,r,angle=0,blue=false,happy=false){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r/30,r/30);c.lineJoin='round';c.lineCap='round';
 let ps=Array.from({length:10},(_,i)=>rot(-PI/2+i*PI/5,i%2?16:31));
 path(c,ps);stroke(c,blue?'#0d436c':'#9b3c2a',10);
 stroke(c,blue?'#73ffff':'#fff697',6);
 let g=c.createLinearGradient(0,-28,0,24);
 g.addColorStop(0,blue?'#fff':'#fff875');g.addColorStop(.52,blue?'#6fffff':'#ffdf28');g.addColorStop(1,blue?'#00a8f5':'#ff8e15');
 fill(c,g);c.beginPath();c.moveTo(-23,-7);c.lineTo(-8,-9);c.lineTo(-1,-24);stroke(c,'#fffce3',3.3);
 for(let a of [-1,1]){
  if(happy){c.beginPath();c.arc(a*7,2,3.2,PI,T);stroke(c,'#48204a',2.4)}
  else{c.beginPath();c.ellipse(a*7,0,2.25,4.1,0,0,T);fill(c,'#43214b');circle(c,a*7-.5,-1.4,.85,'white')}
  c.beginPath();c.ellipse(a*11,5.3,3.4,1.9,0,0,T);fill(c,blue?'#42a9df':'#ff8260');
 }
 c.beginPath();c.arc(0,3.1,3.6,.15,PI-.15);stroke(c,'#52244a',1.95);c.restore()
}
function storm(c,x,y,r,angle=0){
 c.save();c.translate(x,y);c.scale(r/30,r/30);c.rotate(angle);c.lineJoin='round';c.lineCap='round';
 const cloud=new Path2D('M-17 15C-38 15 -39 -13 -21 -14C-19 -33 10 -35 15 -18C31 -21 42 10 19 15Z');
 c.strokeStyle='#ff8394';c.lineWidth=8;c.stroke(cloud);c.strokeStyle='#331044';c.lineWidth=4.5;c.stroke(cloud);
 let grad=c.createLinearGradient(0,-28,0,19);grad.addColorStop(0,'#9755cf');grad.addColorStop(.52,'#55257f');grad.addColorStop(1,'#291440');c.fillStyle=grad;c.fill(cloud);
 c.beginPath();c.arc(-2,-10,14,3.45,5);stroke(c,'#d791ed',2.7);
 for(let a of [-1,1]){
 c.beginPath();c.moveTo(a*3,-3);c.lineTo(a*16,-9);c.quadraticCurveTo(a*15,5,a*4,1);fill(c,'#ff778b');circle(c,a*10,-2.5,2.3,'#fff4aa')
 }
 c.beginPath();c.moveTo(-3,12);c.lineTo(8,12);c.lineTo(2,20);c.lineTo(9,20);c.lineTo(-6,34);c.lineTo(-3,24);c.lineTo(-10,24);c.closePath();stroke(c,'#521845',4);fill(c,'#ffdb32');
 c.restore()
}
function kite(o,i){
 let size=R*o.r*.88,x=o.x*W+sin(animate*.62+o.a)*size*.71,y=o.y*H+sin(animate*.86+o.a)*size*.6;
 let palette=[['#fc5340','#ffcb35'],['#24e0d7','#176ea8'],['#ee4779','#ffb2c4'],['#ffd949','#fd741c']][i%4];
 ctx.save();ctx.globalAlpha=.84;ctx.translate(x,y);ctx.rotate((i%2?-1:1)*.43+sin(o.a+animate)*.22);ctx.scale(size,size);
 ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-.1,1.8,sin(animate+o.a),2.4,.8,3.2);stroke(ctx,'#fff4ccaa',.055);
 ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(.86,-.14);ctx.lineTo(0,1.13);ctx.lineTo(-.86,-.14);ctx.closePath();fill(ctx,palette[0]);stroke(ctx,'#3b154580',.055);
 ctx.beginPath();ctx.lineTo(0,-1);ctx.lineTo(.86,-.14);ctx.lineTo(0,1.13);fill(ctx,palette[1]);
 ctx.beginPath();ctx.moveTo(-.86,-.14);ctx.quadraticCurveTo(0,-.69,.86,-.14);stroke(ctx,'#fff4ccbb',.05);
 ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(-.34,1.34);ctx.lineTo(.34,1.34);fill(ctx,palette[1]);ctx.restore()
}
function sky(){
 for(let s of stars){
  let m=sin(animate*1.65+s.a);
  ctx.globalAlpha=.66+.32*m;
  if(s.r>2.2)shine(ctx,s.x,s.y,s.r*(2+m));else circle(ctx,s.x,s.y,s.r*.77,'#fffae9')
 }
 ctx.globalAlpha=1;
 if(mode!=='run'&&mode!=='paused')flags.forEach(kite)
}
function splash(){
 const portrait=W<=H,A=$('hero').offsetWidth;
 const x=W*(portrait?.50:.72)-A*.5,y=H*(portrait?.273:(H<=540?.51:.46))-A*.5;
 const b=sin(animate*1.5);
 ctx.save();ctx.translate(x,y);ctx.scale(A,A);ctx.lineCap='round';
 let ribbon=new Path2D('M1.5 .24 C1.19 .21 1.21 .9 .93 .98 C.6 1.08 .5 .76 .72 .725 C1 .68 .84 1.21 .31 .99 Q.23 .96 .18 .94');
 ctx.shadowColor='#ffb51e';ctx.shadowBlur=12;ctx.strokeStyle='#ff9533';ctx.lineWidth=.014;ctx.stroke(ribbon);ctx.strokeStyle='#fff6ad';ctx.lineWidth=.007;ctx.stroke(ribbon);
 ctx.shadowBlur=0;ctx.setLineDash([.001,.063]);ctx.lineWidth=.012;ctx.lineDashOffset=animate*.14;ctx.strokeStyle='#fff';ctx.stroke(ribbon);ctx.restore();
 const pos=portrait?[[.00,.35,.067],[1.015,.72,.076],[.69,.855,.055]]:[[-.037,.28,.074],[1.015,.765,.081],[.69,.91,.058]];
 for(let [u,v,rad] of pos){
  let xx=x+u*A,yy=y+v*A+b*A*.017*(u>.5?-1:1),r=A*rad;
  halo(ctx,xx,yy,r*2.05,'#ffca44bb');star(ctx,xx,yy,r,sin(u*9+animate*1.2)*.19,u===.69,false);shine(ctx,xx+r*.85,yy-r*.87,r*(.29+.12*b))
 }
 for(let [u,v] of [[.015,.6],[.12,.14],[.76,.08],[.87,.81],[.43,.95],[1.04,.33],[-.08,.49]]){
  let z=sin(animate*2+u*17);shine(ctx,x+A*u,y+A*v,A*(.023+.009*z),'#fff7aa')
 }
}
function pop(x,y,color,n=22,v=1){
 for(let i=0;i<n*(reduced?.25:1);i++){
  let a=rnd(0,T),sp=rnd(1.3,7)*R*v,life=rnd(.32,.91);
  fx.push({x,y,vx:cos(a)*sp,vy:sin(a)*sp,life,ttl:life,color:i%3?color:'#fff7c7',r:rnd(.04,.16)*R,star:i%4===0})
 }
}
function firework(x,y){
 const color=['#ffb340','#60fffd','#ff6faa','#fff185','#bfa7ff'][floor(Math.random()*5)];
 for(let i=0;i<36;i++){let a=T*i/36,v=R*(i%2?3.8:5.7),life=rnd(.8,1.36);fx.push({x,y,vx:cos(a)*v,vy:sin(a)*v,ttl:life,life,color:i%4?color:'#fff',r:R*.077,fire:true})}
}
function label(x,y,str,color='#fff59a',size=1){
 words.push({x:clamp(x,70,W-70),y:clamp(y,85,H-32),str,color,life:1,size})
}
function effects(dt){
 ctx.lineCap='round';
 for(let f of fx){
  f.life-=dt;if(f.life<=0)continue;
  f.x+=dt*f.vx;f.y+=dt*f.vy;f.vy+=dt*R*6.5;f.vx*=Math.exp(-dt*1.6);f.vy*=Math.exp(-dt*1.6);
  ctx.globalAlpha=min(1,2*f.life/f.ttl);
  if(f.fire){ctx.beginPath();ctx.moveTo(f.x-f.vx*.12,f.y-f.vy*.12);ctx.lineTo(f.x,f.y);stroke(ctx,f.color,f.r*.7)}
  if(f.star)shine(ctx,f.x,f.y,f.r*2,f.color);else circle(ctx,f.x,f.y,f.r*min(1,2*f.life/f.ttl),f.color)
 }
 fx=fx.filter(f=>f.life>0).slice(-580);
 for(let f of rings){
  f.life-=dt*2.6;if(f.life<0)continue;
  ctx.globalAlpha=f.life;path(ctx,f.points);stroke(ctx,f.color,4+9*(1-f.life));ctx.globalAlpha=f.life*.25;ctx.fillStyle=f.color;ctx.fill('evenodd')
 }
 rings=rings.filter(f=>f.life>0);
 ctx.textAlign='center';ctx.lineJoin='round';ctx.textBaseline='middle';
 for(let f of words){
  f.life-=dt*1.07;if(f.life<0)continue;f.y-=dt*R*1.35;
  let s=clamp(R*1.04,21,46)*f.size*(1+.23*sin((1-f.life)*PI*4)*f.life**3);
  ctx.font='1000 '+s+'px "Segoe UI",system-ui,sans-serif';ctx.lineWidth=max(4,s*.18);ctx.strokeStyle='#34144e';ctx.fillStyle=f.color;ctx.globalAlpha=min(1,f.life*3);
  ctx.strokeText(f.str,f.x,f.y,W*.86);ctx.fillText(f.str,f.x,f.y,W*.86)
 }
 words=words.filter(f=>f.life>0);
 ctx.globalAlpha=1
}
function confine(s){
 let pad=min(R*2.1,W*.16),top=min(H*.29,max(76,R*3.15)),bottom=H-min(H*.24,max(70,R*3.15));
 s.x=clamp(s.x,pad,W-pad);s.y=clamp(s.y,top,bottom)
}
function separate(){
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  let a=items[i],b=items[j],d=distance(a,b),q=R*(a.bad||b.bad?2.9:2.52);
  if(d>=q)continue;
  let dx=(a.x-b.x)/(d||1),dy=(a.y-b.y)/(d||1),push=(q-d)*.5;
  if(!d)dx=1;
  a.x+=dx*push;a.y+=dy*push;b.x-=dx*push;b.y-=dy*push;confine(a);confine(b)
 }
}
function addItem(bad=false,x,y,instant=false){
 let s={bad,a:rng()*T,life:instant?1:0,blue:!bad&&rng()<.12};
 if(x===undefined){
  let bestGap=-1;
  for(let i=0;i<32;i++){
   let c={x:rng()*W,y:rng()*H};confine(c);
   let gap=min(...items.map(e=>distance(e,c)));
   if(gap>bestGap){s.x=c.x;s.y=c.y;bestGap=gap}
   if(gap>R*(bad?5:3.8))break
  }
 }else{s.x=x;s.y=y;confine(s)}
 items.push(s);
}
function intro(){
 items=[];let r=R*1.67;
 for(let a of [0,1,2]){let v=a*T/3-PI*.5;addItem(false,W*.5+r*cos(v),H*.47+r*sin(v),true);items[a].blue=false}
}
function start(){
 wake();hideDialog();setMode('run');seed=challenge||((Math.random()*4294967295)>>>0)||1;rng=randomGen(seed);
 fx=[];words=[];rings=[];trail=[];pointer=null;champion=null;
 score=chain=peak=caught=eights=energy=fever=chainTime=elapsed=nextStar=shaker=flash=feverC=streak=beat=nextNote=bannerTimer=0;
 ready=false;time=60;notices=[];nextHint=t+4;guide=tr('first');
 intro();hud();chime([7,12,15,19]);old=performance.now()
}
function runStart(){
 ready=true;guide='';beat=0;
 for(let i=0;i<7;i++)addItem();
 addItem(true);nextStar=.47;hint(tr('avoid'),2.8);
}
function hint(str,seconds=2){
 guide=str;bannerTimer=seconds
}
function hud(){
 $('score').textContent=fmt(score);$('clock').textContent=Math.ceil(time).toString().padStart(2,'0');$('timeBox').classList.toggle('urgent',time<=10);
 $('combo').textContent=chain>=2?'×'+min(5,chain)+' Combo':'';
 $('guide').textContent=guide;$('guide').hidden=!guide;
 $('fever').hidden=!!guide||!ready;
 $('feverText').textContent=fever>0?tr('feverOn')+'  '+Math.ceil(fever)+'s':tr('fever')+'  '+energy+'/10';
 $('fever').classList.toggle('on',fever>0);
 $('fever').querySelector('b').style.transform='scaleX('+(fever>0?fever/6:energy/10)+')';
}
function inLoop(p,poly){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  let a=poly[j],b=poly[i];
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;
 }
 return hit
}
// A crossover counts only if both of the enclosed lobes have targets.
function infinity(poly,inside){
 if(inside.length<2||poly.length<5)return false;
 let l=poly.length;
 for(let i=0;i<l-2;i++)for(let j=i+2;j<l;j++){
  if(i===0&&j===l-1)continue;
  let a=poly[i],b=poly[(i+1)%l],c=poly[j],d=poly[(j+1)%l];
  let u=b.x-a.x,v=b.y-a.y,w=d.x-c.x,z=d.y-c.y,den=u*z-v*w;
  if(Math.abs(den)<.001)continue;
  let f=((c.x-a.x)*z-(c.y-a.y)*w)/den,g=((c.x-a.x)*v-(c.y-a.y)*u)/den;
  if(f<0||f>1||g<0||g>1)continue;
  let cross={x:a.x+f*u,y:a.y+f*v};
  let left=[cross,...poly.slice(i+1,j+1)],right=[cross,...poly.slice(j+1),...poly.slice(0,i+1)];
  if(inside.some(e=>inLoop(e,left))&&inside.some(e=>inLoop(e,right)))return true;
 }
 return false
}
function hitList(poly){return items.filter(o=>o.life>=.5&&inLoop(o,poly))}
function finishLoop(){
 let poly=trail;trail=[];pointer=null;
 let last=poly[poly.length-1]||{x:W/2,y:H/2};
 let tap=poly.length>0&&poly.every(p=>distance(p,last)<max(10,R*.56));
 let got=hitList(poly);
 if(tap){
  let target=items.filter(o=>o.life>=.5&&distance(o,last)<max(24,1.28*R)).sort((a,b)=>distance(a,last)-distance(b,last))[0];
  if(target){
   got=[target];
   poly=Array.from({length:36},(_,i)=>({x:target.x+R*1.35*cos(i*T/36),y:target.y+R*1.35*sin(i*T/36)}));
  }
 }
 let bad=got.find(o=>o.bad&&fever<=0),fail=!!bad||!got.length;
 if(poly.length>=3)rings.push({points:poly,life:1,color:fail?'#ff6172':'#fff984'});
 if(fail){
  if(!ready){guide=tr('firstMistake');nextHint=t+2.5;note(260,.22,.12,0,'sine',150);hud();return}
  if(bad){
   chain=chainTime=0;shaker=.26;flash=.22;flashColor='#ff3166';pop(bad.x,bad.y,'#ff5483');
   label(bad.x,bad.y,tr('zap'),'#ff9c99');note(225,.36,.25,0,'sawtooth',63);
   items=items.filter(o=>!o.bad||!got.includes(o));hint(tr('stormHint'),1.4)
  }else{label(last.x,last.y,tr('miss'),'#ffd2ed',.8);note(250,.18,.09,0,'triangle',123)}
  hud();return;
 }
 let eight=infinity(poly,got),n=got.length,bonus=got.filter(s=>s.blue||s.bad).length;
 let mx=got.reduce((a,s)=>a+s.x,0)/n,my=got.reduce((a,s)=>a+s.y,0)/n;
 if(eight)eights++;
 if(!ready)items=[];else items=items.filter(o=>!got.includes(o));
 if(!tap){chain=min(5,chain+1);chainTime=3.25;peak=max(peak,chain)}
 caught+=n;
 let points=(tap?50:(100*n+50*n*(n-1)+100*bonus)*chain*(eight?2:1))*(fever>0?2:1);
 score+=points;
 if(!champion||points>champion.points)champion={points,poly:poly.map(p=>({x:p.x/W,y:p.y/H}))};
 for(let s of got)pop(s.x,s.y,s.blue||s.bad?'#72fff4':'#ffd435',n>5?14:26,1);
 if(!ready)runStart();
 if(fever<=0){
  energy+=n;
  if(energy>=10){energy=0;fever=6;feverC++;flash=.19;flashColor='#ffe549';hint(tr('feverOn'),1.15);chime([12,15,19,22,27],.075)}
 }
 if(n>=3||eight){firework(mx,my);flashColor='#ffefa1';flash=.105}
 let melody=[0,3,5,7,10,12,15,19,22,24];chime(melody.slice(chain,chain+min(n+1,5)).map(k=>k+7),.053,.22);
 label(mx,my-6,'+'+fmt(points),eight?'#7dfff4':'#fff69c',n>2?1.25:1.05);
 if(eight)label(mx,my-R*1.87,tr('eight'),'#80ffed',.91);
 hud()
}
function update(dt){
 if(!ready){
  if(t>=nextHint){guide=guide===tr('startHint')?tr('first'):tr('startHint');nextHint=t+4;hud()}
  return
 }
 music();let before=time;time=max(0,time-dt);elapsed=60-time;
 if(time<=0){if(trail.length>=3)finishLoop();endGame();return}
 let slow=pointer===null?1:.26;
 let previousFever=fever;
 fever=max(0,fever-dt);
 if(previousFever>0&&!fever)items=items.filter(s=>!s.bad);
 let wasChain=chain;chainTime=max(0,chainTime-dt);if(!chainTime)chain=0;
 if(bannerTimer>0){bannerTimer-=dt;if(bannerTimer<=0)guide=''}
 if(before>51&&time<=51&&!eights)hint(tr('infHint'),3);
 if(before>40&&time<=40||before>20&&time<=20){
  hint(tr('gold'),1.5);chime([19,22,24]);for(let i=0;i<3;i++){addItem();items.at(-1).blue=true}
 }
 if(before>10&&time<=10)hint(tr('last'),1.8);
 if(time<=10&&Math.ceil(before)>Math.ceil(time))note(660,.12,.13);
 for(let s of items){
  s.life=min(1,s.life+dt*3.9);
  let v=R*(.68+elapsed*.018)*(s.bad?1.65:1);
  s.x+=dt*v*cos(s.a+elapsed*.75)*slow;s.y+=dt*v*sin(s.a*2+elapsed*.69)*slow;
  confine(s)
 }
 separate();
 nextStar-=dt;
 if(nextStar<=0&&pointer===null){
  nextStar=.35;
  let clouds=items.filter(s=>s.bad).length,cap=H<W*1.6?10:8;
  if(items.length-clouds<cap){addItem();if(items.length-clouds<cap-2)addItem()}
  if(!fever&&clouds<min(5,1+floor(elapsed/13)+Number(elapsed>5)))addItem(true)
 }
 if(Math.ceil(time)!==Math.ceil(before)||chain!==wasChain||fever>0||guide!==$('guide').textContent||previousFever>0&&fever===0)hud();
}
function demoLoop(c,x,y,r,p,fig=false){
 c.beginPath();
 for(let i=0;i<=88;i++){let a=T*i/88;c.lineTo(x+cos(a)*r,y+sin(a)*(fig?cos(a)*1.1:1)*r)}
 c.setLineDash([r*.09,r*.08]);c.lineCap='round';c.lineDashOffset=-p*r*.16;stroke(c,'#fff9c6',clamp(r*.034,2,5));c.setLineDash([]);
 let a=p*T;let xx=x+cos(a)*r,yy=y+sin(a)*(fig?cos(a)*1.1:1)*r;
 circle(c,xx,yy,r*.087,'#ffe231');circle(c,xx,yy,r*.052,'#fff')
}
function drawBoard(){
 if(fever>0){
  let g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#fd4b982e');g.addColorStop(.6,'#6912d31f');g.addColorStop(1,'#02e3ff51');fillRect(g)
 }
 if(!ready&&pointer===null){
  demoLoop(ctx,W*.5,H*.47,R*3.62,animate*.38);
  let a=T*animate*.38,x=W*.5+R*3.62*cos(a),y=H*.47+R*3.62*sin(a);
  if(hero.naturalWidth)ctx.drawImage(hero,x-R*.33,y-R*1.72,R*1.84,R*1.84)
 }
 let inner=trail.length>2?hitList(trail):[];
 let danger=inner.some(o=>o.bad&&fever<=0);
 if(trail.length>=2){
  ctx.save();ctx.lineCap=ctx.lineJoin='round';
  path(ctx,trail);ctx.fillStyle=danger?'#ff436e44':'#ffd94028';ctx.fill('evenodd');
  let first=trail[0],last=trail.at(-1);
  ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(first.x,first.y);stroke(ctx,'#fffdddba',2.6);ctx.setLineDash([]);
  path(ctx,trail,false);ctx.shadowBlur=11;ctx.shadowColor=danger?'#ff2c66':'#ffbb18';stroke(ctx,danger?'#ff3773':'#ffa31c',R*.27);ctx.shadowBlur=0;stroke(ctx,danger?'#ffc8e4':'#fffdcd',R*.12);
  circle(ctx,first.x,first.y,R*.24,'#ffe854');circle(ctx,first.x,first.y,R*.13,'#fff');ctx.restore()
 }
 for(let s of items){
  let select=inner.includes(s),r=R*(1-(1-s.life)**3)*(1+sin(animate*4+s.a)*.044)*(select?1.15:1),bad=s.bad&&fever<=0;
  if(r<.1)continue;
  if(select){ctx.beginPath();ctx.arc(s.x,s.y,r*1.38,0,T);stroke(ctx,bad?'#ff7fa5':'#fffdd3',3)}
  let ang=sin(animate*2.6+s.a)*.15;
  if(bad)storm(ctx,s.x,s.y,r,ang);
  else{
   halo(ctx,s.x,s.y,r*2.12,s.blue||s.bad?'#73ffffae':'#ffd128bc');
   star(ctx,s.x,s.y,r,ang,s.blue||s.bad,select);
   shine(ctx,s.x+r*.89,s.y-r*.75,r*(.27+.15*sin(animate*4+s.a)))
  }
 }
 if(pointer!==null&&trail.length){
  let p=trail.at(-1),d=R*1.94;
  if(hero.naturalWidth)ctx.drawImage(hero,p.x-d*.18,p.y-d*.93,d,d);
  circle(ctx,p.x,p.y,R*.15,'#fff')
 }else if(ready&&hero.naturalWidth){
  let d=R*2.52;
  ctx.drawImage(hero,W-d*1.2,H-d*(1.06+.085*sin(animate*2.7)),d,d)
 }
 if(chainTime>0){let b=$('timeBox').getBoundingClientRect(),r=b.width*.4;ctx.beginPath();ctx.moveTo(W/2-r,b.bottom+9);ctx.lineTo(W/2-r+2*r*chainTime/3.25,b.bottom+9);ctx.lineCap='round';stroke(ctx,'#ffe655',4.2)}
}
function fillRect(color){ctx.fillStyle=color;ctx.fillRect(0,0,W,H)}
function replayBurst(){
 if(!champion||reduced)return;
 let poly=champion.poly.map(p=>({x:p.x*W,y:p.y*H}));
 let xs=poly.map(p=>p.x),ys=poly.map(p=>p.y),left=min(...xs),top=min(...ys),w=max(...xs)-left,h=max(...ys)-top;
 let scale=min(W*.29/max(2,w),H*.33/max(2,h)),cx=W<730?W*.5:W*(Math.random()>.5?.82:.18),cy=W<730?H*.16:rnd(.25,.67)*H;
 let ps=poly.map(p=>({x:cx+(p.x-left-w*.5)*scale,y:cy+(p.y-top-h*.5)*scale}));
 rings.push({points:ps,life:1,color:'#ffed82'});
 for(let i=0;i<ps.length;i+=max(1,floor(ps.length/60))){let p=ps[i];pop(p.x,p.y,i%2?'#ffd841':'#7efffe',2,.18)}
}
function setMode(m){
 mode=m;$('game').dataset.mode=m;
 $('night').style.opacity=m==='home'?'0':m==='end'?'.3':'1';
 $('cover').inert=m!=='home';$('options').inert=m!=='home'&&m!=='run';
}
function openDialog(title,content,action,secondary,kind='playIcon'){
 $('shade').hidden=false;$('dialogTitle').textContent=title;$('content').innerHTML=content;
 $('go').querySelector('span').textContent=action;$('go').querySelector('use').setAttribute('href','#'+kind);
 $('secondary').hidden=!secondary;
 if(secondary)$('secondary').innerHTML=secondary;
 $('dialog').scrollTop=0;$('go').focus({preventScroll:true})
}
function hideDialog(){$('shade').hidden=true;$('toast').classList.remove('shown');document.activeElement?.blur()}
function home(){
 pointer=null;trail=[];items=[];fx=[];rings=[];words=[];flash=0;shaker=0;hideDialog();setMode('home');names()
}
function help(){
 wake();note(587);setMode('help');
 let html=[1,2,3].map(i=>'<div class="row"><canvas id="ex'+i+'" width="156" height="140"></canvas><span>'+tr('rules'+i)+'</span></div>').join('');
 openDialog(tr('how'),html+'<p class="devices">'+tr('devices')+'</p>',tr('start'));
 let a=$('ex1').getContext('2d'),b=$('ex2').getContext('2d'),c=$('ex3').getContext('2d');
 demoLoop(a,78,70,58,.63);star(a,78,70,36,-.1);storm(b,78,65,48,.14);
 demoLoop(c,78,70,72,.61,true);star(c,37,70,20,0);star(c,119,70,20,0)
}
function pause(){
 if(mode!=='run')return;
 trail=[];pointer=null;setMode('paused');
 if(ac)bus.gain.setTargetAtTime(.0001,ac.currentTime,.04);
 openDialog(tr('pause'),'<p>'+tr('score')+' <b>'+fmt(score)+'</b> &nbsp; • &nbsp; '+Math.ceil(time)+'s</p><p class="devices">'+tr('mm')+'</p>',tr('resume'),tr('home'))
}
function resume(){
 wake();hideDialog();setMode('run');old=performance.now();note(660)
}
function endGame(){
 pointer=null;trail=[];guide='';setMode('end');let record=score>best;
 if(record){best=score;write('best',score)}
 let stats='<strong class="big">'+fmt(score)+'</strong><p>'+tr('best')+' <b>'+fmt(best)+'</b>'+(goal&&challenge?' &nbsp; • &nbsp; '+tr('target')+' '+fmt(goal):'')+'</p><div class="stats">'+[[caught,'stars'],[peak?'×'+peak:'–','maxCombo'],[eights,'eights']].map(([n,k])=>'<div><b>'+n+'</b>'+tr(k)+'</div>').join('')+'</div>';
 openDialog(challenge&&goal&&score>goal?tr('beat'):record?tr('record'):tr('end'),stats,tr('again'),'<svg><use href="#shareIcon"/></svg>'+tr(location.protocol==='https:'||location.protocol==='http:'?'challenge':'copy'),'replayIcon');
 chime([7,12,15,19,24,22,24],.115);fireAt=t+.12;replayBurst()
}
async function share(){
 let online=location.protocol==='https:'||location.protocol==='http:',message='I scored '+fmt(score)+' in LoopTail with '+eights+' figure 8s. Can you beat me?';
 if(online){let url=new URL(location.href);url.hash='';url.search='';url.searchParams.set('fly',seed);url.searchParams.set('beat',score);message=url.href}
 let el=$('toast');clearTimeout(toastTimer);
 try{await navigator.clipboard.writeText(message);el.textContent=tr(online?'copied':'copiedScore')}
 catch{el.innerHTML='<input readonly aria-label="Copy">';el.firstChild.value=message}
 el.classList.add('shown');if(el.firstChild.select)el.firstChild.select();toastTimer=setTimeout(()=>el.classList.remove('shown'),el.firstChild.select?12000:2300)
}
function close(){if(mode==='paused')resume();else home()}
$('start').onclick=start;$('how').onclick=help;$('go').onclick=()=>mode==='paused'?resume():start();
$('pause').onclick=pause;$('close').onclick=close;
$('secondary').onclick=()=>mode==='end'?share():home();
$('language').onclick=()=>{lang=1-lang;write('lang',lang?'hi':'en');names();wake();note(754)};
$('audio').onclick=()=>{
 sound=!sound;write('sound',sound?'on':'off');names();
 if(sound){wake();nextNote=0;chime([12,19])}else if(ac)bus.gain.setTargetAtTime(.0001,ac.currentTime,.01)
};
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('fullscreen').hidden=true}
};
document.addEventListener('fullscreenchange',()=>$('fullscreen').querySelector('use').setAttribute('href',document.fullscreenElement?'#exitIcon':'#fullIcon'));
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.key==='Escape'||(e.code==='KeyP'&&['run','paused'].includes(mode))){
  if(mode==='run')pause();else if(mode!=='home')close();return
 }
 if(e.code==='KeyM'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$('audio').click();
 if(mode==='home'&&(e.code==='Space'||e.key==='Enter')&&document.activeElement===document.body){e.preventDefault();start()}
 if(e.key==='Tab'&&!$('shade').hidden){
  let buttons=[$('close'),$('go'),$('secondary')].filter(b=>!b.hidden);
  let i=buttons.indexOf(document.activeElement);
  if(i>=0){e.preventDefault();buttons[(i+buttons.length+(e.shiftKey?-1:1))%buttons.length].focus()}
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
function point(e){return {x:clamp(e.clientX,0,W),y:clamp(e.clientY,0,H)}}
function move(e){
 if(mode!=='run'||pointer!==e.pointerId)return;
 let p=point(e);if(distance(p,trail.at(-1))>max(1.9,R*.098))trail.push(p);
 if(trail.length>500)trail=trail.filter((_,i)=>i%2===0)
}
canvas.addEventListener('pointerdown',e=>{
 if(mode!=='run'||pointer!==null||e.button!==0)return;
 e.preventDefault();wake();pointer=e.pointerId;canvas.setPointerCapture(pointer);trail=[point(e)];note(410,.085,.07,0,'triangle',630);
});
canvas.addEventListener('pointermove',e=>{
 if(pointer===null)return;
 const events=e.getCoalescedEvents?.();
 if(events&&events.length)for(let p of events)move(p);else move(e)
});
canvas.addEventListener('pointerup',e=>{if(pointer===e.pointerId&&mode==='run'){move(e);finishLoop()}});
function cancel(e){if(pointer===e.pointerId){pointer=null;trail=[]}}
canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function frame(now){
 let raw=max(0,(now-old)/1000),dt=min(raw,.05);old=now;t+=dt;animate=reduced?0:t;
 if(mode==='run')update(min(.75,raw));
 ctx.clearRect(0,0,W,H);ctx.save();
 if(shaker>0&&!reduced&&mode==='run'){ctx.translate(rnd(-1,1)*shaker*21,rnd(-1,1)*shaker*21);shaker-=dt}
 sky();
 if(mode==='home')splash();
 if(mode==='run'||mode==='paused')drawBoard();
 if(mode==='end'&&t>fireAt&&!reduced){firework(rnd(.1,.9)*W,rnd(.12,.7)*H);replayBurst();fireAt=t+1.5}
 if(flash>0&&!reduced){ctx.globalAlpha=flash;fillRect(flashColor);ctx.globalAlpha=1;flash-=dt*.93}
 effects(mode==='paused'?0:dt);ctx.restore();requestAnimationFrame(frame)
}
window.addEventListener('resize',resize);resize();home();requestAnimationFrame(frame)
})();

