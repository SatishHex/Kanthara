// Change the WhatsApp number here only (country code + number, digits only)
const WHATSAPP = '919999999999';

const $ = s => document.querySelector(s);
const rupees = n => '₹' + n.toLocaleString('en-IN');
const waLink = msg => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

document.querySelectorAll('.wa').forEach(a =>
  a.href = waLink('Hello Kathaara India, I would like to know more about your sarees.'));
$('.phone').textContent = `+91 ${WHATSAPP.slice(2, 7)} ${WHATSAPP.slice(7)}`;

const menu = $('#menu'), nav = $('#nav');
const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = () => setMenu(false);

const card = p => {
  const id = String(p.id).padStart(2, '0');
  const msg = `Hello Kathaara India, I am interested in ${p.name} (Product ${id}), priced at ${rupees(p.price)}. Please share availability and further details.`;
  const alt = `${p.name} in ${p.colour}`;
  return `<article>
    <button class="photo" aria-label="Zoom ${alt}"><img src="${p.image}" alt="${alt}" loading="lazy"></button>
    <h3>${p.name}</h3>
    <p>Colour: ${p.colour}${p.fabric ? `<br>Fabric: ${p.fabric}` : ''}</p>
    <ul>${p.features.map(f => `<li>${f}</li>`).join('')}</ul>
    <p class="price"><strong>${rupees(p.price)}</strong> MRP <s>${rupees(p.mrp)}</s></p>
    <a class="btn maroon" href="${waLink(msg)}" target="_blank" rel="noopener">Enquire on WhatsApp</a>
  </article>`;
};

fetch('products.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(products => {
  const show = c => {
    $('#grid').innerHTML = products.filter(p => c === 'All' || p.category === c).map(card).join('');
    document.querySelectorAll('#filters button').forEach(b => b.setAttribute('aria-pressed', b.textContent === c));
  };
  ['All', 'Silk', 'Silk-Cotton', 'Tissue', 'Banarasi-style', 'Other weaves'].forEach(c => {
    const b = document.createElement('button');
    b.textContent = c;
    b.onclick = () => show(c);
    $('#filters').append(b);
  });
  show('All');
}).catch(() => $('#grid').textContent = 'The collection could not load. Please refresh the page.');

const dialog = $('#zoom'), frame = dialog.querySelector('div'), big = frame.querySelector('img');
$('#grid').onclick = e => {
  const img = e.target.closest('.photo')?.querySelector('img');
  if (!img) return;
  big.src = img.src; big.alt = img.alt;
  frame.classList.remove('zoomed');
  dialog.showModal();
};
dialog.querySelector('button').onclick = () => dialog.close();
const aim = e => {
  const r = frame.getBoundingClientRect();
  big.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
};
frame.onclick = e => { aim(e); frame.classList.toggle('zoomed'); };
frame.onpointermove = aim;
