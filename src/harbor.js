import * as T from 'three';

const cube = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 12, 8);
const up = new T.Vector3(0, 1, 0);
const model = (color, roughness = .62, metalness = .12) =>
  new T.MeshStandardMaterial({color, roughness, metalness});
const luminous = (color, gain) =>
  new T.MeshBasicMaterial({color: new T.Color(color).multiplyScalar(gain)});

function mesh(group, geometry, material, x, y, z) {
  const part = new T.Mesh(geometry, material);
  part.position.set(x,y,z);
  group.add(part);
  return part;
}
function box(group, material, x,y,z,w,h,d) {
  const part=mesh(group,cube,material,x,y,z);
  part.scale.set(w,h,d);
  return part;
}
function post(group,material,x,y,z,r1,r2,h,sides=8) {
  return mesh(group,new T.CylinderGeometry(r1,r2,h,sides),material,x,y,z);
}
function bar(group, material, a, b, size) {
  const from=new T.Vector3(...a), to=new T.Vector3(...b);
  const axis=to.clone().sub(from);
  const mid=from.clone().lerp(to,.5);
  const beam=box(group,material,mid.x,mid.y,mid.z,size,axis.length(),size);
  beam.quaternion.setFromUnitVectors(up,axis.normalize());
  return beam;
}

export function addTram(scene, lane) {
  const car=new T.Group();
  car.position.z=lane;
  scene.add(car);
  const iron=model(0x303b47,.54,.44), shell=model(0x995347,.38,.16);
  const top=model(0xb1a48c,.58), roof=model(0x455462,.46,.16);
  const glass=luminous(0x272f39,.7), amber=new T.Color(0xffbf81).multiplyScalar(1.46);
  const dark=new T.Color(0x252e37);
  const red=luminous(0xff3434,3.2), head=luminous(0xffc879,2.8);
  head.color.multiplyScalar(0);
  box(car,iron,0,.14,0,2.69,.18,.68);
  box(car,shell,0,.367,0,2.72,.39,.76);
  box(car,top,0,.644,0,2.66,.366,.735);
  box(car,roof,0,.868,0,2.76,.119,.80);
  box(car,iron,0,.814,0,2.78,.034,.80);
  for(let i=0;i<7;i++){
    const x=-1.09 + i*.365;
    for(const s of [-1,1]){
      box(car,iron,x,.663,s*.372,.267,.23,.025);
      box(car,glass,x,.671,s*.392,.221,.151,.021);
      box(car,iron,x,.452,s*.392,.271,.018,.012);
    }
  }
  for(const s of [-1,1]){
    box(car,glass,s*1.34,.674,0,.045,.21,.54);
    box(car,iron,s*1.363,.671,0,.021,.223,.037);
    box(car,iron,s*1.381,.37,0,.06,.055,.63);
    for(const side of [-1,1]){
      const wheel=post(car,iron,s*.93,.135,side*.34,.084,.084,.069,10);
      wheel.rotation.x=Math.PI*.5;
    }
    const back=mesh(car,sphere,red,-1.415,.39,s*.24);back.scale.setScalar(.044);
    const front=mesh(car,sphere,head,1.415,.39,s*.24);front.scale.setScalar(.042);
  }
  bar(car,iron,[-.29,.92,0],[.07,1.26,0],.022);
  bar(car,iron,[.07,1.26,0],[.44,.93,0],.022);
  box(car,iron,.08,1.285,0,.26,.027,.082);
  const shortLight=new T.PointLight(0xffac58,0,2.85,1.98);
  shortLight.position.set(1.48,.44,.06);car.add(shortLight);
  const headlight=new T.Color(0xffc879).multiplyScalar(2.65);
  let warm=0;
  function update(state, dt, quiet) {
    warm += ((state.moving || state.arrived || state.x>-8.87 ? 1 : 0)-warm)
      * (1-Math.exp(-dt*2.7));
    car.position.x=state.x;
    car.position.y=quiet?0:Math.sin(state.x*8.6)*Math.min(.025,state.speed*.0075);
    car.rotation.z=quiet?0:Math.sin(state.x*4.4)*Math.min(.007,state.speed*.0027);
    glass.color.copy(dark).lerp(amber,warm);
    head.color.copy(headlight).multiplyScalar(state.moving?1:.17*warm);
    shortLight.intensity=state.moving?3.65:0;
  }
  return {update};
}

export function addHarbor(scene, lane) {
  const group=new T.Group();
  scene.add(group);
  const wood=[model(0x584e44,.86),model(0x68574b,.78),model(0x3f413f,.74)];
  const quay=model(0x303b43,.81), limestone=model(0x6f7776,.74);
  const iron=model(0x464f54,.56,.32), roof=model(0x334d55,.6);
  const rope=model(0x836a50,.84), crates=model(0x635847,.81);
  const glow=luminous(0xffbf7e,2.25), brass=luminous(0xffdd9d,2.9);
  const ice=model(0x78a4b5,.3,.21);
  const waterHeight=-.285;
  const dockZ=8.43;

  // Quay, weathered plank pier, poles and the little shelter at the tram terminus.
  box(group,quay,12.85,-.244,7.89,5.1,.46,.31);
  box(group,limestone,12.85,.035,7.93,5.1,.083,.28);
  for(let i=0;i<23;i++)box(group,wood[i%3],10.29+i*.217,-.026,dockZ,.208,.085,1.23);
  for(let i=0;i<10;i++)box(group,wood[(i+2)%3],14.23,-.028,8.65+i*.201,.89,.075,.19);
  for(const x of [10.28,11.72,13.02,15.06]){
    for(const z of [8.32,8.98])post(group,wood[2],x,-.11,z,.066,.071,.55);
    post(group,iron,x,.117,8.91,.044,.059,.17);
  }
  for(const z of [9.02,9.65,10.21])post(group,wood[2],14.66,-.106,z,.051,.071,.48);
  for(const x of [11.2,11.59,12.08,12.46]){
    const crate=box(group,crates,x,.123,8.39,.27,.16,.25);
    crate.rotation.y=Math.sin(x*17)*.19;
    box(group,wood[0],x,.213,8.39,.29,.024,.26);
  }
  for(const x of [10.72,13.53]){
    post(group,iron,x,.51,8.64,.024,.031,1.04,7);
    box(group,iron,x,1.053,8.74,.102,.061,.24);
    box(group,glow,x,1.02,8.75,.077,.042,.14);
  }
  box(group,quay,12.38,.07,lane-1.06,2.87,.13,.73);
  for (const x of [11.06,13.69]){
    post(group,iron,x,.50,lane-.80,.026,.039,.86);
    post(group,iron,x,.50,lane-1.35,.026,.039,.86);
  }
  box(group,roof,12.38,.97,lane-1.08,2.93,.10,.79);
  box(group,quay,12.40,.48,lane-1.38,2.60,.70,.061);
  box(group,glow,12.40,.82,lane-1.34,.52,.052,.019);
  for(const side of [-1,1])box(group,iron,13.65,.161,lane+side*.32,.14,.246,.11);
  bar(group,iron,[13.63,.279,lane-.33],[13.63,.28,lane+.33],.041);

  const towerX=14.43,towerZ=8.92;
  const beacon=new T.Vector3(towerX,2.0,towerZ);
  post(group,quay,towerX,-.08,towerZ,.37,.49,.52,10);
  post(group,limestone,towerX,.68,towerZ,.177,.294,1.31,10);
  post(group,roof,towerX,.73,towerZ,.236,.25,.16,10);
  box(group,iron,towerX-.10,1.13,towerZ+.178,.065,.23,.028);
  post(group,iron,towerX,1.45,towerZ,.303,.303,.097,12);
  post(group,ice,towerX,1.64,towerZ,.181,.181,.34,10);
  post(group,brass,towerX,1.65,towerZ,.139,.139,.23,10);
  post(group,roof,towerX,1.90,towerZ,0,.255,.23,10);
  beacon.y=1.70;
  const roomLight=new T.PointLight(0xffb769,5.5,3.21,1.8);
  roomLight.position.set(12.47,.86,8.72);group.add(roomLight);

  // A soft navigation beam and its footprint travel across the inlet together.
  const beamLength=6.15;
  const lightCone=new T.ConeGeometry(1.27,beamLength,36,1,true).translate(0,-beamLength*.5,0);
  const coneUniforms={opacity:{value:.21}};
  const beamMaterial=new T.ShaderMaterial({
    uniforms:coneUniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 vUv;
      varying vec3 normalInView;
      varying vec3 rayInView;
      void main(){
        vUv=uv;normalInView=normalize(normalMatrix*normal);
        vec4 p=modelViewMatrix*vec4(position,1.);
        rayInView=normalize(-p.xyz);gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      uniform float opacity;
      varying vec2 vUv;
      varying vec3 normalInView;
      varying vec3 rayInView;
      void main(){
        float side=pow(abs(dot(normalize(normalInView),normalize(rayInView))),1.65);
        float fade=smoothstep(0., .29, vUv.y)*(1.-smoothstep(.95,1.,vUv.y));
        gl_FragColor=vec4(.75,.49,.24,opacity*side*fade);
      }
    `,
  });
  const cone=mesh(group,lightCone,beamMaterial,beacon.x,beacon.y,beacon.z);
  cone.renderOrder=6;
  const footprintUniforms={alpha:{value:.24},clock:{value:0}};
  const footprint=new T.Mesh(new T.PlaneGeometry(2.6,4.07), new T.ShaderMaterial({
    uniforms:footprintUniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform float alpha;
      uniform float clock;
      void main(){
        vec2 p=(vUv-.5)*2.;
        float fade=pow(max(0.,1.-length(p)),1.5);
        float ripple=.24+.76*pow(.5+.5*sin(vUv.y*146.+sin(vUv.x*18.)+clock*6.),3.);
        gl_FragColor=vec4(.93,.55,.23,alpha*fade*ripple);
      }
    `,
  }));
  footprint.rotation.order='YXZ';
  footprint.rotation.x=-Math.PI*.5;
  footprint.renderOrder=3;
  group.add(footprint);

  function hull(warmHull, trim) {
    const boat=new T.Group();
    const shape=new T.Shape();
    shape.moveTo(-1.03,-.36);shape.quadraticCurveTo(.57,-.58,1.12,0);
    shape.quadraticCurveTo(.57,.58,-1.03,.36);shape.quadraticCurveTo(-1.16,0,-1.03,-.36);
    const hullGeo=new T.ExtrudeGeometry(shape,{
      depth:.27,steps:1,curveSegments:8,bevelEnabled:true,bevelSegments:1,
      bevelThickness:.037,bevelSize:.034,
    });
    const hullForm=mesh(boat,hullGeo,model(warmHull,.40,.16),0,.22,0);
    hullForm.rotation.x=Math.PI*.5;
    const deck=mesh(boat,new T.ShapeGeometry(shape,8),wood[1],0,.266,0);
    deck.rotation.x=-Math.PI*.5;
    box(boat,model(trim,.64),-.22,.45,0,.66,.34,.52);
    box(boat,roof,-.20,.653,0,.75,.089,.59);
    for(const s of [-1,1]){
      box(boat,glow,-.21,.49,s*.265,.376,.15,.016);
      box(boat,iron,-.21,.48,s*.278,.025,.18,.015);
      box(boat,rope,-.72,.326,s*.176,.28,.13,.11);
      bar(boat,iron,[.28,.27,s*.30],[.90,.33,s*.13],.022);
    }
    box(boat,glow,.121,.49,-.018,.014,.147,.34);
    post(boat,iron,.22,.77,0,.02,.026,1.03,7);
    bar(boat,iron,[.22,1.13,0],[-.32,.81,0],.019);
    box(boat,brass,.221,1.32,0,.077,.073,.074);
    box(boat,luminous(0xff564e,.95),-.92,.376,.325,.064,.064,.062);
    box(boat,luminous(0x8bdcbc,1.10),.24,.494,-.282,.066,.054,.061);
    group.add(boat);
    return boat;
  }

  const moored=hull(0x4d6467,0xb0b3a0), returning=hull(0x79483d,0xc7b498);
  const rust=model(0xa77b4c,.75), boots=model(0x353e3d,.78);
  const fisher=new T.Group();
  group.add(fisher);
  box(fisher,rust,0,.214,0,.097,.148,.091);
  const head=mesh(fisher,sphere,crates,0,.326,0);
  head.scale.set(.039,.043,.036);
  box(fisher,boots,0,.346,0,.093,.026,.081);
  const leftLeg=new T.Group(),rightLeg=new T.Group();
  leftLeg.position.set(-.023,.133,0);rightLeg.position.set(.023,.133,0);
  fisher.add(leftLeg,rightLeg);
  box(leftLeg,boots,0,-.063,0,.029,.135,.04);
  box(rightLeg,boots,0,-.063,0,.029,.135,.04);
  box(fisher,crates,.075,.188,.027,.083,.066,.089);
  bar(fisher,rope,[.055,.217,.027],[.086,.246,.027],.012);
  const plank=box(group,wood[1],11.0,-.018,9.115,.27,.043,.61);
  plank.rotation.x=-.135;
  plank.visible=false;
  fisher.visible=false;
  const tieMat=model(0x7a7265,.86,.04);
  bar(group,tieMat,[13.02,.112,8.90],[12.71,-.032,9.29],.013);
  bar(group,tieMat,[15.06,.112,8.90],[14.40,-.012,9.44],.012);
  const wakeMaterial=new T.MeshBasicMaterial({
    color:0x9caeb6,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,
  });
  const wake=new T.Mesh(new T.PlaneGeometry(.1,.43),wakeMaterial);
  wake.rotation.x=-Math.PI*.5;
  const wake2=wake.clone();
  group.add(wake,wake2);
  const north=new T.Vector3(0,-1,0);
  const beamDirection=new T.Vector3();
  function update(time, conditions, quiet){
    const bob=quiet?0:time;
    const u=quiet?1:Math.max(0,Math.min(1,(time-2.2)/23.0));
    const ease=u*u*(3-2*u);
    const phase=quiet?0:.65*Math.sin(time*.23);
    const aim=.94 + phase;
    beamDirection.set(-Math.cos(aim),-.30,Math.sin(aim)).normalize();
    cone.quaternion.setFromUnitVectors(north,beamDirection);
    coneUniforms.opacity.value=.14 + .21*conditions.haze;
    const reach=3.85;
    const surfaceX=beacon.x+beamDirection.x*reach;
    const surfaceZ=Math.min(11.42,beacon.z+beamDirection.z*reach);
    footprint.position.set(surfaceX,waterHeight+.003,surfaceZ);
    footprint.rotation.y=-aim;
    footprintUniforms.alpha.value=.26;
    footprintUniforms.clock.value=bob;
    moored.position.set(13.58+Math.sin(bob*.53)*.052,waterHeight+Math.sin(bob*1.27)*conditions.swell*.062,9.37);
    moored.rotation.set(Math.sin(bob*.95)*conditions.swell*.076,Math.PI-.12,Math.sin(bob*1.0)*.03);
    returning.position.set(16.05-4.94*ease,waterHeight+Math.sin(bob*1.53+.8)*conditions.swell*.055,10.75-1.32*ease);
    returning.rotation.set(Math.sin(bob*.94)*conditions.swell*.084,Math.PI-.30+.29*ease,Math.sin(bob*.97+1.13)*.027);
    wake.position.set(returning.position.x+1.18,waterHeight+.005,returning.position.z-.21);
    wake2.position.set(returning.position.x+1.17,waterHeight+.006,returning.position.z+.20);
    wake.rotation.z=.46;wake2.rotation.z=-.53;
    wake.scale.set(1.3,2.06,1);wake2.scale.copy(wake.scale);
    wakeMaterial.opacity=quiet?0:Math.sin(u*Math.PI)*.34;

    const landed=u>=1;
    const walk=quiet?1:Math.max(0,Math.min(1,(time-25.63)/5.8));
    plank.visible=landed;
    fisher.visible=landed && walk<1;
    if(fisher.visible){
      const pier=walk<.31?walk/.31:1;
      const ashore=Math.max(0,(walk-.31)/.69);
      const gait=Math.sin(time*13.4);
      fisher.position.set(11.0-ashore*.63,.002+Math.abs(gait)*.019,9.24-pier*.88-ashore*.56);
      fisher.rotation.y=walk<.31?Math.PI:Math.PI*1.42;
      leftLeg.rotation.x=gait*.40;
      rightLeg.rotation.x=-gait*.40;
    }
  }
  return {update};
}
