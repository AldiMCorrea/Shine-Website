// Aromagicare
const TELEFONO = '5493517892061';
const INSTAGRAM = 'https://ig.me/m/aromagicare.cba';
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// Menú
const nav = $('#nav'), menu = $('.menu');
const cerrarMenu = v => { nav.classList.toggle('abierto', v); menu.setAttribute('aria-expanded', v); };
menu.onclick = () => cerrarMenu(!nav.classList.contains('abierto'));
nav.onclick = e => { if (e.target.closest('a,button')) cerrarMenu(false); };

// Boxes de fiestas: se ven del 15/11 al 1/1
(() => {
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
  if (md > 101 && md < 1115) { $$('[data-fiestas]').forEach(e => e.hidden = true); $('#velas').style.paddingTop = ''; }
})();

// Pedido
const dlg = $('#pedido'), msj = $('#msj'), aviso = $('#copiado');
function pedir(que) {
  msj.value = que ? `¡Hola Aromagicare! Quiero consultar por ${que}. ${que.includes('retiro') ? '¿Qué día y horario puedo pasar?' : que.includes('$') ? '¿Tienen disponible?' : '¿Me pasan precio y disponibilidad?'}` : '¡Hola Aromagicare! Quiero hacer un pedido. ¿Me pasan precios y disponibilidad?';
  aviso.textContent = ''; dlg.showModal();
}
$$('[data-pedido]').forEach(b => b.onclick = () => pedir(b.dataset.pedido));
function enviar(e) {
  if (e.currentTarget.id === 'wsp') { e.currentTarget.href = `https://wa.me/${TELEFONO}?text=${encodeURIComponent(msj.value)}`; return; }
  const ok = () => aviso.textContent = 'Mensaje copiado. Pegalo en el chat.';
  const no = () => { msj.select(); aviso.textContent = 'No pudimos copiarlo. Copialo a mano desde el recuadro.'; };
  navigator.clipboard ? navigator.clipboard.writeText(msj.value).then(ok, no) : no();
}
$('#wsp').href = `https://wa.me/${TELEFONO}`; $('#ig').href = INSTAGRAM;
$('#wsp').onclick = $('#ig').onclick = enviar;

// Armá tu box: de 2 a 12 velas, acomodadas en filas
const MINBOX = 2, MAXBOX = 12, velas = $('#micaja .velas'), estado = $('#estado'); let elegidas = [];
$('#micaja').classList.add('abierta');
function acomodar() {
  const n = elegidas.length, filas = n <= 4 ? 1 : n <= 8 ? 2 : 3, porFila = Math.ceil(n / filas);
  // las más bajas adelante, las altas atrás
  [...elegidas].sort((a, b) => a.h / a.w - b.h / b.w).forEach((v, i) => {
    const f = Math.floor(i / porFila), enFila = Math.min(porFila, n - f * porFila), paso = 62 / Math.max(3, enFila), topeAncho = Math.min(20.5, paso * 1.12);
    const alto = Math.min(filas === 1 ? 43 : 34, topeAncho * v.h / v.w / .98), ancho = alto * .98 * v.w / v.h, x = 50 + (i % porFila - (enFila - 1) / 2) * paso + (f % 2 && enFila === porFila ? paso * .16 : 0);
    v.el.style.cssText = `height:${alto}%;left:${x - ancho / 2}%;bottom:${(filas > 1 ? 38 : 34) + f * 12}%;z-index:${3 - f}`;
  });
  const p = datosDe('mio:' + elegidas.map(v => v.n).join('+')), nombres = lista(elegidas.map(v => v.nombre));
  estado.textContent = !n ? 'Todavía no elegiste ninguna vela.' : n < MINBOX ? `Elegiste ${nombres}. Sumá al menos una más.` : `Elegiste ${n} velas: ${nombres}.`;
  $('#totbox').textContent = p ? `Tu box: ${plata(p.precio)}` : ''; $('#vaciarbox').hidden = !n;
}
function quitarVela(b, v) { v.el.remove(); elegidas = elegidas.filter(x => x !== v); b.setAttribute('aria-pressed', false); }
$$('.opcion').forEach(b => b.onclick = () => {
  const n = b.dataset.vela, ya = elegidas.find(v => v.n === n);
  if (ya) quitarVela(b, ya);
  else if (elegidas.length >= MAXBOX) { estado.textContent = `Entran hasta ${MAXBOX} velas por box. Agregá este al carrito y armá otro.`; return; }
  else { const el = new Image(); el.src = $('img', b).getAttribute('src'); el.alt = ''; el.className = 'cae'; velas.append(el); elegidas.push({ n, nombre: b.dataset.nombre, w: +b.dataset.w, h: +b.dataset.h, el }); b.setAttribute('aria-pressed', true); }
  acomodar();
});
const vaciarBox = () => { [...elegidas].forEach(v => quitarVela($(`.opcion[data-vela="${v.n}"]`), v)); acomodar(); };
$('#vaciarbox').onclick = vaciarBox;
$('#pedirbox').onclick = () => {
  if (elegidas.length < MINBOX) { estado.textContent = `Elegí al menos ${MINBOX} velas para armar el box.`; return; }
  agregar('mio:' + elegidas.map(v => v.n).sort().join('+'));
};

// Video de portada
(() => {
  const v = $('#video'), pausa = $('#pausa'), son = $('#sonido'); let porUsuario = false;
  const pinta = () => { pausa.setAttribute('aria-label', v.paused ? 'Reproducir video' : 'Pausar video'); son.setAttribute('aria-label', v.muted ? 'Activar sonido' : 'Silenciar'); pausa.classList.toggle('alt', v.paused); son.classList.toggle('alt', !v.muted); };
  ['play', 'pause', 'volumechange'].forEach(e => v.addEventListener(e, pinta));
  const seguir = () => v.play().catch(pinta);
  pausa.onclick = () => { porUsuario = !v.paused; v.paused ? seguir() : v.pause(); };
  son.onclick = () => { v.muted = !v.muted; if (!v.muted) { v.currentTime = 0; porUsuario = false; seguir(); } };
  if (quieto.matches) porUsuario = true;
  new IntersectionObserver(e => { if (!e[0].isIntersecting) v.pause(); else if (!porUsuario) seguir(); }, { threshold: .15 }).observe(v);
  pinta();
})();

// Vidrio líquido: refracción en los bordes. Solo Chromium admite filtros SVG en backdrop-filter; el resto usa el desenfoque del CSS.
(() => {
  if (!navigator.userAgentData) return;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; svg.setAttribute('aria-hidden', true); document.body.append(svg);
  const mapa = (w, h, r, borde) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      const mx = Math.max(qx, 0), my = Math.max(qy, 0), l = Math.hypot(mx, my), dentro = -(l + Math.min(Math.max(qx, qy), 0) - r);
      let nx = 0, ny = 0; if (l > 0) { nx = mx / l * Math.sign(px); ny = my / l * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
      const f = Math.max(0, 1 - dentro / borde), k = f * f * 127;
      d.data[i] = 128 - nx * k; d.data[i + 1] = 128 - ny * k; d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0); return c.toDataURL();
  };
  let n = 0;
  const lente = el => {
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el._t === w + 'x' + h) return; el._t = w + 'x' + h;
    const id = el._id ||= 'lente' + n++, r = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, h / 2, w / 2), borde = Math.min(34, h / 2);
    $('#' + id)?.remove();
    const f = document.createElementNS(NS, 'filter'); f.id = id;
    for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
    f.innerHTML = `<feImage href="${mapa(w, h, r, borde)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="${h > 120 ? 5 : 3}" result="b"/><feDisplacementMap in="b" in2="m" scale="${Math.min(90, h * .9)}" xChannelSelector="R" yChannelSelector="G"/>`;
    svg.append(f); el.style.backdropFilter = `url(#${id}) saturate(1.6)`;
  };
  const ro = new ResizeObserver(es => es.forEach(e => lente(e.target)));
  $$('.cab, .panel, .dock, .retiro .dato').forEach(e => ro.observe(e));
})();
// Botón ES | EN: pide siempre la versión publicada (no la copia guardada) y vuelve a la misma sección
(() => {
  const a = document.querySelector('.idioma a'), secs = [...document.querySelectorAll('main > section[id]')]; if (!a) return;
  const base = a.getAttribute('href');
  a.addEventListener('click', () => {
    const s = secs.filter(x => x.getBoundingClientRect().top <= 140).pop();
    try { sessionStorage.setItem('idioma-sec', s && scrollY > 200 ? s.id : ''); } catch {}
    a.href = base + '?v=' + Date.now().toString(36);
  });
  if (!/[?&]v=/.test(location.search)) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let id = ''; try { id = sessionStorage.getItem('idioma-sec') || ''; sessionStorage.removeItem('idioma-sec'); } catch {}
  const ir = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  if (id) { ir(); addEventListener('load', ir, { once: true }); }
})();
