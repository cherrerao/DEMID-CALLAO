/* =========================================================
   SISMED · DEMID Callao — script
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  /* =========================================================
     CONFIGURACIÓN: lo único que necesitas editar cada temporada
     ========================================================= */
  const CONFIG = {
    // Temas que se repiten cada año (mes-día). Fuera de estas fechas: diseño normal.
    temas: [
      { nombre: 'navidad', desde: '12-01', hasta: '01-01' },
      { nombre: 'verano',  desde: '01-02', hasta: '03-31' }
    ],
    // Alerta por El Niño y dengue (año-mes-día). Para ampliarla, cambia "hasta".
    alerta: { desde: '2027-01-02', hasta: '2027-04-30' },
    // Actualiza estos textos cuando el ENFEN publique un nuevo comunicado.
    enfen: {
      texto: 'El ENFEN mantiene la Alerta de El Niño Costero. Prevé que su magnitud extraordinaria podría extenderse hasta marzo de 2027, con lluvias muy superiores a lo normal en la costa.',
      fuente: 'Comunicado ENFEN N.° 22-2026, 14 de diciembre de 2026.'
    },
    // Cuando salga un nuevo cronograma: sube la imagen y pon activo: true
    cronograma: { activo: false, imagen: 'IMAGENES/DISTRIBUCIÓN.JPG' }
  };

  /* ---------------------------------------------------------
     1. TEMA Y ALERTA SEGÚN LA FECHA
     Para probar: index.html?tema=verano  |  navidad  |  normal
                  index.html?tema=normal&alerta=1   (o alerta=0)
     --------------------------------------------------------- */
  const hoy = new Date();
  const params = new URLSearchParams(location.search);
  const dos = n => String(n).padStart(2, '0');
  const mesDia = `${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())}`;
  const fechaHoy = `${hoy.getFullYear()}-${mesDia}`;
  // Si "desde" es mayor que "hasta", el rango cruza el Año Nuevo
  const enRango = t => t.desde <= t.hasta
    ? mesDia >= t.desde && mesDia <= t.hasta
    : mesDia >= t.desde || mesDia <= t.hasta;

  const temaPorFecha = (CONFIG.temas.find(enRango) || { nombre: 'normal' }).nombre;
  const temaPedido = params.get('tema');
  const tema = ['navidad', 'verano', 'normal'].includes(temaPedido) ? temaPedido : temaPorFecha;

  const alertaPorFecha = fechaHoy >= CONFIG.alerta.desde && fechaHoy <= CONFIG.alerta.hasta;
  const alertaPedida = params.get('alerta');
  const conAlerta = alertaPedida === '1' ? true
    : alertaPedida === '0' ? false
    : alertaPorFecha || temaPedido === 'verano';

  document.body.classList.add(tema);
  document.body.classList.toggle('con-alerta', conAlerta);

  if (tema === 'navidad') {
    iniciarCuentaNavidad();
    iniciarGuirnalda();
    iniciarNieve();
  }
  if (tema === 'verano') $('#hero-saludo').textContent = 'Verano con salud';
  if (conAlerta) iniciarAlerta();
  iniciarCronograma();

  function iniciarAlerta() {
    $('#enfen-texto').textContent = CONFIG.enfen.texto;
    $('#enfen-fuente').textContent = CONFIG.enfen.fuente;
    const casillas = $$('#criaderos input');
    const contar = () => {
      const n = casillas.filter(c => c.checked).length;
      $('#criaderos-estado').textContent = n === casillas.length
        ? 'Todo revisado. Repite la revisión con frecuencia.'
        : `${n} de ${casillas.length} revisados`;
    };
    casillas.forEach(c => c.addEventListener('change', contar));
    contar();
  }

  function iniciarCronograma() {
    const { activo, imagen } = CONFIG.cronograma;
    $('#crono-vigente').hidden = !activo;
    $('#crono-finalizado').hidden = activo;
    if (!activo) return;   // así no se descarga una imagen pesada que no se ve
    $('#crono-imagen').src = imagen;
    $('#crono-grande').src = imagen;
    $('#crono-descarga').href = imagen;
    const b = $('#hero-principal');
    b.textContent = 'Ver cronograma del mes';
    b.setAttribute('href', '#cronograma');
  }

  function iniciarCuentaNavidad() {
    const el = $('#cuenta-navidad');
    if (!el) return;
    const anio = hoy.getMonth() === 0 ? hoy.getFullYear() - 1 : hoy.getFullYear();
    const navidadDia = new Date(anio, 11, 25);
    const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    const dias = Math.round((navidadDia - inicioHoy) / 86400000);
    if (dias > 1) el.textContent = `⏳ Faltan ${dias} días para Navidad`;
    else if (dias === 1) el.textContent = '⏳ ¡Mañana es Navidad!';
    else if (dias === 0) el.textContent = '🎅 ¡Feliz Navidad!';
    else el.textContent = `🎆 ¡Próspero Año Nuevo ${anio + 1}!`;
  }

  function iniciarGuirnalda() {
    const g = $('#guirnalda');
    if (!g) return;
    const colores = ['#e53950', '#f5c542', '#2ecc71', '#38b6ff', '#ff8a3d'];
    const crear = () => {
      g.innerHTML = '';
      const n = Math.max(12, Math.floor(window.innerWidth / 46));
      for (let i = 0; i < n; i++) {
        const f = document.createElement('span');
        f.className = 'foco';
        f.style.setProperty('--c', colores[i % colores.length]);
        f.style.setProperty('--d', `${(i % 3) * 0.5}s`);
        g.appendChild(f);
      }
    };
    crear();
    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(crear, 200); });
  }

  function iniciarNieve() {
    const canvas = $('#nieve');
    const btn = $('#btn-nieve');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let copos = [], anim = null, w = 0, h = 0;
    let activa = leer('sismed-nieve') !== 'off' && !reducirMovimiento;

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 700 ? 35 : 80;
      copos = Array.from({ length: n }, () => nuevoCopo(true));
    };
    const nuevoCopo = (inicio) => ({
      x: Math.random() * w,
      y: inicio ? Math.random() * h : -10,
      r: Math.random() * 2.6 + 0.8,
      v: Math.random() * 0.7 + 0.35,
      o: Math.random() * Math.PI * 2,
      a: Math.random() * 0.5 + 0.45
    });
    const dibujar = () => {
      ctx.clearRect(0, 0, w, h);
      for (const c of copos) {
        c.y += c.v; c.o += 0.012; c.x += Math.sin(c.o) * 0.4;
        if (c.y > h + 10) Object.assign(c, nuevoCopo(false));
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${c.a})`;
        ctx.shadowColor = 'rgba(120,160,210,.6)';
        ctx.shadowBlur = 3;
        ctx.fill();
      }
      anim = requestAnimationFrame(dibujar);
    };
    const encender = () => { canvas.classList.add('on'); if (!anim) { ajustar(); dibujar(); } };
    const apagar = () => { canvas.classList.remove('on'); cancelAnimationFrame(anim); anim = null; ctx.clearRect(0, 0, w, h); };
    const aplicar = () => { activa ? encender() : apagar(); if (btn) btn.setAttribute('aria-pressed', String(activa)); };

    if (btn) btn.addEventListener('click', () => { activa = !activa; guardar('sismed-nieve', activa ? 'on' : 'off'); aplicar(); });
    window.addEventListener('resize', () => { if (activa && window.innerWidth !== w) ajustar(); });
    document.addEventListener('visibilitychange', () => {
      if (!activa) return;
      if (document.hidden) { cancelAnimationFrame(anim); anim = null; } else if (!anim) dibujar();
    });
    aplicar();
  }

  /* ---------------------------------------------------------
     2. HEADER, MENÚ MÓVIL Y NAVEGACIÓN ACTIVA
     --------------------------------------------------------- */
  const header = $('#header');
  const menuBtn = $('#menu-btn');
  const nav = $('#nav');
  const arriba = $('#arriba');

  menuBtn.addEventListener('click', () => {
    const abierto = nav.classList.toggle('abierto');
    menuBtn.setAttribute('aria-expanded', String(abierto));
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('abierto');
    menuBtn.setAttribute('aria-expanded', 'false');
  }));

  const alScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('con-sombra', y > 10);
    arriba.classList.toggle('visible', y > 600);
  };
  window.addEventListener('scroll', alScroll, { passive: true });
  alScroll();
  arriba.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  const enlacesNav = $$('.nav a[href^="#"]');
  const secciones = enlacesNav.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        enlacesNav.forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach(s => obs.observe(s));
  }

  /* ---------------------------------------------------------
     3. CARRUSEL
     --------------------------------------------------------- */
  (function carrusel() {
    const raiz = $('#carrusel');
    if (!raiz) return;
    const slides = $$('.slide', raiz);
    const puntos = $('.car-puntos', raiz);
    let i = 0, timer = null;

    slides.forEach((s, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `Imagen ${n + 1}: ${s.querySelector('figcaption').textContent}`);
      b.addEventListener('click', () => { ir(n); reiniciar(); });
      puntos.appendChild(b);
    });
    const botones = $$('button', puntos);

    function ir(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('activo', k === i));
      botones.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    }
    function reiniciar() {
      clearInterval(timer);
      if (!reducirMovimiento) timer = setInterval(() => ir(i + 1), 5000);
    }
    $('.car-flecha.izq', raiz).addEventListener('click', () => { ir(i - 1); reiniciar(); });
    $('.car-flecha.der', raiz).addEventListener('click', () => { ir(i + 1); reiniciar(); });
    raiz.addEventListener('mouseenter', () => clearInterval(timer));
    raiz.addEventListener('mouseleave', reiniciar);

    let x0 = null;
    raiz.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    raiz.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { ir(dx < 0 ? i + 1 : i - 1); reiniciar(); }
      x0 = null;
    });
    ir(0); reiniciar();
  })();

  /* ---------------------------------------------------------
     4. MODALES (video y cronograma)
     --------------------------------------------------------- */
  const modalVideo = $('#modal-video');
  const videoEl = $('#modal-video-el');
  const modalCrono = $('#modal-crono');
  let ultimoFoco = null;

  function abrirModal(m) {
    ultimoFoco = document.activeElement;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    const c = $('[data-cerrar]', m); if (c) c.focus();
  }
  function cerrarModal(m) {
    m.hidden = true;
    document.body.style.overflow = '';
    if (m === modalVideo) { videoEl.pause(); videoEl.removeAttribute('src'); videoEl.load(); }
    if (ultimoFoco) ultimoFoco.focus();
  }
  [modalVideo, modalCrono].forEach(m => {
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-cerrar]')) cerrarModal(m); });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    [modalVideo, modalCrono].forEach(m => { if (!m.hidden) cerrarModal(m); });
  });

  $$('[data-video]').forEach(b => b.addEventListener('click', () => {
    const titulo = $('#modal-titulo');
    const mensaje = $('#modal-video-mensaje');
    const ruta = 'IMAGENES/' + b.dataset.video;
    titulo.textContent = b.dataset.titulo || 'Video';
    mensaje.hidden = true;
    videoEl.hidden = false;
    videoEl.src = ruta;
    abrirModal(modalVideo);
    fetch(ruta, { method: 'HEAD' })
      .then(resp => {
        if (resp.ok) {
          videoEl.play().catch(() => {});
        } else {
          videoEl.hidden = true;
          mensaje.textContent = 'El video aún no está disponible en esta carpeta.';
          mensaje.hidden = false;
        }
      })
      .catch(() => {
        videoEl.hidden = true;
        mensaje.textContent = 'No se pudo verificar el video solicitado.';
        mensaje.hidden = false;
      });
  }));
  ['#crono-abrir', '#crono-abrir-2'].forEach(s => { const b = $(s); if (b) b.addEventListener('click', () => abrirModal(modalCrono)); });

  /* ---------------------------------------------------------
     5. AVISO FLOTANTE (aparece una vez por sesión)
     --------------------------------------------------------- */
  (function toast() {
    const t = $('#toast');
    let visto = false;
    try { visto = sessionStorage.getItem('sismed-toast') === '1'; } catch (e) {}
    if (visto) return;
    const cerrar = () => { t.hidden = true; try { sessionStorage.setItem('sismed-toast', '1'); } catch (e) {} };
    setTimeout(() => { t.hidden = false; }, 1800);
    setTimeout(() => { if (!t.hidden) t.hidden = true; }, 16000);
    $('#toast-cerrar').addEventListener('click', cerrar);
    $('#toast-ver').addEventListener('click', cerrar);
  })();

  /* ---------------------------------------------------------
     6. COPIAR CORREO Y AÑO
     --------------------------------------------------------- */
  const copiar = $('#copiar-correo');
  if (copiar) copiar.addEventListener('click', async () => {
    const texto = 'demidcallao@gmail.com';
    try { await navigator.clipboard.writeText(texto); copiar.textContent = 'Correo copiado'; }
    catch (e) { copiar.textContent = texto; }
    setTimeout(() => { copiar.textContent = 'Copiar correo'; }, 2500);
  });
  $('#anio').textContent = hoy.getFullYear();

  /* ---------------------------------------------------------
     7. DIRECTORIO DE CONTACTOS (lee CAPACIDAD.xlsx)
     --------------------------------------------------------- */
  const estado = { filas: [], cols: {}, red: 'TODAS', texto: '' };
  const resumen = $('#dir-resumen');

  const normalizar = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const escapar = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const limpiarCab = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const nombreRed = r => /NO PERTENECE/i.test(r) ? 'Sin red' : String(r).replace(/^RED\s+/i, '').trim();
  const claseRed = r => { const n = normalizar(r); return n.includes('bepeca') ? 'r1' : n.includes('bonilla') ? 'r2' : n.includes('ventanilla') ? 'r3' : ''; };

  // Resalta la búsqueda aunque se escriba sin tildes ("marquez" marca "Márquez")
  function resaltar(texto) {
    const original = String(texto ?? '');
    const q = normalizar(estado.texto);
    if (!q) return escapar(original);
    const letras = Array.from(original);
    let plano = '';
    const mapa = [];
    letras.forEach((l, i) => {
      const n = l.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      for (const c of n) { plano += c; mapa.push(i); }
    });
    let html = '', previo = 0, desde = 0, p;
    while ((p = plano.indexOf(q, desde)) !== -1) {
      const ini = mapa[p], fin = mapa[p + q.length - 1] + 1;
      html += escapar(letras.slice(previo, ini).join('')) + '<mark class="hl">' + escapar(letras.slice(ini, fin).join('')) + '</mark>';
      previo = fin; desde = p + q.length;
    }
    return html + escapar(letras.slice(previo).join(''));
  }

  // La librería de Excel se carga aparte para que no retrase el resto de la página
  function cargarLibreria() {
    if (typeof XLSX !== 'undefined') return Promise.resolve();
    return new Promise((ok, falla) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.17.4/xlsx.full.min.js';
      s.onload = ok;
      s.onerror = () => falla(new Error('No se pudo cargar la librería de Excel'));
      document.head.appendChild(s);
    });
  }

  async function cargarContactos() {
    try {
      const [resp] = await Promise.all([
        fetch('IMAGENES/CAPACIDAD.xlsx', { cache: 'no-cache' }),
        cargarLibreria()
      ]);
      if (!resp.ok) throw new Error('No se encontró IMAGENES/CAPACIDAD.xlsx');
      const libro = XLSX.read(await resp.arrayBuffer(), { type: 'array' });
      const hoja = libro.Sheets[libro.SheetNames[0]];
      const datos = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '' });

      const iCab = datos.findIndex(f => f.some(c => ['REDES', 'RED', 'ESTABLECIMIENTO'].includes(String(c).trim().toUpperCase())));
      if (iCab === -1) throw new Error('No se encontraron los encabezados (REDES / ESTABLECIMIENTO)');

      const cab = datos[iCab].map(limpiarCab);
      const buscarCol = re => cab.findIndex(h => re.test(normalizar(h)));
      estado.cols = {
        red: buscarCol(/^red/),
        est: buscarCol(/establecimiento/),
        nom: buscarCol(/nombre/),
        prof: buscarCol(/profesion/),
        mail: buscarCol(/correo|email/),
        tel: buscarCol(/telefono|celular/)
      };
      estado.cab = cab;
      estado.filas = datos.slice(iCab + 1)
        .filter(f => f.some(c => String(c).trim() !== ''))
        .map(f => ({ celdas: f, busqueda: normalizar(f.join(' ')) }));

      pintarCabecera();
      pintarChips();
      pintar();
    } catch (err) {
      console.error('Error cargando contactos:', err);
      resumen.innerHTML = `⚠️ No se pudo cargar el directorio (${escapar(err.message)}). ` +
        (location.protocol === 'file:' ? 'Abre la página desde el servidor (GitHub Pages o Live Server), no con doble clic.' : 'Intenta recargar la página.');
    }
  }

  function etiquetaCol(i) {
    const c = estado.cols;
    if (i === c.red) return 'Red';
    if (i === c.est) return 'Establecimiento';
    if (i === c.nom) return 'Responsable';
    if (i === c.prof) return 'Profesión';
    if (i === c.mail) return 'Correo';
    if (i === c.tel) return 'Teléfono';
    return estado.cab[i] || '';
  }

  function ordenColumnas() {
    const c = estado.cols;
    const pref = [c.est, c.red, c.nom, c.prof, c.tel, c.mail].filter(i => i >= 0);
    const resto = estado.cab.map((_, i) => i).filter(i => !pref.includes(i) && estado.cab[i]);
    return pref.concat(resto);
  }

  function pintarCabecera() {
    $('#tabla-cab').innerHTML = ordenColumnas().map(i => `<th scope="col">${escapar(etiquetaCol(i))}</th>`).join('');
  }

  function pintarChips() {
    const cont = $('#chips');
    const iRed = estado.cols.red;
    const conteo = {};
    if (iRed >= 0) estado.filas.forEach(f => { const r = String(f.celdas[iRed]).trim(); if (r) conteo[r] = (conteo[r] || 0) + 1; });
    const redes = Object.keys(conteo).sort((a, b) => (/NO PERTENECE/i.test(a)) - (/NO PERTENECE/i.test(b)) || a.localeCompare(b));
    const chip = (valor, texto, n) => `<button type="button" class="chip" data-red="${escapar(valor)}" aria-pressed="${estado.red === valor}">${escapar(texto)}<span>${n}</span></button>`;
    cont.innerHTML = chip('TODAS', 'Todas', estado.filas.length) + redes.map(r => chip(r, nombreRed(r), conteo[r])).join('');
    $$('.chip', cont).forEach(b => b.addEventListener('click', () => {
      estado.red = b.dataset.red;
      $$('.chip', cont).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      pintar();
    }));
  }

  function celdaTelefono(valor) {
    const crudo = String(valor ?? '').trim();
    if (!crudo) return '<span style="color:#9aa8bb">—</span>';
    const numeros = crudo.split(/[\/,;y-]+/).map(x => x.replace(/\D/g, '')).filter(Boolean);
    if (!numeros.length) return escapar(crudo);
    return '<span class="tel">' + numeros.map(n => {
      const bonito = n.length === 9 ? n.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : n;
      const wsp = n.length === 9 && n.startsWith('9')
        ? `<a class="wsp" href="https://wa.me/51${n}" target="_blank" rel="noopener" title="Escribir por WhatsApp">💬 WhatsApp</a>` : '';
      return `<a class="llamar" href="tel:${n}" title="Llamar">📞 ${resaltar(bonito)}</a>${wsp}`;
    }).join('') + '</span>';
  }

  function pintar() {
    const c = estado.cols;
    const q = normalizar(estado.texto);
    // Compara con teléfonos solo si se escribieron números (antes "Centro 1" mostraba casi todo)
    const qTel = /^[\d\s+-]+$/.test(q) ? q.replace(/\D/g, '') : '';
    const visibles = estado.filas.filter(f =>
      (estado.red === 'TODAS' || String(f.celdas[c.red]).trim() === estado.red) &&
      (!q || f.busqueda.includes(q) || (qTel && c.tel >= 0 && String(f.celdas[c.tel]).replace(/\D/g, '').includes(qTel)))
    );
    const orden = ordenColumnas();

    $('#tabla-cuerpo').innerHTML = visibles.map(f => '<tr>' + orden.map(i => {
      const v = f.celdas[i];
      const et = escapar(etiquetaCol(i));
      if (i === c.est) return `<td class="est" data-label="${et}">${resaltar(v)}</td>`;
      if (i === c.red) return `<td data-label="${et}"><span class="tag-red ${claseRed(v)}">${escapar(nombreRed(v))}</span></td>`;
      if (i === c.tel) return `<td data-label="${et}">${celdaTelefono(v)}</td>`;
      if (i === c.mail) {
        const m = String(v ?? '').trim();
        return `<td data-label="${et}">${m ? `<a class="mail" href="mailto:${escapar(m)}">${resaltar(m)}</a>` : '—'}</td>`;
      }
      return `<td data-label="${et}">${resaltar(v)}</td>`;
    }).join('') + '</tr>').join('');

    const total = estado.filas.length;
    resumen.textContent = visibles.length === total
      ? `Mostrando los ${total} establecimientos.`
      : `Mostrando ${visibles.length} de ${total} establecimientos.`;
    $('#dir-vacio').hidden = visibles.length > 0;
    $('.tabla-wrap').hidden = visibles.length === 0;
  }

  let tBusqueda;
  $('#buscar').addEventListener('input', e => {
    clearTimeout(tBusqueda);
    tBusqueda = setTimeout(() => { estado.texto = e.target.value.trim(); if (estado.cab) pintar(); }, 120);
  });

  cargarContactos();
})();
