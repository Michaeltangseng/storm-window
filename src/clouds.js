import * as T from 'three';
const vsh=`
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const fsh=`
precision highp float;
uniform vec3 center;
uniform vec3 ext;
uniform vec3 look;
uniform vec3 strike;
uniform float power;
uniform float seed;
uniform float clock;
uniform float shear;
uniform float contrast;
uniform float charge;
varying vec3 world;

float rnd(vec3 q){
  q=fract(q*.1031);
  q+=dot(q,q.yxz+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise3(vec3 p){
  vec3 i=floor(p),s=fract(p);
  s=s*s*(3.-2.*s);
  return mix(mix(mix(rnd(i),rnd(i+vec3(1,0,0)),s.x),
                 mix(rnd(i+vec3(0,1,0)),rnd(i+vec3(1,1,0)),s.x),s.y),
             mix(mix(rnd(i+vec3(0,0,1)),rnd(i+vec3(1,0,1)),s.x),
                 mix(rnd(i+vec3(0,1,1)),rnd(i+vec3(1,1,1)),s.x),s.y),s.z);
}
float cloud(vec3 p){
  vec3 local=p-center;
  vec3 u=local/ext;
  u.x-=shear*(u.y*.58+.16);
  float lobe=length((u-vec3(-.06,-.25,.04))/vec3(.86,.49,.76));
  lobe=min(lobe,length((u-vec3(-.52,-.04,-.14))/vec3(.45,.62,.67)));
  lobe=min(lobe,length((u-vec3(.03,.27,-.03))/vec3(.57,.69,.66)));
  lobe=min(lobe,length((u-vec3(.49,.04,.04))/vec3(.44,.61,.66)));
  lobe=min(lobe,length((u-vec3(.30,.52,-.22))/vec3(.36,.39,.50)));
  // Move the coarse structure with the cloud; small vortices turn over within it.
  vec3 flow=local + vec3(-clock*.087, sin(local.x*.7+clock*.24)*.16, clock*.035);
  flow.x-=shear*local.y*.65;
  float eddy=noise3(flow*1.2+seed)*.45+noise3(flow*2.8-seed)*.31
             +noise3(flow*5.8+seed)*.16+noise3(flow*11.7)*.08;
  return clamp((.76-lobe)*1.62+(eddy-.446)*2.36,0.,1.);
}
void main(){
  vec3 n=(center-ext-world)/look;
  vec3 f=(center+ext-world)/look;
  vec3 farther=max(n,f);
  vec3 nearer=min(n,f);
  float start=max(0.,max(max(nearer.x,nearer.y),nearer.z));
  float end=min(min(farther.x,farther.y),farther.z);
  if(end<=start)discard;
  float stepSize=(end-start)/27.;
  float d0=start+stepSize*(.35 + .5*rnd(vec3(gl_FragCoord.xy,.9)));
  vec3 light=normalize(vec3(-.35,.72,-.51));
  vec4 accum=vec4(0.);
  for(int i=0;i<27;i++){
    vec3 p=world+look*(d0+float(i)*stepSize);
    float den=cloud(p);
    if(den>.003){
      float shade=cloud(p+light*.42);
      float above=clamp((p.y-center.y)/ext.y*.55+.48,0.,1.);
      float sculpt=clamp(.32+(den-shade)*1.04+above*.54,0.,1.);
      float flash=power*exp(-length((p-strike)*vec3(.53,.67,.46))*1.10);
      vec3 ink=mix(vec3(.008,.016,.033),vec3(.108,.163,.250),sculpt*sculpt);
      float silver=pow(max(0.,den-shade),1.72)*above;
      ink+=vec3(.100,.155,.239)*silver*contrast;
      ink+=vec3(.12,.226,.48)*flash*(.55+sculpt);
      vec3 core=(p-center-vec3(-.15,-.28,.66))*vec3(.61,1.05,.51);
      float coil=pow(charge,1.4)*exp(-dot(core,core)*.83);
      ink+=vec3(.14,.305,.56)*coil*(.60+sculpt);
      float a=1.-exp(-den*stepSize*1.9);
      accum.rgb+=(1.-accum.a)*ink*a;
      accum.a+=(1.-accum.a)*a;
      if(accum.a>.987)break;
    }
  }
  if(accum.a<.004)discard;
  gl_FragColor=vec4(accum.rgb/max(accum.a,.001),accum.a);
}
`;
export function addCloud(scene,camera,x,y,z,w,h,d,strike,seed,power){
  const look=new T.Vector3(); camera.getWorldDirection(look);
  const pos=new T.Vector3(x,y,z),ext=new T.Vector3(w*.5,h*.5,d*.5);
  const mat=new T.ShaderMaterial({
    uniforms:{center:{value:pos},ext:{value:ext},look:{value:look},strike:{value:strike},seed:{value:seed},power:{value:power},clock:{value:0},shear:{value:0},contrast:{value:1},charge:{value:0}},
    vertexShader:vsh,fragmentShader:fsh,transparent:true,depthWrite:false
  });
  const box=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  box.position.copy(pos);
  mat.uniforms.center.value=box.position;
  scene.add(box);
  return box;
}
