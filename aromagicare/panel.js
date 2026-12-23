const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const DEMO = !SB, db = DEMO ? null : supabase.createClient(SB, SBKEY);
const plata = n => '$ ' + Math.round(n || 0).toLocaleString('es-AR');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const llano = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const EST = { nuevo: ['Nuevo', 'Nuevos'], esperando_pago: ['Esperando pago', 'Esperando pago'], pagado: ['Pagado', 'Pagados'], enviado: ['Enviado', 'Enviados'], resena_pedida: ['Reseña pedida', 'Reseña pedida'], entregado: ['Entregado', 'Entregados'], cancelado: ['Cancelado', 'Cancelados'] };
const COBRADO = ['pagado', 'enviado', 'resena_pedida', 'entregado'];
const TIPOS = { pedido: 'Piezas de estudio', escultural: 'Velas esculturales', frasco: 'Velas en frasco', box: 'Boxes', coleccion: 'Colecciones', extra: 'Suscripción y caja', adicional: 'Adicionales para el box' };
let PED = [], PROD = [], AJ = {}, filtro = 'nuevo';

function avisar(t) { const a = $('#aviso'); a.textContent = t; clearTimeout(avisar.t); avisar.t = setTimeout(() => a.textContent = '', 4000); }
const preguntar = t => new Promise(si => { const d = $('#dlg'); let r = false; $('p', d).textContent = t; $('[data-ok]', d).onclick = () => { r = true; d.close(); }; $('[data-no]', d).onclick = () => d.close(); d.onclose = () => si(r); d.showModal(); });

// Datos: la base real o, sin conectar, ejemplos en memoria
const real = q => q.then(({ data, error }) => { if (error) throw error; return data; });
const datos = DEMO ? {
  async pedidos() {
    const hace = h => new Date(Date.now() - h * 36e5).toISOString(), it = (id, nombre, precio, cantidad = 1, detalle = '') => ({ id, nombre, precio, cantidad, detalle });
    const p = (id, codigo, cliente, estado, h, items, x = {}) => { const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0); return { id, codigo, cliente, whatsapp: '000000000' + id, estado, creado: hace(h), entrega: 'retiro', total_productos: total, descuento: x.pide_descuento ? Math.round(total * .15) : 0, costo_envio: null, pedido_items: items, ...x }; };
    return [p(1, 'AR-EJ7K2', 'Clienta de ejemplo', 'nuevo', 1, [it(1, 'Box Navidad', 25000, 2), it(2, 'Busto con velo', 16000, 1, 'color crema, aroma Sándalo')], { regalo: true, notas: '¿Puede ir con moño bordó?', carta: '¡Felicidades por tu nuevo trabajo! Estamos muy orgullosas de vos.\nTe amamos, tu familia.' }),
      p(2, 'AR-EJ4M9', 'Cliente de prueba', 'nuevo', 5, [it(3, 'Pilar de ondas', 13000, 2, 'color bordó')], { entrega: 'encomienda', localidad: 'Villa Carlos Paz, Córdoba', pide_descuento: true, whatsapp: '0000000005' }),
      p(3, 'AR-EJ8T3', 'Ejemplo tres', 'esperando_pago', 26, [it(4, 'Box Año Nuevo', 61000)]),
      p(4, 'AR-EJ2W6', 'Ejemplo cuatro', 'pagado', 40, [it(5, 'Colección Perlas y flor', 26000)], { entrega: 'andreani', localidad: 'Rosario, Santa Fe', costo_envio: 7000, pagado_el: hace(30) }),
      p(5, 'AR-EJ5P1', 'Cliente de prueba', 'entregado', 90, [it(6, 'Venus', 14000)], { pagado_el: hace(80) })];
  },
  async pedido() {}, async quitar() {}, async producto() {}, async ajustes() { return { retiro: 'Duarte Quirós 609, Córdoba', link_resena: 'https://www.shinecba.com/aromagicare/#resenas' }; }, async guardarAjustes() {},
  async productos() { const d = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html'); return JSON.parse($('#datos', d).textContent).concat(JSON.parse($('#datosmod', d).textContent).adicionales).map(p => ({ id: p.id, nombre: p.n, tipo: p.tipo, precio: p.precio, estado: 'disponible', foto: p.img })).concat([{ id: 'suscripcion', nombre: 'Suscripción mensual', tipo: 'extra', precio: 13500, estado: 'disponible', foto: 'img/suscripcion.webp' }, { id: 'caja', nombre: 'Caja y tarjeta (Armá tu box)', tipo: 'extra', precio: 8000, estado: 'disponible' }]); }
} : {
  pedidos: () => real(db.from('pedidos').select('*, pedido_items(id,nombre,detalle,precio,cantidad)').order('creado', { ascending: false }).limit(1000)),
  // .select() confirma que la fila realmente cambió
  pedido: async (id, c) => { if (!(await real(db.from('pedidos').update(c).eq('id', id).select('id'))).length) throw Error('sin cambios'); },
  quitar: async id => { if (!(await real(db.from('pedido_items').delete().eq('id', id).select('id'))).length) throw Error('sin cambios'); },
  producto: async (id, c) => { if (!(await real(db.from('productos').update(c).eq('id', id).select('id'))).length) throw Error('sin cambios'); },
  productos: () => real(db.from('productos').select('*').order('orden')),
  ajustes: async () => Object.fromEntries((await real(db.from('ajustes').select('*'))).map(x => [x.clave, x.valor || ''])),
  guardarAjustes: o => real(db.from('ajustes').upsert(Object.entries(o).map(([clave, valor]) => ({ clave, valor }))))
};

// Ingreso
let factor = null;
const vista = v => { ['vLogin', 'vMfa', 'vNo', 'vApp'].forEach(x => $('#' + x).hidden = x !== v); $('#salir').hidden = DEMO || v === 'vLogin'; };
async function arrancar() {
  if (DEMO) { $('#prueba').hidden = false; $('#fpass').hidden = true; } else {
    const { data: { session } } = await db.auth.getSession(); if (!session) return vista('vLogin');
    $('#quien').textContent = session.user.email;
    const { data: esta, error } = await db.rpc('en_lista_admin'); if (error) { vista('vLogin'); return avisar('No se pudo conectar. Probá de nuevo.'); }
    if (!esta) return vista('vNo');
    const { data: n } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (n?.currentLevel !== 'aal2') return codigo(n?.nextLevel === 'aal2');
  }
  vista('vApp');
  try { AJ = await datos.ajustes(); for (const e of $('#faj').elements) if (e.name) e.value = AJ[e.name] || ''; } catch { avisar('No se pudieron cargar los ajustes.'); }
  await traer();
}
async function codigo(tiene) {
  vista('vMfa'); $('#mqr').hidden = tiene;
  const { data: f, error: e1 } = await db.auth.mfa.listFactors(); if (e1) return $('#fMfa .msg').textContent = 'No se pudo conectar. Recargá la página.';
  if (tiene) { factor = f.totp[0].id; $('#mtxt').textContent = 'Abrí tu app autenticadora y escribí el código de Aromagicare.'; }
  else {
    for (const x of f.all.filter(x => x.status !== 'verified')) await db.auth.mfa.unenroll({ factorId: x.id });
    const { data, error } = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Panel Aromagicare', issuer: 'Aromagicare' });
    if (error) return $('#fMfa .msg').textContent = 'No se pudo preparar el código. Recargá la página.';
    factor = data.id; $('#mtit').textContent = 'Activá el código de seguridad'; $('#mtxt').textContent = 'Es una sola vez. Instalá Google Authenticator, tocá +, escaneá este QR y escribí el código que aparece.';
    $('#mimg').src = data.totp.qr_code; $('#msec').textContent = data.totp.secret;
  }
  $('#mcod').focus();
}
$('#fLogin').onsubmit = async e => { e.preventDefault(); const m = $('#fLogin .msg'); m.textContent = 'Entrando…'; const { error } = await db.auth.signInWithPassword({ email: $('#lmail').value.trim(), password: $('#lpass').value }); m.textContent = error ? 'El mail o la contraseña no coinciden.' : ''; if (!error) arrancar(); };
$('#blink').onclick = async () => { const m = $('#fLogin .msg'), email = $('#lmail').value.trim(); if (!email) return m.textContent = 'Escribí tu mail primero.'; const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.href.split('#')[0] } }); m.textContent = error ? 'No se pudo mandar el link. Esperá un rato y probá de nuevo.' : 'Listo: revisá tu mail y tocá el link.'; };
$('#fMfa').onsubmit = async e => { e.preventDefault(); const m = $('#fMfa .msg'); m.textContent = 'Verificando…'; const { error } = await db.auth.mfa.challengeAndVerify({ factorId: factor, code: $('#mcod').value.replace(/\D/g, '') }); m.textContent = error ? 'El código no coincide o venció. Probá con el que aparece ahora.' : ''; if (!error) arrancar(); };
$('#salir').onclick = async () => { await db.auth.signOut(); location.reload(); };

$('#tabs').onclick = async e => {
  const v = e.target.dataset.v; if (!v) return;
  $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); ['pedidos', 'precios', 'compras', 'ajustes'].forEach(x => $('#' + x).hidden = x !== v);
  if (v === 'precios' && !PROD.length) try { PROD = await datos.productos(); pintarProds(); } catch { avisar('No se pudieron cargar los productos.'); }
};

// Pedidos
async function traer() { try { PED = await datos.pedidos(); pintar(); return true; } catch { avisar('No se pudieron cargar los pedidos.'); } }
const correo = p => !['retiro', 'uber'].includes(p.entrega), MEDIO = { andreani: ' por Andreani', encomienda: ' por encomienda desde Alta Córdoba' }; // lo que lleva costo de envío y seguimiento
const total = p => p.total_productos - p.descuento + (p.costo_envio || 0);
// Compara los últimos 8 dígitos: el mismo número puede venir con o sin 54, 9 o 15
const previas = p => PED.filter(o => o.id !== p.id && o.creado < p.creado && COBRADO.includes(o.estado) && String(o.whatsapp).slice(-8) === String(p.whatsapp).slice(-8)).length;
function pintar() {
  const q = llano($('#pbus').value.trim()), n = {}; PED.forEach(p => n[p.estado] = (n[p.estado] || 0) + 1);
  const hoy = new Date(), mes = PED.filter(p => COBRADO.includes(p.estado) && p.pagado_el && new Date(p.pagado_el).getMonth() === hoy.getMonth() && new Date(p.pagado_el).getFullYear() === hoy.getFullYear());
  $('#resumen').innerHTML = [['Para responder', n.nuevo || 0], ['Para preparar', n.pagado || 0], ['Cobrado este mes', plata(mes.reduce((s, p) => s + total(p), 0))]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#chips').innerHTML = Object.entries(EST).map(([k, v]) => `<button type="button" data-f="${k}" aria-pressed="${k === filtro}">${v[1]}<span>${n[k] || 0}</span></button>`).join('') + `<button type="button" data-f="todos" aria-pressed="${filtro === 'todos'}">Todos<span>${PED.length}</span></button>`;
  const l = PED.filter(p => q ? llano([p.codigo, p.cliente, p.whatsapp].join(' ')).includes(q) : filtro === 'todos' || p.estado === filtro);
  $('#nada').hidden = l.length > 0; $('#lista').innerHTML = l.map(tarjeta).join('');
}
function tarjeta(p) {
  const f = new Date(p.creado), nuevo = p.estado === 'nuevo', b = (a, t, c = '') => `<button type="button" class="b ${c}" data-a="${a}">${t}</button>`, prev = previas(p);
  const acc = { nuevo: b('confirmar', 'Confirmar y pasar datos de pago'), esperando_pago: b('pagado', 'Recibí la transferencia') + b('recordar', 'Recordarle el pago', 'linea'), pagado: b('enviado', p.entrega === 'retiro' ? 'Avisar que está listo' : 'Avisar que salió'), enviado: b('resena', 'Pedir reseña') + b('entregado', 'Marcar entregado', 'linea') }[p.estado] || b('hablar', 'Escribirle', 'linea');
  return `<article class="ped" data-id="${p.id}"><div class="cab"><h2>${esc(p.codigo)}</h2><time>${f.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}, ${f.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</time><span class="est ${p.estado}">${EST[p.estado][0]}</span></div>
  <p><strong>${esc(p.cliente)}</strong><br><a href="https://wa.me/${tel(p.whatsapp)}" target="_blank" rel="noopener">${esc(p.whatsapp)}</a></p>
  <div class="dato">${p.entrega === 'retiro' ? 'Retira en el local' : `${p.entrega === 'uber' ? 'Uber Moto (lo paga el cliente) a' : `Envío${MEDIO[p.entrega] || ''} a`} ${esc(p.localidad || (p.entrega === 'uber' ? 'confirmar dirección' : 'confirmar localidad'))}`}${p.regalo ? '<br><strong>Es para regalo</strong>' : ''}${p.notas ? `<br>Nota: ${esc(p.notas)}` : ''}</div>${p.carta ? `<div class="dato"><strong>Carta para escribir a mano</strong><p class="carta">${esc(p.carta)}</p></div>` : ''}
  <ul class="items">${p.pedido_items.map(i => `<li><span>${i.cantidad} x ${esc(i.nombre)}${i.detalle ? `<small>${esc(i.detalle)}</small>` : ''}</span><span class="num">${plata(i.precio * i.cantidad)}</span>${nuevo && p.pedido_items.length > 1 ? `<button type="button" class="txt" data-quitar="${i.id}" aria-label="Quitar ${esc(i.nombre)}">Quitar</button>` : ''}</li>`).join('')}</ul>
  ${p.pide_descuento ? `<div class="dato">${prev ? `Segunda compra: tiene ${prev} ${prev === 1 ? 'pedido pagado' : 'pedidos pagados'} con este WhatsApp.` : 'Pidió el 15 % de segunda compra, pero no hay pedidos pagados con este WhatsApp.'}${nuevo ? ` <button type="button" class="txt" data-a="${p.descuento ? 'sindesc' : 'condesc'}">${p.descuento ? 'Quitar descuento' : 'Aplicar 15 %'}</button>` : ''}</div>` : ''}
  <div class="tot"><span>Productos</span><span class="num">${plata(p.total_productos)}</span>${p.descuento ? `<span>Descuento 15 %</span><span class="num">− ${plata(p.descuento)}</span>` : ''}${correo(p) ? `<label for="e${p.id}">Envío</label>${nuevo || p.estado === 'esperando_pago' ? `<input id="e${p.id}" type="number" min="0" step="100" placeholder="A definir" value="${p.costo_envio ?? ''}" data-envio>` : `<span class="num">${p.costo_envio == null ? 'Aparte' : plata(p.costo_envio)}</span>`}` : ''}<span class="fin">Total</span><span class="fin num">${plata(total(p))}</span></div>
  ${p.estado === 'pagado' && correo(p) ? `<label>Número de seguimiento<input data-seg maxlength="80" value="${esc(p.seguimiento)}"></label>` : p.seguimiento ? `<p>Seguimiento: ${esc(p.seguimiento)}</p>` : ''}
  <div class="acc">${acc}</div><details${p.nota_interna ? ' open' : ''}><summary>Nota interna</summary><textarea data-nota maxlength="1000" aria-label="Nota interna" placeholder="Solo se ve en el panel">${esc(p.nota_interna)}</textarea></details>
  ${['nuevo', 'esperando_pago', 'pagado'].includes(p.estado) ? '<button type="button" class="txt" data-a="cancelar">Cancelar pedido</button>' : p.estado === 'cancelado' ? '<button type="button" class="txt" data-a="reabrir">Reabrir pedido</button>' : ''}</article>`;
}
function tel(t) {
  let d = String(t || '').replace(/\D/g, '').replace(/^00/, '');
  if (d.startsWith('54')) d = d.slice(2).replace(/^9/, '');
  d = d.replace(/^0/, '');
  if (d.length === 12) for (const a of [2, 3, 4]) if (d.substr(a, 2) === '15') { d = d.slice(0, a) + d.slice(a + 2); break; }
  return '549' + d;
}
const wa = (p, t) => { if (DEMO) { preguntar('Así saldría el WhatsApp:\n\n' + t); return; } window.open(`https://wa.me/${tel(p.whatsapp)}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); };
const pago = () => [['Alias', 'alias'], ['CBU o CVU', 'cbu'], ['Titular', 'titular'], ['Banco', 'banco']].filter(x => AJ[x[1]]).map(x => `${x[0]}: ${AJ[x[1]]}`).join('\n');
async function cambiar(p, c) { try { await datos.pedido(p.id, c); Object.assign(p, c); return true; } catch { avisar('No se pudo guardar el cambio.'); return false; } }
const desc15 = p => Math.round(p.pedido_items.filter(i => i.nombre !== 'Tarjeta de regalo').reduce((s, i) => s + i.precio * i.cantidad, 0) * .15);
$('#lista').onclick = async e => {
  const t = e.target.closest('button'); if (!t) return;
  const p = PED.find(x => x.id === +t.closest('.ped').dataset.id), a = t.dataset.a, yo = new Date().toISOString(), nom = p.cliente.trim().split(/\s+/)[0];
  if (t.dataset.quitar) {
    const i = p.pedido_items.find(x => x.id === +t.dataset.quitar); if (!await preguntar(`¿Quitar ${i.nombre} del pedido ${p.codigo}?`)) return;
    try { await datos.quitar(i.id); } catch { return avisar('No se pudo quitar.'); }
    p.pedido_items = p.pedido_items.filter(x => x !== i); await cambiar(p, { total_productos: p.pedido_items.reduce((s, x) => s + x.precio * x.cantidad, 0), descuento: p.descuento ? desc15(p) : 0 });
  }
  if (a === 'sindesc') await cambiar(p, { descuento: 0 });
  if (a === 'condesc') await cambiar(p, { descuento: desc15(p) });
  if (a === 'confirmar') {
    const falta = [correo(p) && p.costo_envio == null && 'No cargaste el costo de envío.', !pago() && 'Todavía no cargaste los datos bancarios en Ajustes.'].filter(Boolean);
    if (falta.length && !await preguntar(falta.join('\n') + '\n¿Seguir igual?')) return;
    wa(p, `¡Hola ${nom}! Tu pedido ${p.codigo} de Aromagicare está confirmado:\n\n${p.pedido_items.map(i => `• ${i.cantidad} x ${i.nombre}${i.detalle ? ` (${i.detalle})` : ''}`).join('\n')}\n\nProductos: ${plata(p.total_productos)}${p.descuento ? `\nDescuento 15 %: − ${plata(p.descuento)}` : ''}${correo(p) ? (p.costo_envio == null ? '\nEl costo de envío te lo paso aparte.' : `\nEnvío: ${plata(p.costo_envio)}`) : ''}\nTotal a transferir: ${plata(total(p))}\n\n${p.entrega === 'retiro' ? `Lo retirás en ${AJ.retiro}.` : p.entrega === 'uber' ? `Te lo mandamos por Uber Moto a ${p.localidad || 'la dirección que nos pases'}. El viaje está a tu cargo y no está incluido en el total.` : `Te lo enviamos${MEDIO[p.entrega] || ''} a ${p.localidad || 'la dirección que nos pases'}.`}${pago() ? `\n\nDatos para la transferencia:\n${pago()}` : ''}\n\nCuando transfieras, mandanos el comprobante por acá. ¡Gracias!`);
    await cambiar(p, { estado: 'esperando_pago' });
  }
  if (a === 'recordar') wa(p, `¡Hola ${nom}! Te escribimos por tu pedido ${p.codigo} (${plata(total(p))}). ¿Pudiste hacer la transferencia?${pago() ? `\n\n${pago()}` : ''}`);
  if (a === 'pagado') { wa(p, `¡Recibimos tu pago, ${nom}! Ya preparamos tu pedido ${p.codigo}. Te avisamos cuando ${p.entrega === 'retiro' ? 'esté listo para retirar' : 'salga'}.`); await cambiar(p, { estado: 'pagado', pagado_el: yo }); }
  if (a === 'enviado') {
    const s = ($('[data-seg]', t.closest('.ped'))?.value || '').trim();
    wa(p, p.entrega === 'retiro' ? `¡${nom}, tu pedido ${p.codigo} está listo! Podés retirarlo en ${AJ.retiro}. ¿Qué día y horario te queda bien?` : p.entrega === 'uber' ? `¡${nom}, tu pedido ${p.codigo} ya sale por Uber Moto${p.localidad ? ` a ${p.localidad}` : ''}! Acordate de que el viaje está a tu cargo.` : `¡${nom}, tu pedido ${p.codigo} ya salió${MEDIO[p.entrega] || ''}!${s ? `\nNúmero de seguimiento: ${s}` : ''}`);
    await cambiar(p, { estado: 'enviado', enviado_el: yo, seguimiento: s || null });
  }
  if (a === 'resena') { wa(p, `¡Hola ${nom}! ¿Cómo te fue con tus velas? Si querés, dejanos tu opinión acá:\n${AJ.link_resena || ''}\n\nEn tu segunda compra tenés 15 % de descuento. ¡Gracias por elegirnos!`); await cambiar(p, { estado: 'resena_pedida', resena_pedida_el: yo }); }
  if (a === 'entregado') await cambiar(p, { estado: 'entregado' });
  if (a === 'hablar') wa(p, `¡Hola ${nom}! `);
  if (a === 'cancelar') { if (!await preguntar(`¿Cancelar el pedido ${p.codigo}? Después lo podés reabrir.`)) return; await cambiar(p, { estado: 'cancelado' }); }
  if (a === 'reabrir') await cambiar(p, { estado: 'nuevo' });
  pintar();
};
$('#lista').onchange = async e => {
  const p = PED.find(x => x.id === +e.target.closest('.ped').dataset.id), d = e.target.dataset;
  if ('envio' in d) { await cambiar(p, { costo_envio: e.target.value === '' ? null : Math.max(0, Math.round(+e.target.value)) }); pintar(); }
  if ('nota' in d && await cambiar(p, { nota_interna: e.target.value.trim() || null })) avisar('Nota guardada.');
  if ('seg' in d) await cambiar(p, { seguimiento: e.target.value.trim() || null });
};
$('#chips').onclick = e => { const b = e.target.closest('button'); if (b) { filtro = b.dataset.f; $('#pbus').value = ''; pintar(); } };
$('#pbus').oninput = pintar; $('#recargar').onclick = async () => { if (await traer()) avisar('Pedidos actualizados.'); };
if (!DEMO) setInterval(() => { if (!$('#vApp').hidden && !document.hidden && !$('#dlg').open && !document.activeElement.matches('input,textarea,select')) traer(); }, 60000);

// Precios y stock
$('#mtipo').innerHTML = '<option value="">Todos los productos</option>' + Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
function pintarProds() {
  const q = llano($('#qprod').value.trim());
  $('#prods').innerHTML = PROD.filter(p => llano(p.nombre + ' ' + TIPOS[p.tipo]).includes(q)).map(p => `<div class="pr" data-id="${esc(p.id)}">${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : '<i></i>'}<div><strong>${esc(p.nombre)}</strong><small>${TIPOS[p.tipo]}</small></div><input type="number" min="1" step="100" value="${p.precio}" data-k="precio" aria-label="Precio de ${esc(p.nombre)}">${p.tipo === 'extra' ? '<span></span>' : `<select data-k="estado" aria-label="Estado de ${esc(p.nombre)}">${[['disponible', 'Disponible'], ['agotado', 'Agotado'], ['oculto', 'Oculto']].map(([k, t]) => `<option value="${k}"${k === p.estado ? ' selected' : ''}>${t}</option>`).join('')}</select>`}<span class="ok" role="status"></span></div>`).join('') || '<p>No hay productos con ese nombre.</p>';
}
$('#qprod').oninput = pintarProds;
$('#prods').onchange = async e => {
  const f = e.target.closest('.pr'), p = PROD.find(x => x.id === f.dataset.id), k = e.target.dataset.k, v = k === 'precio' ? Math.round(+e.target.value) : e.target.value;
  if (k === 'precio' && !(v > 0 && v <= 5000000)) { avisar('El precio tiene que ser mayor que cero.'); e.target.value = p.precio; return; }
  try { await datos.producto(p.id, { [k]: v }); p[k] = v; $('.ok', f).textContent = 'Guardado'; setTimeout(() => $('.ok', f).textContent = '', 1800); } catch { avisar('No se pudo guardar.'); e.target.value = p[k]; }
};
$('#fmasa').onsubmit = async e => {
  e.preventDefault(); const por = +$('#mpor').value, l = PROD.filter(p => !$('#mtipo').value || p.tipo === $('#mtipo').value); if (!por || !l.length) return;
  const nuevo = p => Math.max(100, Math.round(p.precio * (1 + por / 100) / 100) * 100);
  if (!await preguntar(`${por > 0 ? 'Subir' : 'Bajar'} ${Math.abs(por)} % el precio de ${l.length} productos.\nEjemplo: ${l[0].nombre} pasa de ${plata(l[0].precio)} a ${plata(nuevo(l[0]))}.`)) return;
  const r = await Promise.allSettled(l.map(async p => { const v = nuevo(p); await datos.producto(p.id, { precio: v }); p.precio = v; })), mal = r.filter(x => x.status === 'rejected').length;
  $('#mpor').value = ''; pintarProds(); avisar(mal ? `${mal} precios no se pudieron cambiar. Revisalos.` : `Listo: ${l.length} precios cambiados.`);
};

// Compras: lo que lleva cada box además de las velas, según las fotos y la lista de la tienda
const COMUN = { caja: 1, viruta: 80, cinta: 1.5, tarjeta: 1, cuidados: 1 };
const INSUMOS = { caja: ['Caja de cartón con tapa', 'u.'], viruta: ['Viruta de papel', 'g'], cinta: ['Cinta de tela', 'm'], tarjeta: ['Tarjeta del box (imprenta)', 'u.'], cuidados: ['Tarjeta de cuidados (imprenta)', 'u.'],
  naranja: ['Naranja seca', 'rodajas'], anis: ['Anís estrellado', 'u.'], canela: ['Canela en rama', 'u.'], eucalipto: ['Eucalipto seco', 'ramitas'], ramo: ['Ramito de flores secas', 'u.'], hilo: ['Hilo rústico', 'm'],
  palo: ['Palo santo', 'palitos'], salvia: ['Atado de salvia', 'u.'], cuarzo: ['Cristal de cuarzo', 'u.'], sahumerio: ['Sahumerios', 'varillas'], fosforos: ['Fósforos en caja', 'u.'], fosfrasco: ['Fósforos en frasco con raspador', 'u.'],
  cuaderno: ['Cuaderno con tapa de lino', 'u.'], lapdor: ['Lapicera dorada', 'u.'], lapmad: ['Lapicera de madera', 'u.'], plato: ['Plato de cerámica', 'u.'], bolsita: ['Bolsita de tela', 'u.'], sales: ['Sales de baño con flores, en frasco', 'u.'], cuchara: ['Cuchara de madera', 'u.'],
  candelabro: ['Candelabro de metal', 'u.'], servilleta: ['Servilleta de tela', 'u.'], posavasos: ['Posavasos', 'u.'], cafe: ['Café en grano, bolsa chica', 'u.'], taza: ['Taza de cerámica', 'u.'], bombones: ['Caja de 4 bombones', 'u.'], bandeja: ['Bandeja de piedra', 'u.'], pano: ['Paño de tela', 'u.'], notas: ['Tarjeta de notas del aroma', 'u.'] };
const RUBRO = [['Packaging e imprenta', 'caja viruta cinta hilo tarjeta cuidados notas'], ['Decoración seca', 'naranja anis canela eucalipto ramo'], ['Rituales', 'palo salvia cuarzo sahumerio fosforos fosfrasco'], ['Regalería y papelería', 'cuaderno lapdor lapmad plato bolsita cuchara candelabro servilleta posavasos taza bandeja pano'], ['Baño y comestibles', 'sales cafe bombones']];
const RECETA = { navidad: ['Navidad', { naranja: 2, anis: 3, canela: 2, hilo: .3 }], 'anio-nuevo': ['Año Nuevo', { cuaderno: 1, lapdor: 1, salvia: 1, palo: 4, naranja: 3, anis: 2, eucalipto: 2, hilo: 1.2 }], limpieza: ['Limpieza energética', { palo: 4, salvia: 1, cuarzo: 1, fosforos: 1, eucalipto: 1, hilo: .3 }],
  hogar: ['Limpieza del hogar', { plato: 1, salvia: 1, palo: 3, bolsita: 1, naranja: 2, anis: 4, canela: 2, eucalipto: 2, hilo: .6 }], cumple: ['Cumpleaños', { fosfrasco: 1, ramo: 1, naranja: 2, anis: 3 }], corporativo: ['Agradecimiento corporativo', { cuaderno: 1, lapmad: 1, palo: 4, naranja: 3, anis: 2, eucalipto: 1, hilo: 1.2 }],
  spa: ['Baño aromático y spa', { sales: 1, cuchara: 1, bolsita: 1, eucalipto: 2, anis: 1 }], brindis: ['Brindis y mesa', { candelabro: 2, servilleta: 2, posavasos: 2, naranja: 2, canela: 2, anis: 1 }], cafe: ['Café y sobremesa', { cafe: 1, taza: 1, bombones: 1, fosforos: 1 }], arte: ['Escultórico', { bandeja: 1, sahumerio: 8, pano: 1, notas: 1, hilo: .3 }], armar: ['Armá tu box', {}] };
let CANT = {}; try { CANT = JSON.parse(localStorage.getItem('aromagicare-compras')) || {}; } catch {}
const cuantos = k => CANT[k] ?? 5;
$('#cbox').innerHTML = Object.entries(RECETA).map(([k, [n]]) => `<label>${n}<input type="number" min="0" max="999" inputmode="numeric" data-box="${k}" value="${cuantos(k)}"></label>`).join('');
function compras() {
  const t = {}; Object.entries(RECETA).forEach(([k, [, r]]) => Object.entries({ ...COMUN, ...r }).forEach(([i, c]) => t[i] = (t[i] || 0) + c * cuantos(k)));
  const cant = i => { const v = t[i], u = INSUMOS[i][1]; return u === 'g' && v >= 1000 ? `${(v / 1000).toLocaleString('es-AR')} kg` : `${(u === 'm' ? Math.ceil(v) : v).toLocaleString('es-AR')} ${u}`; };
  return RUBRO.map(([n, l]) => [n, l.split(' ').filter(i => t[i]).map(i => [INSUMOS[i][0], cant(i)])]).filter(x => x[1].length);
}
const pintarCompras = () => { $('#clista').innerHTML = compras().map(([n, l]) => `<div class="caja"><h3>${n}</h3><ul>${l.map(([a, b]) => `<li><label><input type="checkbox"><span>${a}</span></label><span class="num">${b}</span></li>`).join('')}</ul></div>`).join('') || '<p>Poné al menos un box.</p>'; };
$('#cbox').oninput = e => { CANT[e.target.dataset.box] = Math.max(0, Math.min(999, Math.floor(+e.target.value || 0))); try { localStorage.setItem('aromagicare-compras', JSON.stringify(CANT)); } catch {} pintarCompras(); };
$('#ccero').onclick = () => { Object.keys(RECETA).forEach(k => CANT[k] = 0); $$('#cbox input').forEach(i => i.value = 0); try { localStorage.setItem('aromagicare-compras', JSON.stringify(CANT)); } catch {} pintarCompras(); };
$('#ccopiar').onclick = async () => { try { await navigator.clipboard.writeText('Compras para los boxes\n' + compras().map(([n, l]) => `\n${n}\n${l.map(x => `- ${x[0]}: ${x[1]}`).join('\n')}`).join('\n')); avisar('Lista copiada. Pegala donde quieras.'); } catch { avisar('No se pudo copiar.'); } };
pintarCompras();

// Ajustes
$('#faj').onsubmit = async e => { e.preventDefault(); const o = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()])); try { await datos.guardarAjustes(o); Object.assign(AJ, o); $('#faj .msg').textContent = 'Guardado.'; } catch { $('#faj .msg').textContent = 'No se pudo guardar.'; } };
$('#fpass').onsubmit = async e => { e.preventDefault(); const m = $('#fpass .msg'); if ($('#p1').value !== $('#p2').value) return m.textContent = 'Las contraseñas no coinciden.'; const { error } = await db.auth.updateUser({ password: $('#p1').value }); m.textContent = error ? 'No se pudo cambiar. Probá con otra.' : 'Contraseña cambiada.'; if (!error) e.target.reset(); };
$('#copia').onclick = async () => { try { const o = { creado: new Date().toISOString(), pedidos: await datos.pedidos(), productos: await datos.productos(), ajustes: await datos.ajustes() }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })); a.download = `aromagicare-copia-${o.creado.slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); } catch { avisar('No se pudo preparar la copia.'); } };

arrancar();
