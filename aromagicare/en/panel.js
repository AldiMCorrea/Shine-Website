const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const DEMO = !SB, db = DEMO ? null : supabase.createClient(SB, SBKEY);
const plata = n => 'ARS ' + Math.round(n || 0).toLocaleString('en-US');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const llano = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const EST = { nuevo: ['New', 'New'], esperando_pago: ['Awaiting payment', 'Awaiting payment'], pagado: ['Paid', 'Paid'], enviado: ['Sent', 'Sent'], resena_pedida: ['Review requested', 'Review requested'], entregado: ['Delivered', 'Delivered'], cancelado: ['Canceled', 'Canceled'] };
const COBRADO = ['pagado', 'enviado', 'resena_pedida', 'entregado'];
const TIPOS = { pedido: 'Studio pieces', escultural: 'Sculptural candles', frasco: 'Jar candles', box: 'Boxes', coleccion: 'Collections', extra: 'Subscription and box', adicional: 'Box add-ons' };
let PED = [], PROD = [], AJ = {}, filtro = 'nuevo';

function avisar(t) { const a = $('#aviso'); a.textContent = t; clearTimeout(avisar.t); avisar.t = setTimeout(() => a.textContent = '', 4000); }
const preguntar = t => new Promise(si => { const d = $('#dlg'); let r = false; $('p', d).textContent = t; $('[data-ok]', d).onclick = () => { r = true; d.close(); }; $('[data-no]', d).onclick = () => d.close(); d.onclose = () => si(r); d.showModal(); });

const real = q => q.then(({ data, error }) => { if (error) throw error; return data; });
const datos = DEMO ? {
  async pedidos() {
    const hace = h => new Date(Date.now() - h * 36e5).toISOString(), it = (id, nombre, precio, cantidad = 1, detalle = '') => ({ id, nombre, precio, cantidad, detalle });
    const p = (id, codigo, cliente, estado, h, items, x = {}) => { const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0); return { id, codigo, cliente, whatsapp: '000000000' + id, estado, creado: hace(h), entrega: 'retiro', total_productos: total, descuento: x.pide_descuento ? Math.round(total * .15) : 0, costo_envio: null, pedido_items: items, ...x }; };
    return [p(1, 'AR-EJ7K2', 'Sample customer', 'nuevo', 1, [it(1, 'Christmas Box', 25000, 2), it(2, 'Veiled Bust', 16000, 1, 'cream, Sandalwood scent')], { regalo: true, notas: 'Can it come with a burgundy bow?', carta: 'Congratulations on your new job! We are so proud of you.\nWe love you, your family.' }),
      p(2, 'AR-EJ4M9', 'Test customer', 'nuevo', 5, [it(3, 'Wave Pillar', 13000, 2, 'burgundy')], { entrega: 'encomienda', localidad: 'Villa Carlos Paz, Córdoba', pide_descuento: true, whatsapp: '0000000005' }),
      p(3, 'AR-EJ8T3', 'Third example', 'esperando_pago', 26, [it(4, 'New Year Box', 61000)]),
      p(4, 'AR-EJ2W6', 'Fourth example', 'pagado', 40, [it(5, 'Pearls and Flower Collection', 26000)], { entrega: 'andreani', localidad: 'Rosario, Santa Fe', costo_envio: 7000, pagado_el: hace(30) }),
      p(5, 'AR-EJ5P1', 'Test customer', 'entregado', 90, [it(6, 'Venus', 14000)], { pagado_el: hace(80) })];
  },
  async pedido() {}, async quitar() {}, async producto() {}, async ajustes() { return { retiro: 'Duarte Quirós 609, Córdoba', link_resena: 'https://www.shinecba.com/aromagicare/en/#resenas' }; }, async guardarAjustes() {},
  async productos() { const d = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html'); return JSON.parse($('#datos', d).textContent).concat(JSON.parse($('#datosmod', d).textContent).adicionales).map(p => ({ id: p.id, nombre: p.n, tipo: p.tipo, precio: p.precio, estado: 'disponible', foto: p.img })).concat([{ id: 'suscripcion', nombre: 'Monthly subscription', tipo: 'extra', precio: 13500, estado: 'disponible', foto: '../img/suscripcion.webp' }, { id: 'caja', nombre: 'Box and card (Build your box)', tipo: 'extra', precio: 8000, estado: 'disponible' }]); }
} : {
  pedidos: () => real(db.from('pedidos').select('*, pedido_items(id,nombre,detalle,precio,cantidad)').order('creado', { ascending: false }).limit(1000)),
  pedido: async (id, c) => { if (!(await real(db.from('pedidos').update(c).eq('id', id).select('id'))).length) throw Error('sin cambios'); },
  quitar: async id => { if (!(await real(db.from('pedido_items').delete().eq('id', id).select('id'))).length) throw Error('sin cambios'); },
  producto: async (id, c) => { if (!(await real(db.from('productos').update(c).eq('id', id).select('id'))).length) throw Error('sin cambios'); },
  productos: () => real(db.from('productos').select('*').order('orden')),
  ajustes: async () => Object.fromEntries((await real(db.from('ajustes').select('*'))).map(x => [x.clave, x.valor || ''])),
  guardarAjustes: o => real(db.from('ajustes').upsert(Object.entries(o).map(([clave, valor]) => ({ clave, valor }))))
};

let factor = null;
const vista = v => { ['vLogin', 'vMfa', 'vNo', 'vApp'].forEach(x => $('#' + x).hidden = x !== v); $('#salir').hidden = DEMO || v === 'vLogin'; };
async function arrancar() {
  if (DEMO) { $('#prueba').hidden = false; $('#fpass').hidden = true; } else {
    const { data: { session } } = await db.auth.getSession(); if (!session) return vista('vLogin');
    $('#quien').textContent = session.user.email;
    const { data: esta, error } = await db.rpc('en_lista_admin'); if (error) { vista('vLogin'); return avisar('Could not connect. Please try again.'); }
    if (!esta) return vista('vNo');
    const { data: n } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (n?.currentLevel !== 'aal2') return codigo(n?.nextLevel === 'aal2');
  }
  vista('vApp');
  try { AJ = await datos.ajustes(); for (const e of $('#faj').elements) if (e.name) e.value = AJ[e.name] || ''; } catch { avisar('Could not load the settings.'); }
  await traer();
}
async function codigo(tiene) {
  vista('vMfa'); $('#mqr').hidden = tiene;
  const { data: f, error: e1 } = await db.auth.mfa.listFactors(); if (e1) return $('#fMfa .msg').textContent = 'Could not connect. Please reload the page.';
  if (tiene) { factor = f.totp[0].id; $('#mtxt').textContent = 'Open your authenticator app and enter the Aromagicare code.'; }
  else {
    for (const x of f.all.filter(x => x.status !== 'verified')) await db.auth.mfa.unenroll({ factorId: x.id });
    const { data, error } = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Panel Aromagicare', issuer: 'Aromagicare' });
    if (error) return $('#fMfa .msg').textContent = 'Could not prepare the code. Please reload the page.';
    factor = data.id; $('#mtit').textContent = 'Set up your security code'; $('#mtxt').textContent = 'You only do this once. Install Google Authenticator, tap +, scan this QR and enter the code it shows.';
    $('#mimg').src = data.totp.qr_code; $('#msec').textContent = data.totp.secret;
  }
  $('#mcod').focus();
}
$('#fLogin').onsubmit = async e => { e.preventDefault(); const m = $('#fLogin .msg'); m.textContent = 'Logging in…'; const { error } = await db.auth.signInWithPassword({ email: $('#lmail').value.trim(), password: $('#lpass').value }); m.textContent = error ? 'Email or password is incorrect.' : ''; if (!error) arrancar(); };
$('#blink').onclick = async () => { const m = $('#fLogin .msg'), email = $('#lmail').value.trim(); if (!email) return m.textContent = 'Enter your email first.'; const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.href.split('#')[0] } }); m.textContent = error ? 'Could not send the link. Wait a while and try again.' : 'Done: check your email and tap the link.'; };
$('#fMfa').onsubmit = async e => { e.preventDefault(); const m = $('#fMfa .msg'); m.textContent = 'Verifying…'; const { error } = await db.auth.mfa.challengeAndVerify({ factorId: factor, code: $('#mcod').value.replace(/\D/g, '') }); m.textContent = error ? 'The code is wrong or expired. Try the one showing now.' : ''; if (!error) arrancar(); };
$('#salir').onclick = async () => { await db.auth.signOut(); location.reload(); };

$('#tabs').onclick = async e => {
  const v = e.target.dataset.v; if (!v) return;
  $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); ['pedidos', 'precios', 'compras', 'ajustes'].forEach(x => $('#' + x).hidden = x !== v);
  if (v === 'precios' && !PROD.length) try { PROD = await datos.productos(); pintarProds(); } catch { avisar('Could not load the products.'); }
};

async function traer() { try { PED = await datos.pedidos(); pintar(); return true; } catch { avisar('Could not load the orders.'); } }
const correo = p => !['retiro', 'uber'].includes(p.entrega), MEDIO = { andreani: ' by Andreani', encomienda: ' by parcel service from Alta Córdoba' }; // lo que lleva costo de envío y seguimiento
const total = p => p.total_productos - p.descuento + (p.costo_envio || 0);
const previas = p => PED.filter(o => o.id !== p.id && o.creado < p.creado && COBRADO.includes(o.estado) && String(o.whatsapp).slice(-8) === String(p.whatsapp).slice(-8)).length;
function pintar() {
  const q = llano($('#pbus').value.trim()), n = {}; PED.forEach(p => n[p.estado] = (n[p.estado] || 0) + 1);
  const hoy = new Date(), mes = PED.filter(p => COBRADO.includes(p.estado) && p.pagado_el && new Date(p.pagado_el).getMonth() === hoy.getMonth() && new Date(p.pagado_el).getFullYear() === hoy.getFullYear());
  $('#resumen').innerHTML = [['To answer', n.nuevo || 0], ['To prepare', n.pagado || 0], ['Collected this month', plata(mes.reduce((s, p) => s + total(p), 0))]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#chips').innerHTML = Object.entries(EST).map(([k, v]) => `<button type="button" data-f="${k}" aria-pressed="${k === filtro}">${v[1]}<span>${n[k] || 0}</span></button>`).join('') + `<button type="button" data-f="todos" aria-pressed="${filtro === 'todos'}">All<span>${PED.length}</span></button>`;
  const l = PED.filter(p => q ? llano([p.codigo, p.cliente, p.whatsapp].join(' ')).includes(q) : filtro === 'todos' || p.estado === filtro);
  $('#nada').hidden = l.length > 0; $('#lista').innerHTML = l.map(tarjeta).join('');
}
function tarjeta(p) {
  const f = new Date(p.creado), nuevo = p.estado === 'nuevo', b = (a, t, c = '') => `<button type="button" class="b ${c}" data-a="${a}">${t}</button>`, prev = previas(p);
  const acc = { nuevo: b('confirmar', 'Confirm and send payment details'), esperando_pago: b('pagado', 'Transfer received') + b('recordar', 'Send payment reminder', 'linea'), pagado: b('enviado', p.entrega === 'retiro' ? 'Notify it is ready' : 'Notify it is on its way'), enviado: b('resena', 'Ask for a review') + b('entregado', 'Mark as delivered', 'linea') }[p.estado] || b('hablar', 'Message customer', 'linea');
  return `<article class="ped" data-id="${p.id}"><div class="cab"><h2>${esc(p.codigo)}</h2><time>${f.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}, ${f.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</time><span class="est ${p.estado}">${EST[p.estado][0]}</span></div>
  <p><strong>${esc(p.cliente)}</strong><br><a href="https://wa.me/${tel(p.whatsapp)}" target="_blank" rel="noopener">${esc(p.whatsapp)}</a></p>
  <div class="dato">${p.entrega === 'retiro' ? 'Pickup at the store' : `${p.entrega === 'uber' ? 'Uber Moto (customer pays) to' : `Shipping${MEDIO[p.entrega] || ''} to`} ${esc(p.localidad || (p.entrega === 'uber' ? 'address to confirm' : 'city to confirm'))}`}${p.regalo ? '<br><strong>It is a gift</strong>' : ''}${p.notas ? `<br>Note: ${esc(p.notas)}` : ''}</div>${p.carta ? `<div class="dato"><strong>Letter to write by hand</strong><p class="carta">${esc(p.carta)}</p></div>` : ''}
  <ul class="items">${p.pedido_items.map(i => `<li><span>${i.cantidad} x ${esc(i.nombre)}${i.detalle ? `<small>${esc(i.detalle)}</small>` : ''}</span><span class="num">${plata(i.precio * i.cantidad)}</span>${nuevo && p.pedido_items.length > 1 ? `<button type="button" class="txt" data-quitar="${i.id}" aria-label="Remove ${esc(i.nombre)}">Remove</button>` : ''}</li>`).join('')}</ul>
  ${p.pide_descuento ? `<div class="dato">${prev ? `Second order: ${prev} paid ${prev === 1 ? 'order' : 'orders'} with this WhatsApp number.` : 'Asked for the 15% second-order discount, but there are no paid orders with this WhatsApp number.'}${nuevo ? ` <button type="button" class="txt" data-a="${p.descuento ? 'sindesc' : 'condesc'}">${p.descuento ? 'Remove discount' : 'Apply 15%'}</button>` : ''}</div>` : ''}
  <div class="tot"><span>Products</span><span class="num">${plata(p.total_productos)}</span>${p.descuento ? `<span>15% off</span><span class="num">− ${plata(p.descuento)}</span>` : ''}${correo(p) ? `<label for="e${p.id}">Shipping</label>${nuevo || p.estado === 'esperando_pago' ? `<input id="e${p.id}" type="number" min="0" step="100" placeholder="To be set" value="${p.costo_envio ?? ''}" data-envio>` : `<span class="num">${p.costo_envio == null ? 'Separate' : plata(p.costo_envio)}</span>`}` : ''}<span class="fin">Total</span><span class="fin num">${plata(total(p))}</span></div>
  ${p.estado === 'pagado' && correo(p) ? `<label>Tracking number<input data-seg maxlength="80" value="${esc(p.seguimiento)}"></label>` : p.seguimiento ? `<p>Tracking: ${esc(p.seguimiento)}</p>` : ''}
  <div class="acc">${acc}</div><details${p.nota_interna ? ' open' : ''}><summary>Internal note</summary><textarea data-nota maxlength="1000" aria-label="Internal note" placeholder="Only visible in the panel">${esc(p.nota_interna)}</textarea></details>
  ${['nuevo', 'esperando_pago', 'pagado'].includes(p.estado) ? '<button type="button" class="txt" data-a="cancelar">Cancel order</button>' : p.estado === 'cancelado' ? '<button type="button" class="txt" data-a="reabrir">Reopen order</button>' : ''}</article>`;
}
function tel(t) {
  let d = String(t || '').replace(/\D/g, '').replace(/^00/, '');
  if (d.startsWith('54')) d = d.slice(2).replace(/^9/, '');
  d = d.replace(/^0/, '');
  if (d.length === 12) for (const a of [2, 3, 4]) if (d.substr(a, 2) === '15') { d = d.slice(0, a) + d.slice(a + 2); break; }
  return '549' + d;
}
const wa = (p, t) => { if (DEMO) { preguntar('This is the WhatsApp message that would be sent:\n\n' + t); return; } window.open(`https://wa.me/${tel(p.whatsapp)}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); };
const pago = () => [['Bank alias', 'alias'], ['CBU or CVU', 'cbu'], ['Account holder', 'titular'], ['Bank', 'banco']].filter(x => AJ[x[1]]).map(x => `${x[0]}: ${AJ[x[1]]}`).join('\n');
async function cambiar(p, c) { try { await datos.pedido(p.id, c); Object.assign(p, c); return true; } catch { avisar('Could not save the change.'); return false; } }
const desc15 = p => Math.round(p.pedido_items.filter(i => i.nombre !== 'Gift card').reduce((s, i) => s + i.precio * i.cantidad, 0) * .15);
$('#lista').onclick = async e => {
  const t = e.target.closest('button'); if (!t) return;
  const p = PED.find(x => x.id === +t.closest('.ped').dataset.id), a = t.dataset.a, yo = new Date().toISOString(), nom = p.cliente.trim().split(/\s+/)[0];
  if (t.dataset.quitar) {
    const i = p.pedido_items.find(x => x.id === +t.dataset.quitar); if (!await preguntar(`Remove ${i.nombre} from order ${p.codigo}?`)) return;
    try { await datos.quitar(i.id); } catch { return avisar('Could not remove it.'); }
    p.pedido_items = p.pedido_items.filter(x => x !== i); await cambiar(p, { total_productos: p.pedido_items.reduce((s, x) => s + x.precio * x.cantidad, 0), descuento: p.descuento ? desc15(p) : 0 });
  }
  if (a === 'sindesc') await cambiar(p, { descuento: 0 });
  if (a === 'condesc') await cambiar(p, { descuento: desc15(p) });
  if (a === 'confirmar') {
    const falta = [correo(p) && p.costo_envio == null && 'You have not entered the shipping cost.', !pago() && 'You have not entered the bank details in Settings yet.'].filter(Boolean);
    if (falta.length && !await preguntar(falta.join('\n') + '\nContinue anyway?')) return;
    wa(p, `Hi ${nom}! Your Aromagicare order ${p.codigo} is confirmed:\n\n${p.pedido_items.map(i => `• ${i.cantidad} x ${i.nombre}${i.detalle ? ` (${i.detalle})` : ''}`).join('\n')}\n\nProducts: ${plata(p.total_productos)}${p.descuento ? `\n15% off: − ${plata(p.descuento)}` : ''}${correo(p) ? (p.costo_envio == null ? '\nI will send you the shipping cost separately.' : `\nShipping: ${plata(p.costo_envio)}`) : ''}\nTotal to transfer: ${plata(total(p))}\n\n${p.entrega === 'retiro' ? `You can pick it up at ${AJ.retiro}.` : p.entrega === 'uber' ? `We will send it by Uber Moto to ${p.localidad || 'the address you give us'}. You pay for the ride, which is not included in the total.` : `We will ship it${MEDIO[p.entrega] || ''} to ${p.localidad || 'the address you give us'}.`}${pago() ? `\n\nBank transfer details:\n${pago()}` : ''}\n\nOnce you transfer, please send us the receipt here. Thank you!`);
    await cambiar(p, { estado: 'esperando_pago' });
  }
  if (a === 'recordar') wa(p, `Hi ${nom}! We are writing about your order ${p.codigo} (${plata(total(p))}). Were you able to make the transfer?${pago() ? `\n\n${pago()}` : ''}`);
  if (a === 'pagado') { wa(p, `We received your payment, ${nom}! We are preparing your order ${p.codigo}. We will let you know when ${p.entrega === 'retiro' ? 'it is ready for pickup' : 'it ships'}.`); await cambiar(p, { estado: 'pagado', pagado_el: yo }); }
  if (a === 'enviado') {
    const s = ($('[data-seg]', t.closest('.ped'))?.value || '').trim();
    wa(p, p.entrega === 'retiro' ? `${nom}, your order ${p.codigo} is ready! You can pick it up at ${AJ.retiro}. What day and time work for you?` : p.entrega === 'uber' ? `${nom}, your order ${p.codigo} is leaving by Uber Moto${p.localidad ? ` to ${p.localidad}` : ''}! Remember that you pay for the ride.` : `${nom}, your order ${p.codigo} is on its way${MEDIO[p.entrega] || ''}!${s ? `\nTracking number: ${s}` : ''}`);
    await cambiar(p, { estado: 'enviado', enviado_el: yo, seguimiento: s || null });
  }
  if (a === 'resena') { wa(p, `Hi ${nom}! How are you enjoying your candles? If you like, leave us a review here:\n${AJ.link_resena || ''}\n\nYou get 15% off your second order. Thank you for choosing us!`); await cambiar(p, { estado: 'resena_pedida', resena_pedida_el: yo }); }
  if (a === 'entregado') await cambiar(p, { estado: 'entregado' });
  if (a === 'hablar') wa(p, `Hi ${nom}! `);
  if (a === 'cancelar') { if (!await preguntar(`Cancel order ${p.codigo}? You can reopen it later.`)) return; await cambiar(p, { estado: 'cancelado' }); }
  if (a === 'reabrir') await cambiar(p, { estado: 'nuevo' });
  pintar();
};
$('#lista').onchange = async e => {
  const p = PED.find(x => x.id === +e.target.closest('.ped').dataset.id), d = e.target.dataset;
  if ('envio' in d) { await cambiar(p, { costo_envio: e.target.value === '' ? null : Math.max(0, Math.round(+e.target.value)) }); pintar(); }
  if ('nota' in d && await cambiar(p, { nota_interna: e.target.value.trim() || null })) avisar('Note saved.');
  if ('seg' in d) await cambiar(p, { seguimiento: e.target.value.trim() || null });
};
$('#chips').onclick = e => { const b = e.target.closest('button'); if (b) { filtro = b.dataset.f; $('#pbus').value = ''; pintar(); } };
$('#pbus').oninput = pintar; $('#recargar').onclick = async () => { if (await traer()) avisar('Orders refreshed.'); };
if (!DEMO) setInterval(() => { if (!$('#vApp').hidden && !document.hidden && !$('#dlg').open && !document.activeElement.matches('input,textarea,select')) traer(); }, 60000);

$('#mtipo').innerHTML = '<option value="">All products</option>' + Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
function pintarProds() {
  const q = llano($('#qprod').value.trim());
  $('#prods').innerHTML = PROD.filter(p => llano(p.nombre + ' ' + TIPOS[p.tipo]).includes(q)).map(p => `<div class="pr" data-id="${esc(p.id)}">${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : '<i></i>'}<div><strong>${esc(p.nombre)}</strong><small>${TIPOS[p.tipo]}</small></div><input type="number" min="1" step="100" value="${p.precio}" data-k="precio" aria-label="Price of ${esc(p.nombre)}">${p.tipo === 'extra' ? '<span></span>' : `<select data-k="estado" aria-label="Status of ${esc(p.nombre)}">${[['disponible', 'Available'], ['agotado', 'Sold out'], ['oculto', 'Hidden']].map(([k, t]) => `<option value="${k}"${k === p.estado ? ' selected' : ''}>${t}</option>`).join('')}</select>`}<span class="ok" role="status"></span></div>`).join('') || '<p>No products with that name.</p>';
}
$('#qprod').oninput = pintarProds;
$('#prods').onchange = async e => {
  const f = e.target.closest('.pr'), p = PROD.find(x => x.id === f.dataset.id), k = e.target.dataset.k, v = k === 'precio' ? Math.round(+e.target.value) : e.target.value;
  if (k === 'precio' && !(v > 0 && v <= 5000000)) { avisar('The price must be greater than zero.'); e.target.value = p.precio; return; }
  try { await datos.producto(p.id, { [k]: v }); p[k] = v; $('.ok', f).textContent = 'Saved'; setTimeout(() => $('.ok', f).textContent = '', 1800); } catch { avisar('Could not save.'); e.target.value = p[k]; }
};
$('#fmasa').onsubmit = async e => {
  e.preventDefault(); const por = +$('#mpor').value, l = PROD.filter(p => !$('#mtipo').value || p.tipo === $('#mtipo').value); if (!por || !l.length) return;
  const nuevo = p => Math.max(100, Math.round(p.precio * (1 + por / 100) / 100) * 100);
  if (!await preguntar(`${por > 0 ? 'Raise' : 'Lower'} the price of ${l.length} products by ${Math.abs(por)}%.\nExample: ${l[0].nombre} goes from ${plata(l[0].precio)} to ${plata(nuevo(l[0]))}.`)) return;
  const r = await Promise.allSettled(l.map(async p => { const v = nuevo(p); await datos.producto(p.id, { precio: v }); p.precio = v; })), mal = r.filter(x => x.status === 'rejected').length;
  $('#mpor').value = ''; pintarProds(); avisar(mal ? `${mal} prices could not be changed. Please check them.` : `Done: ${l.length} prices changed.`);
};

const COMUN = { caja: 1, viruta: 80, cinta: 1.5, tarjeta: 1, cuidados: 1 };
const INSUMOS = { caja: ['Cardboard box with lid', 'pcs'], viruta: ['Paper shred', 'g'], cinta: ['Fabric ribbon', 'm'], tarjeta: ['Box card (printed)', 'pcs'], cuidados: ['Care card (printed)', 'pcs'],
  naranja: ['Dried orange', 'slices'], anis: ['Star anise', 'pcs'], canela: ['Cinnamon sticks', 'pcs'], eucalipto: ['Dried eucalyptus', 'sprigs'], ramo: ['Dried flower sprig', 'pcs'], hilo: ['Rustic twine', 'm'],
  palo: ['Palo santo', 'sticks'], salvia: ['Sage bundle', 'pcs'], cuarzo: ['Quartz crystal', 'pcs'], sahumerio: ['Incense', 'sticks'], fosforos: ['Boxed matches', 'pcs'], fosfrasco: ['Matches in a jar with striker', 'pcs'],
  cuaderno: ['Linen-covered notebook', 'pcs'], lapdor: ['Gold pen', 'pcs'], lapmad: ['Wooden pen', 'pcs'], plato: ['Ceramic plate', 'pcs'], bolsita: ['Fabric pouch', 'pcs'], sales: ['Bath salts with flowers, in a jar', 'pcs'], cuchara: ['Wooden spoon', 'pcs'],
  candelabro: ['Metal candle holder', 'pcs'], servilleta: ['Cloth napkin', 'pcs'], posavasos: ['Coasters', 'pcs'], cafe: ['Coffee beans, small bag', 'pcs'], taza: ['Ceramic mug', 'pcs'], bombones: ['Box of 4 chocolates', 'pcs'], bandeja: ['Stone tray', 'pcs'], pano: ['Cloth', 'pcs'], notas: ['Scent notes card', 'pcs'] };
const RUBRO = [['Packaging and print', 'caja viruta cinta hilo tarjeta cuidados notas'], ['Dried decorations', 'naranja anis canela eucalipto ramo'], ['Rituals', 'palo salvia cuarzo sahumerio fosforos fosfrasco'], ['Gifts and stationery', 'cuaderno lapdor lapmad plato bolsita cuchara candelabro servilleta posavasos taza bandeja pano'], ['Bath and food', 'sales cafe bombones']];
const RECETA = { navidad: ['Christmas', { naranja: 2, anis: 3, canela: 2, hilo: .3 }], 'anio-nuevo': ['New Year', { cuaderno: 1, lapdor: 1, salvia: 1, palo: 4, naranja: 3, anis: 2, eucalipto: 2, hilo: 1.2 }], limpieza: ['Energy Cleansing', { palo: 4, salvia: 1, cuarzo: 1, fosforos: 1, eucalipto: 1, hilo: .3 }],
  hogar: ['Home Cleansing', { plato: 1, salvia: 1, palo: 3, bolsita: 1, naranja: 2, anis: 4, canela: 2, eucalipto: 2, hilo: .6 }], cumple: ['Birthday', { fosfrasco: 1, ramo: 1, naranja: 2, anis: 3 }], corporativo: ['Corporate Thank-You', { cuaderno: 1, lapmad: 1, palo: 4, naranja: 3, anis: 2, eucalipto: 1, hilo: 1.2 }],
  spa: ['Aromatic Bath and Spa', { sales: 1, cuchara: 1, bolsita: 1, eucalipto: 2, anis: 1 }], brindis: ['Toast and Table', { candelabro: 2, servilleta: 2, posavasos: 2, naranja: 2, canela: 2, anis: 1 }], cafe: ['Coffee and Conversation', { cafe: 1, taza: 1, bombones: 1, fosforos: 1 }], arte: ['Sculptural', { bandeja: 1, sahumerio: 8, pano: 1, notas: 1, hilo: .3 }], armar: ['Build your box', {}] };
let CANT = {}; try { CANT = JSON.parse(localStorage.getItem('aromagicare-compras')) || {}; } catch {}
const cuantos = k => CANT[k] ?? 5;
$('#cbox').innerHTML = Object.entries(RECETA).map(([k, [n]]) => `<label>${n}<input type="number" min="0" max="999" inputmode="numeric" data-box="${k}" value="${cuantos(k)}"></label>`).join('');
function compras() {
  const t = {}; Object.entries(RECETA).forEach(([k, [, r]]) => Object.entries({ ...COMUN, ...r }).forEach(([i, c]) => t[i] = (t[i] || 0) + c * cuantos(k)));
  const cant = i => { const v = t[i], u = INSUMOS[i][1]; return u === 'g' && v >= 1000 ? `${(v / 1000).toLocaleString('en-US')} kg` : `${(u === 'm' ? Math.ceil(v) : v).toLocaleString('en-US')} ${u}`; };
  return RUBRO.map(([n, l]) => [n, l.split(' ').filter(i => t[i]).map(i => [INSUMOS[i][0], cant(i)])]).filter(x => x[1].length);
}
const pintarCompras = () => { $('#clista').innerHTML = compras().map(([n, l]) => `<div class="caja"><h3>${n}</h3><ul>${l.map(([a, b]) => `<li><label><input type="checkbox"><span>${a}</span></label><span class="num">${b}</span></li>`).join('')}</ul></div>`).join('') || '<p>Enter at least one box.</p>'; };
$('#cbox').oninput = e => { CANT[e.target.dataset.box] = Math.max(0, Math.min(999, Math.floor(+e.target.value || 0))); try { localStorage.setItem('aromagicare-compras', JSON.stringify(CANT)); } catch {} pintarCompras(); };
$('#ccero').onclick = () => { Object.keys(RECETA).forEach(k => CANT[k] = 0); $$('#cbox input').forEach(i => i.value = 0); try { localStorage.setItem('aromagicare-compras', JSON.stringify(CANT)); } catch {} pintarCompras(); };
$('#ccopiar').onclick = async () => { try { await navigator.clipboard.writeText('Supplies for the boxes\n' + compras().map(([n, l]) => `\n${n}\n${l.map(x => `- ${x[0]}: ${x[1]}`).join('\n')}`).join('\n')); avisar('List copied. Paste it wherever you like.'); } catch { avisar('Could not copy.'); } };
pintarCompras();

$('#faj').onsubmit = async e => { e.preventDefault(); const o = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()])); try { await datos.guardarAjustes(o); Object.assign(AJ, o); $('#faj .msg').textContent = 'Saved.'; } catch { $('#faj .msg').textContent = 'Could not save.'; } };
$('#fpass').onsubmit = async e => { e.preventDefault(); const m = $('#fpass .msg'); if ($('#p1').value !== $('#p2').value) return m.textContent = 'The passwords do not match.'; const { error } = await db.auth.updateUser({ password: $('#p1').value }); m.textContent = error ? 'Could not change it. Try another one.' : 'Password changed.'; if (!error) e.target.reset(); };
$('#copia').onclick = async () => { try { const o = { creado: new Date().toISOString(), pedidos: await datos.pedidos(), productos: await datos.productos(), ajustes: await datos.ajustes() }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })); a.download = `aromagicare-backup-${o.creado.slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); } catch { avisar('Could not prepare the backup.'); } };

arrancar();
