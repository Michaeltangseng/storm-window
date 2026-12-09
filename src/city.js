import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

export function buildCity(scene, rng) {
  const f=(a,b)=>a+(b-a)*rng();
  const mats={};
  const houses=[], fixtures=[], controlledLamps=[], reflections=[];
  const zoneFor = x => x < -3.5 ? 0 : x < 6.7 ? 1 : 2;
  function house(x,z) {
    const id=houses.length;
    houses.push({x,z,zone:zoneFor(x),seed:rng()});
    return id;
  }
  function fixture(id,x,y,z,w,h,d,floor=0,isSign=false) {
    const seed=rng();
    fixtures.push({house:id, x,y,z,w,h,d,floor,seed,isSign});
  }
  const M=(name, color, roughness=.64, metalness=.03)=>{
    return (mats[name]=new T.MeshStandardMaterial({name,color,roughness,metalness}));
  };
  const B=(name,color,intensity=1)=>{
    const ink=new T.Color(color).multiplyScalar(intensity);
    return (mats[name]=new T.MeshBasicMaterial({name,color:ink}));
  };
  M('slate',0x1e2835,.7); M('ledge',0x2b3544,.62); M('sidewalk',0x39444a,.82);
  M('concrete',0x586671,.68); M('trim',0x6f827d,.74); M('asphalt',0x182028,.29,.26);
  M('rail',0x778c9a,.37,.68); M('iron',0x354451,.48,.40); M('shore',0x324250,.58);
  M('brick',0x51423a,.82); M('darkroom',0x24303b,.43); M('glass',0x263644,.28,.26);
  M('glass2',0x33404a,.33,.19); M('seam',0x27343b,.63); M('paint',0x8a918b,.75);
  M('tram',0x764840,.37,.15);
  // Procedural masonry and wet tarmac break up the uniform model surfaces.
  function texture(name, width, height, style) {
    const c=document.createElement('canvas'); c.width=width;c.height=height;
    const g=c.getContext('2d');const data=g.createImageData(width,height);
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      let x2=(x + ((y>>3)%2)*8) % 16, y2=y%8;
      let v=style==='brick'?(x2===0||y2===0?149:220):211;
      v+=15*Math.sin(x*.093)*Math.cos(y*.075)+rng()*36;
      const k=(y*width+x)*4;
      data.data[k]=v;data.data[k+1]=v;data.data[k+2]=v;data.data[k+3]=255;
    }
    g.putImageData(data,0,0);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=8;mats[name].map=t;
  }
  texture('asphalt',256,256,'wet');
  texture('brick',128,128,'brick');
  texture('concrete',96,96,'wet'); M('tram-side',0xaaa395,.43,.15); M('tram-roof',0x4a545d,.56);
  for(let i=0;i<12;i++) {
    let col=new T.Color().setHSL(f(.55,.63), f(.09,.24), f(.17,.36));
    if(i<3)col=new T.Color().setHSL(f(.045,.09), f(.14,.20), f(.25,.32));
    M('building'+i,col,f(.52,.91),f(.025,.18));
  }
  B('station0',0xffa44d,2.4); B('station1',0xffb465,1.48); B('station2',0xf1914b,1.09);
  B('sign',0xffbd6c,2.95); B('dimlight',0xacc5df,.5);
  B('signal',0xff2534,5.2); B('signal2',0xff4f47,1.8); B('blue',0xacdfff,2.85);
  B('buoy',0xaccbfa,.78);
  for(let i=0;i<13;i++){
    const raw=.071+i*.016;
    mats['reflect'+i]=new T.MeshBasicMaterial({color:0xf19b52,transparent:true,opacity:raw,depthWrite:false});
    mats['waterRipple'+i]=new T.MeshBasicMaterial({color:i<7?0xadcfff:0x6596c2,transparent:true,opacity:raw*.65,depthWrite:false});
  }

  const batches=new Map();
  const cube=new T.BoxGeometry(1,1,1);
  const cylinder=new T.CylinderGeometry(1,1,1,8,1);
  const dot=new T.SphereGeometry(1,10,8);
  const one=new T.Object3D();
  function put(type, material, x,y,z, ax,ay,az, rx=0,ry=0,rz=0){
    const id=type+'_'+material;
    if(!batches.has(id))batches.set(id,{type,material,transforms:[]});
    one.position.set(x,y,z); one.rotation.set(rx,ry,rz);
    one.scale.set(ax,ay,az); one.updateMatrix();
    batches.get(id).transforms.push(one.matrix.clone());
  }
  const box=(mat,x,y,z,w,h,d,ry=0)=>put('box',mat,x,y,z,w,h,d,0,ry,0);
  const cyl=(mat,x,y,z,r,h,rx=0,ry=0,rz=0)=>put('cyl',mat,x,y,z,r,h,r,rx,ry,rz);
  const point=(mat,x,y,z,r)=>put('dot',mat,x,y,z,r,r,r);
  function beam(mat, A, D, side) {
    const a=new T.Vector3(...A), d=new T.Vector3(...D), t=d.clone().sub(a);
    const mesh=new T.Mesh(cube,mats[mat]);
    mesh.position.copy(a).addScaledVector(t,.5); mesh.scale.set(side,t.length(),side);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t.normalize());
    scene.add(mesh);
  }

  // A miniature waterfront, with the storm sky left open above the buildings.
  box('slate',-2.86,-.51,1.15,19.2,.70,13.5);
  box('ledge',-2.86,-.147,1.15,19.33,.12,13.57);
  box('asphalt',-2.86,-.065,1.15,19.35,.13,13.56);
  box('slate',11.92,-.49,1.15,4.64,.72,13.5);
  box('ledge',11.92,-.132,1.15,4.69,.13,13.56);
  box('asphalt',11.92,-.060,1.15,4.69,.12,13.58);
  box('shore',6.74,-.14,1.15,.24,.5,13.68);
  box('shore',9.59,-.14,1.15,.24,.5,13.68);
  box('concrete',6.76,.034,1.15,.22,.105,13.7);
  box('concrete',9.60,.034,1.15,.22,.105,13.7);

  // One reflector covers both the narrow river and the open harbor mouth.
  const shoreline=new T.Shape();
  shoreline.moveTo(6.81,5.67); shoreline.lineTo(9.55,5.67);
  shoreline.lineTo(9.55,-7.86); shoreline.lineTo(16.08,-7.86);
  shoreline.lineTo(16.08,-11.68); shoreline.lineTo(6.81,-11.68); shoreline.closePath();
  const water=new Reflector(new T.ShapeGeometry(shoreline),{
    color:0x486587, textureWidth:368,textureHeight:406,clipBias:.002,
    shader:{
      name:'Shivering reflected water',
      uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},clock:{value:0},swell:{value:1}},
      vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        varying vec2 uvWater;
        void main(){uvWater=uv;vUv=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        uniform vec3 color;
        uniform float clock;
        uniform float swell;
        uniform sampler2D tDiffuse;
        varying vec4 vUv;
        varying vec2 uvWater;
        void main(){
          vec2 coord=vUv.xy/vUv.w;
          coord.x+=sin(uvWater.y*32.+sin(uvWater.x*2.7)+clock*2.9)*0.0038*swell;
          coord.y+=sin(uvWater.y*44.+clock*4.4)*.0016*swell;
          vec3 mirror=texture2D(tDiffuse,coord).rgb;
          float glint=pow(max(0.,sin(uvWater.y*63.+uvWater.x*3.7+clock*2.6)),7.);
          vec3 ink=vec3(.024,.045,.073)+mirror*vec3(.56,.72,.87)+glint*.026;
          gl_FragColor=vec4(ink,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }
  });
  water.rotation.x=-Math.PI*.5;
  water.position.set(0,-.285,0);
  scene.add(water);

  // Asphalt markings, curb stones, wet tram rails.
  const lane=3.14;
  for(const x of [-12.46,6.67,9.60,14.29]){
    for(let i=0;i<34;i++) box('concrete',x,.047,-5.47+i*.39,.14,.11,.34);
  }
  for(let x=-12;x<6.4;x+=.82) box('paint',x,.010,lane-1.13,.29,.014,.03);
  for(let x=-12.3;x<6.4;x+=.41) box('iron',x,.018,lane,.14,.027,.86);
  for(const z of [lane-.32,lane+.32]) {
    box('rail',-2.8,.041,z,19.3,.032,.032);
    box('rail',11.9,.042,z,4.66,.032,.032);
  }
  for(const cx of [-9.9,-3.34,3.2,11.7]){
    for(let j=0;j<7;j++) box('paint',cx+j*.16-.48,.01,lane+1.17,.091,.012,.50);
  }

  const stationX=-6.8, station=house(stationX,-1.39);
  // The station has its own material language: copper roofs, brick, tall lit clerestories.
  box('sidewalk',stationX,.05,-1.39,6.36,.18,6.25);
  box('concrete',stationX,.155,.62,4.9,.15,.62);
  box('ledge',stationX,.23,.53,4.55,.085,.63);
  box('brick',stationX,.79,-1.0,5.52,1.24,2.78);
  box('trim',stationX,.277,-1.0,5.61,.112,2.85);
  box('trim',stationX,1.34,-1.0,5.61,.105,2.86);
  box('iron',stationX,1.48,-1.0,5.72,.175,3.02);
  put('box','iron',stationX,1.60,-.32,5.59,.09,1.52,.30,0,0);
  put('box','iron',stationX,1.60,-1.68,5.59,.09,1.52,-.30,0,0);
  for(let i=-4;i<=4;i++){
    const x=stationX+i*.545;
    box('iron',x,.802,.408,.362,.79,.056);
    box('glass',x,.793,.442,.269,.62,.028);
    fixture(station,x,.793,.444,.266,.615,.031);
    box('iron',x,.728,.464,.278,.031,.019);
    box('iron',x,.793,.464,.021,.65,.019);
    if(i===-4||i===4)box('trim',x+.24,.79,.47,.061,1.05,.10);
    for(let j=0;j<5;j++)box('seam',x+.25,.32+.19*j,.407,.11,.012,.01);
  }
  for(let i=0;i<4;i++){
    const z=-2.02+i*.52;
    box('iron',stationX-2.78,.82,z,.054,.69,.30);
    box('glass',stationX-2.816,.82,z,.027,.61,.226);
    fixture(station,stationX-2.821,.82,z,.030,.605,.224);
  }
  for (const x of [stationX-1.74,stationX,stationX+1.74]) {
    const windowLight=new T.PointLight(0xff9a52,7.2,4.6,1.92);
    windowLight.position.set(x,.72,.66);scene.add(windowLight);
    controlledLamps.push({light:windowLight,max:6.5,house:station});
  }
  // Main clock tower and the lightning collector.
  const tower={x:stationX+.16,z:-1.52,y:5.24};
  box('brick',tower.x,1.84,tower.z,1.30,3.03,1.53);
  for(const y of [1.57,2.29,2.86,3.30])box('trim',tower.x,y,tower.z,1.39,.10,1.66);
  box('iron',tower.x,3.46,tower.z,1.55,.18,1.81);
  for(const x of [tower.x-.45,tower.x+.45]){
    box('trim',x,3.02,tower.z+.779,.16,.53,.10);
    box('glass',x,2.57,tower.z+.777,.141,.30,.062);
    fixture(station,x,2.57,tower.z+.780,.139,.30,.062,2);
  }
  const spire=new T.Mesh(new T.ConeGeometry(1.07,.89,4),mats.iron);
  spire.rotation.y=Math.PI/4; spire.scale.z=1.04;
  spire.position.set(tower.x,3.98,tower.z);scene.add(spire);
  cyl('iron',tower.x,4.78,tower.z,.029,.89);
  cyl('rail',tower.x,5.10,tower.z,.037,.19);
  point('blue',tower.x,5.22,tower.z,.043);
  cyl('iron',tower.x,3.01,tower.z+.803,.252,.047,Math.PI*.5);
  const clockFace=new T.Mesh(new T.CylinderGeometry(.188,.188,.026,24),new T.MeshBasicMaterial({color:0x444c53}));
  clockFace.rotation.x=Math.PI*.5;clockFace.position.set(tower.x,3.01,tower.z+.839);scene.add(clockFace);
  beam('iron',[tower.x,3.01,tower.z+.862],[tower.x+.073,3.075,tower.z+.862],.019);
  beam('iron',[tower.x,3.01,tower.z+.862],[tower.x+.007,3.151,tower.z+.862],.015);
  box('iron',stationX,1.264,.513,1.96,.24,.14);
  fixture(station,stationX,1.264,.589,1.82,.112,.026,0,true);
  // Platforms, canopy posts and benches reinforce the scale of the railway station.
  for(const x of [-9.3,-8.1,-6.9,-5.7,-4.47]){
    cyl('iron',x,.71,1.15,.039,1.18);
    box('iron',x,.32,1.61,.58,.10,.17);
    fixture(station,x,1.05,1.15,.097,.044,.076,0,true);
  }
  box('iron',stationX,1.28,1.18,5.62,.088,1.24);
  box('concrete',stationX,.123,1.52,5.92,.163,.81);
  box('paint',stationX,.209,1.904,5.91,.026,.044);

  function building(x,z,w,d,h,idx, _originallyLit=false, variation=0){
    const ff='building'+(idx%12), id=house(x,z);
    if(z < 2.3 && h>1.6) reflections.push({id,x,z:z+d/2+.12,w,depth:z < -2.8 ? .60 : 1.1});
    box('sidewalk',x,.048,z,w+.32,.10,d+.32);
    box(ff,x,h*.5+.105,z,w,h,d);
    box('ledge',x,h+.12,z,w+.10,.118,d+.10);
    box('iron',x,h+.205,z,w+.006,.05,d+.01);
    const ny=Math.max(1,Math.round(h/.41)-1);
    const nx=Math.max(2,Math.round(w/.37));
    const nz=Math.max(2,Math.round(d/.39));
    for(const s of [-1,1]) {
      for(let i=0;i<ny;i++){
        const y=.40+i*(h-.24)/Math.max(1,ny);
        if(i===0||i===2||variation===2)
          box('seam',x,y-.206,z+s*(d/2+.027),w,.046,.05);
        for(let j=0;j<nx;j++){
          if(rng()<.048)continue;
          const inst=rng()<.34?'glass2':'darkroom';
          const mx=x+(j+.5)*((w-.15)/nx)-(w-.15)*.5;
          box('seam',mx,y,z+s*(d/2+.012),.227,.264,.049);
          box(inst,mx,y,z+s*(d/2+.040),.173,.198,.026);
          if(rng()>.16)fixture(id,mx,y,z+s*(d/2+.044),.172,.196,.028,i);
          if(variation===2)box('iron',mx,y,z+s*(d/2+.064),.023,.205,.015);
        }
        for(let j=0;j<nz;j++){
          if(rng()<.055)continue;
          const inst=rng()<.38?'glass2':'darkroom';
          const mz=z+(j+.5)*((d-.13)/nz)-(d-.13)*.5;
          box('seam',x+s*(w/2+.012),y,mz,.045,.26,.226);
          box(inst,x+s*(w/2+.039),y,mz,.023,.193,.167);
          if(rng()>.19)fixture(id,x+s*(w/2+.042),y,mz,.025,.192,.166,i);
        }
      }
    }
    for(const s of [-1,1]) {
      for(const t of [-1,1]){
        box('trim',x+s*(w/2-.086),h*.47+.17,z+t*(d/2+.015),.074,h*.91,.066);
      }
    }
    if(h>2.0) {
      box('slate',x+w*.21,h+.277,z,.58,.20,.54);
      box('concrete',x+w*.21,h+.402,z,.52,.06,.46);
      for(let i=0;i<3;i++)box('rail',x+w*.21-.15+i*.14,h+.443,z,.07,.045,.30);
      for(const q of [-1,1])box('iron',x+w*.26+.22*q,h+.36,z+d*.24,.09,.22,.13);
    }
    if(h>3.0 && idx%3===0) {
      cyl('iron',x-w*.25,h+.52,z-d*.18,.018,.66);
      point('buoy',x-w*.25,h+.855,z-d*.18,.018);
    }
  }
  // Cold district behind the station and the recently powered row beside it.
  for(const a of [
    [-11.05,-3.9,1.65,2.10,2.88,4,false,1],[-8.98,-4.3,1.43,1.50,2.63,1,false,2],
    [-6.95,-4.62,1.60,1.35,2.27,6,false,1],[-4.92,-4.5,1.52,1.54,3.05,5,false,1],
    [-11.03,-.43,1.76,1.84,2.46,2,true,2],[-3.35,-2.62,1.24,1.65,2.05,2,true,0],
    [-2.0,-4.45,1.31,1.48,3.65,7,false,2],[-.27,-3.98,1.48,1.9,5.27,9,false,2],
    [1.72,-4.05,1.44,1.76,3.73,8,false,1],[3.41,-4.30,1.37,1.51,4.48,6,false,2],
    [5.25,-4.10,1.66,1.77,2.93,10,false,2],[-.95,-1.28,1.65,1.91,2.22,1,false,2],
    [1.10,-1.37,1.53,2.01,2.85,6,false,1],[3.12,-1.16,1.57,1.78,3.34,11,false,2],
    [5.14,-1.41,1.60,2.02,2.07,5,false,2],[11.15,-2.81,1.82,2.54,3.10,8,false,2],
    [13.22,-3.02,1.30,2.18,4.06,10,false,1],[13.0,-.15,1.52,1.84,2.31,4,false,1],
    [-10.56,5.40,2.12,1.82,1.75,3,true,2],[-7.95,6.41,1.20,1.01,1.09,6,true,0],
    [-1.2,5.81,1.26,1.48,1.91,2,false,2],[.68,6.31,1.34,1.76,2.63,6,false,2],
    [2.65,6.12,1.59,1.78,1.68,3,false,2],[5.09,6.21,1.79,1.87,2.38,11,false,1],
    [11.29,5.90,1.31,1.53,1.73,7,false,2],[13.2,5.79,1.50,1.82,2.40,6,false,1],
  ])building(...a);

  // A few amber road lamps have their own circuit after the houses go dark.
  const nightLamps=new Map([[-10.28,.66],[-6.21,.82],[1.3,.63],[11.46,.73]]);
  for(const x of [-10.28,-8.94,-7.57,-6.21,-4.84,-3.49,1.3,4.1,11.46]){
    const z=2.07, nightLevel=nightLamps.get(x) ?? 0;
    cyl('iron',x,.543,z,.027,1.025);
    box('iron',x,1.066,z+.088,.039,.041,.205);
    box('iron',x,1.04,z+.184,.15,.055,.136);
    const nearest=houses.reduce((p,c,i)=>Math.abs(c.x-x)+.45*Math.abs(c.z-z)<p.distance?{id:i,distance:Math.abs(c.x-x)+.45*Math.abs(c.z-z)}:p,{id:0,distance:Infinity});
    const lampMat=new T.MeshBasicMaterial({color:0x303a45});
    const lamp=new T.Mesh(cube,lampMat);
    lamp.position.set(x,1.014,z+.184);lamp.scale.set(.103,.023,.092);scene.add(lamp);
    const light=new T.PointLight(0xff9e47,0,5.2,1.68);
    light.position.set(x,1.025,z+.19);scene.add(light);
    controlledLamps.push({light,max:5.4,house:nearest.id,lampMat,nightLevel});
    reflections.push({id:nearest.id,x,z:z+.24,w:.26,depth:1.18,nightLevel});
  }
  reflections.push({id:station,x:stationX,z:1.1,w:5.13,depth:1.64});

  // Moveable-world cue: the bridge and tram are silhouetted by dark water.
  box('concrete',8.13,.04,lane,3.64,.18,1.68);
  box('asphalt',8.13,.136,lane,3.65,.032,1.52);
  for(let a=0;a<8;a++)box('iron',6.60+a*.46,.155,lane,.13,.032,.81);
  for(const s of [-1,1]){
    const z=lane+s*.76;
    box('iron',8.13,.255,z,3.70,.134,.095);
    box('iron',8.13,.17+s*.001,lane+s*.32,3.69,.052,.036);
    for(let j=0;j<12;j++){
      const x=6.35+j*.323;
      const k=(x-8.13)/1.86;
      const h=Math.sqrt(Math.max(.01,1-k*k))*.91+.25;
      beam('iron',[x,.27,z],[x,h,z],.041);
      if(j<11){
        const xx=x+.323,q=(xx-8.13)/1.86;
        const hh=Math.sqrt(Math.max(.01,1-q*q))*.91+.25;
        beam('iron',[x,h,z],[xx,hh,z],.089);
        if(j%2===0)beam('iron',[x,h,z-.012+s*.01],[xx,.275,z],.025);
        if(s===-1)beam('rail',[x,h,z],[x,h,lane+.76],.059);
      }
    }
    for(const x of [6.55,9.71]){
      box('shore',x,.12,z,.29,.58,.31);
      box('concrete',x,.43,z,.36,.09,.37);
    }
  }
  const bridgeLampX=10.02, bridgeLampZ=lane-.98;
  cyl('iron',bridgeLampX,.57,bridgeLampZ,.034,1.13);
  box('iron',bridgeLampX,1.08,bridgeLampZ,.14,.36,.21);
  const bridgeSignal=new T.Mesh(new T.SphereGeometry(.055,10,8),new T.MeshBasicMaterial({color:0xf22332}));
  bridgeSignal.position.set(bridgeLampX-.08,1.14,bridgeLampZ+.02);scene.add(bridgeSignal);
  const redSignal=new T.Color(0xff3237).multiplyScalar(3.1);
  const greenSignal=new T.Color(0x87e4a5).multiplyScalar(2.3);
  point('blue',10.93,3.23,-2.81,.026);

  // Copper posts, river glints and small rainy shoreline details.
  for(const side of [6.75,9.60]){
    for(let i=0;i<26;i++){
      const z=-5.4+i*.515;
      if(z>2.2&&z<4.1)continue;
      cyl('iron',side,.225,z,.031,.34);
      box('iron',side,.365,z,.033,.039,.50);
    }
  }
  for(let i=0;i<195;i++){
    const x=f(6.83,9.54),z=f(-5.45,7.79);
    if(z>2.26&&z<4.04)continue;
    box('waterRipple'+Math.floor(f(0,13)),x,-.277,z,f(.013,.19),.002,f(.008,.028),f(-.18,.18));
  }
  for(const x of [-11.6,-9.6,-8.8,-5.0,-4.2,3.9,6.13,10.3,13.7]){
    const z=f(.69,1.36);
    box('iron',x,.12,z,.14,.24,.15);
    box('concrete',x,.233,z,.16,.041,.18);
  }
  for(let i=0;i<182;i++){
    let x=f(-12.4,13.9),z=f(2.38,4.61);
    if(x>6.48&&x<9.67)continue;
    box('waterRipple'+Math.floor(f(0,8)),x,.017,z,f(.018,.108),.0018,.008);
  }

  for(const {type,material,transforms} of batches.values()){
    const geometry=type==='box'?cube:type==='cyl'?cylinder:dot;
    const inst=new T.InstancedMesh(geometry,mats[material],transforms.length);
    for(let i=0;i<transforms.length;i++)inst.setMatrixAt(i,transforms[i]);
    if(material.startsWith('reflect')||material.startsWith('waterRipple'))inst.renderOrder=1;
    scene.add(inst);
  }
  // Instance opacity varies independently while the underlaid cool glass stays put.
  const fixtureGeometry=cube.clone();
  const material=new T.MeshBasicMaterial({ color:0xffffff, transparent:true, depthWrite:false });
  function withOpacity(mat,att,varying) {
    mat.onBeforeCompile=(shader)=>{
      shader.vertexShader='attribute float '+att+'; varying float '+varying+';\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+varying+'='+att+';');
      shader.fragmentShader='varying float '+varying+';\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a *= '+varying+'; if(diffuseColor.a < .005) discard;');
    };
    mat.customProgramCacheKey=()=>att;
  }
  withOpacity(material,'iPower','vPower');
  const windowGlow=new T.InstancedMesh(fixtureGeometry,material,fixtures.length);
  const channels=new T.InstancedBufferAttribute(new Float32Array(fixtures.length),1).setUsage(T.DynamicDrawUsage);
  fixtureGeometry.setAttribute('iPower',channels);
  const tones=[0xffb466,0xffa251,0xffc383,0xffd5a6,0xf38a44,0xffb97b];
  fixtures.forEach((record,i)=>{
    one.position.set(record.x,record.y,record.z);
    one.rotation.set(0,0,0);
    one.scale.set(record.w,record.h,record.d);
    one.updateMatrix();
    windowGlow.setMatrixAt(i,one.matrix);
    const bright=record.isSign?1.55:.91+record.seed*.74;
    windowGlow.setColorAt(i,new T.Color(tones[Math.floor(record.seed*tones.length)]).multiplyScalar(bright));
  });
  windowGlow.renderOrder=5;
  scene.add(windowGlow);

  const glints=[];
  for(const r of reflections) for(let i=0;i<24;i++) {
    const off=f(.01,r.depth), edge=1-off/r.depth;
    glints.push({id:r.id,nightLevel:r.nightLevel ?? 0,x:r.x+f(-.5,.5)*r.w*(1+off*.24),z:r.z+off,d:f(.009,.038),w:f(.056,.24)*(1+r.depth*.14),alpha:f(.065,.18)*edge });
  }
  const glintGeometry=cube.clone();
  const glintInk=new T.MeshBasicMaterial({color:0xffb260,transparent:true,depthWrite:false});
  withOpacity(glintInk,'iReflection','vReflection');
  const reflected=new T.InstancedMesh(glintGeometry,glintInk,glints.length);
  const reflectionAlpha=new T.InstancedBufferAttribute(new Float32Array(glints.length),1).setUsage(T.DynamicDrawUsage);
  glintGeometry.setAttribute('iReflection',reflectionAlpha);
  glints.forEach((g,i)=>{
    one.position.set(g.x,.034,g.z);one.rotation.set(0,0,0);one.scale.set(g.w,.003,g.d);
    one.updateMatrix();reflected.setMatrixAt(i,one.matrix);
  });
  reflected.renderOrder=4;
  scene.add(reflected);
  const moonglow=new T.Color(0x303a45), lamplight=new T.Color(0xffbc73).multiplyScalar(1.5);
  const clockDark=new T.Color(0x444c53), clockLit=new T.Color(0xffba68).multiplyScalar(1.26);
  function updateWater(time,swell){
    water.material.uniforms.clock.value=time;
    water.material.uniforms.swell.value=swell;
  }
  function updatePower(power,time) {
    bridgeSignal.material.color.copy(redSignal).lerp(greenSignal,Math.min(1,power.zones[2]*4.5));
    channels.array.set(power.glow);
    channels.needsUpdate=true;
    for(let i=0;i<glints.length;i++){
      const g=glints[i];
      const surrounding=power.circuits[g.id].light;
      const reflectedLight=g.nightLevel+(1-g.nightLevel)*surrounding;
      reflectionAlpha.array[i]=g.alpha*reflectedLight*(.84+.16*Math.sin(2.8*time+i*4.421));
    }
    reflectionAlpha.needsUpdate=true;
    for(const l of controlledLamps){
      const local=power.circuits[l.house].light;
      const floor=l.nightLevel ?? 0;
      const strength=floor+(1-floor)*local*local;
      l.light.intensity=l.max*strength;
      if(l.lampMat)l.lampMat.color.copy(moonglow).lerp(lamplight,strength);
    }
    clockFace.material.color.copy(clockDark).lerp(clockLit,power.circuits[station].light);
  }

  return {tower, lane, houses, fixtures, updatePower, updateWater};
}
