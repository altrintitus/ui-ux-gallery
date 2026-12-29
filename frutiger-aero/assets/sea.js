/* The water and sky are one tall picture painted live by a small shader. height 0 is the reef, 3.2 the surface, 5+ the open sky. */
const Sea = (() => {
  const cv = document.querySelector('#sea'), gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  const FS = `precision highp float;uniform vec2 r;uniform float t,cam,murk,glow;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float caus(vec2 p){float a=n(p+vec2(t*.35,t*.2)),b=n(p*1.31-vec2(t*.3,-t*.22)+5.);return pow(1.-abs(a-b),14.);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){vec2 u=gl_FragCoord.xy/r;float asp=r.x/r.y;float x=(u.x-.5)*asp,y=cam+u.y;
float wave=sin(x*5.+t*1.1)*.012+sin(x*11.-t*1.7)*.006;float surf=3.2+wave;vec3 c;
if(y<surf){float d=clamp(y/3.2,0.,1.);c=mix(vec3(.02,.24,.56),vec3(.03,.44,.84),smoothstep(0.,.45,d));c=mix(c,vec3(.10,.74,.95),smoothstep(.4,1.,d));
 float a=x-(3.6-y)*.22;float ray=n(vec2(a*7./(1.4+(3.2-y)*.25)+t*.12,t*.08))*n(vec2(a*15./(1.4+(3.2-y)*.25)-t*.16,2.));c+=vec3(.55,.95,1.)*ray*ray*(1.5+d*.9)*(1.-murk*.6);
 vec2 cp=vec2(x*9.,(y-cam*.6)*9.);c+=vec3(.5,.95,1.)*caus(cp)*(.2+.4*d*d+.35*smoothstep(.42,.0,y))*(1.-murk*.7);
 c+=vec3(.3,.9,1.)*exp(-(surf-y)*7.)*.55;c=mix(c,vec3(1.),smoothstep(.022,.0,surf-y)*.85);
 vec3 mk=mix(vec3(.17,.30,.27),vec3(.44,.52,.38),d);c=mix(c,mk*(.75+.5*fb(vec2(x*3.+t*.05,y*3.))),murk*.66);
}else{float s=y-3.2;c=mix(vec3(.80,.96,1.),vec3(.26,.72,.98),smoothstep(0.,.75,s));c=mix(c,vec3(.05,.44,.88),smoothstep(.6,1.5,s));float hi=smoothstep(1.35,2.35,s);c=mix(c,vec3(.05,.07,.36),hi);vec2 sg=floor(vec2(x,s)*90.);float sr=h(sg);c+=vec3(1.)*step(.988,sr)*hi*(.35+.45*sin(t*2.+sr*900.))*smoothstep(.5,.1,length(fract(vec2(x,s)*90.)-.5));
 vec2 sp=vec2(x-.17*asp,s-(cam-3.2)*.55-1.02);float l=length(sp);c+=vec3(1.,.97,.8)*(.034/(l*l*9.+.045))*smoothstep(2.1,1.,cam-3.2+.55);c+=vec3(1.)*pow(max(0.,1.-abs(sp.x*sp.y)*160.),3.)*.18*smoothstep(.5,0.,l);
 float cl=fb(vec2(x*2.1+t*.02,s*3.4+3.))*1.1+fb(vec2(x*5.-t*.03,s*7.))*.35;float band=smoothstep(.0,.3,s)*(1.-smoothstep(1.3,2.,s)*.85);c=mix(c,vec3(1.),smoothstep(.72,1.05,cl)*band*.85);c=mix(c,vec3(.72,.86,.98),smoothstep(.86,1.2,cl)*band*.35);
 for(int i=0;i<3;i++){float f=float(i);float yy=1.62+f*.23+sin(x*(2.2+f*.5)+t*.25+f*1.7)*.2+x*.25;float dd=s-yy;float g=exp(-abs(dd)*(dd>0.?5.:22.))*(.55+.45*n(vec2(x*16.+f*9.+t*.4,t*.3)));vec3 col=i==0?vec3(.65,1.,.35):i==1?vec3(.35,1.,.92):vec3(1.,.95,.6);c+=col*g*.8*smoothstep(1.35,1.8,s);}
 vec3 mk=vec3(.55,.58,.52);c=mix(c,mk*(.85+.35*cl),murk*.6*(1.-hi*.65));}
c+=vec3(1.,.8,.35)*glow*(.12+.2*u.y);float v=length(vec2((u.x-.5)*.9,u.y-.5));c*=1.-v*v*.35;gl_FragColor=vec4(c,1.);}`;
  let U = null, ok = false;
  if (gl) {
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = Object.fromEntries(['r', 't', 'cam', 'murk', 'glow'].map(k => [k, gl.getUniformLocation(p, k)])); ok = true; }
  }
  if (!ok) cv.style.display = 'none'; // the page's own gradient shows instead
  let q = .8, slow = 0; // resolution eases down by itself on phones that struggle
  const size = () => { const k = Math.min(1, 620 / Math.max(innerWidth, innerHeight)) * q; cv.width = Math.max(2, innerWidth * k); cv.height = Math.max(2, innerHeight * k); if (ok) gl.viewport(0, 0, cv.width, cv.height); };
  size();
  return { size, draw(t, cam, murk, glow, dt) { if (!ok) return; if (dt > .026) { if (++slow > 40 && q > .35) { q *= .75; slow = 0; size(); } } else slow = Math.max(0, slow - 1); gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t); gl.uniform1f(U.cam, cam); gl.uniform1f(U.murk, murk); gl.uniform1f(U.glow, glow); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
})();
