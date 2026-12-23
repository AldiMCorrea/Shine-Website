// Aromagicare. Cuando haya número confirmado, ponerlo en TELEFONO (ej. '549351...') y el mensaje llega escrito.
const TELEFONO = '';
const QR_WHATSAPP = 'https://wa.me/qr/5TN6JVU4FYFTJ1';
const INSTAGRAM = 'https://ig.me/m/aromagicare.cba';
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// Menú
const nav = $('#nav'), menu = $('.menu');
const cerrarMenu = v => { nav.classList.toggle('abierto', v); menu.setAttribute('aria-expanded', v); };
menu.onclick = () => cerrarMenu(!nav.classList.contains('abierto'));
nav.onclick = () => cerrarMenu(false);

// Fiestas: Navidad hasta el 25/12, Año Nuevo hasta el 1/1, y vuelven el 15/11
(() => {
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
  if (md > 101 && md < 1115) { $$('[data-fiestas]').forEach(e => e.hidden = true); $('#velas').style.paddingTop = ''; }
  else if (md > 1225 || md === 101) { $('#navidad').hidden = true; $('.pares').classList.add('uno'); }
})();

// Pedido
const dlg = $('#pedido'), msj = $('#msj'), aviso = $('#copiado');
function pedir(que) {
  msj.value = que ? `¡Hola Aromagicare! Quiero consultar por ${que}. ${que.includes('$') ? '¿Tienen disponible?' : '¿Me pasan precio y disponibilidad?'}` : '¡Hola Aromagicare! Quiero hacer un pedido. ¿Me pasan precios y disponibilidad?';
  aviso.textContent = ''; dlg.showModal();
}
$$('[data-pedido]').forEach(b => b.onclick = () => pedir(b.dataset.pedido));
function enviar(e) {
  const a = e.currentTarget;
  if (a.id === 'wsp') a.href = TELEFONO ? `https://wa.me/${TELEFONO}?text=${encodeURIComponent(msj.value)}` : QR_WHATSAPP;
  const ok = () => aviso.textContent = 'Mensaje copiado. Pegalo en el chat.';
  const no = () => { msj.select(); aviso.textContent = 'No pudimos copiarlo. Copialo a mano desde el recuadro.'; };
  navigator.clipboard ? navigator.clipboard.writeText(msj.value).then(ok, no) : no();
}
$('#wsp').href = QR_WHATSAPP; $('#ig').href = INSTAGRAM;
$('#wsp').onclick = $('#ig').onclick = enviar;
$('.cerrar').onclick = () => dlg.close();
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };

// Aromas
const tiras = $$('.tira');
const elegir = t => tiras.forEach(x => x.setAttribute('aria-expanded', x === t));
tiras.forEach(t => { t.onclick = t.onfocus = () => elegir(t); t.onpointerenter = e => { if (e.pointerType === 'mouse') elegir(t); }; });

// Armá tu box
const lugares = [null, null, null], velas = $('#micaja .velas'), estado = $('#estado');
const X = [28.5, 50, 71.5];
$('#micaja').classList.add('abierta');
$$('.opcion').forEach(b => b.onclick = () => {
  const n = b.dataset.vela, i = lugares.findIndex(l => l && l.n === n);
  if (i >= 0) { lugares[i].el.remove(); lugares[i] = null; b.setAttribute('aria-pressed', false); }
  else {
    const libre = lugares.indexOf(null);
    if (libre < 0) { estado.textContent = 'El box ya tiene tres velas. Sacá una para cambiarla.'; return; }
    const w = +b.dataset.w, h = +b.dataset.h, alto = Math.min(43, 20.5 * h / w / .98), ancho = alto * .98 * w / h;
    const el = new Image(); el.src = `img/${n}.webp`; el.alt = ''; el.className = 'cae';
    el.style.cssText = `height:${alto}%;left:${X[libre] - ancho / 2}%`;
    velas.append(el); lugares[libre] = { n, nombre: b.dataset.nombre, el }; b.setAttribute('aria-pressed', true);
  }
  const l = lugares.filter(Boolean).map(v => v.nombre), f = 3 - l.length;
  estado.textContent = !l.length ? 'Todavía no elegiste ninguna vela.' : `Elegiste ${l.join(', ')}. ${f ? (f === 1 ? 'Falta una.' : `Faltan ${f}.`) : 'Tu box está completo.'}`;
});
$('.opcion[data-vela=concha]').click();
$('#pedirbox').onclick = () => {
  const l = lugares.filter(Boolean).map(v => v.nombre);
  if (l.length < 3) { estado.textContent = `Elegí ${3 - l.length === 1 ? 'una vela más' : `${3 - l.length} velas`} para completar el box.`; return; }
  pedir(`un box con ${l[0]}, ${l[1]} y ${l[2]}`);
};

// Las cajas se abren al llegar; tocándolas se vuelven a abrir
const chispas = (() => {
  const c = $('.chispas'), g = c.getContext('2d'); let ps = [], raf = 0, prev = 0, ver = false;
  const estallar = (x, y, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 190; ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: 1 + Math.random() * 1.1, r: .8 + Math.random() * 1.6 }); } };
  const cuadro = t => {
    const dt = Math.min(.04, (t - prev) / 1000 || .016); prev = t;
    const r = Math.min(2, devicePixelRatio), W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    ps = ps.filter(p => (p.t += dt) < p.d);
    for (const p of ps) { p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = (1 - p.t / p.d) ** 1.3; g.strokeStyle = p.r > 1.7 ? '#f3f0eb' : '#e2a46e'; g.lineWidth = p.r; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .06, p.y - p.vy * .06); g.stroke(); }
    raf = ps.length ? requestAnimationFrame(cuadro) : 0; if (!raf) g.clearRect(0, 0, W, H);
  };
  const lanzar = (fx, fy, n) => { if (quieto.matches || !c.clientWidth) return; estallar(c.clientWidth * fx, $('#anio .caja').clientHeight * fy, n); if (!raf) { prev = performance.now(); raf = requestAnimationFrame(cuadro); } };
  new IntersectionObserver(e => ver = e[0].isIntersecting).observe(c);
  setInterval(() => { if (ver && !document.hidden && $('#anio .caja').classList.contains('abierta')) lanzar(.15 + Math.random() * .7, .12 + Math.random() * .16, 26); }, 2600);
  return () => setTimeout(() => { lanzar(.5, .3, 70); setTimeout(() => lanzar(.24, .2, 40), 260); setTimeout(() => lanzar(.78, .18, 40), 480); }, 650);
})();
function abrir(c) { c.classList.add('abierta'); if (c.closest('#anio')) chispas(); }
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); setTimeout(() => abrir(e.target), 250); } }), { threshold: .55 });
$$('button.caja').forEach(c => { io.observe(c); c.onclick = () => { if (!c.classList.contains('abierta')) return abrir(c); c.classList.remove('abierta'); setTimeout(() => abrir(c), quieto.matches ? 0 : 1100); }; });

// La llama
(() => {
  const portada = $('.portada'), cv = $('.llama'), boton = $('#encender');
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  let enc = false, k = 0, viento = 0, raf = 0, prev = 0, ver = true, u = {};
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform float t,k,w;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 float y=(v.y-.12)/(.70*max(k,.02));
 float s=(n(vec2(t*1.3,v.y*1.6-t*1.1))-.5)*.16+w*.22;
 float x=(v.x-.5-s*max(y,0.)*max(y,0.))*1.;
 float yy=clamp(y,0.,1.);
 float an=.155*sqrt(yy*1.0+.03)*pow(1.-yy,.95)*2.35*(.55+.45*k);
 an+=(n(vec2(v.y*7.-t*2.6,t*.7))-.5)*.022*yy;
 float d=abs(x)/max(an,.0015);
 float cuerpo=(1.-smoothstep(.55,1.05,d))*step(0.,y)*step(y,1.);
 float nucleo=(1.-smoothstep(.0,.72,d))*smoothstep(.04,.3,yy)*(1.-smoothstep(.55,.98,yy));
 vec3 c=mix(vec3(1.,.47,.10),vec3(1.,.80,.36),nucleo);c=mix(c,vec3(1.,.97,.84),nucleo*nucleo);
 float azul=(1.-smoothstep(.0,.2,yy));c=mix(c,vec3(.28,.40,.95),azul*.6);
 float al=cuerpo*mix(.92,.4,azul)*smoothstep(0.,.12,k);
 vec2 g=vec2((v.x-.5)*1.05,(v.y-.42)*.95);float gl=exp(-dot(g,g)*16.)*.42*k;
 gl*=smoothstep(.0,.2,v.x)*smoothstep(1.,.8,v.x)*smoothstep(0.,.15,v.y)*smoothstep(1.,.85,v.y);
 vec3 o=c*al+vec3(1.,.55,.2)*gl*(1.-al);
 gl_FragColor=vec4(o,al+gl*.5*(1.-al));}`));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const q of 'tkw') u[q] = gl.getUniformLocation(p, q);
  }
  const cuadro = ms => {
    const dt = Math.min(.05, (ms - prev) / 1000 || .016); prev = ms;
    k += ((enc ? 1 : 0) - k) * (quieto.matches ? 1 : Math.min(1, dt * (enc ? 2.6 : 6)));
    if (!enc && k < .01) k = 0;
    viento *= Math.exp(-dt * 2.2);
    const t = quieto.matches ? 1 : ms / 1000, par = 1 + (Math.sin(t * 9) * .02 + Math.sin(t * 5.3) * .035 + Math.sin(t * 17) * .012);
    portada.style.setProperty('--luz', (k * par * .94).toFixed(3));
    if (gl) {
      const r = Math.min(2, devicePixelRatio), W = Math.round(cv.clientWidth * r), H = Math.round(cv.clientHeight * r);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      gl.uniform1f(u.t, t); gl.uniform1f(u.k, k); gl.uniform1f(u.w, Math.max(-1, Math.min(1, viento))); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (k > 0) gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    raf = ver && (enc || k > 0) && !quieto.matches ? requestAnimationFrame(cuadro) : 0;
  };
  const seguir = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(cuadro); } };
  const poner = v => { enc = v; portada.classList.toggle('noche', v); boton.textContent = v ? 'Apagar la vela' : 'Encender la vela'; seguir(); };
  let tocado = false;
  boton.onclick = () => { tocado = true; poner(!enc); };
  portada.addEventListener('pointermove', e => { viento += e.movementX * .006; });
  new IntersectionObserver(e => { ver = e[0].isIntersecting; if (ver && enc) seguir(); }).observe(portada);
  setTimeout(() => { if (!tocado) poner(true); }, quieto.matches ? 0 : 1700);
})();
