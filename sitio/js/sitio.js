(() => {
  const raiz = document.documentElement;
  if (!window.gsap) raiz.classList.remove('mov'); // sin GSAP, la página queda quieta y completa
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];

  /* Menú */
  $$('#menu > ul:first-child a').forEach((a, i) => { a.innerHTML = `<span>${a.textContent}</span>`; a.parentNode.style.setProperty('--i', i); });
  const boton = $('.menu-boton'), menu = $('#menu'), principal = $('main');
  const abrir = (si, foco = true) => {
    raiz.classList.toggle('menu-abierto', si);
    boton.setAttribute('aria-expanded', si); $('.menu-texto').textContent = si ? 'Cerrar' : 'Menú';
    menu.inert = !si; principal.inert = si; document.body.style.overflow = si ? 'hidden' : '';
    if (!si && foco) boton.focus();
  };
  boton.addEventListener('click', () => abrir(!raiz.classList.contains('menu-abierto')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && raiz.classList.contains('menu-abierto')) abrir(false); });
  $('.cabeza').addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) abrir(false, false); });
  menu.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) abrir(false, false); });

  /* Encabezado con fondo al bajar */
  const cabeza = $('#cabeza'), luz = $('.luz'), pinta = () => luz.classList.toggle('si', cabeza.classList.toggle('fondo', $('#nosotros').getBoundingClientRect().top <= cabeza.offsetHeight));
  addEventListener('scroll', pinta, { passive: true }); pinta();

  /* WhatsApp flotante: se retira al llegar a Contacto, que ya lo tiene */
  const flotante = $('.flotante');
  new IntersectionObserver(([x]) => flotante.classList.toggle('fuera', x.isIntersecting || x.boundingClientRect.top < 0), { rootMargin: '0px 0px -30% 0px' }).observe($('#contacto'));

  /* Servicios: mouse en computadora; en celular, la fila que está al centro */
  $$('.filas h3').forEach((h) => { h.innerHTML = `<span>${h.textContent}</span>`; });
  const filas = $$('.filas li'), activar = (li) => filas.forEach((f) => f.classList.toggle('activa', f === li));
  if (matchMedia('(hover: hover)').matches) {
    filas.forEach((f) => f.addEventListener('pointerenter', () => activar(f)));
    $('.filas').addEventListener('pointerleave', () => activar(null));
  } else {
    const io = new IntersectionObserver((xs) => xs.forEach((x) => { if (x.isIntersecting) activar(x.target); }), { rootMargin: '-45% 0px -54% 0px' });
    filas.forEach((f) => io.observe(f));
  }

  /* Producciones: arrastrar con el mouse; el dedo y el trackpad son nativos */
  const tira = $('.tira'), barra = $('.avance i');
  const avance = () => { const v = tira.clientWidth / tira.scrollWidth, p = tira.scrollLeft / Math.max(1, tira.scrollWidth - tira.clientWidth); barra.style.transform = `scaleX(${v + (1 - v) * p})`; };
  tira.addEventListener('scroll', avance, { passive: true }); addEventListener('resize', avance); avance();
  let desde = null, vel = 0, id;
  tira.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; e.preventDefault(); tira.focus({ preventScroll: true }); cancelAnimationFrame(id); desde = { x: e.clientX, s: tira.scrollLeft }; vel = 0; tira.setPointerCapture(e.pointerId); tira.classList.add('arrastra'); });
  tira.addEventListener('pointermove', (e) => { if (!desde) return; const s = desde.s - (e.clientX - desde.x); vel = vel * .6 + (s - tira.scrollLeft) * .4; tira.scrollLeft = s; });
  const soltar = () => {
    if (!desde) return; desde = null;
    const seguir = () => { vel *= .93; tira.scrollLeft += vel; if (Math.abs(vel) > .6) id = requestAnimationFrame(seguir); else tira.classList.remove('arrastra'); };
    if (raiz.classList.contains('mov')) seguir(); else tira.classList.remove('arrastra');
  };
  tira.addEventListener('pointerup', soltar); tira.addEventListener('pointercancel', soltar);

  /* Copiar el mail */
  const copiar = $('.copiar'), aviso = $('.copiar-aviso'); let reloj;
  copiar.addEventListener('click', async () => {
    let bien = true;
    try { await navigator.clipboard.writeText($('#mail').textContent.trim()); }
    catch { bien = false; getSelection().selectAllChildren($('#mail')); }
    copiar.classList.toggle('listo', bien); aviso.textContent = bien ? 'Copiado' : 'Mail seleccionado';
    clearTimeout(reloj); reloj = setTimeout(() => { copiar.classList.remove('listo'); aviso.textContent = ''; }, 2200);
  });

  /* Clientes: cinta infinita. Se repiten los logos hasta cubrir el ancho; los lectores leen cada uno una vez */
  const cinta = $('.clientes'), fila = $('.clientes-tira'), logos = [...fila.children];
  if (raiz.classList.contains('mov')) {
    const armar = () => {
      fila.replaceChildren(...logos); cinta.classList.add('gira');
      const ancho = logos.reduce((s, l) => s + l.offsetWidth, 0); if (!ancho) return;
      const veces = Math.ceil(cinta.clientWidth / ancho);
      for (let i = 1; i < veces * 2; i++) logos.forEach((l) => { const c = l.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.firstElementChild.alt = ''; fila.append(c); });
      // 56 px por segundo en celular, 84 en computadora
      fila.style.setProperty('--vuelta', `${Math.round(ancho * veces / (40 + cinta.clientWidth * .04))}s`);
    };
    armar(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; armar(); } });
    new IntersectionObserver(([x]) => cinta.classList.toggle('a-la-vista', x.isIntersecting)).observe(cinta);
    // El scroll le da envión a la cinta
    {
      let antesY = scrollY, ritmo = 1;
      gsap.ticker.add(() => {
        const d = Math.abs(scrollY - antesY); antesY = scrollY;
        if (!cinta.classList.contains('a-la-vista')) return;
        ritmo += (1 + Math.min(4, d / 9) - ritmo) * .07;
        const a = fila.getAnimations()[0]; if (a && Math.abs(a.playbackRate - ritmo) > .02) a.playbackRate = ritmo;
      });
    }
  }

  /* Movimiento */
  if (raiz.classList.contains('mov')) {
    // Un solo punto de entrada y un solo ritmo para toda la página
    const INICIO = 'top 86%', LARGO = 1.1, CORTO = .9;
    // Entrada de títulos: cada palabra aparece, sube y entra en foco. Mismo fundido que el hero, con movimiento.
    const partir = (el) => { el.innerHTML = el.textContent.trim().split(/\s+/).map((p) => `<span class="palabra">${p}</span>`).join(' '); return $$('.palabra', el); };
    const antes = (d = 1) => ({ autoAlpha: 0, y: () => `${.55 * d}em`, filter: 'blur(10px)' }), foco = { autoAlpha: 1, y: 0, filter: 'blur(0px)' };
    $$('.titulo > span').forEach((s) => {
      if (s.getBoundingClientRect().top < innerHeight) return;
      gsap.fromTo(partir(s), antes(.6), { ...foco, duration: LARGO, stagger: .09, ease: 'power3.out', clearProps: 'filter,transform', scrollTrigger: { trigger: s, start: INICIO, once: true } });
    });
    // Nosotros: la misma entrada, pero la lleva el scroll mientras la sección tapa el hero
    const nos = $('.nosotros');
    gsap.timeline({ scrollTrigger: { trigger: nos, start: 'top 62%', end: 'top -4%', scrub: .7 } })
      .fromTo('.nosotros .etiqueta', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .5 }, 0)
      .fromTo(partir($('.nosotros-titulo')), antes(), { ...foco, duration: .8, stagger: .07, ease: 'power2.out' }, .1)
      .fromTo(['.clientes-texto', '.clientes'], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .7, stagger: .1, ease: 'power2.out' }, '-=.45');
    // Todo lo demás entra con el mismo gesto que los títulos, más corto: aparece, sube y entra en foco
    const chico = innerWidth < 768;
    const entrar = (els, disparo, op = {}) => gsap.fromTo(els, { autoAlpha: 0, y: 26, ...(chico ? {} : { filter: 'blur(6px)' }) }, { autoAlpha: 1, y: 0, ...(chico ? {} : { filter: 'blur(0px)' }), duration: CORTO, stagger: .07, ease: 'power3.out', clearProps: 'filter,transform,opacity,visibility', scrollTrigger: { trigger: disparo, start: INICIO, once: true }, ...op });
    const abajo = (el) => el.getBoundingClientRect().top > innerHeight;
    $$('.seccion .etiqueta').filter(abajo).forEach((el) => entrar(el, el));
    // Servicios e Infraestructura: primero se dibuja la línea, después entra el contenido
    [...filas, ...$$('.columnas li')].filter(abajo).forEach((li, i) => {
      const col = !!li.closest('.columnas') && innerWidth >= 1200, espera = col ? (i - filas.length) * .1 : 0;
      gsap.fromTo(li, { '--l': 0 }, { '--l': 1, duration: LARGO, delay: espera, ease: 'power3.inOut', scrollTrigger: { trigger: li, start: INICIO, once: true } });
      entrar($$('.num, h3, p', li), li, { delay: .22 + espera });
    });
    entrar('.infra-texto', '.infra-texto'); entrar('.contacto-texto', '.contacto-texto'); entrar('.datos li', '.datos', { stagger: .12 });
    entrar('.pie > *', '.pie', { stagger: .12, scrollTrigger: { trigger: '.pie', start: 'top 99%', once: true } });
    gsap.from('.avance', { scaleX: 0, transformOrigin: '0 0', duration: LARGO, ease: 'power3.inOut', scrollTrigger: { trigger: '.avance', start: INICIO, once: true } });
    // Fotos: entran, se asientan y se desplazan dentro de su marco al recorrer la fila
    gsap.from('.tira li', { autoAlpha: 0, y: 48, duration: LARGO, stagger: .09, ease: 'power3.out', clearProps: 'opacity,visibility,transform', scrollTrigger: { trigger: tira, start: INICIO, once: true, onEnter: () => tira.classList.add('vista') } });
    const marcos = $$('.tira li').map((li) => ({ img: $('img', li), li })); let ancho = 1;
    const deslizar = () => { const s = tira.scrollLeft; marcos.forEach((m) => { const p = (m.c - s) / ancho - .5; if (Math.abs(p) < 1.2) m.img.style.setProperty('--px', `${(-p * 5).toFixed(2)}%`); }); };
    const tomar = () => { ancho = tira.clientWidth; marcos.forEach((m) => { m.c = m.li.offsetLeft + m.li.offsetWidth / 2; }); deslizar(); };
    tomar(); addEventListener('resize', tomar); tira.addEventListener('scroll', deslizar, { passive: true });
    // Cartel que sigue al mouse y avisa que la fila se arrastra
    if (matchMedia('(hover: hover)').matches) {
      const s = document.createElement('div'); s.className = 'seguidor'; s.textContent = 'Arrastrá'; s.setAttribute('aria-hidden', 'true'); document.body.append(s);
      const sx = gsap.quickTo(s, 'x', { duration: .45, ease: 'power3' }), sy = gsap.quickTo(s, 'y', { duration: .45, ease: 'power3' });
      const lista = $('ul', tira); let dentro = false;
      lista.addEventListener('pointerenter', (e) => { dentro = true; gsap.set(s, { x: e.clientX + 18, y: e.clientY + 18 }); sx(e.clientX + 18, e.clientX + 18); sy(e.clientY + 18, e.clientY + 18); s.classList.add('si'); });
      addEventListener('pointermove', (e) => { if (dentro) { sx(e.clientX + 18); sy(e.clientY + 18); } }, { passive: true });
      lista.addEventListener('pointerleave', () => { dentro = false; s.classList.remove('si'); });
      tira.addEventListener('pointerdown', () => s.classList.remove('si'));
      addEventListener('pointerup', () => { if (dentro) s.classList.add('si'); });
      addEventListener('scroll', () => { if (dentro && !lista.matches(':hover')) { dentro = false; s.classList.remove('si'); } }, { passive: true });
    }
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1200px)', () => { gsap.fromTo('.tramo', { scaleX: 0 }, { scaleX: 1, ease: 'none', stagger: .6, scrollTrigger: { trigger: '.columnas', start: INICIO, end: 'top 30%', scrub: .4 } }); });
    mm.add('(max-width: 1199px)', () => { $$('.tramo').forEach((t) => gsap.fromTo(t, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: t.parentNode, start: INICIO, end: 'top 45%', scrub: .4 } })); });
  }
})();
