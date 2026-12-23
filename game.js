(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),shell=document.getElementById('game-shell');
const W=1280,H=720;
const start=document.getElementById('start'),result=document.getElementById('result'),play=document.getElementById('play'),retry=document.getElementById('retry');
const hearts=document.getElementById('hearts'),bossHud=document.getElementById('bossHud'),bossName=document.getElementById('bossName'),bossFill=document.getElementById('bossFill');
let state='menu',last=0,shake=0,mute=false,audio=null;
const player={x:260,y:360,vy:0,r:18,health:3,inv:0,trail:[]};
let distance=0,score=0,pillars=[],projectiles=[],particles=[],embers=[],boss=null,bossTimer=0,bossIndex=-1,nextBoss=650,flash=0;

const bossTypes=[
 {name:'THE HOLLOW WARDEN',hp:26,color:'#71808a',type:'warden'},
 {name:'STORMBOUND KING',hp:34,color:'#aaa28e',type:'king'},
 {name:'THE ASHEN SERAPH',hp:42,color:'#8d2e2b',type:'seraph'}
];

function init(){
 player.y=360;player.vy=0;player.health=3;player.inv=0;player.trail=[];
 distance=0;score=0;pillars=[];projectiles=[];particles=[];boss=null;bossTimer=0;bossIndex=-1;nextBoss=650;shake=0;flash=0;
 emblems();updateHearts();bossHud.style.opacity='0';
}
function emblems(){hearts.innerHTML='';for(let i=0;i<3;i++){let h=document.createElement('i');h.className='heart';hearts.appendChild(h)}}
function updateHearts(){[...hearts.children].forEach((h,i)=>h.className='heart'+(i>=player.health?' empty':''));}
function beep(freq=200,duration=.08,type='triangle',gain=.035){if(mute)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function flap(){if(state==='playing'){player.vy=-6.7;beep(260,.07,'triangle',.025);for(let i=0;i<4;i++)particles.push({x:player.x-20,y:player.y+5,vx:-2-Math.random()*2,vy:(Math.random()-1)*1.5,life:30,max:30,c:'#c1b58f',r:2})}}
play.onclick=()=>{init();start.classList.add('hidden');result.classList.add('hidden');shell.classList.add('playing');state='playing';beep(110,.25,'sawtooth',.04)};
retry.onclick=()=>play.click();
window.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();flap()}});
canvas.addEventListener('pointerdown',e=>{e.preventDefault();flap()});
document.getElementById('mute').onclick=e=>{mute=!mute;e.currentTarget.textContent=mute?'×':'♪'};

function end(win){if(state!== 'playing')return;state='dead';shell.classList.remove('playing');result.classList.remove('hidden');document.getElementById('resultKicker').textContent=win?'THE CYCLE IS BROKEN':'THE FLAME DIMMED';document.getElementById('resultTitle').textContent=win?'THE DEPTHS ARE SILENT':'YOU HAVE FALLEN';document.getElementById('resultText').textContent=win?'You crossed the abyss and carried the last light.':'The abyss remembers every feather.';retry.textContent=win?'DESCEND AGAIN':'RISE AGAIN';beep(win?440:70,win?.5:.35,win?'triangle':'sawtooth',.05)}

function hurt(){if(player.inv>0||state!== 'playing')return;player.health--;player.inv=110;shake=14;flash=.8;beep(75,.18,'sawtooth',.05);updateHearts();if(player.health<=0)end(false)}

function spawnPillar(){const gap=190-Math.min(score*2,35),top=110+Math.random()*210;pillars.push({x:W+60,top,gap,w:92,passed:false})}
function spawnBoss(){bossIndex++;if(bossIndex>=bossTypes.length){end(true);return}const b=bossTypes[bossIndex];boss={...b,max:b.hp,hp:b.hp,x:1120,y:360,vx:0,vy:0,phase:0,attack:70,telegraph:0};bossHud.style.opacity='1';bossName.textContent=b.name;bossFill.style.width='100';pillars=[];projectiles=[];distance=0;bossTimer=0;beep(55,.6,'sawtooth',.04)}

function update(dt){if(state==='menu'){drawMenu();return}if(state==='dead'){updateEffects();draw();return}
player.vy+=.43*dt;player.y+=player.vy*dt;player.inv=Math.max(0,player.inv-dt);shake*=.86;flash=Math.max(0,flash-dt*.025);
player.trail.push({x:player.x,y:player.y,life:18});if(player.trail.length>14)player.trail.shift();
player.trail.forEach(t=>t.life-=dt);

if(!boss){distance+=2.15*dt;if(distance>nextBoss){nextBoss+=650;spawnBoss()}else{score=Math.floor(distance/100);if(pillars.length===0||pillars[pillars.length-1].x<W-300)spawnPillar();pillars.forEach(p=>p.x-=2.15*dt);pillars=pillars.filter(p=>p.x>-120)}
for(const p of pillars){if(!p.passed&&p.x+p.w<player.x){p.passed=true;score+=1;beep(420,.05,'sine',.02)}if(player.x+player.r>p.x&&player.x-player.r<p.x+p.w&&(player.y-player.r<p.top||player.y+player.r>p.top+p.gap))hurt()}}
else updateBoss(dt);

if(player.y-player.r<0||player.y+player.r>H)hurt();
if(player.y>H+50||player.y< -50) player.y=Math.max(30,Math.min(H-30,player.y));
updateEffects(dt);
}

function updateBoss(dt){bossTimer+=dt;boss.attack-=dt;
// boss bob and shifts
boss.y=360+Math.sin(bossTimer*.025)*58;
if(bossIndex===0){boss.x=1120+Math.sin(bossTimer*.012)*35}
else if(bossIndex===1){boss.x=1080+Math.sin(bossTimer*.018)*75}
else{boss.x=1050+Math.sin(bossTimer*.024)*125}

if(boss.attack<=0){boss.attack=(bossIndex===0?100:bossIndex===1?78:58)-Math.random()*18;boss.telegraph=35;
const count=bossIndex===0?3:bossIndex===1?5:7;
for(let i=0;i<count;i++){const a=(-.75+(i/(count-1||1))*1.5)+(bossIndex===2?Math.sin(bossTimer*.04)*.25:0);projectiles.push({x:boss.x-45,y:boss.y,vx:-5-Math.random()*1.3*Math.cos(a),vy:5*Math.sin(a),r:bossIndex===2?10:12,life:360,c:boss.color})}}

for(const q of projectiles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(Math.hypot(q.x-player.x,q.y-player.y)<q.r+player.r)hurt();}
projectiles=projectiles.filter(q=>q.life>0&&q.x>-50&&q.y>-50&&q.y<H+50);

// Defeat boss by passing close to it? Flying through beacon hits boss, cooldown
for(let i=projectiles.length-1;i>=0;i--){const q=projectiles[i];if(Math.abs(q.x-player.x)<22&&Math.abs(q.y-player.y)<22){projectiles.splice(i,1);boss.hp-=1;bossFill.style.width=(boss.hp/boss.max*100)+'%';shake=5;beep(520,.05,'triangle',.035);for(let k=0;k<8;k++)particles.push({x:q.x,y:q.y,vx:(Math.random()-1)*5,vy:(Math.random()-1)*5,life:35,max:35,c:'#d8c99a',r:3});if(boss.hp<=0){for(let k=0;k<50;k++)particles.push({x:boss.x,y:boss.y,vx:(Math.random()-1)*8,vy:(Math.random()-1)*8,life:70,max:70,c:k%3?'#8d4a31':'#d4c08a',r:2+Math.random()*4});boss=null;bossHud.style.opacity='0';distance=0;nextBoss=650;score+=100;if(bossIndex===bossTypes.length-1)setTimeout(()=>end(true),900)}}}
}

function updateEffects(dt=1){for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
 particles=particles.filter(p=>p.life>0);if(Math.random()<.35)embers.push({x:Math.random()*W,y:H+20,vx:(Math.random()-1)*.4,vy:-.4-Math.random(),life:100,r:1+Math.random()*2})}

function draw(){ctx.save();ctx.clearRect(0,0,W,H);drawCave();drawPillars();if(boss)drawBoss();drawProjectiles();drawParticles();drawPlayer();if(flash>0){ctx.fillStyle=`rgba(180,45,35,${flash*.35})`;ctx.fillRect(0,0,W,H)}ctx.restore();}
function drawMenu(){ctx.clearRect(0,0,W,H);drawCave();drawPlayerMenu();}
function drawCave(){const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#171821');sky.addColorStop(.55,'#101116');sky.addColorStop(1,'#09090c');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
// cave ceiling and floor silhouettes
ctx.fillStyle='#08090b';ctx.beginPath();ctx.moveTo(0,0);for(let x=0;x<=W;x+=80){ctx.lineTo(x,55+Math.sin(x*.011+distance*.002)*35+Math.sin(x*.031)*12)}ctx.lineTo(W,0);ctx.fill();ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=80){ctx.lineTo(x,H-48-Math.sin(x*.013+distance*.002)*30-Math.sin(x*.027)*10)}ctx.lineTo(W,H);ctx.fill();
// distant arch stone
ctx.globalAlpha=.24;ctx.strokeStyle='#57575a';ctx.lineWidth=3;for(let i=-1;i<5;i++){let x=((i*310-distance*.18)%1550)-150;if(x>-100){ctx.beginPath();ctx.moveTo(x,H-100);ctx.quadraticCurveTo(x+100,H-390,x+220,H-100);ctx.stroke();ctx.beginPath();ctx.moveTo(x+220,H-100);ctx.quadraticCurveTo(x+100,H-240,x,H-100);ctx.stroke()}}ctx.globalAlpha=1;
// dust
for(const e of embers){e.x+=e.vx;e.y+=e.vy;e.life--;ctx.globalAlpha=Math.min(.5,e.life/100);ctx.fillStyle='#b3a679';ctx.fillRect(e.x,e.y,e.r,e.r)}ctx.globalAlpha=1;embers=embers.filter(e=>e.life>0);
}
function drawPillars(){ctx.save();for(const p of pillars){ctx.fillStyle='#25262a';ctx.fillRect(p.x,0,p.w,p.top);ctx.fillRect(p.x,p.top+p.gap,p.w,H-p.top-p.gap);ctx.fillStyle='#333238';ctx.fillRect(p.x,0,10,p.top);ctx.fillRect(p.x,p.top+p.gap,10,H-p.top-p.gap);ctx.fillStyle='#17181c';for(let y=18;y<p.top;y+=42)ctx.fillRect(p.x+12,y,p.w-24,2);for(let y=p.top+p.gap+20;y<H;y+=42)ctx.fillRect(p.x+12,y,p.w-24,2);ctx.strokeStyle='#4b4a4e';ctx.strokeRect(p.x+.5,p.top+p.gap+1,p.w-1,H-p.top-p.gap)}ctx.restore()}

function drawPlayer(){if(player.inv>0&&Math.floor(player.inv/8)%2)return;ctx.save();ctx.translate(player.x,player.y);const tilt=Math.max(-.45,Math.min(.45,player.vy*.07));ctx.rotate(tilt);
// trail
for(const t of player.trail){ctx.globalAlpha=Math.max(0,t.life/18)*.25;ctx.fillStyle='#9d9172';ctx.beginPath();ctx.arc(t.x-player.x,t.y-player.y,5,0,7);ctx.fill()}ctx.globalAlpha=1;
// wing
ctx.fillStyle='#242127';ctx.beginPath();ctx.moveTo(-8,-4);ctx.quadraticCurveTo(-38,-28-Math.sin(performance.now*.02)*8,-54,-2);ctx.quadraticCurveTo(-32,7,-8,10);ctx.fill();ctx.strokeStyle='#8c8064';ctx.lineWidth=2;ctx.stroke();
// body and head
ctx.fillStyle='#c7c1aa';ctx.beginPath();ctx.ellipse(-2,3,11,16,-.4,0,7);ctx.fill();ctx.fillStyle='#ded7bd';ctx.beginPath();ctx.arc(8,-9,8,0,7);ctx.fill();ctx.fillStyle='#18181b';ctx.fillRect(13,-10,7,3);ctx.fillStyle='#bca66f';ctx.beginPath();ctx.moveTo(15,-7);ctx.lineTo(27,-3);ctx.lineTo(15,0);ctx.fill();ctx.restore();}
function drawPlayerMenu(){ctx.save();ctx.translate(640,300+Math.sin(performance.now*.002)*8);ctx.rotate(.1);ctx.fillStyle='#c7c1aa';ctx.beginPath();ctx.ellipse(-2,3,11,16,-.4,0,7);ctx.fill();ctx.fillStyle='#ded7bd';ctx.beginPath();ctx.arc(8,-9,8,0,7);ctx.fill();ctx.fillStyle='#242127';ctx.beginPath();ctx.moveTo(-8,-4);ctx.quadraticCurveTo(-38,-28,-54,-2);ctx.quadraticCurveTo(-32,7,-8,10);ctx.fill();ctx.restore()}

function drawBoss(){ctx.save();ctx.translate(boss.x,boss.y);const p=0.8+Math.sin(bossTimer*.05)*.03;ctx.scale(p,p);
// cloak
ctx.fillStyle='#17171b';ctx.beginPath();ctx.moveTo(-42,-20);ctx.quadraticCurveTo(-75,35,-60,95);ctx.lineTo(58,95);ctx.quadraticCurveTo(70,35,42,-20);ctx.closePath();ctx.fill();ctx.fillStyle='#292931';ctx.beginPath();ctx.moveTo(-45,-15);ctx.quadraticCurveTo(-20,-65,20,-15);ctx.lineTo(38,15);ctx.lineTo(-38,15);ctx.fill();
// helm
ctx.fillStyle='#77766f';ctx.beginPath();ctx.moveTo(-28,-36);ctx.quadraticCurveTo(-12,-64,12,-54);ctx.quadraticCurveTo(32,-43,27,-15);ctx.lineTo(-25,-12);ctx.closePath();ctx.fill();ctx.fillStyle='#b7ad92';ctx.fillRect(-19,-40,38,6);ctx.fillStyle='#1a1717';ctx.fillRect(-14,-31,27,6);ctx.fillStyle='#a16f45';ctx.fillRect(-8,-29,5,3);ctx.fillRect(6,-29,5,3);
// sword
ctx.save();ctx.rotate(-.45+Math.sin(bossTimer*.025)*.08);ctx.fillStyle='#74736f';ctx.fillRect(-15,10,14,120);ctx.fillStyle='#d2cbb6';ctx.fillRect(-13,12,3,110);ctx.restore();
// glow
ctx.globalAlpha=.12;ctx.fillStyle=boss.color;ctx.beginPath();ctx.arc(0,0,75,0,7);ctx.fill();ctx.restore();}
function drawProjectiles(){for(const q of projectiles){ctx.save();ctx.translate(q.x,q.y);ctx.fillStyle=q.c;ctx.shadowColor=q.c;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,q.r,0,7);ctx.fill();ctx.fillStyle='#e4d7a6';ctx.beginPath();ctx.arc(-3,-3,q.r*.35,0,7);ctx.fill();ctx.restore()}}
function drawParticles(){for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.r,p.r)}ctx.globalAlpha=1}

let raf;function loop(t){const dt=Math.min(2,(t-last)/16.67||1);last=t;update(dt);draw();raf=requestAnimationFrame(loop)};
init();requestAnimationFrame(loop);
})();
