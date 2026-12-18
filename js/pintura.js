// Pintura metálica em WebGL: riscos em volta da luz, polimento que limpa e água que vira gota na vitrificação.
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 R,L;uniform float T,P,V;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h(p);return vec2(n,h(p+n+7.1));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// linhas douradas da parede do estúdio, que aparecem no reflexo
float linhas(vec2 p){float s=0.;for(int k=0;k<11;k++){float i=float(k),a=h(vec2(i,2.7))*3.14159;float d=abs(dot(p,vec2(cos(a),sin(a)))-(h(vec2(i,8.1))*2.6-1.1));s=max(s,1.-smoothstep(.002,.011,d));}return s;}
vec3 estudio(vec2 q){
  vec3 c=mix(vec3(.035,.04,.05),vec3(.16,.175,.2),smoothstep(-.7,.9,q.y));
  c+=vec3(.95,.72,.3)*linhas(q)*smoothstep(.0,.5,q.y)*.42;
  for(int i=0;i<3;i++){float x=-.75+float(i)*.8;vec2 d=abs(q-vec2(x+q.y*.18,.28))-vec2(.2,.028);c+=vec3(1.,.97,.9)*(1.-smoothstep(0.,.035,max(d.x,d.y)))*1.15;}
  return c;}
void main(){
  vec2 p=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);
  vec2 l=L;float d=length(p-l);
  // frente do polimento, inclinada, da esquerda para a direita
  float asp=R.x/min(R.x,R.y),frente=mix(-asp-.9,asp+.9,P),lado=p.x+p.y*.32-frente;
  float limpo=1.-smoothstep(-.05,.02,lado);
  vec2 q=vec2(p.x*.82+p.y*p.y*.12,p.y*.9-p.x*p.x*.1);
  // gotas
  float g=0.;vec2 gn=vec2(0.);
  if(V>.001){for(int k=0;k<3;k++){float s=3.2+float(k)*3.1;vec2 c=p*s+float(k)*13.7,i=floor(c),f=fract(c)-.5;vec2 o=(h2(i)-.5)*.5;float viva=step(h(i+3.3),.74),r=(.1+.26*h(i+9.1))*smoothstep(h(i+1.7)*.75,h(i+1.7)*.75+.25,V)*viva;vec2 e=f-o;e.y*=.94;float m=length(e);if(r>.01&&m<r&&g<.5){g=1.;gn=e/r;}}}
  q+=gn*g*.55;
  vec3 ref=estudio(q),base=vec3(.17,.19,.225);
  float curva=.55+.45*smoothstep(-1.2,1.1,p.y+p.x*.15);
  float floco=pow(h(floor(gl_FragCoord.xy*.6)),18.)*exp(-d*1.5)*.9;
  vec3 baca=base*curva*1.15+vec3(.05)*n(p*3.);              // pintura gasta: reflexo leitoso
  vec3 esp=base*curva*.42+ref*.95+floco;                     // pintura polida: espelho
  vec3 c=mix(baca,esp,limpo);
  // riscos finos: só aparecem em arco, ao redor da luz
  vec2 a=p-l;float an=atan(a.y,a.x),ri=0.;
  for(int k=0;k<3;k++){float s=70.+float(k)*55.;float v=n(vec2(d*s+n(vec2(an*2.+float(k)*9.,d*3.))*7.,an*(5.+float(k)*3.)+float(k)*31.));ri+=smoothstep(.72,.96,v)*(.75-float(k)*.16);}
  float halo=exp(-d*d*3.2);
  c+=vec3(1.,.97,.9)*ri*(1.-limpo)*(exp(-d*2.1)*1.5+.03);
  c+=vec3(1.,.96,.88)*mix(halo*.55,exp(-d*d*38.)*1.5+halo*.16,limpo);
  c+=vec3(1.,.87,.12)*exp(-abs(lado)*34.)*1.2*step(.002,P)*step(P,.998);
  if(g>.5){float b=length(gn);c=mix(c,c*.72,smoothstep(.55,1.,b));vec2 sp=normalize(l-p+1e-4)*.48;c+=vec3(1.)*(1.-smoothstep(.1,.26,length(gn-sp)))*.95;c+=vec3(.5,.55,.62)*smoothstep(.35,1.,dot(gn,-sp)*1.9)*.5;}
  c=c/(1.+c*.28);gl_FragColor=vec4(pow(c,vec3(.92)),1.);
}`;
export function criarPintura(tela, leve) {
  const gl = tela.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const monta = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  let u, escala = Math.min(devicePixelRatio || 1, leve ? 1 : 1.25), ok = false;
  function iniciar() {
    const p = gl.createProgram();
    gl.attachShader(p, monta(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, monta(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
    ok = gl.getProgramParameter(p, gl.LINK_STATUS);
    if (!ok) { console.warn('pintura', gl.getProgramInfoLog(p)); return; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(['R', 'L', 'T', 'P', 'V'].map(n => [n, gl.getUniformLocation(p, n)]));
  }
  iniciar();
  if (!ok) return null;
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
  tela.addEventListener('webglcontextrestored', iniciar);
  const medir = () => { const w = Math.round(tela.clientWidth * escala), h = Math.round(tela.clientHeight * escala); if (w && h && (tela.width !== w || tela.height !== h)) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); } };
  let lentos = 0, ultimo = 0;
  return function desenhar({ t, luz, polido, agua }) {
    if (!ok) return;
    // aparelho lento: baixa a resolução até voltar a ficar fluido
    const dt = t - ultimo; ultimo = t;
    if (dt > .045 && dt < .3) { if (++lentos > 24 && escala > .5) { escala *= .75; lentos = 0; } } else if (lentos) lentos--;
    medir();
    gl.uniform2f(u.R, tela.width, tela.height); gl.uniform2f(u.L, luz[0], luz[1]);
    gl.uniform1f(u.T, t); gl.uniform1f(u.P, polido); gl.uniform1f(u.V, agua);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
