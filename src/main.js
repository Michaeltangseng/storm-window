import '@fontsource/instrument-serif/latin-400.css';
import './style.css';
import { DEFAULT_LANGUAGE, LANGUAGES, isSupportedLanguage, translate } from './i18n.js';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildCity} from './city.js';
import {addCloud} from './clouds.js';
import {addSky,addRainCurtain} from './sky.js';
import {createPowerGrid} from './power.js';
import {addHarbor,addTram} from './harbor.js';
import {chargeStep,createIdleLightning,createTramRoute,MIN_HOLD_SECONDS,START_CLOUD_X,strikeEnergy,targetFor,WEATHER} from './play.js';

const byId=id=>document.getElementById(id);
const view=byId('view'), frame=document.querySelector('.window');
const bar=document.querySelector('.topline'), demo=byId('demo'), reset=byId('reset'), weather=byId('weather');
const prefersQuiet=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const easing=x=>x*x*(3-2*x);

const languageSelect=byId('language');
let language=DEFAULT_LANGUAGE, formatPercent;
const t=key=>translate(language,key);
let paintLiveLabels=()=>{
  byId('weather-label').textContent=t('storm');
  byId('weather-code').textContent=t('storm');
  byId('scene-hint').textContent=t('hintDefault');
  byId('tram-status').textContent=t('waitStation');
  demo.textContent=t('play');
};
const languageStorageKey='storm-window-language';
for(const [code,info] of Object.entries(LANGUAGES)){
  const option=new Option(info.name,code);
  option.lang=code;
  languageSelect.add(option);
}
function applyLanguage(code){
  language=isSupportedLanguage(code)?code:DEFAULT_LANGUAGE;
  languageSelect.value=language;
  document.documentElement.lang=language;
  document.title=t('title');
  byId('language-chip').textContent=LANGUAGES[language].chip;
  formatPercent=new Intl.NumberFormat(language,{style:'percent',maximumFractionDigits:0});
  for(const el of document.querySelectorAll('[data-i18n]')){
    el.textContent=t(el.dataset.i18n);
  }
  for(const el of document.querySelectorAll('[data-i18n-aria]')){
    el.setAttribute('aria-label',t(el.dataset.i18nAria));
  }
  for(const el of document.querySelectorAll('[data-i18n-title]')){
    el.title=t(el.dataset.i18nTitle);
  }
  paintLiveLabels();
}
let storedLanguage;
try {storedLanguage=localStorage.getItem(languageStorageKey);} catch {}
applyLanguage(storedLanguage);
languageSelect.addEventListener('change',()=>{
  applyLanguage(languageSelect.value);
  try {localStorage.setItem(languageStorageKey,language);} catch {}
});


function random(seed) {
  let x=seed;
  return () => {
    x|=0;x=x+0x6D2B79F5|0;
    let t=Math.imul(x^x>>>15,1|x);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

function paper(canvas,width,height) {
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
}
function radial(ctx,x,y,r,colors) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  colors.forEach(([d,col])=>g.addColorStop(d,col));
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}

function drawWallpaper() {
const desk=paper(document.getElementById('wallpaper'),innerWidth,innerHeight);
const dw=innerWidth,dh=innerHeight;
for(let layer=0;layer<5;layer++){
  const pts=[];
  for(let i=0;i<=110;i++){
    const x=dw*i/110,u=x/dw;
    const y=dh*(.61+layer*.045+(Math.sin(u*7.8+layer*.69)*.121+Math.sin(u*28.7+layer*.49)*.026+Math.cos(u*67.3+layer)*.0078)*(.78+layer*.04));
    pts.push([x,y]);
  }
  desk.beginPath();desk.moveTo(0,dh);pts.forEach(([x,y])=>desk.lineTo(x,y));desk.lineTo(dw,dh);desk.closePath();
  const g=desk.createLinearGradient(0,dh*.43,0,dh);
  g.addColorStop(0,['#445764','#364959','#283848','#212f3b','#182430'][layer]);
  g.addColorStop(1,['#141f29','#14212d','#111b25','#101a23','#0c141c'][layer]);
  desk.fillStyle=g;desk.fill();
}
radial(desk,dw*.76,dh*.27,dh*.69,[[0,'#8db1ca23'],[.46,'#7aa0bf0f'],[1,'#779bbb00']]);

}

drawWallpaper();
window.addEventListener('resize',drawWallpaper);
try {
  start();
} catch(error) {
  console.error(error);
  view.setAttribute('aria-busy','false');
  byId('webgl-message').hidden=false;
  demo.disabled=reset.disabled=weather.disabled=true;
}

function start() {
  const scene=new T.Scene();
  scene.background=new T.Color(0x101e2d);
  scene.fog=new T.FogExp2(0x1c3043,.0175);
  const sky=addSky(scene);
  const curtain=addRainCurtain(scene);

  const camera=new T.OrthographicCamera(-16,16,7.7,-7.7,.1,145);
  camera.position.set(-13,13.08,26.4);
  camera.lookAt(1.85,2.23,2.15);
  camera.updateMatrixWorld();

  const renderer=new T.WebGLRenderer({canvas:byId('scene'),antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  renderer.outputColorSpace=T.SRGBColorSpace;

scene.add(new T.HemisphereLight(0xb2ceec,0x2a2837,1.74));
const key=new T.DirectionalLight(0xb0d4ef,2.14);
key.position.set(-9,11,-8);scene.add(key);
const rim=new T.DirectionalLight(0x7797d5,1.34);
rim.position.set(9,4,3);scene.add(rim);
const fill=new T.DirectionalLight(0x62849f,.83);
fill.position.set(-10,5,11);scene.add(fill);


  const rand=random(86138);
  const city=buildCity(scene,rand);
  const {tower,lane}=city;
  const harbor=addHarbor(scene,lane);
  const car=addTram(scene,lane);
  const tram=createTramRoute();
  const power=createPowerGrid(city.houses,city.fixtures);
  const strikeGlow=new T.Vector3(-6.8,7.5,-1.52);
  const storm=addCloud(scene,camera,-9.6,7.83,-2.24,10.3,5.23,5.40,strikeGlow,7.1,.04);
  const farCloud=addCloud(scene,camera,6.0,8.67,-6.19,15.1,3.98,5.46,strikeGlow,19.6,.08);
  farCloud.material.uniforms.contrast.value=.52;
  const stormExt=storm.material.uniforms.ext.value.clone();
  const strikeLight=new T.PointLight(0x83b6ff,0,9.0,1.79);
  scene.add(strikeLight);

  // Lightning is a brief highlight. It does not control how long the houses stay on.
  const material=new T.MeshBasicMaterial({color:0xc9e4ff,fog:false});
  const bolt=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),material,72);
  bolt.instanceMatrix.setUsage(T.DynamicDrawUsage);
  bolt.frustumCulled=false;
  bolt.visible=false;
  scene.add(bolt);
  const matrix=new T.Object3D(), up=new T.Vector3(0,1,0);
  const landing=new T.Vector3();
  let strikeAt=-Infinity;
  let strikeStrength=0;
  let ambientBolt=false;
  let strikeSerial=0;
  function drawBolt(x,target,now,energy,origin=null) {
    landing.copy(target);
    const source=origin ?? new T.Vector3(x-.70,storm.position.y+.12,storm.position.z+.62);
    strikeGlow.copy(source);
    strikeLight.position.copy(landing).lerp(source,.40);
    const next=random(3812+strikeSerial++);
    const jitter=(amp)=> (next()-.5)*amp;
    const chain=(a,b,total,shake)=>{
      const points=[a];
      for(let i=1;i<total;i++){
        const p=a.clone().lerp(b,i/total);
        p.x+=jitter(shake);p.z+=jitter(shake);p.y+=jitter(shake*.3);
        points.push(p);
      }
      points.push(b);
      return points;
    };
    const mid=source.clone().lerp(target,.41).add(new T.Vector3(.68,.12,.19));
    const core=chain(source,mid,11,.44).slice(0,-1).concat(chain(mid,target,13,.29));
    let n=0;
    function filament(points,rBase) {
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dir=b.clone().sub(a);
        matrix.position.copy(a).lerp(b,.5);
        matrix.quaternion.setFromUnitVectors(up,dir.clone().normalize());
        matrix.scale.set(rBase,dir.length()+rBase,rBase);
        matrix.updateMatrix();
        bolt.setMatrixAt(n++,matrix.matrix);
        bolt.setColorAt(n-1,new T.Color(0xbcd7ff).multiplyScalar(rBase>.02?2.5:1.16));
      }
    }
    filament(core,.017+energy*.024);
    const branches=[8,12,17,20].slice(0,Math.max(1,Math.round(energy*4)));
    for(const i of branches){
      const from=core[i];
      const to=from.clone().add(new T.Vector3(jitter(3.5),-next()*.46,jitter(1.4)));
      filament(chain(from,to,8,.21),.008);
    }
    bolt.count=n;
    bolt.instanceMatrix.needsUpdate=true;
    bolt.instanceColor.needsUpdate=true;
    strikeAt=now;
    strikeStrength=energy;
    ambientBolt=origin!==null;
  }

  // Retain the far shore but leave it unpowered for the entire scene.
  const distant=new T.Group();
  const skylineRandom=random(5894);
  const far=(a,b)=>a+(b-a)*skylineRandom();
  for(let i=0;i<72;i++){
    const x=-49+i*1.38+far(-.25,.25), z=far(-29,-38), height=far(.9,5.6)+Math.sin(i*.83)*.73;
    const color=new T.Color().setHSL(far(.563,.625),far(.15,.34),far(.065,.10));
    const mesh=new T.Mesh(new T.BoxGeometry(far(.78,1.65),height,far(.87,1.81)),new T.MeshLambertMaterial({color}));
    mesh.position.set(x,-2+height*.5,z);
    distant.add(mesh);
  }
  scene.add(distant);
  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new UnrealBloomPass(new T.Vector2(1,1),.36,.49,.91));
  composer.addPass(new OutputPass());

  const zones=[
    {tip:new T.Vector3(tower.x,tower.y,tower.z)},
    {tip:new T.Vector3(-.64,6.14,-4.33)},
    {tip:new T.Vector3(11.08,4.19,-2.99)}
  ];
  const copper=new T.MeshStandardMaterial({color:0x607f99,metalness:.34,roughness:.42});
  for(const {tip} of zones.slice(1)){
    const collector=new T.Mesh(new T.CylinderGeometry(.021,.036,1.02,7),copper);
    collector.position.copy(tip);collector.position.y-=.51;
    scene.add(collector);
  }

  // A little corona on the next collector connects the storm to the rooftops.
  const signalCanvas=document.createElement('canvas');
  const signal=paper(signalCanvas,64,64);
  radial(signal,32,32,32,[[0,'#dceeff'],[.075,'#b2dcfff0'],
    [.21,'#88b6fe65'],[.49,'#5d94ea32'],[1,'#4d94ff00']]);
  const signalMap=new T.CanvasTexture(signalCanvas);
  signalMap.colorSpace=T.SRGBColorSpace;
  const signalInk=new T.SpriteMaterial({
    map:signalMap,color:0x9dcaff,transparent:true,opacity:0,
    blending:T.AdditiveBlending,depthWrite:false,fog:false,
  });
  const signalHalo=new T.Sprite(signalInk);
  signalHalo.renderOrder=8;
  signalHalo.visible=false;
  scene.add(signalHalo);
  const flashOnScreen=new T.Vector3();

  let w=1,h=1,worldPerPixel=.023;
  let rain, pane;
  const glass=byId('glass');
  const pills=[...document.querySelectorAll('.pill')];
  const powerMeter=byId('charge-amount'), percentage=byId('charge-pct');
  const tramStatus=byId('tram-status'), sceneHint=byId('scene-hint');
  const dryFog=new T.Color(0x1c3043), seaFog=new T.Color(0x3d566b);
  const conditions={...WEATHER.storm};
  let goalWeather=WEATHER.storm;
  function paintWeather(){
    const key=Object.hasOwn(WEATHER,weather.value)?weather.value:'storm';
    goalWeather=WEATHER[key];
    byId('weather-label').textContent=t(key);
    byId('weather-code').textContent=t(key);
  }
  weather.addEventListener('change',paintWeather);
  let rainTime=0, charge=0, visualCharge=0, keyHeld=false;
  let hintUntil=0, message='', demoStrike=0;
  let harborTime=0;
  const overflowTarget=new T.Vector3();
  const minX=-11.7,maxX=15.3;
  let now=0,elapsed=0;
  let x=START_CLOUD_X, desired=x, speed=0, inertia=0;
  let frameX=0, grab=null, pulseOn=false;
  let mode='manual';
  const idleLightning=createIdleLightning();
  const ambientStart=new T.Vector3(), ambientEnd=new T.Vector3();
  function drawIdleFlash(){
    const cloud=(x>10.4 || Math.random()>.55) ? farCloud : storm;
    const p=cloud.position;
    const z=p.z+cloud.material.uniforms.ext.value.z*.81;
    const direction=Math.random()<.5?1:-1;
    const dy=(Math.random()-.5)*.52;
    ambientStart.set(p.x-direction*(1.17+Math.random()*.46),p.y+.25+dy,z);
    ambientEnd.set(p.x+direction*(1.05+Math.random()*1.39),p.y-.41+dy,z+.29);
    drawBolt(p.x,ambientEnd,now,.33+Math.random()*.33,ambientStart);
  }

  function px(v) {
    const p=v.clone().project(camera);
    return [(p.x*.5+.5)*w,(-p.y*.5+.5)*h];
  }
  const rainRand=random(1944);
  const downpour=Array.from({length:820},(_,i)=>({
    x:rainRand(),y:rainRand(),length:(i%3+1)*.005+rainRand()*.011,
    rate:.62+rainRand()*.36,
    layer:i%3,
  }));
  const stills=document.createElement('canvas');
  function makePane(){
    const beads=random(9453);
    const f=(a,b)=>a+(b-a)*beads();
    const g=paper(stills,w,h);
    for(let i=0;i<105;i++){
      const x=i<66?(beads()<.5?f(5,w*.103):f(w*.89,w-5)):f(8,w-8);
      const y=i<66?f(1,h):(beads()<.64?f(1,h*.14):f(h*.86,h-2));
      const r=f(1.1,4.3),l=r*f(.66,1.55);
      if(i%6===1&&r>2.0){
        const drift=f(-5,6),len=f(13,60);
        const trail=g.createLinearGradient(x,y-len,x,y);
        trail.addColorStop(0,'#5390bc00');trail.addColorStop(.56,'#6fabd41a');
        trail.addColorStop(1,'#dbf2fb84');g.strokeStyle=trail;g.lineWidth=r*.54;
        g.beginPath();g.moveTo(x-drift,y-len);
        g.bezierCurveTo(x-drift*1.2,y-len*.60,x+1.2,y-len*.30,x,y);g.stroke();
      }
      const d=g.createLinearGradient(x-r,y-l,x+r,y+l);
      d.addColorStop(0,'rgba(160,208,239,'+f(.27,.57)+')');
      d.addColorStop(.27,'#21374e40');d.addColorStop(.64,'#050e168f');
      d.addColorStop(1,'#7eb9e89c');
      g.beginPath();g.ellipse(x,y,r,l,-.20,0,Math.PI*2);g.fillStyle=d;g.fill();
      g.beginPath();g.ellipse(x-r*.33,y-l*.36,r*.32,Math.max(.36,l*.11),-.40,0,Math.PI*2);
      g.fillStyle='#cfe9f580';g.fill();
    }
    return stills;
  }

  function size(){
    w=Math.max(1,view.clientWidth);h=Math.max(1,view.clientHeight);
    const aspect=w/h;
    sky.resize(aspect);
    const span=Math.max(7.65,17.30/aspect);
    camera.left=-span*aspect;camera.right=span*aspect;
    camera.top=span;camera.bottom=-span;
    camera.updateProjectionMatrix();
    worldPerPixel=(camera.right-camera.left)/w / .852;
    const pixels=Math.min(devicePixelRatio,1.25,1420/w,790/h);
    renderer.setPixelRatio(pixels);
    renderer.setSize(w,h,false);
    composer.setPixelRatio(pixels);
    composer.setSize(w,h);
    rain=paper(glass,w,h);
    pane=makePane();
  }
  function updateRain(flashAmount){
    if(!rain) return;
    rain.clearRect(0,0,w,h);
    const quiet=prefersQuiet.matches;
    const time=quiet?0:rainTime;
    const [lx,ly]=px(landing), [cx,cy]=px(strikeGlow);
    if(flashAmount>.006){
      rain.globalCompositeOperation='screen';
      radial(rain,cx,cy,Math.min(160,w*.14),[[0,'rgba(59,117,228,'+flashAmount*.22+')'],[1,'#3876ef00']]);
      radial(rain,lx,ly,Math.min(70,w*.075),[[0,'rgba(136,198,254,'+flashAmount*.54+')'],[.38,'rgba(77,147,255,'+flashAmount*.14+')'],[1,'#3976e200']]);
      rain.globalCompositeOperation='source-over';
    }
    for(let layer=0;layer<3;layer++){
      rain.beginPath();
      for(let i=layer;i<downpour.length;i+=3){
        const drop=downpour[i];
        const posX=((drop.x-time*.0085*(.48+layer)+100)%1)*w;
        const posY=((drop.y+time*drop.rate)%1)*h;
        const len=drop.length*h*(.56+.44*conditions.rain);
        rain.moveTo(posX,posY);rain.lineTo(posX+len*(.15+speed*.01),posY-len);
      }
      rain.strokeStyle='rgba(163,198,224,'+((.14+layer*.027)*conditions.rain+flashAmount*.21)+')';
      rain.lineWidth=.47+layer*.22;rain.stroke();
    }
    const [tailX,tailY]=px(new T.Vector3(tram.result.x-1.43,.378,lane+.252));
    radial(rain,tailX,tailY,17,[[0,'#fe393f7a'],[.20,'#ef31393a'],[1,'#df455000']]);
    radial(rain,tailX,tailY,3.2,[[0,'#ff8b7fff'],[.36,'#ff423ab8'],[1,'#ea333700']]);
    rain.drawImage(pane,0,0);
  }

  const route=[
    [0,START_CLOUD_X],[1.15,-6.64],[3.95,-6.64],[7.56,-.64],[11.75,-.64],
    [15.68,11.08],[20.65,11.08],[24,maxX],[36.5,maxX]
  ];
  const cues=[3.22,10.20,18.47];

  function say(text) { message=text; hintUntil=now+2.2; }
  function discharge(energy) {
    if(energy<=0)return;
    const collector=targetFor(x,energy,zones);
    if(collector){
      drawBolt(x,collector.tip,now,energy);
      power.strike(collector.tip,now,energy);
      if(mode==='manual')say(energy>.82?'hitFull':'hit');
    }else{
      overflowTarget.set(x+Math.sin(now*.71)*1.18,5.58,storm.position.z+.62);
      drawBolt(x,overflowTarget,now,energy*.7);
      if(mode==='manual')say('missed');
    }
  }
  function path(t){
    for(let i=1;i<route.length;i++){
      const [tb,xb]=route[i];
      if(t<=tb){
        const [ta,xa]=route[i-1];
        const u=easing(clamp((t-ta)/(tb-ta),0,1));
        return xa+(xb-xa)*u;
      }
    }
    return maxX;
  }
  function paintMode(){
    const nextLabel=t({auto:'pause',paused:'resume',manual:'play',done:'replay'}[mode]);
    if(demo.textContent!==nextLabel)demo.textContent=nextLabel;
  }
  function updateMode(next){
    mode=next;
    paintMode();
  }
  function restart(next){
    elapsed=0; power.reset(now);
    tram.reset();
    x=desired=START_CLOUD_X;
    speed=inertia=charge=visualCharge=0;
    keyHeld=false;
    demoStrike=0; hintUntil=0; harborTime=0;
    frameX=0;frame.style.setProperty('--offset','0px');
    strikeAt=-Infinity;bolt.visible=false;
    ambientBolt=false;idleLightning(now,false);
    updateMode(next);
  }
  function interact(){
    idleLightning(now,false);
    if(ambientBolt){strikeAt=-Infinity;bolt.visible=false;ambientBolt=false;}
    if(mode!=='manual'){
      updateMode('manual');
      desired=x;
      charge=0;
    }
  }
  function bindDrag(element,windowDrag){
    element.addEventListener('pointerdown', e=>{
      if(!e.isPrimary||e.button!==0||grab||e.target.closest('.language-button')) return;
      interact();
      const rect=view.getBoundingClientRect();
      const [cloudX,cloudY]=px(storm.position);
      const hit=!windowDrag && Math.abs(e.clientX-rect.left-cloudX)<Math.max(32,5.35/worldPerPixel)
        && Math.abs(e.clientY-rect.top-cloudY)<Math.max(35,3.45/worldPerPixel);
      if(!windowDrag)view.focus({preventScroll:true});
      grab={id:e.pointerId,x:e.clientX,original:x,frame:frameX,t:e.timeStamp,prev:e.clientX,
        v:0,windowDrag,hit,moved:false,changed:now};
      charge=0;
      inertia=0;
      element.setPointerCapture(e.pointerId);
      document.body.classList.add('dragging');
    });
    element.addEventListener('pointermove',e=>{
      if(grab?.id!==e.pointerId) return;
      const delta=e.clientX-grab.x;
      if(Math.abs(delta)>5)grab.moved=true;
      if(Math.abs(e.clientX-grab.prev)>1.4)grab.changed=now;
      const coeff=windowDrag ? -worldPerPixel*1.7 : worldPerPixel;
      desired=clamp(grab.original+delta*coeff,minX,maxX);
      const speedNow=(e.clientX-grab.prev)*coeff / Math.max(.012,(e.timeStamp-grab.t)/1000);
      grab.v=grab.v*.47+speedNow*.53;
      grab.prev=e.clientX;grab.t=e.timeStamp;
      if(windowDrag){
        const margin=Math.max(0,(innerWidth-frame.offsetWidth)/2-6);
        frameX=clamp(grab.frame+delta,-margin,margin);
        frame.style.setProperty('--offset',frameX.toFixed(1)+'px');
      }
    });
    function release(e){
      if(grab?.id!==e.pointerId) return;
      const released=e.type==='pointerup';
      const tap=grab.hit&&!grab.moved;
      const steady=!grab.moved || (now-grab.changed>=MIN_HOLD_SECONDS && Math.abs(speed)<1.25);
      const energy=released&&!grab.windowDrag&&steady
        ? strikeEnergy(charge>=.025?charge:0,tap) : 0;
      inertia=clamp(grab.v,-15,15);
      if(e.timeStamp-grab.t>100 || !released || energy>0 || prefersQuiet.matches) inertia=0;
      grab=null;
      if(energy>0)discharge(energy);
      charge=0;
      document.body.classList.remove('dragging');
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      element.addEventListener(event,release);
    }
  }
  bindDrag(view,false);
  bindDrag(bar,true);

  view.addEventListener('keydown',e=>{
    if(e.code==='Space'){
      e.preventDefault();
      if(!keyHeld&&!grab){interact();keyHeld=true;charge=0;inertia=0;}
      return;
    }
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    interact();
    desired=clamp(desired+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?2.2:.7),minX,maxX);
    inertia=0;
  });

  view.addEventListener('keyup',e=>{
    if(e.code!=='Space'||!keyHeld)return;
    e.preventDefault();
    keyHeld=false;
    if(Math.abs(speed)<1.25)discharge(strikeEnergy(charge,true));
    charge=0;
  });
  view.addEventListener('blur',()=>{keyHeld=false;if(!grab)charge=0;});

  demo.addEventListener('click',()=>{
    if(mode==='auto'){updateMode('paused');desired=x;speed=0;}
    else if(mode==='paused')updateMode('auto');
    else restart('auto');
  });
  reset.addEventListener('click',()=>restart('manual'));

  function paintHud(){
    power.zones.forEach((amount,i)=>{
      pills[i].classList.toggle('active',amount>.045);
      pills[i].style.setProperty('--heat',String(amount));
    });
    const pct=Math.round(charge*100);
    if(powerMeter.value!==pct)powerMeter.value=pct;
    const percentText=formatPercent.format(pct/100);
    if(percentage.textContent!==percentText)percentage.textContent=percentText;
    const trip=tram.result;
    const status=t(trip.status);
    if(tramStatus.textContent!==status)tramStatus.textContent=status;
    tramStatus.classList.toggle('arrived',trip.arrived);
    const hint=t(trip.arrived?'hintArrived'
      : charge>.98?'hintFull'
      : charge>.035?'hintCharging'
      : now<hintUntil?message:'hintDefault');
    if(sceneHint.textContent!==hint)sceneHint.textContent=hint;
  }

  let previous=performance.now(),drawn=-Infinity;
  function step(stamp){
    requestAnimationFrame(step);
    const dt=clamp((stamp-previous)/1000,0,.14);
    previous=stamp;
    if(document.hidden)return;
    now+=dt;
    harborTime+=dt;
    for(const prop of ['haze','rain','wind','swell']){
      conditions[prop]+=(goalWeather[prop]-conditions[prop])*(1-Math.exp(-dt*2.15));
    }
    rainTime+=dt*(.59+.44*conditions.rain);
    if(mode==='auto'){
      elapsed+=dt;
      desired=path(elapsed);
      if(elapsed>=route.at(-1)[0])updateMode('done');
    }else if(mode==='manual'&&!grab&&Math.abs(inertia)>.05){
      desired=clamp(desired+inertia*dt,minX,maxX);
      inertia*=Math.exp(-dt*3.35);
    }

    const before=x;
    x+=(desired-x)*(1-Math.exp(-dt*(grab?.windowDrag?5.0:12.0)));
    speed=(x-before)/Math.max(.001,dt);
    if(mode==='auto'){
      const next=cues[demoStrike];
      if(next!==undefined){
        charge=clamp((elapsed-next+2.1)/2.1,0,1);
        if(elapsed>=next){
          discharge(1);
          demoStrike++;
          charge=0;
        }
      }
    }else if(mode==='manual'){
      const steady=Math.abs(speed)<1.25 && (keyHeld || (grab&&!grab.windowDrag
        && (grab.hit||grab.moved) && now-grab.changed>=MIN_HOLD_SECONDS));
      charge=chargeStep(charge,dt,Boolean(steady));
    }
    visualCharge+=(charge-visualCharge)*(1-Math.exp(-dt*6.1));
    const spread=1+visualCharge*.38, height=1+visualCharge*.59;
    storm.scale.set(spread,height,1+visualCharge*.25);
    storm.material.uniforms.ext.value.copy(stormExt).multiply(storm.scale);
    storm.position.x=x;
    storm.position.y=7.86 + visualCharge*.93 + Math.sin(now*.71)*.093;
    farCloud.position.x=6.35 + x*.11;
    const canFlash=(mode==='manual'||mode==='done')&&!grab&&!keyHeld&&charge<=.001
      && (ambientBolt||now-strikeAt>.55)&&!prefersQuiet.matches;
    if(idleLightning(now,canFlash))drawIdleFlash();
    power.update(now,x);
    tram.update(dt,power.zones);
    car.update(tram.result,dt,prefersQuiet.matches);
    paintHud();

    // Rain and clouds tick below the display refresh rate while idle.
    if(stamp-drawn<30) return;
    drawn=stamp;
    const age=now-strikeAt;
    const envelope=age<.35 ? Math.exp(-age*8.2)*(.33+.67*strikeStrength) : 0;
    pulseOn=age<.16+strikeStrength*.077;
    const flashAmount=prefersQuiet.matches?0:envelope*(ambientBolt ? .69 : 1);
    bolt.visible=pulseOn;
    material.color.set(0xb6d8ff).multiplyScalar(pulseOn?(ambientBolt ? .64 : 1)+flashAmount*2.5:0);
    strikeLight.intensity=ambientBolt?0:flashAmount*31;
    const weatherTime=prefersQuiet.matches?0:now;
    const lean=prefersQuiet.matches?0:clamp(speed*.074*conditions.wind,-.52,.52);
    storm.material.uniforms.power.value=.052+flashAmount*1.65;
    storm.material.uniforms.clock.value=weatherTime;
    storm.material.uniforms.charge.value=visualCharge;
    storm.material.uniforms.shear.value=lean;
    farCloud.material.uniforms.power.value=.041+flashAmount*(ambientBolt?1.42:.34);
    farCloud.material.uniforms.clock.value=weatherTime*.46;
    farCloud.material.uniforms.shear.value=.18;
    scene.fog.density=.017 + conditions.haze*.013;
    scene.fog.color.copy(dryFog).lerp(seaFog,conditions.haze*.65);
    sky.update(weatherTime,flashAmount,flashOnScreen.copy(strikeGlow).project(camera),conditions.haze);
    curtain.update(x,prefersQuiet.matches?0:speed*conditions.wind,weatherTime,flashAmount,conditions.rain);
    city.updateWater(weatherTime,conditions.swell);
    harbor.update(harborTime,conditions,prefersQuiet.matches);

    const cue=targetFor(x,strikeEnergy(charge,true),zones);
    const proximity=cue?clamp(1-Math.abs(cue.tip.x-x)/4.3,.12,1):0;
    signalHalo.visible=Boolean(cue)&&!pulseOn;
    if(signalHalo.visible){
      const hum=prefersQuiet.matches?1:.84+.16*Math.sin(6.1*now);
      signalHalo.position.copy(cue.tip);
      signalHalo.position.y+=.025;
      signalHalo.scale.setScalar(.42+proximity*.40);
      signalInk.opacity=proximity*(.37+.61*visualCharge)*hum;
    }
    city.updatePower(power,now);
    composer.render();
    updateRain(flashAmount);
    if(view.getAttribute('aria-busy')==='true')view.setAttribute('aria-busy','false');
  }
  new ResizeObserver(size).observe(view);
  size();
  paintLiveLabels=()=>{
    paintMode();
    paintWeather();
    paintHud();
  };
  paintLiveLabels();
  requestAnimationFrame(step);
}
