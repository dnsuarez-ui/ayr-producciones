/* Hero: la foto crece y toma color. Los focos de la foto se encienden de a uno
   con el scroll y el mouse mueve un seguidor sobre el baúl.
   ?efecto=si fuerza WebGL, ?efecto=no fuerza la versión liviana. */
(() => {
  const raiz = document.documentElement;
  const hero = document.querySelector('.hero'), escena = hero.querySelector('.escena');
  const lienzo = hero.querySelector('.lienzo'), marco = hero.querySelector('.marco');
  if (!raiz.classList.contains('mov') || !window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  const IW = 1344, IH = 756;                       // coordenadas de la foto
  const e = { crece: 0, color: 0, avance: 0, show: 0, brillo: 1 };     // lo mueve el scroll
  // Focos de la foto: x, y, color y cuándo se encienden
  const FOCOS = [
    [597, 118, 1, .72, .5, .02], [883, 174, .3, .68, 1, .11], [466, 180, 1, .4, .85, .2],
    [771, 152, 1, .42, .8, .3], [435, 88, .3, .68, 1, .38], [1072, 337, 1, .74, .46, .46],
    [554, 195, .3, .7, 1, .53], [686, 215, 1, .45, .85, .6], [989, 53, 1, .78, .5, .66],
  ];
  const mezcla = (a, b, k) => a + (b - a) * k;
  const entre = (v, a, b) => Math.min(b, Math.max(a, v));
  let W, H, SH, movil, util, visible = true, dibujar = () => {};

  const medir = () => { W = escena.clientWidth; H = escena.clientHeight; SH = hero.querySelector('.hero-texto').clientHeight; movil = W < 768; util = W - 2 * hero.querySelector('.hero-bajada').offsetLeft; };
  medir();

  // Marco y escala de la foto para cada punto del recorrido. Lo usan las dos versiones.
  function encuadre() {
    const g = e.crece;
    const h0 = SH * (movil ? .56 : .61), w0 = movil ? util : h0;
    const w = mezcla(w0, W, g), h = mezcla(h0, H, g), cy = mezcla(SH * (movil ? .56 : .5), H / 2, g);
    const lleno = Math.max(W / IW, H / IH);
    // En vertical no se recorta el logo: la foto entra a lo ancho y se funde a negro arriba y abajo
    const s = mezcla(Math.max(w0 / IW, h0 / IH), Math.min(lleno, W / 520), g);
    const mx = w / 2 / s, my = h / 2 / s;
    const fx = entre(movil ? 705 : 652, mx, IW - mx);
    const fy = my * 2 >= IH ? IH / 2 : entre(430, my, IH - my);
    return { w, h, x: (W - w) / 2, y: cy - h / 2, s, fx, fy, cx: W / 2, cy, funde: W / 520 < lleno ? entre((h - IH * s) / (h * .08), 0, 1) : 0 };
  }

  // Tiempos en altos de pantalla. 0 a 1,3: la foto crece. 1,3 a 2,3: Nosotros sube por encima con el show andando.
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .5 }, onUpdate: () => dibujar() })
    .to(e, { avance: 1, duration: 2.3 }, 0)
    .to(e, { crece: 1, duration: .95, ease: 'power2.inOut' }, .02)
    .to(e, { color: 1, duration: 1 }, .15)
    .to(e, { show: 1, duration: 1.7 }, .6)
    .to(e, { brillo: .3, duration: .9 }, 1.4)
    // El título ya no está cuando la foto llega al 80% de la pantalla
    .to('.hero h1', { autoAlpha: 0, duration: .26, ease: 'sine.inOut' }, .27)
    .to('.hero-bajada', { autoAlpha: 0, duration: .14 }, .1);

  new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) dibujar(); }).observe(escena);

  /* ---------- Versión liviana: solo transform, opacity y recorte ---------- */
  function liviana() {
    raiz.classList.add('liviana');
    raiz.dataset.hero = 'liviana';
    lienzo.remove();
    const gris = marco.querySelector('img'), foto = hero.querySelector('.foto-color');
    const color = foto.querySelector('img');
    color.loading = 'eager';
    foto.style.display = 'contents'; marco.after(foto); 
    const caja = document.createElement('div'); caja.className = 'marco';
    marco.replaceWith(caja); caja.append(marco, foto);
    marco.style.display = 'contents';
    color.style.opacity = 0;
    // Haces livianos: degradés que giran, en las coordenadas de la foto
    const luces = document.createElement('div'); luces.className = 'luces'; caja.append(luces);
    dibujar = () => {
      const m = encuadre();
      caja.style.clipPath = `inset(${m.y}px ${m.x}px ${H - m.y - m.h}px ${m.x}px)`;
      const t = `translate(${m.cx - m.fx * m.s}px, ${m.cy - m.fy * m.s}px) scale(${m.s})`;
      gris.style.transform = color.style.transform = luces.style.transform = t;
      caja.style.opacity = e.brillo;
      const f = m.funde ? 'linear-gradient(transparent, #000 14%, #000 86%, transparent)' : 'none';
      if (gris.dataset.f !== f) { gris.dataset.f = f; [gris, color].forEach((i) => { i.style.webkitMaskImage = i.style.maskImage = f; }); }
      color.style.opacity = e.color;
    };
    const haces = FOCOS.map((f, i) => {
      const h = document.createElement('i'); h.style.cssText = `left:${f[0]}px;top:${f[1]}px;--c:${f.slice(2, 5).map((v) => Math.round(v * 255)).join(' ')}`; luces.append(h);
      gsap.fromTo(h, { rotation: -13 }, { rotation: 13, duration: 2.6 + (i % 4) * .7, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: -i });
      return h;
    });
    const encender = () => { if (!visible) return; const t = performance.now() / 1000;
      haces.forEach((h, i) => { const f = FOCOS[i], on = entre((e.color - f[5]) * 9, 0, 1), ola = Math.pow(.5 + .5 * Math.cos(6.283 * (f[0] / IW * 1.1 - t * .2 - e.show * 1.8)), 5); h.style.opacity = on * (.3 + .7 * ola * Math.min(1, e.show * 4)); }); };
    gsap.ticker.add(encender);
    for (let i = 0; i < 14; i++) {
      const d = document.createElement('i'); d.className = 'mota'; caja.append(d);
      gsap.set(d, { left: `${20 + Math.random() * 60}%`, top: `${25 + Math.random() * 55}%`, scale: .4 + Math.random(), opacity: 0 });
      gsap.to(d, { x: 60 - Math.random() * 120, y: -40 - Math.random() * 80, duration: 7 + Math.random() * 6, repeat: -1, ease: 'none', delay: -Math.random() * 10 });
      gsap.to(d, { opacity: .5, duration: 3 + Math.random() * 2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }
    dibujar();
  }

  /* ---------- WebGL ---------- */
  const N = FOCOS.length;
  const COMUN = `precision highp float;
uniform vec2 uR; uniform vec4 uM; uniform vec4 uF; uniform float uS, uT, uC, uA, uW; uniform vec3 uP;
uniform vec4 uL[${N}]; uniform vec3 uK[${N}];
vec2 aFoto(vec2 p){ return uF.xy + (p - uF.zw) / uS; }
float giro(vec4 l){ // vaivén propio de cada foco, más el barrido del scroll
  return (640. - l.x) * .00042 + sin(uT * (.4 + fract(l.x * .013) * .45) + l.x) * (.1 + .17 * uW) + sin(uA * 7. + l.x * .9) * (.08 + .3 * uW);
}
float haz(vec4 l, vec2 q, out float cerca){
  vec2 v = q - l.xy; float d = length(v);
  float a = giro(l);
  vec2 dir = vec2(sin(a), cos(a)); float lo = dot(v, dir), pe = dot(v, vec2(dir.y, -dir.x));
  float an = 9. + max(lo, 0.) * .19;
  cerca = exp(-d * d / 1100.);
  return exp(-pe * pe / (an * an)) * smoothstep(0., 40., lo) * exp(-max(lo, 0.) / 300.);
}`;
  const VS = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
  const FS = `${COMUN}
uniform sampler2D uBg, uBa; uniform float uD, uFu, uN; uniform vec2 uX;
float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(azar(i), azar(i+vec2(1,0)), f.x), mix(azar(i+vec2(0,1)), azar(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uR.y * uD - gl_FragCoord.y) / uD;
  if (p.x < uM.x || p.y < uM.y || p.x > uM.x + uM.z || p.y > uM.y + uM.w) { gl_FragColor = vec4(0,0,0,1); return; }
  vec2 q = aFoto(p), tam = vec2(${IW}., ${IH}.);
  // Profundidad solo lateral. El piso acompaña al baúl: las ruedas no se despegan.
  float piso = smoothstep(585., 675., q.y);
  vec2 ub = (q + uX * mix(-3., 3., piso)) / tam, uc = (q + uX * 3.) / tam;
  vec3 fondo = texture2D(uBg, clamp(ub, .002, .998)).rgb;
  vec4 baul = texture2D(uBa, clamp(uc, .002, .998));
  float humo = ruido(q * .008 + vec2(uT * .05, -uT * .03)) * .65 + ruido(q * .021 - vec2(uT * .07, 0.)) * .35;
  float tinte = smoothstep(.74, 1., uC); vec3 luz = vec3(0.), rebote = vec3(0.), suelo = vec3(0.);
  for (int i = 0; i < ${N}; i++) {
    float cerca, h = haz(uL[i], q, cerca), on = uL[i].z, golpe = uL[i].w;
    vec2 v = (q - uL[i].xy) / 230.;
    tinte += on * exp(-dot(v, v)) * 1.25;
    vec3 k = mix(vec3(.8), uK[i], on);
    luz += k * h * (.10 + (.3 + .3 * uW) * on + .5 * golpe) * (.3 + humo);
    vec2 f = q - uL[i].xy; float d = length(f);
    luz += k * cerca * (golpe * 1.5 + on * .2) + k * exp(-d / 46.) * (golpe * .55 + on * .1);
    luz += k * exp(-abs(f.y) / 1.8) * exp(-abs(f.x) / 70.) * golpe * .5; // destello
    // Mancha de luz en el piso, donde apunta el haz
    vec2 m = (q - vec2(uL[i].x + tan(giro(uL[i])) * (650. - uL[i].y), 650.)) / vec2(120., 30.);
    suelo += k * exp(-dot(m, m)) * (on * .5 * uW + golpe * .6);
    rebote += k * (on * (.05 + .2 * uW) + golpe * .35) * exp(-abs(q.x - uL[i].x - tan(giro(uL[i])) * 260.) / 120.);
  }
  tinte = clamp(tinte, 0., 1.);
  vec2 ds = q - uP.xy; float seg = exp(-dot(ds, ds) / 34000.) * uP.z;
  float lb = dot(fondo, vec3(.2126, .7152, .0722));
  fondo = mix(vec3(lb), fondo, tinte);
  fondo *= 1. - .28 * uW * smoothstep(560., 380., q.y); // baja la luz fija de la foto: mandan los haces que se mueven
  fondo += luz * smoothstep(640., 420., q.y);
  fondo += suelo * (.05 + lb * 1.6) * smoothstep(585., 625., q.y);
  fondo += fondo * seg * .7;
  float lc = dot(baul.rgb, vec3(.2126, .7152, .0722));
  vec3 caja = mix(vec3(lc), baul.rgb, tinte);
  float metal = smoothstep(.2, .75, lc);
  caja += luz * .1 * baul.a;
  caja += caja * seg * .75 + metal * baul.a * (seg * .07 + rebote * .5 * smoothstep(560., 200., q.y));
  vec3 c = fondo * (1. - baul.a) + caja;
  c = c / (1. + max(c - .7, 0.) * .7);
  c += (azar(p + fract(uT)) - .5) * .022;
  float borde = mix(1., smoothstep(0., .14, q.y / tam.y) * smoothstep(1., .86, q.y / tam.y), uFu);
  gl_FragColor = vec4(c * borde * uN, 1.);
}`;
  // Polvo: se ve donde hay luz
  const VP = `${COMUN}
attribute vec4 a; uniform float uD, uV; varying float vA; varying vec3 vC;
void main(){
  float z = a.z; 
  vec2 p = vec2(a.x + uT * (.0035 + .006 * z) + sin(uT * .3 + a.w * 40.) * .012, a.y - uT * (.002 + .005 * z) + cos(uT * .23 + a.w * 30.) * .012 - uV * (.12 + .5 * z));
  p = fract(p) * uR; vec2 q = aFoto(p);
  vec3 c = vec3(0.); float s = 0.;
  for (int i = 0; i < ${N}; i++) { float cerca, h = haz(uL[i], q, cerca); float f = h * (.25 + uL[i].z + uL[i].w); s += f; c += mix(vec3(.9), uK[i], uL[i].z) * f; }
  vec2 ds = q - uP.xy; float g = exp(-dot(ds, ds) / 42000.) * uP.z; s += g; c += vec3(1., .96, .9) * g;
  vC = c / max(s, .001);
  float titila = .55 + .45 * sin(uT * (1. + a.w * 2.) + a.w * 60.);
  float d = step(uM.x, p.x) * step(uM.y, p.y) * step(p.x, uM.x + uM.z) * step(p.y, uM.y + uM.w);
  vA = d * titila * (.12 + min(s, 1.2) * 1.1) * mix(1., .3, smoothstep(.75, 1., z));
  gl_Position = vec4(p.x / uR.x * 2. - 1., 1. - p.y / uR.y * 2., 0., 1.);
  gl_PointSize = uD * mix(1.6, 3.8, z) * (z > .9 ? 3.4 : 1.) * max(1., uR.y / 900.);
}`;
  const FP = `precision mediump float; varying float vA; varying vec3 vC;
void main(){ float r = length(gl_PointCoord - .5); float k = smoothstep(.5, .12, r) * vA; gl_FragColor = vec4(vC * k, k); }`;

  async function webgl(forzado) {
    const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    if (!forzado && /swiftshader|llvmpipe|softpipe|basic render|software/i.test(placa)) return false;
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p;
    };
    const listo = (p) => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    // La placa compila en paralelo y la página sigue respondiendo mientras tanto
    const armados = [prog(VS, FS), prog(VP, FP)], paralelo = gl.getExtension('KHR_parallel_shader_compile');
    if (paralelo) while (!armados.every((p) => gl.getProgramParameter(p, paralelo.COMPLETION_STATUS_KHR))) { if (gl.isContextLost()) return false; await new Promise((r) => setTimeout(r, 30)); }
    const [foto, polvo] = armados.map(listo);
    if (!foto || !polvo) return false;
    const motas = movil ? 160 : 460;
    const buf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
    const bCara = buf([-1, -1, 3, -1, -1, 3]), bPolvo = buf(Array.from({ length: motas * 4 }, Math.random));
    const textura = async (src, n) => {
      const im = new Image(); im.src = src; await im.decode();
      gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let f = im;
      if (im.naturalWidth > max) { f = document.createElement('canvas'); f.width = max; f.height = max * IH / IW; f.getContext('2d').drawImage(im, 0, 0, f.width, f.height); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    };

    let calidad = 1, D = 1, t0, previo = 0, suma = 0, cuadros = 0, vivo = true, y = { v: 0 };
    const raton = { x: 0, y: 0, hay: false }, seg = { x: 660, y: 400, f: 0 }, par = { x: 0 };
    const golpes = FOCOS.map(() => ({ on: 0, golpe: 0, ya: false }));
    const ajustar = () => {
      D = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3.2e6 / (W * H))) * calidad;
      lienzo.width = Math.round(W * D); lienzo.height = Math.round(H * D); gl.viewport(0, 0, lienzo.width, lienzo.height);
    };
    ajustar();
    addEventListener('resize', ajustar);
    escena.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch') return; const r = escena.getBoundingClientRect(); raton.x = ev.clientX - r.left; raton.y = ev.clientY - r.top; raton.hay = true; });
    escena.addEventListener('pointerleave', () => { raton.hay = false; });

    const caer = () => { if (!vivo) return; vivo = false; gsap.ticker.remove(cuadro); removeEventListener('resize', ajustar); liviana(); };
    lienzo.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); caer(); });

    const luces = new Float32Array(N * 4), tonos = new Float32Array(FOCOS.flatMap((f) => f.slice(2, 5)));
    function cuadro() {
      if (!vivo || !visible || document.hidden) { previo = 0; return; }
      const ya = performance.now(); if (!t0) t0 = ya;
      const dt = previo ? ya - previo : 16; previo = ya; const t = (ya - t0) / 1000;
      // Si el equipo no llega, primero baja la calidad y después pasa a la liviana
      if (!forzado && t > 1.5 && dt < 250) { suma += dt; if (++cuadros === 50) { const m = suma / 50; suma = cuadros = 0; if (m > 26) { if (calidad > .55) { calidad *= .72; ajustar(); } else return caer(); } } }
      const paso = 1 - Math.exp(-dt / 140), m = encuadre();
      const quieto = { x: 640 + Math.sin(t * .35) * 330, y: 400 + Math.sin(t * .52) * 110 };
      const destino = raton.hay ? { x: m.fx + (raton.x - m.cx) / m.s, y: m.fy + (raton.y - m.cy) / m.s } : quieto;
      seg.x += (destino.x - seg.x) * paso; seg.y += (destino.y - seg.y) * paso; seg.f += ((raton.hay ? 1 : .55) - seg.f) * paso;
      par.x += ((raton.hay ? raton.x / W * 2 - 1 : 0) - par.x) * paso * .6;
      FOCOS.forEach((f, i) => {
        const g = golpes[i], prende = e.color > f[5] + .02;
        if (prende && !g.ya) g.golpe = 1; g.ya = prende;
        g.on += ((prende ? 1 : 0) - g.on) * (1 - Math.exp(-dt / 160)); g.golpe *= Math.exp(-dt / 260);
        const pulso = .85 + .15 * Math.sin(t * (.9 + i * .11) + i * 2);
        // Durante el show una ola de brillo recorre los focos: sola, y más rápido con el scroll
        const ola = Math.pow(.5 + .5 * Math.cos(6.283 * (f[0] / IW * 1.1 - t * .2 - e.show * 1.8)), 7) * Math.min(1, e.show * 4);
        luces.set([f[0], f[1], g.on * pulso, Math.min(1.2, g.golpe + ola * .8 * g.on)], i * 4);
      });
      y.v += (e.avance - y.v) * paso;
      const comun = ({ p, u }) => {
        gl.useProgram(p);
        gl.uniform2f(u.uR, W, H); gl.uniform4f(u.uM, m.x, m.y, m.w, m.h); gl.uniform4f(u.uF, m.fx, m.fy, m.cx, m.cy);
        gl.uniform1f(u.uS, m.s); gl.uniform1f(u.uT, t); gl.uniform1f(u.uC, e.color); gl.uniform1f(u.uA, y.v); gl.uniform1f(u.uW, Math.min(1, e.show * 4)); gl.uniform1f(u.uD, lienzo.width / W);
        gl.uniform3f(u.uP, seg.x, seg.y, seg.f); gl.uniform4fv(u.uL, luces); gl.uniform3fv(u.uK, tonos);
      };
      gl.disable(gl.BLEND); comun(foto);
      gl.uniform1i(foto.u.uBg, 0); gl.uniform1i(foto.u.uBa, 1); gl.uniform2f(foto.u.uX, par.x, 0); gl.uniform1f(foto.u.uFu, m.funde); gl.uniform1f(foto.u.uN, e.brillo);
      gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, bCara); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); comun(polvo); gl.uniform1f(polvo.u.uV, y.v);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPolvo); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, motas);
    }
    Promise.all([textura('img/hero-fondo.webp', 0), textura('img/hero-baul.webp', 1)]).then(() => {
      if (!vivo) return;
      raiz.dataset.hero = 'webgl'; gsap.ticker.add(cuadro); cuadro(); lienzo.classList.add('listo');
      setTimeout(() => { if (vivo) marco.style.visibility = 'hidden'; }, 900);
    }).catch(caer);
    return true;
  }

  addEventListener('resize', () => { medir(); dibujar(); });
  const pedido = new URLSearchParams(location.search).get('efecto');
  const arrancar = async () => { if (pedido === 'no' || !(await webgl(pedido === 'si'))) liviana(); };
  const libre = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  if (document.readyState === 'complete') libre(arrancar); else addEventListener('load', () => libre(arrancar));
})();
