import * as T from 'three';

const screenVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1., 1.);
  }
`;

const skyFragment = `
  uniform float clock;
  uniform float aspect;
  uniform float flash;
  uniform float mistAmount;
  uniform vec2 source;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 37.12);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f*f*(3. - 2.*f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x),
               mix(hash(i + vec2(0., 1.)), hash(i + 1.), u.x), u.y);
  }

  float billows(vec2 p) {
    mat2 m = mat2(.91, .42, -.42, .91);
    return .55 * noise2(p) + .28 * noise2(m*p*2.12)
         + .12 * noise2(p*4.21) + .05 * noise2(m*p*8.24);
  }

  void main() {
    float down = 1. - vUv.y;
    vec2 p = vec2((vUv.x - .5)*aspect, down);
    // The horizon stays misty behind the buildings; detail lives above it.
    float haze = smoothstep(.1, .63, down) * (1. - smoothstep(.63, .91, down));
    vec3 ink = mix(vec3(.007, .012, .022), vec3(.027, .050, .076), haze);
    float opening = exp(-dot((p - vec2(.27, .14)) * vec2(1.05, 2.45),
                            (p - vec2(.27, .14)) * vec2(1.05, 2.45)));
    ink += opening * (1. - smoothstep(.34, .76, down)) * vec3(.034, .054, .072);

    if (down < .78) {
      // Thin upper sheets move in a different direction to the lower bank.
      vec2 upper = vec2(p.x*.89 + p.y*.58 + clock*.006, p.y*3.8);
      float veil = billows(upper * vec2(3.8, 5.5) + 19.);
      float veins = billows(upper * vec2(7.0, 12.));
      float strands = smoothstep(.40, .74, veil*.78 + veins*.22);
      strands *= smoothstep(.025, .15, down) * (1. - smoothstep(.24, .49, down));
      ink += strands * opening * vec3(.038, .057, .073);

      vec2 drift = vec2(p.x - clock*.013, down);
      float curl = billows(drift * vec2(1.95, 5.7) + 4.);
      vec2 shelf = vec2(drift.x + .58*down + curl*.20, down + curl*.14);
      vec2 field = shelf * vec2(5.13, 10.1);
      float depth = billows(field);
      float bankShape = .36 + .073 * sin(drift.x*3.0 - .2) + (curl - .5)*.17;
      float envelope = 1. - smoothstep(.05, .26, abs(down - bankShape));
      float mass = smoothstep(.23, .70, depth) * envelope;
      float edge = smoothstep(.008, .21, depth - billows(field + vec2(.04,.38)));
      vec3 cloud = mix(vec3(.009, .016, .029), vec3(.029, .049, .073), edge);
      ink = mix(ink, cloud, mass * .88);
      ink += edge * envelope * opening * vec3(.016, .035, .051);

      // The lower wisps disappear into the town rather than cutting off.
      float mist = billows(vec2(p.x*2.8 + clock*.016, (down + curl*.032)*20.2) + 51.);
      float low = smoothstep(.47,.68,mist) * smoothstep(.38,.60,down)
                * (1. - smoothstep(.63,.78,down));
      ink += vec3(.013,.023,.039) * low;
    }
    vec2 dv = (vUv - source) * vec2(aspect, 1.18);
    float scatter = exp(-dot(dv, dv) * 11.0) * flash;
    ink += vec3(.020, .042, .085) * scatter;
    float seaMist = smoothstep(.36, .62, down) * (1. - smoothstep(.68, .94, down));
    float eddies = billows(vec2(p.x*2.45 - clock*.018, down*13.8));
    ink = mix(ink,vec3(.111, .155, .192),mistAmount*seaMist*(.28+eddies*.40));
    ink += (hash(gl_FragCoord.xy) - .5) * .0021;
    gl_FragColor = vec4(max(ink, vec3(0.)), 1.);
  }
`;

export function addSky(scene) {
  const uniforms = {
    clock: {value: 0},
    aspect: {value: 2},
    flash: {value: 0},
    mistAmount: {value: .08},
    source: {value: new T.Vector2(.5, .75)},
  };
  const material = new T.ShaderMaterial({
    uniforms, vertexShader: screenVertex, fragmentShader: skyFragment,
    depthWrite: false, depthTest: false,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  quad.renderOrder = -100;
  scene.add(quad);
  return {
    resize(aspect) { uniforms.aspect.value = aspect; },
    update(time, flash, source, haze) {
      uniforms.clock.value = time;
      uniforms.flash.value = flash;
      uniforms.mistAmount.value = haze;
      uniforms.source.value.set(source.x*.5+.5, source.y*.5+.5);
    },
  };
}

const rainVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const rainFragment = `
  varying vec2 vUv;
  uniform float clock;
  uniform float wind;
  uniform float flash;
  uniform float intensity;

  float hash(float x) { return fract(sin(x*92.7 + 35.78)*42317.4); }

  void main() {
    vec2 uv = vUv;
    float y = uv.y;
    float x = uv.x + (1. - y)*wind;
    float edge = smoothstep(.02, .30, x) * (1. - smoothstep(.68, .99, x));
    float height = smoothstep(.015, .32, y) * (1. - smoothstep(.79, 1., y));
    float envelope = edge * height;
    if(envelope < .005) discard;

    float fold = .46 + .22*cos(x*27. + y*1.4 + clock*.94)
                     + .18*sin(x*57. - y*2.1 - clock*.59);
    float column = floor(x*160.);
    float columnHash = hash(column);
    float line = 1. - smoothstep(.03, .36, abs(fract(x*160.) - .5));
    float fall = fract(y*(7. + columnHash*7.) + clock*(4.2 + columnHash*4.) + columnHash);
    float streak = line * smoothstep(.61, .98, fall) * (.35 + .65*columnHash);
    float opacity = envelope * (.095*fold + .19*streak + flash*(.10*fold + .36*streak));
    vec3 light = mix(vec3(.085, .149, .218), vec3(.25, .40, .63), flash*.76);
    gl_FragColor = vec4(light, opacity * intensity);
  }
`;

export function addRainCurtain(scene) {
  const uniforms = {clock: {value: 0}, wind: {value: 0}, flash: {value: 0}, intensity: {value: 1}};
  const curtain = new T.Mesh(new T.PlaneGeometry(8.2, 5.45), new T.ShaderMaterial({
    uniforms, vertexShader: rainVertex, fragmentShader: rainFragment,
    transparent: true, depthWrite: false, side: T.DoubleSide,
  }));
  curtain.rotation.y = -.16;
  curtain.renderOrder = -2;
  scene.add(curtain);
  return {
    update(x, speed, time, flash, intensity) {
      const bend = Math.max(-.16, Math.min(.16, speed*.019));
      curtain.position.set(x-.18-bend*6, 3.65, -.56);
      uniforms.clock.value = time;
      uniforms.wind.value = bend + .075;
      uniforms.intensity.value = intensity;
      uniforms.flash.value = flash;
    },
  };
}
