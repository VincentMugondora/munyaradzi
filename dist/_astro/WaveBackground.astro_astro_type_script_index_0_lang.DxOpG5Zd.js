var e={dark:{baseA:[.02,.047,.094],baseB:[.047,.122,.227],lineCol:[.5,.64,.84],hi:[.84,.88,.93],accent:[.37,.82,.88],lineAlpha:.26},light:{baseA:[.914,.937,.969],baseB:[.969,.98,.992],lineCol:[.369,.498,.682],hi:[1,1,1],accent:[.357,.749,.839],lineAlpha:.3}},t=8,n=140;function r(){return document.documentElement.dataset.theme===`dark`?`dark`:`light`}function i(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.warn(`[waves] shader compile failed:`,e.getShaderInfoLog(r)),e.deleteShader(r),null)):null}function a(e){let t=i(e,e.VERTEX_SHADER,`#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`),n=i(e,e.FRAGMENT_SHADER,`#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2  uRes;           // canvas size in device pixels
uniform float uTime;          // seconds since start
uniform float uScroll;        // scroll position in viewport heights
uniform vec2  uMouse;         // cursor in shader space (aspect-corrected)
uniform float uMouseInfl;     // 0..1 cursor influence (eased in JS)
uniform vec4  uRipples[8];    // xy = centre, z = birth time (s), w = amplitude (0 = unused)
uniform int   uLayers;        // number of wave layers (3 on low-end devices, 5 otherwise)
uniform vec3  uBaseA;         // deep background
uniform vec3  uBaseB;         // lighter background
uniform vec3  uLineCol;       // wave line colour
uniform vec3  uHi;            // silver highlight
uniform vec3  uAccent;        // restrained cyan accent
uniform float uLineAlpha;     // overall line strength

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2((uv.x * 2.0 - 1.0) * aspect, uv.y * 2.0 - 1.0);

  // Scrolling drifts the whole field gently, so the waves feel continuous across sections
  p.y += uScroll * 0.35;

  // Cursor: a soft radial push plus a small swirl that fades with distance
  vec2 dm = p - uMouse;
  float r2m = dot(dm, dm);
  float infl = uMouseInfl * exp(-r2m * 2.6);
  vec2 q = p + normalize(dm + vec2(1e-5)) * infl * 0.14 + vec2(-dm.y, dm.x) * infl * 0.12;

  // Click and touch ripples: expanding rings that fade out and blend into the field
  float rippleH = 0.0;
  for (int k = 0; k < 8; k++) {
    vec4 r = uRipples[k];
    if (r.w <= 0.0) continue;
    float age = uTime - r.z;
    if (age < 0.0) continue;
    vec2 dr = q - r.xy;
    float dist = length(dr);
    float x = (dist - age * 0.6) * 9.0;
    float env = r.w * exp(-age * 0.45) * (1.0 - exp(-age * 5.0));
    float w = sin(x) * exp(-x * x * 0.12);
    q += normalize(dr + vec2(1e-5)) * w * env * 0.09;
    rippleH += w * env;
  }

  // Background: a slow vertical blend between the two base tones
  float drift = 0.08 * sin(uTime * 0.05 + p.x * 0.4);
  vec3 col = mix(uBaseA, uBaseB, clamp(uv.y * 0.9 + 0.1 + drift, 0.0, 1.0));

  // Layered silk waves. Back layers are slower and dimmer; front layers are faster and brighter.
  for (int i = 0; i < 5; i++) {
    if (i >= uLayers) break;
    float fi = float(i);
    float depth = fi / 4.0;
    float spd = mix(0.5, 1.0, depth);
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0; // alternate directions for depth
    float t = uTime * spd;

    vec2 lp = q * vec2(1.0 + 0.05 * fi, 1.0);

    // Height field: layered sines plus slow value-noise warp, which gives the silk quality
    float h = lp.y * (1.0 + 0.10 * fi);
    h += 0.20 * sin(lp.x * 1.2 + dir * t * 0.16 + fi * 1.7);
    h += 0.09 * sin(lp.x * 2.6 - dir * t * 0.22 + lp.y * 1.3 + fi * 2.1);
    float wn = vnoise(vec2(lp.x * 0.8 + dir * t * 0.05, lp.y * 1.1 - t * 0.04 + fi * 3.0));
    h += 0.14 * (wn - 0.5);
    h += rippleH * 0.10 * (1.0 - depth * 0.4);

    // Contour lines of the height field: fine, luminous, anti-aliased
    float density = 13.0 + 3.0 * fi;
    float s = h * density;
    float f = fract(s);
    float dist = min(f, 1.0 - f);
    float aa = fwidth(s);
    float lw = 0.045 + 0.01 * depth;
    float line = 1.0 - smoothstep(lw, lw + aa * 1.6, dist);
    float a = uLineAlpha * (0.35 + 0.65 * depth);
    col = mix(col, uLineCol, line * a);

    // Silver crests catch the light sparingly
    float crest = smoothstep(0.86, 1.0, 0.5 + 0.5 * sin(h * 9.0 + t * 0.4));
    col += uHi * crest * line * 0.10 * (0.3 + depth);
  }

  // Restrained cyan glow around the cursor and a faint silver lift from ripples
  col += uAccent * uMouseInfl * exp(-r2m * 3.5) * 0.06;
  col += uHi * clamp(abs(rippleH) * 0.03, 0.0, 0.10);

  // Soft vignette for depth
  col *= 1.0 - 0.18 * dot(uv - 0.5, uv - 0.5);

  // Dither to prevent banding in the gradients
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;

  fragColor = vec4(col, 1.0);
}
`);if(!t||!n)return null;let r=e.createProgram();return r?(e.attachShader(r,t),e.attachShader(r,n),e.linkProgram(r),e.deleteShader(t),e.deleteShader(n),e.getProgramParameter(r,e.LINK_STATUS)?r:(console.warn(`[waves] program link failed:`,e.getProgramInfoLog(r)),e.deleteProgram(r),null)):null}function o(){let i=()=>{},o=document.getElementById(`wave-canvas`),s=document.getElementById(`wave-fallback`);if(!o)return i;let c=()=>{o.hidden=!0,s&&(s.hidden=!1)},l=o.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,powerPreference:`low-power`});if(!l)return c(),i;let u=a(l);if(!u)return c(),i;let d=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,f=window.matchMedia(`(pointer: coarse)`).matches,p=navigator.deviceMemory??8,m=navigator.hardwareConcurrency??8,h=f||m<=4||p<=4,g=h?3:5,_=h?1:1.5,v=h?.6:1,y=l.createBuffer();l.bindBuffer(l.ARRAY_BUFFER,y),l.bufferData(l.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),l.STATIC_DRAW),l.useProgram(u);let b=l.getAttribLocation(u,`aPos`);l.enableVertexAttribArray(b),l.vertexAttribPointer(b,2,l.FLOAT,!1,0,0);let x={uRes:l.getUniformLocation(u,`uRes`),uTime:l.getUniformLocation(u,`uTime`),uScroll:l.getUniformLocation(u,`uScroll`),uMouse:l.getUniformLocation(u,`uMouse`),uMouseInfl:l.getUniformLocation(u,`uMouseInfl`),uRipples:l.getUniformLocation(u,`uRipples`),uLayers:l.getUniformLocation(u,`uLayers`),uBaseA:l.getUniformLocation(u,`uBaseA`),uBaseB:l.getUniformLocation(u,`uBaseB`),uLineCol:l.getUniformLocation(u,`uLineCol`),uHi:l.getUniformLocation(u,`uHi`),uAccent:l.getUniformLocation(u,`uAccent`),uLineAlpha:l.getUniformLocation(u,`uLineAlpha`)},S=e[r()],C=new Float32Array(32),w=0,T={inside:!1,tx:0,ty:0,x:0,y:0,hasPosition:!1,speed:0,influence:0},E=0,D=0,O=performance.now(),k=()=>(performance.now()-O)/1e3,A=(e,t)=>{let n=window.innerWidth||1,r=window.innerHeight||1,i=n/r;return[(e/n*2-1)*i,(1-t/r)*2-1]},j=(e,n,r)=>{let i=w*4;C[i]=e,C[i+1]=n,C[i+2]=k(),C[i+3]=r,w=(w+1)%t},M=()=>{let e=Math.min(window.devicePixelRatio||1,_),t=Math.max(1,Math.round(window.innerWidth*e*v)),n=Math.max(1,Math.round(window.innerHeight*e*v));(o.width!==t||o.height!==n)&&(o.width=t,o.height=n),l.viewport(0,0,t,n)},N=e=>{l.useProgram(u),l.uniform2f(x.uRes,o.width,o.height),l.uniform1f(x.uTime,e),l.uniform1f(x.uScroll,E),l.uniform2f(x.uMouse,T.x,T.y),l.uniform1f(x.uMouseInfl,T.influence),l.uniform4fv(x.uRipples,C),l.uniform1i(x.uLayers,g),l.uniform3fv(x.uBaseA,S.baseA),l.uniform3fv(x.uBaseB,S.baseB),l.uniform3fv(x.uLineCol,S.lineCol),l.uniform3fv(x.uHi,S.hi),l.uniform3fv(x.uAccent,S.accent),l.uniform1f(x.uLineAlpha,S.lineAlpha),l.drawArrays(l.TRIANGLES,0,3)},P=0,F=performance.now(),I=!1,L=0,R=0,z=e=>{let t=1-Math.exp(-e*9),n=1-Math.exp(-e*2.2),r=Math.exp(-e*6);T.x+=(T.tx-T.x)*t,T.y+=(T.ty-T.y)*t,T.speed*=r;let i=Math.min(T.speed/22,1),a=T.inside?.45+.55*i:0;T.influence+=(a-T.influence)*n},B=e=>{if(P=0,I)return;let t=Math.min((e-F)/1e3,.1);F=e,L+=t,R++,R>=90&&(L/R>.024&&v>.5&&(v=Math.max(.5,v*.85),M()),L=0,R=0),z(t),N(k()),P=requestAnimationFrame(B)},V=()=>{P||I||document.hidden||(F=performance.now(),P=requestAnimationFrame(B))},H=()=>{P&&cancelAnimationFrame(P),P=0},U=e=>{let[t,r]=A(e.clientX,e.clientY);if(e.pointerType===`touch`){let e=performance.now();e-D>n&&(j(t,r,.3),D=e)}else T.inside=!0,T.tx=t,T.ty=r,T.hasPosition||=(T.x=t,T.y=r,!0),T.speed=T.speed*.8+Math.hypot(e.movementX,e.movementY)*.2,V()},W=e=>{let[t,n]=A(e.clientX,e.clientY);j(t,n,e.pointerType===`touch`?.55:1),e.pointerType===`touch`&&(T.tx=t,T.ty=n),V()},G=()=>{T.inside=!1},K=()=>{let e=window.innerHeight||1;E=window.scrollY/e},q=()=>{M(),d&&N(k())},J=()=>{document.hidden?H():V()},Y=new MutationObserver(()=>{S=e[r()],d&&N(k())});if(Y.observe(document.documentElement,{attributes:!0,attributeFilter:[`data-theme`]}),M(),d)return N(0),window.addEventListener(`resize`,q,{passive:!0}),()=>{I=!0,window.removeEventListener(`resize`,q),Y.disconnect(),X()};window.addEventListener(`pointermove`,U,{passive:!0}),window.addEventListener(`pointerdown`,W,{passive:!0}),document.documentElement.addEventListener(`mouseleave`,G),window.addEventListener(`scroll`,K,{passive:!0}),window.addEventListener(`resize`,q,{passive:!0}),document.addEventListener(`visibilitychange`,J),K(),V();function X(){l.deleteBuffer(y),l.deleteProgram(u),l.getExtension(`WEBGL_lose_context`)?.loseContext()}return()=>{I=!0,H(),window.removeEventListener(`pointermove`,U),window.removeEventListener(`pointerdown`,W),document.documentElement.removeEventListener(`mouseleave`,G),window.removeEventListener(`scroll`,K),window.removeEventListener(`resize`,q),document.removeEventListener(`visibilitychange`,J),Y.disconnect(),X()}}o();