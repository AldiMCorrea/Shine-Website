// Tienda: catálogo, filtros, fichas, buscador, carrito y test de aroma. Los productos salen de armar_html.py
const PRODUCTOS = JSON.parse($('#datos').textContent), porId = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]));
const MOD = JSON.parse($('#datosmod').textContent);
MOD.adicionales.forEach(a => porId[a.id] = a); // se suman a un box: no tienen ficha ni aparecen en el catálogo
const AROMAS = Object.fromEntries(Object.entries(MOD.aromas).map(([k, a]) => [k, a.n]));
const plata = n => '$ ' + n.toLocaleString('es-AR');
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0] || '';
// Lo de temporada se esconde fuera de fecha
const disponible = (() => {
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), fiestas = md <= 101 || md >= 1115;
  return p => !p.oculto && (!p.temp || fiestas);
})();
const EXTRA = { suscripcion: 13500, caja: 8000 };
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
    && (tipo === 'todo' || (tipo === 'velas' ? /escultural|frasco|pedido/.test(p.tipo) : p.tipo === tipo || (tipo === 'escultural' && p.tipo === 'pedido')))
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
const tarjetaSvg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84"><rect x="4" y="18" width="76" height="48" rx="8" fill="#6b1226"/><path d="M58 18v48" stroke="#e2a46e" stroke-width="5"/><path d="M58 40c-14-14-22 2 0 0 22 2 14-14 0 0" fill="none" stroke="#e2a46e" stroke-width="3"/></svg>');
const limpio = s => s && s.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24); // nombre en la tarjeta de regalo
const datosDe = id => {
  if (porId[id]) return porId[id];
  const [t, a, b, ar] = id.split(':');
  if (t === 'ped') {
    const p = porId[a]; if (p?.tipo !== 'pedido' || (b !== 'foto' && !Object.hasOwn(MOD.colores, b)) || (ar && !Object.hasOwn(AROMAS, ar))) return null;
    return { ...p, id, detalle: [b === 'foto' ? '' : 'color ' + MOD.colores[b].n.toLowerCase(), ar ? 'aroma ' + AROMAS[ar] : ''].filter(Boolean).join(', ') };
  }
  if (t === 'gift') return +a >= 5000 && +a <= 500000 && Number.isInteger(+a) && b === limpio(b) ? { id, n: 'Tarjeta de regalo', detalle: b ? 'Para ' + b : '', precio: +a, img: tarjetaSvg, w: 84, h: 84, tipo: 'otro' } : null;
  if (t === 'sus') return a === 'sorpresa' || Object.hasOwn(AROMAS, a) ? { id, n: 'Suscripción mensual', detalle: a === 'sorpresa' ? 'Aroma sorpresa' : 'Aroma ' + AROMAS[a], precio: EXTRA.suscripcion, img: 'img/suscripcion.webp', w: 784, h: 630, tipo: 'otro' } : null;
  if (!id.startsWith('mio:')) return null;
  const v = id.slice(4).split('+').map(x => porId[x]); if (v.length < 2 || v.length > 12 || v.some(x => !x || !/escultural|frasco|pedido/.test(x.tipo))) return null;
  return { id, n: 'Box a elección', detalle: lista(v.map(x => x.n)), precio: Math.round((v.reduce((s, x) => s + x.precio, 0) + EXTRA.caja) * .9 / 500) * 500, img: v[0].img, w: v[0].w, h: v[0].h, tipo: 'box' };
};
let carro = [];
try { carro = JSON.parse(localStorage.getItem(CLAVE) || '[]').filter(x => typeof x.id === 'string' && datosDe(x.id) && disponible(datosDe(x.id)) && x.c > 0).map(x => ({ id: x.id, c: Math.min(99, Math.floor(x.c)) })); } catch { carro = []; }
const nombre = p => (p.tipo === 'box' || p.tipo === 'adicional' || p.tipo === 'otro' || /^(Frasco|Cuenco|Colección)/.test(p.n) ? '' : 'Vela ') + p.n + (p.detalle ? ` (${p.detalle})` : '');
// 15 % en la segunda compra; las tarjetas de regalo no tienen descuento
const descuento = () => $('#segunda').checked ? Math.round(carro.reduce((s, x) => s + (x.id.startsWith('gift:') ? 0 : (datosDe(x.id).precio || 0) * x.c), 0) * .15) : 0;
function mensaje() {
  const sub = carro.reduce((s, x) => s + (datosDe(x.id).precio || 0) * x.c, 0), falta = carro.some(x => !datosDe(x.id).precio);
  const entrega = $('[name=entrega]:checked').value, loc = $('#localidad').value.trim(), nota = $('#nota').value.trim();
  return ['¡Hola Aromagicare! Quiero hacer este pedido:', '',
    ...carro.map(x => { const p = datosDe(x.id); return `• ${x.c} x ${nombre(p)}: ${p.precio ? plata(p.precio) + (x.c > 1 ? ' c/u' : '') : 'precio a consultar'}`; }), '',
    sub ? `Subtotal estimado: ${plata(sub)}${falta ? ' + lo que está a consultar' : ''}` : '',
    $('#segunda').checked ? 'Es mi segunda compra.' : '', descuento() ? `Descuento 15 %: − ${plata(descuento())}\nTotal estimado: ${plata(sub - descuento())}` : '',
    entrega === 'uber' ? `Entrega: Uber Moto${loc ? ' a ' + loc : ''} (el viaje lo pago yo)` : entrega !== 'retiro' ? `Entrega: ${entrega === 'andreani' ? 'Andreani' : 'encomienda desde Alta Córdoba'}${loc ? ' a ' + loc : ''}` : 'Entrega: retiro en Duarte Quirós 609', $('#regalo').checked ? 'Es para regalo.' : '', carta() ? `\nCarta escrita a mano:\n«${carta()}»` : '', '', 'Pago: transferencia bancaria.', nota ? 'Nota: ' + nota : '', '',
    '¿Me confirman el total y me pasan los datos bancarios?'].filter((l, i, a) => l || a[i - 1]).join('\n');
}
const esBox = id => id.startsWith('mio:') || porId[id]?.tipo === 'box', enCarro = id => carro.some(x => x.id === id), hayAlcohol = () => enCarro('vino') || enCarro('champagne');
function pintarCarro() {
  const conBox = carro.some(x => esBox(x.id)); if (!conBox) carro = carro.filter(x => porId[x.id]?.tipo !== 'adicional');
  const libres = MOD.adicionales.filter(a => disponible(a) && !a.agotado && !enCarro(a.id));
  $('#extras').hidden = !conBox || !libres.length; $('#extras div').innerHTML = libres.map(a => `<button type="button" data-agregar="${a.id}">${foto(a)}<span>${a.n}<small>${plata(a.precio)}</small></span></button>`).join('');
  $('#mayor').hidden = !hayAlcohol();
  try { localStorage.setItem(CLAVE, JSON.stringify(carro)); } catch {}
  const n = carro.reduce((s, x) => s + x.c, 0); $('#cuenta').textContent = n; $('.abrecarro').setAttribute('aria-label', `Carrito, ${n} ${n === 1 ? 'producto' : 'productos'}`);
  $('#items').innerHTML = carro.map((x, i) => { const p = datosDe(x.id); return `<li>${foto(p)}<div><strong>${p.n}</strong>${p.detalle ? `<small>${p.detalle}</small>` : ''}<small>${p.precio ? plata(p.precio * x.c) : 'Precio a consultar'}</small><div class="cant"><button type="button" data-i="${i}" data-d="-1" aria-label="Quitar uno de ${p.n}">−</button><span>${x.c}</span><button type="button" data-i="${i}" data-d="1" aria-label="Sumar uno de ${p.n}">+</button><button type="button" class="quitar" data-i="${i}" data-d="0" aria-label="Eliminar ${p.n} del carrito">Eliminar</button></div></div></li>`; }).join('');
  const sub = carro.reduce((s, x) => s + (datosDe(x.id).precio || 0) * x.c, 0), falta = carro.some(x => !datosDe(x.id).precio);
  $('#subtotal').textContent = sub ? plata(sub - descuento()) : 'A consultar'; $('#aclara').textContent = (descuento() ? `Ya tiene restado el 15 % (${plata(descuento())}). ` : '') + (sub && falta ? 'Falta sumar las piezas con precio a consultar. ' : '') + 'El precio final se confirma por WhatsApp. El envío se cobra aparte.';
  $('#lleno').hidden = !n; $('#vacio').hidden = !!n; $('#listo').hidden = true;
}
$('#segunda').onchange = pintarCarro;
// Carta a mano: solo si el pedido es para regalo
const carta = () => $('#regalo').checked ? $('#carta').value.trim() : '';
const ejemplo = $('#nota').placeholder;
$('#regalo').onchange = () => { const r = $('#regalo').checked; $('#cartabox').hidden = !r; $('#nota').placeholder = r ? '' : ejemplo; }; // el ejemplo pasa a la carta
$('#carta').oninput = () => { const n = 400 - $('#carta').value.length; $('#cartan').textContent = n === 400 ? 'Hasta 400 letras.' : `Te quedan ${n}.`; };
const agotado = id => id.startsWith('mio:') ? id.slice(4).split('+').some(x => porId[x]?.agotado) : !!porId[id.startsWith('ped:') ? id.split(':')[1] : id]?.agotado;
function agregar(id, c = 1) { if (agotado(id)) return; const x = carro.find(y => y.id === id); x ? x.c = Math.min(99, x.c + c) : carro.push({ id, c }); pintarCarro(); abrirDlg(dcar); }
$('#items').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, d = +b.dataset.d;
  d ? carro[i].c = Math.min(99, carro[i].c + d) : carro[i].c = 0; if (carro[i].c < 1) carro.splice(i, 1); pintarCarro();
  ($(`#items [data-i="${i}"][data-d="${d}"]`) || $('.cerrar', dcar)).focus();
};
$('.abrecarro').onclick = () => { pintarCarro(); abrirDlg(dcar); };
$$('[name=entrega]').forEach(r => r.onchange = () => { const v = $('[name=entrega]:checked').value; $('#donde').hidden = v === 'retiro'; $('#donde span').textContent = v === 'uber' ? 'Dirección en Córdoba' : 'Localidad y provincia'; });
// Cada pedido lleva su número (AR-XXXXX). Con el panel conectado también se guarda ahí; si algo falla, igual sale por WhatsApp
const api = (ruta, op = {}) => fetch(`${SB}/rest/v1/${ruta}`, { ...op, headers: { apikey: SBKEY, 'Content-Type': 'application/json' } });
let ultimo = {};
$('#finalizar').onclick = e => {
  $('#cerror').textContent = '';
  const cliente = $('#cnombre').value.trim(), whatsapp = $('#cwsp').value.trim(), num = whatsapp.replace(/\D/g, '');
  const falta = cliente.length < 2 ? ['#cnombre', 'Escribí tu nombre.'] : num.length < 8 || num.length > 15 ? ['#cwsp', 'Escribí tu WhatsApp con código de área.'] : null;
  if (falta) { e.preventDefault(); $('#cerror').textContent = falta[1]; $(falta[0]).focus(); return; }
  const entrega = $('[name=entrega]:checked').value;
  const traba = hayAlcohol() && !$('#mayor18').checked ? ['#mayor18', 'El vino y el champagne son solo para mayores de 18 años. Marcá la casilla para seguir.'] : enCarro('flores') && !['retiro', 'uber'].includes(entrega) ? ['[name=entrega]:checked', 'Las flores naturales se entregan solo en Córdoba. Elegí retiro o Uber Moto, o quitá el ramo.'] : null;
  if (traba) { e.preventDefault(); $('#cerror').textContent = traba[1]; $(traba[0]).focus(); return; }
  const p = { cliente, whatsapp, entrega, localidad: entrega === 'retiro' ? '' : $('#localidad').value, regalo: $('#regalo').checked, segunda: $('#segunda').checked, nota: $('#nota').value, carta: carta(), items: carro.map(x => ({ id: x.id, cantidad: x.c, detalle: (datosDe(x.id).detalle || '').slice(0, 300) })) };
  const firma = JSON.stringify(p);
  if (ultimo.firma !== firma) { // el mismo pedido enviado dos veces conserva su número
    const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    ultimo = { firma, codigo: 'AR-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), n => AZ[n % 32]).join('') };
  }
  const este = ultimo;
  if (SB && !este.guardado) { este.guardado = true; api('rpc/crear_pedido', { method: 'POST', keepalive: true, body: JSON.stringify({ p: { ...p, codigo: este.codigo } }) }).then(r => { if (!r.ok) este.guardado = false; }).catch(() => { este.guardado = false; }); }
  const url = `https://wa.me/${TELEFONO}?text=${encodeURIComponent(`Pedido ${este.codigo}\nNombre: ${cliente}\nWhatsApp: ${whatsapp}\n\n${mensaje()}`)}`;
  e.currentTarget.href = $('#otravez').href = url; $('#nped').textContent = este.codigo; $('#copnum').textContent = 'Copiar';
  setTimeout(() => { $('#lleno').hidden = true; $('#listo').hidden = false; dcar.scrollTop = 0; $('#listo h3').focus(); });
};
$('#copnum').onclick = () => navigator.clipboard?.writeText($('#nped').textContent).then(() => $('#copnum').textContent = 'Copiado', () => {});
$('#otropedido').onclick = () => { carro = []; ultimo = {}; ['#regalo', '#segunda', '#mayor18'].forEach(x => $(x).checked = false); $('#nota').value = $('#carta').value = ''; $('#regalo').onchange(); pintarCarro(); dcar.close(); $('#velas').scrollIntoView(); };
// Precios y stock del panel: pisan los que vienen escritos en la página
if (SB) api('productos?select=id,precio,estado').then(r => r.ok ? r.json() : []).then(l => {
  l.forEach(({ id, precio, estado }) => {
    if (id in EXTRA) { EXTRA[id] = precio; return; }
    const p = porId[id]; if (!p) return;
    p.precio = precio; p.agotado = estado === 'agotado'; p.oculto = estado === 'oculto';
    $$(`[data-ad="${id}"]`).forEach(b => { b.hidden = p.agotado || p.oculto; $('.pad', b).textContent = plata(precio); });
    $$(`.pieza[data-id="${id}"] .ver`).forEach(b => { b.textContent = plata(precio); b.setAttribute('aria-label', `Ver ${p.n}, ${plata(precio)}`); });
    $$(`[data-agregar="${id}"]`).forEach(b => { const bx = b.closest('.bx'); if (bx) { $('.precio', bx).textContent = plata(precio); bx.hidden = p.oculto; } b.closest('.pieza')?.classList.toggle('sinstock', p.agotado); if (p.agotado) { b.disabled = true; b.textContent = 'Agotado'; } });
    $$(`.opcion[data-vela="${id}"]`).forEach(b => { b.disabled = p.agotado || p.oculto; $('small', b).textContent = plata(precio); });
  });
  $('.psus').textContent = plata(EXTRA.suscripcion) + ' por mes';
  carro = carro.filter(x => !agotado(x.id) && !porId[x.id]?.oculto); filtrar(); pintarCarro(); acomodar();
}).catch(() => {});
pintarCarro();

// Ficha de producto
const dficha = $('#ficha');
function ver(id) {
  const p = porId[id]; if (!p) return;
  const otros = PRODUCTOS.filter(q => q !== p && disponible(q) && q.tipo === p.tipo && $(`[data-id="${q.id}"]`, grilla)).sort((a, b) => b.aromas.filter(x => p.aromas.includes(x)).length - a.aromas.filter(x => p.aromas.includes(x)).length).slice(0, 3);
  $('#fcont').innerHTML = `<figure class="${p.foto ? 'llena' : ''}" style="background:var(--${p.f || 'crema'})"><img src="${p.img}" width="${p.w}" height="${p.h}" alt="${p.alt}"></figure><div class="fdat"><h2 id="tf">${p.n}</h2><p class="fprecio">${p.precio ? plata(p.precio) : 'Precio a consultar'}</p><p>${p.d}</p>${p.aromas.length ? `<p><strong>Aroma:</strong> ${lista(p.aromas.map(a => AROMAS[a]))}</p>` : ''}
  ${p.tipo === 'pedido' ? `<fieldset class="colores"><legend>Color</legend><label style="--k:conic-gradient(#f0e4cd,#cfa79b,#7d1a33,#9fae8c,#f0e4cd)"><input type="radio" name="fcolor" value="foto" checked><span></span>Como en la foto</label>${Object.entries(MOD.colores).map(([k, c]) => `<label style="--k:${c.h}"><input type="radio" name="fcolor" value="${k}"><span></span>${c.n}</label>`).join('')}</fieldset><label class="campo">Aroma<select id="farom"><option value="">Lo decido después</option>${Object.entries(AROMAS).map(([k, n]) => `<option value="${k}"${k === aromaPed ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
  ${p.tipo === 'box' && MOD.adicionales.some(a => disponible(a) && !a.agotado) ? `<fieldset class="fadic"><legend>Sumale algo al box</legend>${MOD.adicionales.filter(a => disponible(a) && !a.agotado).map(a => `<label><input type="checkbox" name="fadic" value="${a.id}"${enCarro(a.id) ? ' checked disabled' : ''}>${foto(a)}<span>${a.n}</span><strong>${plata(a.precio)}</strong></label>`).join('')}</fieldset>` : ''}
  <div class="comprar"><div class="cant"><button type="button" data-q="-1" aria-label="Quitar uno">−</button><span id="fq" aria-live="polite">1</span><button type="button" data-q="1" aria-label="Sumar uno">+</button></div><button type="button" class="boton" id="fadd"${p.agotado ? ' disabled' : ''}>${p.agotado ? 'Agotado' : 'Agregar al carrito'}</button></div>
  ${p.inc.length ? `<details open><summary>${p.tipo === 'coleccion' ? 'Qué se ve en la imagen' : 'Qué incluye'}</summary><ul>${p.inc.map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}<details><summary>Cómo cuidar la vela</summary><p>Cortá el pabilo a unos 5 mm antes de cada encendido. La primera vez, esperá a que se derrita toda la superficie antes de apagarla.</p></details><details><summary>Entrega y pago</summary><p>Pagás por transferencia: te pasamos los datos bancarios por WhatsApp. Enviamos a todo el país, con el costo aparte. También podés retirar en Duarte Quirós 609, Córdoba, coordinando antes.</p></details>
  <h3>También te puede gustar</h3><div class="filas">${otros.map(fila).join('')}</div></div>`;
  let q = 1; $$('[data-q]', dficha).forEach(b => b.onclick = () => { q = Math.max(1, Math.min(99, q + +b.dataset.q)); $('#fq').textContent = q; });
  $('#fadd').onclick = () => { const c = $('[name=fcolor]:checked')?.value, a = $('#farom')?.value, ad = $$('[name=fadic]:checked:not(:disabled)').map(x => x.value); agregar(p.tipo === 'pedido' && (c !== 'foto' || a) ? `ped:${id}:${c}${a ? ':' + a : ''}` : id, q); ad.forEach(x => agregar(x)); }; abrirDlg(dficha); dficha.scrollTop = 0; $('#fcont').scrollTop = 0;
}

// Buscador
const dbus = $('#buscador'), qb = $('#q'), AYUDA = [['Retiro en Duarte Quirós 609', '#retiro', 'retiro direccion mapa local donde envio entrega'], ['Envío por Uber Moto en Córdoba', '#envios', 'uber moto envio entrega cordoba domicilio delivery'], ['Envíos por Andreani y encomiendas', '#envios', 'andreani envio correo encomienda alta cordoba todo el pais interior'], ['Cómo cuidar tu vela', '#cuidado', 'cuidado pabilo durar limpiar frasco'], ['Armá tu box', '#armar', 'armar box eleccion regalo personalizado'], ['Tarjeta de regalo', '#tarjeta', 'gift card regalo monto'], ['Suscripción mensual', '#suscripcion', 'suscripcion mes club'], ['Dejar una reseña', '#resenas', 'opinion resena comentario'], ['Guía de aromas', '#aromas', 'aroma perfume ' + Object.values(MOD.aromas).map(a => a.n + ' ' + a.s).join(' ')]];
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
const POR = Object.fromEntries(Object.entries(MOD.aromas).map(([k, a]) => [k, a.s + '. ' + a.d]));
const ganador = r => { const p = {}; r.slice(1).forEach((l, k) => l.split('+').forEach((a, n) => p[a] = (p[a] || 0) + (k === 2 ? 2.5 : 1) - n * .01)); return Object.keys(p).sort((x, y) => p[y] - p[x])[0]; }; // el olor preferido pesa más
const dtest = $('#test'); let resp = [];
function paso() {
  const i = resp.length, c = $('#tcont');
  if (i < PREG.length) {
    c.innerHTML = `<p class="avance">Pregunta ${i + 1} de ${PREG.length}</p><progress max="${PREG.length}" value="${i}" aria-hidden="true"></progress><h2 id="tt" tabindex="-1">${PREG[i][0]}</h2><div class="resp">${PREG[i][1].map(o => `<button type="button" data-r="${o[1]}">${o[0]}</button>`).join('')}</div>${i ? '<button type="button" class="volver" data-volver>Volver</button>' : ''}`;
  } else {
    const a = ganador(resp), quiere = resp[0];
    let l = PRODUCTOS.filter(x => disponible(x) && x.aromas.includes(a) && $(`[data-id="${x.id}"]`, grilla)); const directo = l.length > 0;
    if (!directo) l = PRODUCTOS.filter(x => disponible(x) && x.tipo === (quiere === 'vela' ? 'pedido' : 'box'));
    l.sort((x, y) => (quiere === 'vela' ? 1 : -1) * ((x.tipo === 'box') - (y.tipo === 'box')));
    c.innerHTML = `<p class="avance">Tu aroma es</p><h2 id="tt" tabindex="-1">${AROMAS[a]}</h2><p>${POR[a]}</p><p>${directo ? 'Lo encontrás en:' : 'Lo hacemos a pedido, en la vela que elijas. También te pueden gustar:'}</p><div class="filas">${l.slice(0, 3).map(fila).join('')}</div><div class="acciones"><button type="button" class="boton" data-pedaroma="${a}">Elegir una vela con este aroma</button><button type="button" class="boton linea" data-otra>Empezar de nuevo</button></div>`;
  }
  $('#tt').focus({ preventScroll: true });
}
$('#tcont').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { resp.push(b.dataset.r); paso(); } else if ('volver' in b.dataset) { resp.pop(); paso(); } else if ('otra' in b.dataset) { resp = []; paso(); }
  else if (b.dataset.pedaroma) conAroma(b.dataset.pedaroma);
};

// Botones de toda la página
document.addEventListener('click', e => {
  const b = e.target.closest('[data-agregar],[data-ver],[data-filtro],[data-animo-ir],[data-usar],[data-abre]'); if (!b) return; const d = b.dataset;
  if (d.agregar) agregar(aromaPed && porId[d.agregar]?.tipo === 'pedido' ? `ped:${d.agregar}:foto:${aromaPed}` : d.agregar);
  else if (d.ver) ver(d.ver);
  else if (d.filtro) { aplicar(d.filtro); $$('dialog[open]').forEach(x => x.close()); }
  else if (d.animoIr) animo(d.animoIr);
  else if (d.usar) conAroma(d.usar);
  else if (d.abre === 'test') { resp = []; abrirDlg(dtest); paso(); }
  else if (d.abre === 'buscador') { qb.value = ''; buscar(); abrirDlg(dbus); qb.focus(); }
});

// Aromas por sensación: los que están en el catálogo llevan a sus productos, el resto se pide a medida
let aromaPed = '';
const elegirAroma = a => { aromaPed = a; $('#arel').hidden = !a; if (a) $('#arel span').textContent = `Aroma elegido: ${AROMAS[a]}. Lo sumamos a la vela a pedido que agregues.`; };
$('#arel button').onclick = () => elegirAroma('');
const conAroma = a => {
  const hay = PRODUCTOS.some(p => disponible(p) && p.aromas.includes(a) && $(`[data-id="${p.id}"]`, grilla)); $$('dialog[open]').forEach(d => d.close());
  if (hay) { aplicar('tipo=todo&aroma=' + a); $('#velas').scrollIntoView(); } else { elegirAroma(a); aplicar('tipo=pedido'); $('#velas').scrollIntoView(); }
};
function animo(k) {
  $$('[data-animo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.animo === k)); let i = 0;
  $$('.aro').forEach(c => { c.hidden = k !== 'todos' && c.dataset.de !== k; c.style.setProperty('--i', c.hidden ? 0 : i++); });
  $('.aros').dataset.n = i; $('.aros').scrollLeft = 0;
}
$$('[data-animo]').forEach(b => b.onclick = () => animo(b.dataset.animo)); animo('calma');
$$('[data-usar]').forEach(b => { const n = PRODUCTOS.filter(p => disponible(p) && p.aromas.includes(b.dataset.usar) && $(`[data-id="${p.id}"]`, grilla)).length; if (n) b.textContent = n === 1 ? 'Ver 1 producto' : `Ver ${n} productos`; b.setAttribute('aria-label', `${b.textContent} con ${AROMAS[b.dataset.usar]}`); });
$('#verlam').onclick = () => abrirDlg($('#lamina'));

// Tarjeta de regalo y suscripción
const monto = () => { const v = $('[name=monto]:checked').value; return v === 'otro' ? +$('#montoo').value : +v; };
const pintarMonto = () => { $('#otrom').hidden = $('[name=monto]:checked').value !== 'otro'; $('#montov').textContent = monto() ? plata(monto()) : '$ …'; const g = limpio($('#gpara').value); $('#paraquien').textContent = 'Para ' + (g || 'vos'); $('#errm').textContent = ''; };
$$('[name=monto]').forEach(r => r.onchange = pintarMonto); $('#montoo').oninput = $('#gpara').oninput = pintarMonto; pintarMonto();
$('#addgift').onclick = () => { const g = limpio($('#gpara').value), id = `gift:${monto()}${g ? ':' + g : ''}`; if (datosDe(id)) agregar(id); else { $('#errm').textContent = 'Poné un monto entero entre $ 5.000 y $ 500.000.'; $('#montoo').focus(); } };
$('#addsus').onclick = () => agregar('sus:' + $('#sarom').value);

// Reseñas: llegan por WhatsApp y se publican a mano en resenas.json
$('#fres').onsubmit = e => {
  e.preventDefault(); const n = $('#rnom').value.trim();
  open(`https://wa.me/${TELEFONO}?text=${encodeURIComponent(`¡Hola Aromagicare! Les dejo mi opinión: ${$('[name=est]:checked').value} de 5 estrellas.\n\n${$('#rtexto').value.trim()}${n ? '\n\n' + n : ''}\n\nPueden publicarla en la web.`)}`, '_blank', 'noopener');
};

// Portada: qué se ve en cada escena del video
(() => {
  const v = $('#video'), tr = $$('.tramos button'), FIN = 17.4;
  const E = [[0, 'mesa-bordo'], [3.9, 'velo'], [7.3, 'venus'], [10.5, 'esfera'], [13.5, null]]; let hoy = -1;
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

$('.opcion[data-vela=velo]').click();
