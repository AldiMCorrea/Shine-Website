// Tienda: catálogo, filtros, fichas, buscador, carrito y test de aroma. Los productos salen de armar_html.py
const PRODUCTOS = JSON.parse($('#datos').textContent), porId = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]));
const MOD = JSON.parse($('#datosmod').textContent);
const AROMAS = { ...Object.fromEntries(Object.entries(MOD.aromas).map(([k, a]) => [k, a.n])), verbena: 'Verbena', cereza: 'Cereza', sandia: 'Sandía y frutilla', maderas: 'Maderas', orquideas: 'Orquídeas' };
const plata = n => '$ ' + n.toLocaleString('es-AR');
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0] || '';
// Lo de temporada se esconde fuera de fecha
const disponible = (() => {
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), fiestas = md <= 101 || md >= 1115;
  return p => !p.temp || (fiestas && (p.temp !== 'navidad' || (md >= 1115 && md <= 1225)));
})();
const foto = p => `<img src="${p.img}" width="${p.w}" height="${p.h}" alt="">`;
const fila = p => `<button type="button" class="fila" data-ver="${p.id}">${foto(p)}<span><strong>${p.n}</strong><small>${p.precio ? plata(p.precio) : 'Precio a consultar'}</small></span></button>`;
$$('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('.cerrar')) d.close(); }); });
const abrirDlg = d => { $$('dialog[open]').forEach(x => x !== d && x.close()); if (!d.open) d.showModal(); };

// Barra de avisos
(() => {
  const a = $$('.aviso').filter(x => !x.hidden), caja = $('.avisos'); let i = 0, quietoAca = false;
  const ir = n => { i = (n + a.length) % a.length; a.forEach((x, k) => x.classList.toggle('on', k === i)); };
  $('.avisos .ant').onclick = () => ir(i - 1); $('.avisos .sig').onclick = () => ir(i + 1);
  ['pointerenter', 'focusin'].forEach(e => caja.addEventListener(e, () => quietoAca = true));
  ['pointerleave', 'focusout'].forEach(e => caja.addEventListener(e, () => quietoAca = false));
  ir(0); if (!quieto.matches) setInterval(() => { if (!quietoAca && !document.hidden) ir(i + 1); }, 5000);
})();

// Menús desplegables
const desp = $$('.desp');
desp.forEach(d => d.addEventListener('toggle', () => { if (d.open) desp.forEach(x => x !== d && (x.open = false)); }));
document.addEventListener('click', e => { desp.forEach(d => { if (!d.contains(e.target) || e.target.closest('.desp a')) d.open = false; }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') desp.forEach(d => { if (d.open) { d.open = false; $('summary', d).focus(); } }); });

// Catálogo
const grilla = $('#catalogo'), tarjetas = $$('.pieza', grilla), sel = { aroma: $('#f-aroma'), precio: $('#f-precio'), orden: $('#f-orden') };
let tipo = 'velas';
function filtrar() {
  const [min, max] = (sel.precio.value || '0-').split('-').map(Number), hayPrecio = !!sel.precio.value;
  let l = PRODUCTOS.filter(p => disponible(p) && $(`[data-id="${p.id}"]`, grilla)
    && (tipo === 'todo' || (tipo === 'velas' ? /escultural|frasco/.test(p.tipo) : p.tipo === tipo))
    && (!sel.aroma.value || p.aromas.includes(sel.aroma.value))
    && (!hayPrecio || (p.precio && p.precio >= min && (!max || p.precio <= max))));
  const o = sel.orden.value, sin = o === 'mayor' ? -1 : Infinity;
  if (o === 'nombre') l.sort((a, b) => a.n.localeCompare(b.n, 'es'));
  else if (o) l.sort((a, b) => (o === 'mayor' ? -1 : 1) * ((a.precio ?? sin) - (b.precio ?? sin)));
  tarjetas.forEach(t => t.hidden = true);
  l.forEach(p => { const t = $(`[data-id="${p.id}"]`, grilla); t.hidden = false; grilla.append(t); });
  grilla.classList.toggle('pareja', !!o || tipo !== 'velas' || !!sel.aroma.value);
  $$('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.tipo === tipo));
  $('#cuantos').textContent = l.length === 1 ? '1 producto' : `${l.length} productos`;
  $('#nada').hidden = l.length > 0; $('#limpiar').hidden = !(sel.aroma.value || sel.precio.value || sel.orden.value);
}
function aplicar(f) { const q = new URLSearchParams(f); tipo = q.get('tipo') || 'todo'; sel.aroma.value = q.get('aroma') || ''; sel.precio.value = q.get('precio') || ''; sel.orden.value = q.get('orden') || ''; filtrar(); }
$$('.chip').forEach(c => c.onclick = () => { tipo = c.dataset.tipo; filtrar(); });
Object.values(sel).forEach(s => s.onchange = filtrar);
$('#limpiar').onclick = () => aplicar('tipo=' + tipo);
$('#nada button').onclick = () => aplicar('tipo=todo');
filtrar();

// Carrito: se guarda en este navegador
const CLAVE = 'aromagicare-carrito', dcar = $('#carrito');
const dibujo = (m, c) => 'data:image/svg+xml,' + encodeURIComponent(MOD.modelos[m].svg.replaceAll('#COLOR#', MOD.colores[c].h));
const tarjetaSvg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84"><rect x="4" y="18" width="76" height="48" rx="8" fill="#6b1226"/><path d="M58 18v48" stroke="#e2a46e" stroke-width="5"/><path d="M58 40c-14-14-22 2 0 0 22 2 14-14 0 0" fill="none" stroke="#e2a46e" stroke-width="3"/></svg>');
const datosDe = id => {
  if (porId[id]) return porId[id];
  const [t, a, b, ar] = id.split(':');
  if (t === 'ped') return Object.hasOwn(MOD.modelos, a) && Object.hasOwn(MOD.colores, b) && (!ar || Object.hasOwn(AROMAS, ar)) ? { id, n: `Vela ${MOD.modelos[a].n}, a pedido`, detalle: 'Color ' + MOD.colores[b].n.toLowerCase() + (ar ? ', aroma ' + AROMAS[ar] : ''), precio: null, img: dibujo(a, b), w: 160, h: 240, tipo: 'otro' } : null;
  if (t === 'gift') return +a >= 5000 && +a <= 500000 && Number.isInteger(+a) ? { id, n: 'Tarjeta de regalo', precio: +a, img: tarjetaSvg, w: 84, h: 84, tipo: 'otro' } : null;
  if (t === 'sus') return a === 'sorpresa' || Object.hasOwn(AROMAS, a) ? { id, n: 'Suscripción mensual', detalle: a === 'sorpresa' ? 'Aroma sorpresa' : 'Aroma ' + AROMAS[a], precio: null, img: 'img/cereza.webp', w: 710, h: 847, tipo: 'otro' } : null;
  if (!id.startsWith('mio:')) return null;
  const v = id.slice(4).split('+').map(x => porId[x]); if (v.length !== 3 || v.some(x => !x)) return null;
  return { id, n: 'Box a elección', detalle: lista(v.map(x => x.n)), precio: null, img: v[0].img, w: v[0].w, h: v[0].h, tipo: 'box' };
};
let carro = [];
try { carro = JSON.parse(localStorage.getItem(CLAVE) || '[]').filter(x => typeof x.id === 'string' && datosDe(x.id) && disponible(datosDe(x.id)) && x.c > 0).map(x => ({ id: x.id, c: Math.min(99, Math.floor(x.c)) })); } catch { carro = []; }
const nombre = p => (p.tipo === 'box' || p.tipo === 'otro' || /^(Frasco|Cuenco|Colección)/.test(p.n) ? '' : 'Vela ') + p.n + (p.detalle ? ` (${p.detalle})` : '');
function mensaje() {
  const sub = carro.reduce((s, x) => s + (datosDe(x.id).precio || 0) * x.c, 0), falta = carro.some(x => !datosDe(x.id).precio);
  const envio = $('[name=entrega]:checked').value === 'envio', loc = $('#localidad').value.trim(), nota = $('#nota').value.trim();
  return ['¡Hola Aromagicare! Quiero hacer este pedido:', '',
    ...carro.map(x => { const p = datosDe(x.id); return `• ${x.c} x ${nombre(p)}: ${p.precio ? plata(p.precio) + (x.c > 1 ? ' c/u' : '') : 'precio a consultar'}`; }), '',
    sub ? `Subtotal estimado: ${plata(sub)}${falta ? ' + lo que está a consultar' : ''}` : '',
    envio ? `Entrega: envío${loc ? ' a ' + loc : ''}` : 'Entrega: retiro en Duarte Quirós 609', $('#regalo').checked ? 'Es para regalo.' : '', $('#primera').checked ? 'Es mi primera compra: quiero el descuento de bienvenida.' : '', 'Pago: transferencia bancaria.', nota ? 'Nota: ' + nota : '', '',
    '¿Me confirman el total y me pasan los datos bancarios?'].filter((l, i, a) => l || a[i - 1]).join('\n');
}
function pintarCarro() {
  try { localStorage.setItem(CLAVE, JSON.stringify(carro)); } catch {}
  const n = carro.reduce((s, x) => s + x.c, 0); $('#cuenta').textContent = n; $('.abrecarro').setAttribute('aria-label', `Carrito, ${n} ${n === 1 ? 'producto' : 'productos'}`);
  $('#items').innerHTML = carro.map((x, i) => { const p = datosDe(x.id); return `<li>${foto(p)}<div><strong>${p.n}</strong>${p.detalle ? `<small>${p.detalle}</small>` : ''}<small>${p.precio ? plata(p.precio * x.c) : 'Precio a consultar'}</small><div class="cant"><button type="button" data-i="${i}" data-d="-1" aria-label="Quitar uno de ${p.n}">−</button><span>${x.c}</span><button type="button" data-i="${i}" data-d="1" aria-label="Sumar uno de ${p.n}">+</button><button type="button" class="quitar" data-i="${i}" data-d="0" aria-label="Eliminar ${p.n} del carrito">Eliminar</button></div></div></li>`; }).join('');
  const sub = carro.reduce((s, x) => s + (datosDe(x.id).precio || 0) * x.c, 0), falta = carro.some(x => !datosDe(x.id).precio);
  $('#subtotal').textContent = sub ? plata(sub) : 'A consultar'; $('#aclara').textContent = (sub && falta ? 'Falta sumar las piezas con precio a consultar. ' : '') + 'El precio final se confirma por WhatsApp. El envío se cobra aparte.';
  $('#lleno').hidden = !n; $('#vacio').hidden = !!n;
}
function agregar(id, c = 1) { const x = carro.find(y => y.id === id); x ? x.c = Math.min(99, x.c + c) : carro.push({ id, c }); pintarCarro(); abrirDlg(dcar); }
$('#items').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, d = +b.dataset.d;
  d ? carro[i].c = Math.min(99, carro[i].c + d) : carro[i].c = 0; if (carro[i].c < 1) carro.splice(i, 1); pintarCarro();
  ($(`#items [data-i="${i}"][data-d="${d}"]`) || $('.cerrar', dcar)).focus();
};
$('.abrecarro').onclick = () => { pintarCarro(); abrirDlg(dcar); };
$$('[name=entrega]').forEach(r => r.onchange = () => $('#donde').hidden = $('[name=entrega]:checked').value !== 'envio');
$('#finalizar').onclick = e => { e.currentTarget.href = `https://wa.me/${TELEFONO}?text=${encodeURIComponent(mensaje())}`; };
pintarCarro();

// Ficha de producto
const dficha = $('#ficha');
function ver(id) {
  const p = porId[id]; if (!p) return;
  const otros = PRODUCTOS.filter(q => q !== p && disponible(q) && q.tipo === p.tipo && $(`[data-id="${q.id}"]`, grilla)).sort((a, b) => b.aromas.filter(x => p.aromas.includes(x)).length - a.aromas.filter(x => p.aromas.includes(x)).length).slice(0, 3);
  $('#fcont').innerHTML = `<figure class="${p.foto ? 'llena' : ''}" style="background:var(--${p.f || 'crema'})"><img src="${p.img}" width="${p.w}" height="${p.h}" alt="${p.alt}"></figure><div class="fdat"><h2 id="tf">${p.n}</h2><p class="fprecio">${p.precio ? plata(p.precio) : 'Precio a consultar'}</p><p>${p.d}</p>${p.aromas.length ? `<p><strong>Aroma:</strong> ${lista(p.aromas.map(a => AROMAS[a]))}</p>` : ''}
  <div class="comprar"><div class="cant"><button type="button" data-q="-1" aria-label="Quitar uno">−</button><span id="fq" aria-live="polite">1</span><button type="button" data-q="1" aria-label="Sumar uno">+</button></div><button type="button" class="boton" id="fadd">Agregar al carrito</button></div>
  ${p.inc.length ? `<details open><summary>${p.tipo === 'coleccion' ? 'Qué se ve en la imagen' : 'Qué incluye'}</summary><ul>${p.inc.map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}<details><summary>Cómo cuidar la vela</summary><p>Cortá el pabilo a unos 5 mm antes de cada encendido. La primera vez, esperá a que se derrita toda la superficie antes de apagarla.</p></details><details><summary>Entrega y pago</summary><p>Pagás por transferencia: te pasamos los datos bancarios por WhatsApp. Enviamos a todo el país, con el costo aparte. También podés retirar en Duarte Quirós 609, Córdoba, coordinando antes.</p></details>
  <h3>También te puede gustar</h3><div class="filas">${otros.map(fila).join('')}</div></div>`;
  let q = 1; $$('[data-q]', dficha).forEach(b => b.onclick = () => { q = Math.max(1, Math.min(99, q + +b.dataset.q)); $('#fq').textContent = q; });
  $('#fadd').onclick = () => agregar(id, q); abrirDlg(dficha); dficha.scrollTop = 0; $('#fcont').scrollTop = 0;
}

// Buscador
const dbus = $('#buscador'), qb = $('#q'), AYUDA = [['Retiro en Duarte Quirós 609', '#retiro', 'retiro direccion mapa local donde envio entrega'], ['Cómo cuidar tu vela', '#cuidado', 'cuidado pabilo durar limpiar frasco'], ['Armá tu box', '#armar', 'armar box eleccion regalo personalizado'], ['Velas a pedido', '#apedido', 'pedido personalizada color columna ondas espiral trenzada corazones esfera arbol nube candelabro'], ['Tarjeta de regalo', '#tarjeta', 'gift card regalo monto'], ['Suscripción mensual', '#suscripcion', 'suscripcion mes club'], ['Dejar una reseña', '#resenas', 'opinion resena comentario'], ['Guía de aromas', '#guia', 'aroma perfume ' + Object.values(MOD.aromas).map(a => a.n + ' ' + a.s).join(' ')], ['Aromas en catálogo', '#aromas', 'aroma perfume verbena cereza sandia maderas orquideas']];
const indice = PRODUCTOS.map(p => [p, llano([p.n, p.tipo === 'coleccion' ? 'coleccion conjunto vela a pedido' : p.tipo === 'box' ? 'box regalo caja' : 'vela ' + (p.tipo === 'frasco' ? 'frasco vaso vidrio' : 'escultural'), p.d, ...p.inc, ...p.aromas.map(a => AROMAS[a])].join(' '))]);
function buscar() {
  const t = llano(qb.value).trim().split(/\s+/).filter(Boolean).map(x => x.length > 4 ? x.replace(/s$/, '') : x);
  if (!t.length) { $('#res').innerHTML = '<p>Probá con «verbena», «box» o «pino».</p>'; return; }
  const peso = p => t.every(x => llano(p.n).includes(x)) ? 0 : 1;
  const r = indice.filter(([p, s]) => disponible(p) && t.every(x => s.includes(x))).map(x => x[0]).sort((a, b) => peso(a) - peso(b)), h = AYUDA.filter(a => t.every(x => llano(a[0] + ' ' + a[2]).includes(x)));
  $('#res').innerHTML = (r.length || h.length ? `<p role="status">${r.length + h.length === 1 ? '1 resultado' : r.length + h.length + ' resultados'}</p>` : '<p role="status">No encontramos nada con esas palabras. Probá con otra o escribinos.</p>') + h.map(a => `<a class="fila" href="${a[1]}"><span><strong>${a[0]}</strong></span></a>`).join('') + r.map(fila).join('');
}
qb.oninput = buscar; $('#fbus').onsubmit = e => e.preventDefault();
$('#res').addEventListener('click', e => { if (e.target.closest('a')) dbus.close(); });

// Test de aroma
const PREG = [
  ['¿Qué estás buscando?', [['Una vela para mí', 'vela'], ['Un regalo', 'regalo'], ['Un box completo', 'box']]],
  ['¿Cómo querés sentirte?', [['En calma', 'lavanda+orquideas+te'], ['Con abrigo de hogar', 'vainilla+canela+ambar'], ['Con energía', 'bergamota+verbena+higo'], ['En foco', 'sandalo+eucalipto+cedro'], ['En clima romántico', 'rosa+azahar+ambar']]],
  ['¿Dónde la vas a encender?', [['Dormitorio', 'lavanda+orquideas+rosa'], ['Living', 'higo+maderas+cedro+vainilla'], ['Baño', 'eucalipto+te+azahar'], ['Escritorio', 'verbena+sandalo+bergamota'], ['Mesa con amigos', 'sandia+canela+ambar+cereza']]],
  ['¿Qué olor te atrae más?', [['Hojas y cítricos', 'verbena+bergamota+eucalipto'], ['Frutas', 'cereza+sandia+higo'], ['Flores', 'orquideas+rosa+azahar+lavanda'], ['Maderas', 'maderas+cedro+sandalo'], ['Dulce y especias', 'vainilla+canela+ambar'], ['Limpio y suave', 'te+lavanda']]]];
const POR = { ...Object.fromEntries(Object.entries(MOD.aromas).map(([k, a]) => [k, a.s + '. ' + a.d])), verbena: 'Cítrico y herbal, con un fondo de hojas frescas.', cereza: 'Frutal y dulce, para ambientes cálidos.', sandia: 'Fresco y dulce, a fruta de verano.', maderas: 'Cálido y seco, para bajar el ritmo.', orquideas: 'Floral, para el dormitorio o para regalar.' };
const ganador = r => { const p = {}; r.slice(1).forEach((l, k) => l.split('+').forEach((a, n) => p[a] = (p[a] || 0) + (k === 2 ? 2.5 : 1) - n * .01)); return Object.keys(p).sort((x, y) => p[y] - p[x])[0]; }; // el olor preferido pesa más
const dtest = $('#test'); let resp = [];
function paso() {
  const i = resp.length, c = $('#tcont');
  if (i < PREG.length) {
    c.innerHTML = `<p class="avance">Pregunta ${i + 1} de ${PREG.length}</p><progress max="${PREG.length}" value="${i}" aria-hidden="true"></progress><h2 id="tt" tabindex="-1">${PREG[i][0]}</h2><div class="resp">${PREG[i][1].map(o => `<button type="button" data-r="${o[1]}">${o[0]}</button>`).join('')}</div>${i ? '<button type="button" class="volver" data-volver>Volver</button>' : ''}`;
  } else {
    const a = ganador(resp), quiere = resp[0];
    let l = PRODUCTOS.filter(x => disponible(x) && x.aromas.includes(a) && $(`[data-id="${x.id}"]`, grilla)); const directo = l.length > 0;
    if (!directo) l = PRODUCTOS.filter(x => disponible(x) && x.tipo === (quiere === 'vela' ? 'escultural' : 'box'));
    l.sort((x, y) => (quiere === 'vela' ? 1 : -1) * ((x.tipo === 'box') - (y.tipo === 'box')));
    c.innerHTML = `<p class="avance">Tu aroma es</p><h2 id="tt" tabindex="-1">${AROMAS[a]}</h2><p>${POR[a]}</p><p>${directo ? 'Lo encontrás en:' : MOD.aromas[a] ? 'Lo hacemos a pedido, en la vela que elijas. También te pueden gustar:' : 'Consultanos en qué velas lo tenemos hoy. También te pueden gustar:'}</p><div class="filas">${l.slice(0, 3).map(fila).join('')}</div><div class="acciones">${MOD.aromas[a] ? `<button type="button" class="boton" data-pedaroma="${a}">Elegir una vela con este aroma</button>` : `<button type="button" class="boton" data-consulta="el aroma ${AROMAS[a]}">Consultar por este aroma</button>`}<button type="button" class="boton linea" data-otra>Empezar de nuevo</button></div>`;
  }
  $('#tt').focus({ preventScroll: true });
}
$('#tcont').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { resp.push(b.dataset.r); paso(); } else if ('volver' in b.dataset) { resp.pop(); paso(); } else if ('otra' in b.dataset) { resp = []; paso(); }
  else if (b.dataset.pedaroma) conAroma(b.dataset.pedaroma);
  else if (b.dataset.consulta) { dtest.close(); pedir(b.dataset.consulta); }
};

// Aromas: lo que hay de cada uno
const accion = $('#verAroma');
function pintarAroma() {
  const a = $('.tira[aria-expanded=true]').dataset.aroma, n = PRODUCTOS.filter(p => disponible(p) && p.aromas.includes(a) && $(`[data-id="${p.id}"]`, grilla)).length;
  accion.textContent = n ? `Ver ${n === 1 ? 'el producto' : `los ${n} productos`} con ${AROMAS[a]}` : `Consultar por ${AROMAS[a]}`;
  accion.onclick = () => { if (!n) return pedir('el aroma ' + AROMAS[a]); aplicar('tipo=todo&aroma=' + a); $('#velas').scrollIntoView(); };
}
new MutationObserver(pintarAroma).observe($('.tiras'), { subtree: true, attributeFilter: ['aria-expanded'] }); pintarAroma();

// Botones de toda la página
document.addEventListener('click', e => {
  const b = e.target.closest('[data-agregar],[data-ver],[data-filtro],[data-aroma-ir],[data-abre]'); if (!b) return; const d = b.dataset;
  if (d.agregar) agregar(d.agregar);
  else if (d.ver) ver(d.ver);
  else if (d.filtro) { aplicar(d.filtro); $$('dialog[open]').forEach(x => x.close()); }
  else if (d.aromaIr) elegir($(`.tira[data-aroma=${d.aromaIr}]`));
  else if (d.abre === 'test') { resp = []; abrirDlg(dtest); paso(); }
  else if (d.abre === 'buscador') { qb.value = ''; buscar(); abrirDlg(dbus); qb.focus(); }
});

// Guía de aromas: el elegido pasa a las velas a pedido
const conAroma = a => { $('#parom').value = a; $$('dialog[open]').forEach(d => d.close()); $('#apedido').scrollIntoView(); };
function guiar(k) {
  const a = MOD.aromas[k]; $$('[data-guia]').forEach(b => b.setAttribute('aria-pressed', b.dataset.guia === k));
  $('#guia').style.setProperty('--k', a.k); const f = $('#gf'); f.hidden = k === 'canela' || k === 'te'; if (!f.hidden) f.src = `img/aromas/${k}.webp`; $('#gs').textContent = a.s; $('#gn').textContent = a.n; $('#gd').textContent = a.d; $('#gi').textContent = 'Ideal para: ' + a.i[0].toLowerCase() + a.i.slice(1); $('#gb').onclick = () => conAroma(k);
}
$$('[data-guia]').forEach(b => b.onclick = () => guiar(b.dataset.guia)); guiar('lavanda');
$('#verlam').onclick = () => abrirDlg($('#lamina'));

// Velas a pedido
const color = () => $('[name=color]:checked').value;
const pintarMod = () => $$('[data-mod]').forEach(i => i.src = dibujo(i.dataset.mod, color()));
$$('[name=color]').forEach(r => r.onchange = pintarMod); pintarMod();
$$('[data-pedir]').forEach(b => b.onclick = () => agregar(`ped:${b.dataset.pedir}:${color()}${$('#parom').value ? ':' + $('#parom').value : ''}`));

// Tarjeta de regalo y suscripción
const monto = () => { const v = $('[name=monto]:checked').value; return v === 'otro' ? +$('#montoo').value : +v; };
const pintarMonto = () => { $('#otrom').hidden = $('[name=monto]:checked').value !== 'otro'; $('#montov').textContent = monto() ? plata(monto()) : '$ …'; $('#errm').textContent = ''; };
$$('[name=monto]').forEach(r => r.onchange = pintarMonto); $('#montoo').oninput = pintarMonto; pintarMonto();
$('#addgift').onclick = () => { const id = 'gift:' + monto(); if (datosDe(id)) agregar(id); else { $('#errm').textContent = 'Poné un monto entero entre $ 5.000 y $ 500.000.'; $('#montoo').focus(); } };
$('#addsus').onclick = () => agregar('sus:' + $('#sarom').value);

// Reseñas: llegan por WhatsApp y se publican a mano en resenas.json
$('#fres').onsubmit = e => {
  e.preventDefault(); const n = $('#rnom').value.trim();
  open(`https://wa.me/${TELEFONO}?text=${encodeURIComponent(`¡Hola Aromagicare! Les dejo mi opinión: ${$('[name=est]:checked').value} de 5 estrellas.\n\n${$('#rtexto').value.trim()}${n ? '\n\n' + n : ''}\n\nPueden publicarla en la web.`)}`, '_blank', 'noopener');
};

// Portada: qué se ve en cada escena del video
(() => {
  const v = $('#video'), tr = $$('.tramos button'), FIN = 17.4;
  const E = [[0, 'sandia-frutilla'], [3.5, 'pino'], [8.5, 'concha'], [11.1, 'fiestas-claro'], [13.8, null]]; let hoy = -1;
  const pinta = () => {
    const t = v.currentTime, k = E.findLastIndex(e => t >= e[0]), fin = E[k + 1]?.[0] ?? FIN;
    tr.forEach((b, i) => b.firstChild.style.transform = `scaleX(${i < k ? 1 : i > k ? 0 : Math.min(1, (t - E[k][0]) / (fin - E[k][0]))})`);
    if (k === hoy) return; hoy = k; tr.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const p = porId[E[k][1]], hay = p && disponible(p);
    $('#escn').textContent = hay ? p.n : 'Toda la colección'; $('#escp').textContent = hay ? (p.precio ? plata(p.precio) : 'A consultar') : `${PRODUCTOS.filter(disponible).length} productos`;
    $('#escb').textContent = hay ? 'Agregar' : 'Ver todo'; $('#escb').setAttribute('aria-label', hay ? `Agregar ${p.n} al carrito` : 'Ver todos los productos');
    $('#escb').onclick = () => { if (hay) return agregar(p.id); aplicar('tipo=todo'); $('#velas').scrollIntoView(); };
  };
  tr.forEach((b, i) => b.onclick = () => { v.currentTime = E[i][0] + .7; });
  ['timeupdate', 'seeked'].forEach(e => v.addEventListener(e, pinta)); pinta();
})();

$('#arrep').onclick = () => { pedir(''); msj.value = '¡Hola Aromagicare! Quiero arrepentirme de una compra.\n\nNombre:\nFecha de la compra:\nProducto:'; };

// Volver arriba
const arriba = $('#arriba'); arriba.onclick = () => { scrollTo({ top: 0 }); $('.cab .logo').focus({ preventScroll: true }); };
addEventListener('scroll', () => arriba.classList.toggle('on', scrollY > innerHeight * 1.2), { passive: true });
