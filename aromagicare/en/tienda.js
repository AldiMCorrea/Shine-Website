const PRODUCTOS = JSON.parse($('#datos').textContent), porId = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]));
const MOD = JSON.parse($('#datosmod').textContent);
MOD.adicionales.forEach(a => porId[a.id] = a); // se suman a un box: no tienen ficha ni aparecen en el catálogo
const AROMAS = Object.fromEntries(Object.entries(MOD.aromas).map(([k, a]) => [k, a.n]));
const plata = n => 'ARS ' + n.toLocaleString('en-US');
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '';
const disponible = (() => {
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), fiestas = md <= 101 || md >= 1115;
  return p => !p.oculto && (!p.temp || fiestas);
})();
const EXTRA = { suscripcion: 13500, caja: 8000 };
const foto = p => `<img src="${p.img}" width="${p.w}" height="${p.h}" alt="">`;
const fila = p => `<button type="button" class="fila" data-ver="${p.id}">${foto(p)}<span><strong>${p.n}</strong><small>${p.precio ? plata(p.precio) : 'Price on request'}</small></span></button>`;
$$('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('.cerrar')) d.close(); }); });
const abrirDlg = d => { $$('dialog[open]').forEach(x => x !== d && x.close()); if (!d.open) d.showModal(); };

(() => {
  const a = $$('.aviso').filter(x => !x.hidden), caja = $('.avisos'); let i = 0, quietoAca = false;
  const ir = n => { i = (n + a.length) % a.length; a.forEach((x, k) => x.classList.toggle('on', k === i)); };
  $('.avisos .ant').onclick = () => ir(i - 1); $('.avisos .sig').onclick = () => ir(i + 1);
  ['pointerenter', 'focusin'].forEach(e => caja.addEventListener(e, () => quietoAca = true));
  ['pointerleave', 'focusout'].forEach(e => caja.addEventListener(e, () => quietoAca = false));
  ir(0); if (!quieto.matches) setInterval(() => { if (!quietoAca && !document.hidden) ir(i + 1); }, 5000);
})();

const desp = $$('.desp');
desp.forEach(d => d.addEventListener('toggle', () => { if (d.open) desp.forEach(x => x !== d && (x.open = false)); }));
document.addEventListener('click', e => { desp.forEach(d => { if (!d.contains(e.target) || e.target.closest('.desp a')) d.open = false; }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') desp.forEach(d => { if (d.open) { d.open = false; $('summary', d).focus(); } }); });

const grilla = $('#catalogo'), tarjetas = $$('.pieza', grilla), sel = { aroma: $('#f-aroma'), precio: $('#f-precio'), orden: $('#f-orden') };
let tipo = 'velas';
function filtrar() {
  const [min, max] = (sel.precio.value || '0-').split('-').map(Number), hayPrecio = !!sel.precio.value;
  let l = PRODUCTOS.filter(p => disponible(p) && $(`[data-id="${p.id}"]`, grilla)
    && (tipo === 'todo' || (tipo === 'velas' ? /escultural|frasco|pedido/.test(p.tipo) : p.tipo === tipo || (tipo === 'escultural' && p.tipo === 'pedido')))
    && (!sel.aroma.value || p.aromas.includes(sel.aroma.value))
    && (!hayPrecio || (p.precio && p.precio >= min && (!max || p.precio <= max))));
  const o = sel.orden.value, sin = o === 'mayor' ? -1 : Infinity;
  if (o === 'nombre') l.sort((a, b) => a.n.localeCompare(b.n, 'en'));
  else if (o) l.sort((a, b) => (o === 'mayor' ? -1 : 1) * ((a.precio ?? sin) - (b.precio ?? sin)));
  tarjetas.forEach(t => t.hidden = true);
  l.forEach(p => { const t = $(`[data-id="${p.id}"]`, grilla); t.hidden = false; grilla.append(t); });
  grilla.classList.toggle('pareja', !!o || tipo !== 'velas' || !!sel.aroma.value);
  $$('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.tipo === tipo));
  $('#cuantos').textContent = l.length === 1 ? '1 product' : `${l.length} products`;
  $('#nada').hidden = l.length > 0; $('#limpiar').hidden = !(sel.aroma.value || sel.precio.value || sel.orden.value);
}
function aplicar(f) { const q = new URLSearchParams(f); tipo = q.get('tipo') || 'todo'; sel.aroma.value = q.get('aroma') || ''; sel.precio.value = q.get('precio') || ''; sel.orden.value = q.get('orden') || ''; filtrar(); }
$$('.chip').forEach(c => c.onclick = () => { tipo = c.dataset.tipo; filtrar(); });
Object.values(sel).forEach(s => s.onchange = filtrar);
$('#limpiar').onclick = () => aplicar('tipo=' + tipo);
$('#nada button').onclick = () => aplicar('tipo=todo');
filtrar();

const CLAVE = 'aromagicare-carrito', dcar = $('#carrito');
const tarjetaSvg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84"><rect x="4" y="18" width="76" height="48" rx="8" fill="#6b1226"/><path d="M58 18v48" stroke="#e2a46e" stroke-width="5"/><path d="M58 40c-14-14-22 2 0 0 22 2 14-14 0 0" fill="none" stroke="#e2a46e" stroke-width="3"/></svg>');
const limpio = s => s && s.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24); // nombre en la tarjeta de regalo
const datosDe = id => {
  if (porId[id]) return porId[id];
  const [t, a, b, ar] = id.split(':');
  if (t === 'ped') {
    const p = porId[a]; if (p?.tipo !== 'pedido' || (b !== 'foto' && !Object.hasOwn(MOD.colores, b)) || (ar && !Object.hasOwn(AROMAS, ar))) return null;
    return { ...p, id, detalle: [b === 'foto' ? '' : MOD.colores[b].n.toLowerCase(), ar ? AROMAS[ar] + ' scent' : ''].filter(Boolean).join(', ') };
  }
  if (t === 'gift') return +a >= 5000 && +a <= 500000 && Number.isInteger(+a) && b === limpio(b) ? { id, n: 'Gift card', detalle: b ? 'For ' + b : '', precio: +a, img: tarjetaSvg, w: 84, h: 84, tipo: 'otro' } : null;
  if (t === 'sus') return a === 'sorpresa' || Object.hasOwn(AROMAS, a) ? { id, n: 'Monthly subscription', detalle: a === 'sorpresa' ? 'Surprise scent' : AROMAS[a] + ' scent', precio: EXTRA.suscripcion, img: '../img/suscripcion.webp', w: 784, h: 630, tipo: 'otro' } : null;
  if (!id.startsWith('mio:')) return null;
  const v = id.slice(4).split('+').map(x => porId[x]); if (v.length < 2 || v.length > 12 || v.some(x => !x || !/escultural|frasco|pedido/.test(x.tipo))) return null;
  return { id, n: 'Custom box', detalle: lista(v.map(x => x.n)), precio: Math.round((v.reduce((s, x) => s + x.precio, 0) + EXTRA.caja) * .9 / 500) * 500, img: v[0].img, w: v[0].w, h: v[0].h, tipo: 'box' };
};
let carro = [];
try { carro = JSON.parse(localStorage.getItem(CLAVE) || '[]').filter(x => typeof x.id === 'string' && datosDe(x.id) && disponible(datosDe(x.id)) && x.c > 0).map(x => ({ id: x.id, c: Math.min(99, Math.floor(x.c)) })); } catch { carro = []; }
const nombre = p => p.n + (/^(box|otro|coleccion|adicional)$/.test(p.tipo) ? '' : ' candle') + (p.detalle ? ` (${p.detalle})` : '');
const descuento = () => $('#segunda').checked ? Math.round(carro.reduce((s, x) => s + (x.id.startsWith('gift:') ? 0 : (datosDe(x.id).precio || 0) * x.c), 0) * .15) : 0;
function mensaje() {
  const sub = carro.reduce((s, x) => s + (datosDe(x.id).precio || 0) * x.c, 0), falta = carro.some(x => !datosDe(x.id).precio);
  const entrega = $('[name=entrega]:checked').value, loc = $('#localidad').value.trim(), nota = $('#nota').value.trim();
  return ['Hi Aromagicare! I would like to place this order:', '',
    ...carro.map(x => { const p = datosDe(x.id); return `• ${x.c} x ${nombre(p)}: ${p.precio ? plata(p.precio) + (x.c > 1 ? ' each' : '') : 'price on request'}`; }), '',
    sub ? `Estimated subtotal: ${plata(sub)}${falta ? ' + items priced on request' : ''}` : '',
    $('#segunda').checked ? 'This is my second order.' : '', descuento() ? `15% off: − ${plata(descuento())}\nEstimated total: ${plata(sub - descuento())}` : '',
    entrega === 'uber' ? `Delivery: Uber Moto${loc ? ' to ' + loc : ''} (I pay for the ride)` : entrega !== 'retiro' ? `Delivery: ${entrega === 'andreani' ? 'Andreani' : 'parcel service from Alta Córdoba'}${loc ? ' to ' + loc : ''}` : 'Delivery: pickup at Duarte Quirós 609', $('#regalo').checked ? 'It is a gift.' : '', carta() ? `\nHandwritten letter:\n“${carta()}”` : '', '', 'Payment: bank transfer.', nota ? 'Note: ' + nota : '', '',
    'Could you confirm the total and send me the bank details?'].filter((l, i, a) => l || a[i - 1]).join('\n');
}
const esBox = id => id.startsWith('mio:') || porId[id]?.tipo === 'box', enCarro = id => carro.some(x => x.id === id), hayAlcohol = () => enCarro('vino') || enCarro('champagne');
function pintarCarro() {
  const conBox = carro.some(x => esBox(x.id)); if (!conBox) carro = carro.filter(x => porId[x.id]?.tipo !== 'adicional');
  const libres = MOD.adicionales.filter(a => disponible(a) && !a.agotado && !enCarro(a.id));
  $('#extras').hidden = !conBox || !libres.length; $('#extras div').innerHTML = libres.map(a => `<button type="button" data-agregar="${a.id}">${foto(a)}<span>${a.n}<small>${plata(a.precio)}</small></span></button>`).join('');
  $('#mayor').hidden = !hayAlcohol();
  try { localStorage.setItem(CLAVE, JSON.stringify(carro)); } catch {}
  const n = carro.reduce((s, x) => s + x.c, 0); $('#cuenta').textContent = n; $('.abrecarro').setAttribute('aria-label', `Cart, ${n} ${n === 1 ? 'item' : 'items'}`);
  $('#items').innerHTML = carro.map((x, i) => { const p = datosDe(x.id); return `<li>${foto(p)}<div><strong>${p.n}</strong>${p.detalle ? `<small>${p.detalle}</small>` : ''}<small>${p.precio ? plata(p.precio * x.c) : 'Price on request'}</small><div class="cant"><button type="button" data-i="${i}" data-d="-1" aria-label="Remove one ${p.n}">−</button><span>${x.c}</span><button type="button" data-i="${i}" data-d="1" aria-label="Add one ${p.n}">+</button><button type="button" class="quitar" data-i="${i}" data-d="0" aria-label="Remove ${p.n} from cart">Remove</button></div></div></li>`; }).join('');
  const sub = carro.reduce((s, x) => s + (datosDe(x.id).precio || 0) * x.c, 0), falta = carro.some(x => !datosDe(x.id).precio);
  $('#subtotal').textContent = sub ? plata(sub - descuento()) : 'On request'; $('#aclara').textContent = (descuento() ? `The 15% discount (${plata(descuento())}) is already applied. ` : '') + (sub && falta ? 'Items priced on request are not included yet. ' : '') + 'The final price is confirmed by WhatsApp. Shipping is charged separately.';
  $('#lleno').hidden = !n; $('#vacio').hidden = !!n; $('#listo').hidden = true;
}
$('#segunda').onchange = pintarCarro;
const carta = () => $('#regalo').checked ? $('#carta').value.trim() : '';
const ejemplo = $('#nota').placeholder;
$('#regalo').onchange = () => { const r = $('#regalo').checked; $('#cartabox').hidden = !r; $('#nota').placeholder = r ? '' : ejemplo; }; // el ejemplo pasa a la carta
$('#carta').oninput = () => { const n = 400 - $('#carta').value.length; $('#cartan').textContent = n === 400 ? 'Up to 400 characters.' : `${n} left.`; };
const agotado = id => id.startsWith('mio:') ? id.slice(4).split('+').some(x => porId[x]?.agotado) : !!porId[id.startsWith('ped:') ? id.split(':')[1] : id]?.agotado;
function agregar(id, c = 1) { if (agotado(id)) return; const x = carro.find(y => y.id === id); x ? x.c = Math.min(99, x.c + c) : carro.push({ id, c }); pintarCarro(); abrirDlg(dcar); }
$('#items').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, d = +b.dataset.d;
  d ? carro[i].c = Math.min(99, carro[i].c + d) : carro[i].c = 0; if (carro[i].c < 1) carro.splice(i, 1); pintarCarro();
  ($(`#items [data-i="${i}"][data-d="${d}"]`) || $('.cerrar', dcar)).focus();
};
$('.abrecarro').onclick = () => { pintarCarro(); abrirDlg(dcar); };
$$('[name=entrega]').forEach(r => r.onchange = () => { const v = $('[name=entrega]:checked').value; $('#donde').hidden = v === 'retiro'; $('#donde span').textContent = v === 'uber' ? 'Address in Córdoba' : 'City and province'; });
const api = (ruta, op = {}) => fetch(`${SB}/rest/v1/${ruta}`, { ...op, headers: { apikey: SBKEY, 'Content-Type': 'application/json' } });
let ultimo = {};
$('#finalizar').onclick = e => {
  $('#cerror').textContent = '';
  const cliente = $('#cnombre').value.trim(), whatsapp = $('#cwsp').value.trim(), num = whatsapp.replace(/\D/g, '');
  const falta = cliente.length < 2 ? ['#cnombre', 'Please enter your name.'] : num.length < 8 || num.length > 15 ? ['#cwsp', 'Please enter your WhatsApp number with area code.'] : null;
  if (falta) { e.preventDefault(); $('#cerror').textContent = falta[1]; $(falta[0]).focus(); return; }
  const entrega = $('[name=entrega]:checked').value;
  const traba = hayAlcohol() && !$('#mayor18').checked ? ['#mayor18', 'Wine and champagne are for ages 18 and over only. Tick the box to continue.'] : enCarro('flores') && !['retiro', 'uber'].includes(entrega) ? ['[name=entrega]:checked', 'Fresh flowers are only delivered in Córdoba. Choose pickup or Uber Moto, or remove the bouquet.'] : null;
  if (traba) { e.preventDefault(); $('#cerror').textContent = traba[1]; $(traba[0]).focus(); return; }
  const p = { cliente, whatsapp, entrega, localidad: entrega === 'retiro' ? '' : $('#localidad').value, regalo: $('#regalo').checked, segunda: $('#segunda').checked, nota: $('#nota').value, carta: carta(), items: carro.map(x => ({ id: x.id, cantidad: x.c, detalle: (datosDe(x.id).detalle || '').slice(0, 300) })) };
  const firma = JSON.stringify(p);
  if (ultimo.firma !== firma) { // el mismo pedido enviado dos veces conserva su número
    const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    ultimo = { firma, codigo: 'AR-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), n => AZ[n % 32]).join('') };
  }
  const este = ultimo;
  if (SB && !este.guardado) { este.guardado = true; api('rpc/crear_pedido', { method: 'POST', keepalive: true, body: JSON.stringify({ p: { ...p, codigo: este.codigo } }) }).then(r => { if (!r.ok) este.guardado = false; }).catch(() => { este.guardado = false; }); }
  const url = `https://wa.me/${TELEFONO}?text=${encodeURIComponent(`Order ${este.codigo}\nName: ${cliente}\nWhatsApp: ${whatsapp}\n\n${mensaje()}`)}`;
  e.currentTarget.href = $('#otravez').href = url; $('#nped').textContent = este.codigo; $('#copnum').textContent = 'Copy';
  setTimeout(() => { $('#lleno').hidden = true; $('#listo').hidden = false; dcar.scrollTop = 0; $('#listo h3').focus(); });
};
$('#copnum').onclick = () => navigator.clipboard?.writeText($('#nped').textContent).then(() => $('#copnum').textContent = 'Copied', () => {});
$('#otropedido').onclick = () => { carro = []; ultimo = {}; ['#regalo', '#segunda', '#mayor18'].forEach(x => $(x).checked = false); $('#nota').value = $('#carta').value = ''; $('#regalo').onchange(); pintarCarro(); dcar.close(); $('#velas').scrollIntoView(); };
if (SB) api('productos?select=id,precio,estado').then(r => r.ok ? r.json() : []).then(l => {
  l.forEach(({ id, precio, estado }) => {
    if (id in EXTRA) { EXTRA[id] = precio; return; }
    const p = porId[id]; if (!p) return;
    p.precio = precio; p.agotado = estado === 'agotado'; p.oculto = estado === 'oculto';
    $$(`[data-ad="${id}"]`).forEach(b => { b.hidden = p.agotado || p.oculto; $('.pad', b).textContent = plata(precio); });
    $$(`.pieza[data-id="${id}"] .ver`).forEach(b => { b.textContent = plata(precio); b.setAttribute('aria-label', `See ${p.n}, ${plata(precio)}`); });
    $$(`[data-agregar="${id}"]`).forEach(b => { const bx = b.closest('.bx'); if (bx) { $('.precio', bx).textContent = plata(precio); bx.hidden = p.oculto; } b.closest('.pieza')?.classList.toggle('sinstock', p.agotado); if (p.agotado) { b.disabled = true; b.textContent = 'Sold out'; } });
    $$(`.opcion[data-vela="${id}"]`).forEach(b => { b.disabled = p.agotado || p.oculto; $('small', b).textContent = plata(precio); });
  });
  $('.psus').textContent = plata(EXTRA.suscripcion) + ' per month';
  carro = carro.filter(x => !agotado(x.id) && !porId[x.id]?.oculto); filtrar(); pintarCarro(); acomodar();
}).catch(() => {});
pintarCarro();

const dficha = $('#ficha');
function ver(id) {
  const p = porId[id]; if (!p) return;
  const otros = PRODUCTOS.filter(q => q !== p && disponible(q) && q.tipo === p.tipo && $(`[data-id="${q.id}"]`, grilla)).sort((a, b) => b.aromas.filter(x => p.aromas.includes(x)).length - a.aromas.filter(x => p.aromas.includes(x)).length).slice(0, 3);
  $('#fcont').innerHTML = `<figure class="${p.foto ? 'llena' : ''}" style="background:var(--${p.f || 'crema'})"><img src="${p.img}" width="${p.w}" height="${p.h}" alt="${p.alt}"></figure><div class="fdat"><h2 id="tf">${p.n}</h2><p class="fprecio">${p.precio ? plata(p.precio) : 'Price on request'}</p><p>${p.d}</p>${p.aromas.length ? `<p><strong>Scent:</strong> ${lista(p.aromas.map(a => AROMAS[a]))}</p>` : ''}
  ${p.tipo === 'pedido' ? `<fieldset class="colores"><legend>Color</legend><label style="--k:conic-gradient(#f0e4cd,#cfa79b,#7d1a33,#9fae8c,#f0e4cd)"><input type="radio" name="fcolor" value="foto" checked><span></span>As pictured</label>${Object.entries(MOD.colores).map(([k, c]) => `<label style="--k:${c.h}"><input type="radio" name="fcolor" value="${k}"><span></span>${c.n}</label>`).join('')}</fieldset><label class="campo">Scent<select id="farom"><option value="">Decide later</option>${Object.entries(AROMAS).map(([k, n]) => `<option value="${k}"${k === aromaPed ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
  ${p.tipo === 'box' && MOD.adicionales.some(a => disponible(a) && !a.agotado) ? `<fieldset class="fadic"><legend>Add something to the box</legend>${MOD.adicionales.filter(a => disponible(a) && !a.agotado).map(a => `<label><input type="checkbox" name="fadic" value="${a.id}"${enCarro(a.id) ? ' checked disabled' : ''}>${foto(a)}<span>${a.n}</span><strong>${plata(a.precio)}</strong></label>`).join('')}</fieldset>` : ''}
  <div class="comprar"><div class="cant"><button type="button" data-q="-1" aria-label="Remove one">−</button><span id="fq" aria-live="polite">1</span><button type="button" data-q="1" aria-label="Add one">+</button></div><button type="button" class="boton" id="fadd"${p.agotado ? ' disabled' : ''}>${p.agotado ? 'Sold out' : 'Add to cart'}</button></div>
  ${p.inc.length ? `<details open><summary>${p.tipo === 'coleccion' ? 'What the image shows' : 'What is included'}</summary><ul>${p.inc.map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}<details><summary>Candle care</summary><p>Trim the wick to about 5 mm (¼ in) before each burn. The first time, wait until the whole surface has melted before putting it out.</p></details><details><summary>Delivery and payment</summary><p>You pay by bank transfer: we send you the details by WhatsApp. We ship across Argentina, at an extra cost. You can also pick up at Duarte Quirós 609, Córdoba, by arrangement.</p></details>
  <h3>You may also like</h3><div class="filas">${otros.map(fila).join('')}</div></div>`;
  let q = 1; $$('[data-q]', dficha).forEach(b => b.onclick = () => { q = Math.max(1, Math.min(99, q + +b.dataset.q)); $('#fq').textContent = q; });
  $('#fadd').onclick = () => { const c = $('[name=fcolor]:checked')?.value, a = $('#farom')?.value, ad = $$('[name=fadic]:checked:not(:disabled)').map(x => x.value); agregar(p.tipo === 'pedido' && (c !== 'foto' || a) ? `ped:${id}:${c}${a ? ':' + a : ''}` : id, q); ad.forEach(x => agregar(x)); }; abrirDlg(dficha); dficha.scrollTop = 0; $('#fcont').scrollTop = 0;
}

const dbus = $('#buscador'), qb = $('#q'), AYUDA = [['Pickup at Duarte Quirós 609', '#retiro', 'pickup address map store where delivery'], ['Uber Moto delivery in Córdoba', '#envios', 'uber moto shipping cordoba home delivery'], ['Andreani shipping and parcel service', '#envios', 'andreani shipping mail parcel alta cordoba argentina country'], ['How to care for your candle', '#cuidado', 'care wick last clean jar'], ['Build your box', '#armar', 'build custom box choice gift personalized'], ['Gift card', '#tarjeta', 'gift card present amount'], ['Monthly subscription', '#suscripcion', 'subscription month club'], ['Leave a review', '#resenas', 'review opinion comment'], ['Scent guide', '#aromas', 'scent aroma perfume ' + Object.values(MOD.aromas).map(a => a.n + ' ' + a.s).join(' ')]];
const indice = PRODUCTOS.map(p => [p, llano([p.n, p.tipo === 'coleccion' ? 'collection set candle made to order' : p.tipo === 'box' ? 'box gift' : 'candle ' + (p.tipo === 'frasco' ? 'jar glass' : 'sculptural'), p.d, ...p.inc, ...p.aromas.map(a => AROMAS[a])].join(' '))]);
function buscar() {
  const t = llano(qb.value).trim().split(/\s+/).filter(Boolean).map(x => x.length > 4 ? x.replace(/s$/, '') : x);
  if (!t.length) { $('#res').innerHTML = '<p>Try “verbena”, “box” or “pine”.</p>'; return; }
  const peso = p => t.every(x => llano(p.n).includes(x)) ? 0 : 1;
  const r = indice.filter(([p, s]) => disponible(p) && t.every(x => s.includes(x))).map(x => x[0]).sort((a, b) => peso(a) - peso(b)), h = AYUDA.filter(a => t.every(x => llano(a[0] + ' ' + a[2]).includes(x)));
  $('#res').innerHTML = (r.length || h.length ? `<p role="status">${r.length + h.length === 1 ? '1 result' : r.length + h.length + ' results'}</p>` : '<p role="status">We found nothing for those words. Try others or message us.</p>') + h.map(a => `<a class="fila" href="${a[1]}"><span><strong>${a[0]}</strong></span></a>`).join('') + r.map(fila).join('');
}
qb.oninput = buscar; $('#fbus').onsubmit = e => e.preventDefault();
$('#res').addEventListener('click', e => { if (e.target.closest('a')) dbus.close(); });

const PREG = [
  ['What are you looking for?', [['A candle for me', 'vela'], ['A gift', 'regalo'], ['A complete box', 'box']]],
  ['How do you want to feel?', [['Calm', 'lavanda+orquideas+te'], ['Cozy at home', 'vainilla+canela+ambar'], ['Energized', 'bergamota+verbena+higo'], ['Focused', 'sandalo+eucalipto+cedro'], ['Romantic', 'rosa+azahar+ambar']]],
  ['Where will you light it?', [['Bedroom', 'lavanda+orquideas+rosa'], ['Living room', 'higo+maderas+cedro+vainilla'], ['Bathroom', 'eucalipto+te+azahar'], ['Desk', 'verbena+sandalo+bergamota'], ['A table with friends', 'sandia+canela+ambar+cereza']]],
  ['Which smell draws you in?', [['Leaves and citrus', 'verbena+bergamota+eucalipto'], ['Fruit', 'cereza+sandia+higo'], ['Flowers', 'orquideas+rosa+azahar+lavanda'], ['Woods', 'maderas+cedro+sandalo'], ['Sweet and spicy', 'vainilla+canela+ambar'], ['Clean and soft', 'te+lavanda']]]];
const POR = Object.fromEntries(Object.entries(MOD.aromas).map(([k, a]) => [k, a.s + '. ' + a.d]));
const ganador = r => { const p = {}; r.slice(1).forEach((l, k) => l.split('+').forEach((a, n) => p[a] = (p[a] || 0) + (k === 2 ? 2.5 : 1) - n * .01)); return Object.keys(p).sort((x, y) => p[y] - p[x])[0]; }; // el olor preferido pesa más
const dtest = $('#test'); let resp = [];
function paso() {
  const i = resp.length, c = $('#tcont');
  if (i < PREG.length) {
    c.innerHTML = `<p class="avance">Question ${i + 1} of ${PREG.length}</p><progress max="${PREG.length}" value="${i}" aria-hidden="true"></progress><h2 id="tt" tabindex="-1">${PREG[i][0]}</h2><div class="resp">${PREG[i][1].map(o => `<button type="button" data-r="${o[1]}">${o[0]}</button>`).join('')}</div>${i ? '<button type="button" class="volver" data-volver>Back</button>' : ''}`;
  } else {
    const a = ganador(resp), quiere = resp[0];
    let l = PRODUCTOS.filter(x => disponible(x) && x.aromas.includes(a) && $(`[data-id="${x.id}"]`, grilla)); const directo = l.length > 0;
    if (!directo) l = PRODUCTOS.filter(x => disponible(x) && x.tipo === (quiere === 'vela' ? 'pedido' : 'box'));
    l.sort((x, y) => (quiere === 'vela' ? 1 : -1) * ((x.tipo === 'box') - (y.tipo === 'box')));
    c.innerHTML = `<p class="avance">Your scent is</p><h2 id="tt" tabindex="-1">${AROMAS[a]}</h2><p>${POR[a]}</p><p>${directo ? 'You can find it in:' : 'We make it to order, in the candle you choose. You may also like:'}</p><div class="filas">${l.slice(0, 3).map(fila).join('')}</div><div class="acciones"><button type="button" class="boton" data-pedaroma="${a}">Choose a candle with this scent</button><button type="button" class="boton linea" data-otra>Start over</button></div>`;
  }
  $('#tt').focus({ preventScroll: true });
}
$('#tcont').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { resp.push(b.dataset.r); paso(); } else if ('volver' in b.dataset) { resp.pop(); paso(); } else if ('otra' in b.dataset) { resp = []; paso(); }
  else if (b.dataset.pedaroma) conAroma(b.dataset.pedaroma);
};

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

let aromaPed = '';
const elegirAroma = a => { aromaPed = a; $('#arel').hidden = !a; if (a) $('#arel span').textContent = `Chosen scent: ${AROMAS[a]}. We will use it for the made-to-order candle you add.`; };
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
$$('[data-usar]').forEach(b => { const n = PRODUCTOS.filter(p => disponible(p) && p.aromas.includes(b.dataset.usar) && $(`[data-id="${p.id}"]`, grilla)).length; if (n) b.textContent = n === 1 ? 'See 1 product' : `See ${n} products`; b.setAttribute('aria-label', `${b.textContent} with ${AROMAS[b.dataset.usar]}`); });
$('#verlam').onclick = () => abrirDlg($('#lamina'));

const monto = () => { const v = $('[name=monto]:checked').value; return v === 'otro' ? +$('#montoo').value : +v; };
const pintarMonto = () => { $('#otrom').hidden = $('[name=monto]:checked').value !== 'otro'; $('#montov').textContent = monto() ? plata(monto()) : 'ARS …'; const g = limpio($('#gpara').value); $('#paraquien').textContent = 'For ' + (g || 'you'); $('#errm').textContent = ''; };
$$('[name=monto]').forEach(r => r.onchange = pintarMonto); $('#montoo').oninput = $('#gpara').oninput = pintarMonto; pintarMonto();
$('#addgift').onclick = () => { const g = limpio($('#gpara').value), id = `gift:${monto()}${g ? ':' + g : ''}`; if (datosDe(id)) agregar(id); else { $('#errm').textContent = 'Enter a whole amount between ARS 5,000 and ARS 500,000.'; $('#montoo').focus(); } };
$('#addsus').onclick = () => agregar('sus:' + $('#sarom').value);

$('#fres').onsubmit = e => {
  e.preventDefault(); const n = $('#rnom').value.trim();
  open(`https://wa.me/${TELEFONO}?text=${encodeURIComponent(`Hi Aromagicare! Here is my review: ${$('[name=est]:checked').value} out of 5 stars.\n\n${$('#rtexto').value.trim()}${n ? '\n\n' + n : ''}\n\nYou may publish it on the website.`)}`, '_blank', 'noopener');
};

(() => {
  const v = $('#video'), tr = $$('.tramos button'), FIN = 17.4;
  const E = [[0, 'mesa-bordo'], [3.9, 'velo'], [7.3, 'venus'], [10.5, 'esfera'], [13.5, null]]; let hoy = -1;
  const pinta = () => {
    const t = v.currentTime, k = E.findLastIndex(e => t >= e[0]), fin = E[k + 1]?.[0] ?? FIN;
    tr.forEach((b, i) => b.firstChild.style.transform = `scaleX(${i < k ? 1 : i > k ? 0 : Math.min(1, (t - E[k][0]) / (fin - E[k][0]))})`);
    if (k === hoy) return; hoy = k; tr.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const p = porId[E[k][1]], hay = p && disponible(p);
    $('#escn').textContent = hay ? p.n : 'The whole collection'; $('#escp').textContent = hay ? (p.precio ? plata(p.precio) : 'On request') : `${PRODUCTOS.filter(disponible).length} products`;
    $('#escb').textContent = hay ? 'Add' : 'See all'; $('#escb').setAttribute('aria-label', hay ? `Add ${p.n} to cart` : 'See all products');
    $('#escb').onclick = () => { if (hay) return agregar(p.id); aplicar('tipo=todo'); $('#velas').scrollIntoView(); };
  };
  tr.forEach((b, i) => b.onclick = () => { v.currentTime = E[i][0] + .7; });
  ['timeupdate', 'seeked'].forEach(e => v.addEventListener(e, pinta)); pinta();
})();

$('#arrep').onclick = () => { pedir(''); msj.value = 'Hi Aromagicare! I would like to cancel a purchase.\n\nName:\nPurchase date:\nProduct:'; };

const arriba = $('#arriba'); arriba.onclick = () => { scrollTo({ top: 0 }); $('.cab .logo').focus({ preventScroll: true }); };
addEventListener('scroll', () => arriba.classList.toggle('on', scrollY > innerHeight * 1.2), { passive: true });

$('.opcion[data-vela=velo]').click();
