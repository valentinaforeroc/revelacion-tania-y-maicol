(() => {
  'use strict';

  /* =====================================================================
     CONFIGURACIÓN — lo único que necesitas tocar
     ===================================================================== */
  const CONFIG = {
    // Fecha y hora del evento
    eventDateISO: '2026-08-23T12:00:00',
    eventTitle: 'Revelación de Género · Tania y Maicol',
    eventLocation: 'Casa Familia Martínez Páez',
    mapsUrl: 'https://maps.app.goo.gl/2F9Yzm5c6ipGL2D56',

    // Números de WhatsApp de la familia (formato internacional, solo dígitos)
    whatsappFamilia: ['573134357188', '573105481980'],

    // Registro de asistencias — va a un Google Form invisible cuyas
    // respuestas caen en la hoja "Asistencias". El invitado nunca lo ve.
    // Ya está probado y funcionando; no hace falta tocar nada.
    formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSd-r4JI4ltG_Zgt5jxlHlikWra09Yh-qXpFzbGb1OTQDDYpdA/formResponse',
    formFields: {
      nombre: 'entry.300624792',
      acompanantes: 'entry.891439871',
      equipo: 'entry.655511518',
      mensaje: 'entry.779587965'
    },

    // Votación en vivo. Lee SOLO los dos totales de la pestaña "Hoja 1"
    // (nino / nina). Los nombres y mensajes NO se publican: siguen
    // privados en la pestaña de respuestas.
    // Si la lectura falla, la barra igual funciona con los votos locales.
        votosCsvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ1l3BZk8dOQ1vc5caMHwbHBV8_enQwsZKemo1yrINbGs5P26gMHUWsdnSDYwbKl_0bM5VtrMj38R5K/pub?gid=0&single=true&output=csv'
  };

  const EVENT_DATE = new Date(CONFIG.eventDateISO);
  const EVENT_END = new Date(EVENT_DATE.getTime() + 4 * 60 * 60 * 1000);

  /* ============ Utilidades ============ */
  const $ = (id) => document.getElementById(id);
  const cards = Array.from(document.querySelectorAll('.card'));
  const bgm = $('bgm');
  const musicToggle = $('musicToggle');

  const GOLD = ['#f0dca6', '#d7b76a', '#b8944a'];
  const TEAM_COLORS = {
    nino: ['#c3ddf5', '#86b4de', '#4a86c2'],
    nina: ['#f7c9d9', '#e795b5', '#ca6288']
  };

  let revealed = 0;
  let chosenTeam = null;
  let companions = 0;
  let guestName = '';

  const vibrate = (p) => { if (navigator.vibrate) navigator.vibrate(p); };
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =====================================================================
     Revelar tarjetas — el scroll se alinea al BORDE SUPERIOR de la tarjeta
     ===================================================================== */
  function scrollToCard(card) {
    // offsetTop no se ve afectado por la animación de entrada (transform),
    // así que la tarjeta siempre queda desde su título, no a media página.
    const top = Math.max(0, card.offsetTop - 12);
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  function reveal(index) {
    if (index >= cards.length || index <= revealed) return;
    const card = cards[index];
    card.hidden = false;
    revealed = index;

    // Deja que el navegador calcule la altura real antes de animar y desplazar
    requestAnimationFrame(() => {
      card.classList.add('entering');
      if (window.__observarNuevos) window.__observarNuevos(card);
      scrollToCard(card);
      // Reajuste: si las fuentes/imágenes terminaron de cargar y movieron algo
      setTimeout(() => scrollToCard(card), 420);
    });

    card.addEventListener('animationend', function done() {
      card.classList.remove('entering');
      card.removeEventListener('animationend', done);
    });
  }

  document.querySelectorAll('.next-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      vibrate(10);
      reveal(Number(btn.closest('.card').dataset.step) + 1);
    });
  });

  /* ============ Desbloqueo inicial ============ */
  $('unlockBtn').addEventListener('click', function () {
    this.disabled = true;
    vibrate(16);
    playMusic();
    const r = this.getBoundingClientRect();
    burst({ x: r.left + r.width / 2, y: r.top + r.height / 2, colors: GOLD, count: 100 });
    setTimeout(() => reveal(1), 380);
  });

  /* ============ Música ============ */
  let started = false;
  function playMusic() {
    bgm.volume = 0;
    bgm.play().then(() => {
      started = true;
      musicToggle.classList.add('playing');
      // Sube el volumen suavemente en vez de entrar de golpe
      let v = 0;
      const fade = setInterval(() => {
        v = Math.min(0.72, v + 0.04);
        bgm.volume = v;
        if (v >= 0.72) clearInterval(fade);
      }, 60);
    }).catch(() => musicToggle.classList.remove('playing'));
  }
  musicToggle.addEventListener('click', () => {
    vibrate(8);
    if (!started || bgm.paused) { playMusic(); return; }
    bgm.pause();
    musicToggle.classList.remove('playing');
  });

  /* ============ Cuenta regresiva ============ */
  const cd = { days: $('cdDays'), hours: $('cdHours'), mins: $('cdMins'), secs: $('cdSecs') };
  const prev = {};
  function setCd(key, value) {
    const el = cd[key];
    if (prev[key] === value) return;
    prev[key] = value;
    el.textContent = value;
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
  }
  function updateCountdown() {
    const diff = EVENT_DATE.getTime() - Date.now();
    if (diff <= 0) { Object.keys(cd).forEach(k => setCd(k, '0')); return; }
    setCd('days', String(Math.floor(diff / 86400000)));
    setCd('hours', String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0'));
    setCd('mins', String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0'));
    setCd('secs', String(Math.floor((diff % 60000) / 1000)).padStart(2, '0'));
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* =====================================================================
     Calendario
     ===================================================================== */
  const pad = (n) => String(n).padStart(2, '0');
  function floatingStamp(d) {
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  }
  const DESCRIPTION = `¡Los esperamos para descubrir juntos si es niño o niña! Vístete de blanco. Ubicación: ${CONFIG.mapsUrl}`;

  const calSheet = $('calSheet');
  function openCal() {
    $('calGoogle').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
      + '&text=' + encodeURIComponent(CONFIG.eventTitle)
      + '&dates=' + floatingStamp(EVENT_DATE) + '/' + floatingStamp(EVENT_END)
      + '&ctz=America/Bogota'
      + '&details=' + encodeURIComponent(DESCRIPTION)
      + '&location=' + encodeURIComponent(CONFIG.eventLocation);
    calSheet.hidden = false;
    requestAnimationFrame(() => calSheet.classList.add('open'));
  }
  function closeCal() {
    calSheet.classList.remove('open');
    setTimeout(() => { calSheet.hidden = true; }, 260);
  }
  document.querySelectorAll('[data-open-calendar]').forEach(b => {
    b.addEventListener('click', () => { vibrate(10); openCal(); });
  });
  $('calClose').addEventListener('click', closeCal);
  calSheet.addEventListener('click', (e) => { if (e.target === calSheet) closeCal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !calSheet.hidden) closeCal(); });

  $('calIcs').addEventListener('click', () => {
    vibrate(10);
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tania y Maicol//Revelacion//ES',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@revelacion-tania-maicol',
      'DTSTAMP:' + floatingStamp(new Date()),
      'DTSTART;TZID=America/Bogota:' + floatingStamp(EVENT_DATE),
      'DTEND;TZID=America/Bogota:' + floatingStamp(EVENT_END),
      'SUMMARY:' + CONFIG.eventTitle,
      'LOCATION:' + CONFIG.eventLocation,
      'DESCRIPTION:' + DESCRIPTION.replace(/,/g, '\\,'),
      // Recordatorios automáticos: 1 día antes y 2 horas antes
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Mañana es la revelación de género', 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Hoy es la revelación de género', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'revelacion-tania-y-maicol.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Evento descargado — ábrelo para agregarlo');
    closeCal();
  });

  /* =====================================================================
     WhatsApp
     ===================================================================== */
  function waLink(numero, texto) {
    return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  }
  function textoParaFamilia() {
    const equipo = chosenTeam === 'nino' ? 'Team Niño' : chosenTeam === 'nina' ? 'Team Niña' : 'sin equipo';
    return `¡Hola Tania y Maicol! Confirmo mi asistencia a su revelación de género.\n\n`
      + `Nombre: ${guestName}\n`
      + `Vamos: ${companions + 1} persona${companions + 1 === 1 ? '' : 's'}\n`
      + `Equipo: ${equipo}\n\n`
      + `Nos vemos el 23/08/2026 a las 12:00 PM.`;
  }
  function textoRecordatorio() {
    return `Recordatorio: Revelación de género de Tania y Maicol\n\n`
      + `Cuándo: domingo 23 de agosto de 2026, 12:00 PM\n`
      + `Dónde: ${CONFIG.eventLocation}\n`
      + `Cómo ir: ${CONFIG.mapsUrl}\n`
      + `Vestimenta: de blanco\n`
      + (chosenTeam === 'nino' ? `Llevar: pañales (Team Niño)\n` : chosenTeam === 'nina' ? `Llevar: pañitos húmedos o útiles de aseo (Team Niña)\n` : '');
  }

  const tellFamilyBtn = $('tellFamilyBtn');
  tellFamilyBtn.addEventListener('click', () => {
    vibrate(10);
    // Alterna entre los dos números por si uno no está disponible
    const idx = Number(tellFamilyBtn.dataset.idx || 0);
    window.open(waLink(CONFIG.whatsappFamilia[idx], textoParaFamilia()), '_blank');
    const next = (idx + 1) % CONFIG.whatsappFamilia.length;
    tellFamilyBtn.dataset.idx = next;
    if (next === 1) tellFamilyBtn.querySelector('span').textContent = 'Avisarle al otro número';
    else tellFamilyBtn.querySelector('span').textContent = 'Avisarle a Tania y Maicol';
  });

  $('remindMeBtn').addEventListener('click', () => {
    vibrate(10);
    // Sin número: WhatsApp deja elegir a quién enviarlo (o "Mensajearme a mí")
    window.open('https://wa.me/?text=' + encodeURIComponent(textoRecordatorio()), '_blank');
    toast('Elige tu propio chat para guardarlo');
  });

  /* ============ Equipos ============ */
  const teamMsg = $('teamMsg');
  const toRsvp = $('toRsvp');
  const poll = $('poll');

  // Tiñe la pantalla final con el color del equipo elegido
  function aplicarColorEquipo(team) {
    const root = document.documentElement.style;
    if (team === 'nino') {
      root.setProperty('--team-1', 'var(--nino-1)');
      root.setProperty('--team-2', 'var(--nino-2)');
      root.setProperty('--team-3', 'var(--nino-3)');
    } else if (team === 'nina') {
      root.setProperty('--team-1', 'var(--nina-1)');
      root.setProperty('--team-2', 'var(--nina-2)');
      root.setProperty('--team-3', 'var(--nina-3)');
    }
  }

  document.querySelectorAll('.team').forEach(el => {
    el.addEventListener('click', () => {
      vibrate(14);
      chosenTeam = el.dataset.team;
      document.querySelectorAll('.team').forEach(t => {
        t.classList.toggle('selected', t === el);
        t.classList.toggle('dimmed', t !== el);
      });
      aplicarColorEquipo(chosenTeam);
      teamMsg.textContent = `¡Estás en el Team ${chosenTeam === 'nino' ? 'Niño' : 'Niña'}!`;

      const r = el.getBoundingClientRect();
      burst({ x: r.left + r.width / 2, y: r.top + r.height / 2, colors: TEAM_COLORS[chosenTeam], count: 120 });

      // Suma el voto de este invitado y muestra la barra
      registrarVotoLocal(chosenTeam);
      poll.classList.add('show');
      pintarVotos();

      const eraOculto = toRsvp.hidden;
      toRsvp.hidden = false;
      if (eraOculto) setTimeout(() => scrollToCard(el.closest('.card')), 80);
    });
  });

  /* =====================================================================
     Votación en vivo — % Niño vs % Niña
     ===================================================================== */
  let votos = { nino: 0, nina: 0 };

  function registrarVotoLocal(team) {
    try { localStorage.setItem('voto_revelacion', team); } catch (_) {}
    votos[team] = (votos[team] || 0) + 1;
  }

  function pintarVotos() {
    const total = votos.nino + votos.nina;
    const pNino = total ? Math.round((votos.nino / total) * 100) : 50;
    const pNina = total ? 100 - pNino : 50;

    // Deja siempre un mínimo visible para que ningún lado desaparezca
    $('segNino').style.width = Math.min(92, Math.max(8, pNino)) + '%';
    $('segNina').style.width = Math.min(92, Math.max(8, pNina)) + '%';
    $('pctNino').textContent = pNino + '%';
    $('pctNina').textContent = pNina + '%';
    $('pollBar').setAttribute('aria-label', `Niño ${pNino} por ciento, Niña ${pNina} por ciento`);
    $('pollTotal').textContent = total === 1
      ? '1 voto hasta ahora'
      : `${total} votos hasta ahora`;
  }

  async function cargarVotos() {
    if (!CONFIG.votosCsvUrl) return;
    try {
      const res = await fetch(CONFIG.votosCsvUrl, { cache: 'no-store' });
      if (!res.ok) return;
      const csv = await res.text();
      // Formato esperado: dos filas "nino,<n>" y "nina,<n>"
      const leidos = { nino: 0, nina: 0 };
      csv.split(/\r?\n/).forEach(linea => {
        const [clave, valor] = linea.split(',');
        const k = (clave || '').trim().toLowerCase().replace(/"/g, '');
        const v = parseInt((valor || '').replace(/"/g, ''), 10);
        if ((k === 'nino' || k === 'nina') && !isNaN(v)) leidos[k] = v;
      });
      // Suma el voto propio para que se vea reflejado de inmediato
      const propio = localStorage.getItem('voto_revelacion');
      votos = leidos;
      if (propio && (propio === 'nino' || propio === 'nina')) votos[propio] += 1;
      pintarVotos();
    } catch (_) { /* si falla, se queda con el conteo local */ }
  }
  cargarVotos();

  /* ============ Acompañantes ============ */
  const stepCount = $('stepCount'), stepWord = $('stepWord');
  const stepVal = document.querySelector('.step-val');
  function renderStep() {
    stepCount.textContent = companions;
    stepWord.textContent = companions === 1 ? 'acompañante' : 'acompañantes';
    stepVal.classList.remove('tick');
    void stepVal.offsetWidth;
    stepVal.classList.add('tick');
  }
  $('stepMinus').addEventListener('click', () => { vibrate(8); companions = Math.max(0, companions - 1); renderStep(); });
  $('stepPlus').addEventListener('click', () => { vibrate(8); companions = Math.min(20, companions + 1); renderStep(); });
  renderStep();

  /* ============ Validación en vivo del nombre ============ */
  const nameInput = $('rsvpName');
  const nameError = $('nameError');
  nameInput.addEventListener('input', () => {
    if (nameInput.value.trim()) { nameError.hidden = true; nameInput.classList.remove('invalid'); }
  });

  /* =====================================================================
     Envío del formulario
     ===================================================================== */
  const rsvpForm = $('rsvpForm');
  const rsvpSubmit = $('rsvpSubmit');

  function enviarAlSheet(payload) {
    if (!CONFIG.formUrl) return Promise.resolve();
    const f = CONFIG.formFields;
    const body = new URLSearchParams();
    body.append(f.nombre, payload.nombre);
    body.append(f.acompanantes, String(payload.acompanantes));
    body.append(f.equipo, payload.equipo === 'nino' ? 'Team Niño'
                        : payload.equipo === 'nina' ? 'Team Niña'
                        : 'Sin equipo');
    body.append(f.mensaje, payload.mensaje || '');

    // 'no-cors': el navegador no deja leer la respuesta de Google, pero el
    // envío sí se registra. Por eso el éxito no depende de poder leerla.
    return fetch(CONFIG.formUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    }).catch(() => {});
  }

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const msg = $('rsvpMsg').value.trim();

    if (!name) {
      nameError.hidden = false;
      nameInput.classList.add('invalid');
      nameInput.focus();
      vibrate([12, 60, 12]);
      return;
    }

    guestName = name;
    vibrate(12);

    const spinner = rsvpSubmit.querySelector('.spinner');
    const check = rsvpSubmit.querySelector('.btn-check');
    const txt = rsvpSubmit.querySelector('.btn-txt');
    spinner.hidden = false;
    txt.textContent = 'Enviando...';
    rsvpSubmit.disabled = true;

    const payload = {
      nombre: name,
      acompanantes: companions,
      equipo: chosenTeam || '',
      mensaje: msg
    };

    // Guarda localmente por si quiere volver a abrir la invitación
    try {
      localStorage.setItem('rsvp_revelacion', JSON.stringify({ ...payload, fecha: new Date().toISOString() }));
    } catch (_) {}

    Promise.race([
      enviarAlSheet(payload),
      new Promise(r => setTimeout(r, 6000)) // no dejar al invitado esperando
    ]).then(() => {
      spinner.hidden = true;
      check.hidden = false;
      txt.textContent = '¡Listo!';
      vibrate([10, 40, 10]);
      setTimeout(() => {
        const first = name.split(' ')[0] || name;
        const thanks = $('thanks');
        thanks.textContent = '';
        thanks.append(`Gracias ${first},`, document.createElement('br'), 'te esperamos con el alma');
        reveal(6);
        setTimeout(() => burst({ x: window.innerWidth / 2, y: window.innerHeight * 0.35, colors: GOLD, count: 150 }), 550);
      }, 480);
    });
  });

  /* ============ Aviso flotante ============ */
  let toastTimer = null;
  function toast(mensaje) {
    const t = $('toast');
    t.textContent = mensaje;
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => { t.hidden = true; }, 300);
    }, 3200);
  }

  /* =====================================================================
     Polvo dorado flotando
     ===================================================================== */
  function crearPolvo() {
    if (prefersReduced) return;
    const capa = $('dust');
    // Menos partículas en pantallas pequeñas para no gastar batería
    const cantidad = window.innerWidth < 600 ? 16 : 26;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cantidad; i++) {
      const p = document.createElement('i');
      const tam = 2 + Math.random() * 4;
      p.style.width = tam + 'px';
      p.style.height = tam + 'px';
      p.style.left = (Math.random() * 100).toFixed(2) + 'vw';
      p.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0) + 'px');
      p.style.animationDuration = (16 + Math.random() * 20).toFixed(1) + 's';
      p.style.animationDelay = '-' + (Math.random() * 30).toFixed(1) + 's';
      frag.appendChild(p);
    }
    capa.appendChild(frag);
  }
  crearPolvo();

  /* =====================================================================
     Brillo en los títulos + aparición al hacer scroll
     ===================================================================== */
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('seen');
        // El brillo solo va sobre texto dorado
        if (e.target.classList.contains('gold')) e.target.classList.add('lit');
        obs.unobserve(e.target);
      });
    }, { threshold: 0.12 });

    const observarNuevos = (card) => {
      // Texto dorado -> brillo
      card.querySelectorAll('.gold').forEach(el => {
        if (el.dataset.obs) return;
        el.dataset.obs = '1';
        obs.observe(el);
      });
      // Elementos estructurales -> aparición desde abajo
      card.querySelectorAll('.rule, .place, .ghost, .countdown, .teams, .datum').forEach(el => {
        if (el.dataset.obs) return;
        el.dataset.obs = '1';
        el.classList.add('reveal-up');
        obs.observe(el);
      });
      // Red de seguridad: si por lo que sea el observador no dispara,
      // nada se queda invisible.
      setTimeout(() => {
        card.querySelectorAll('.reveal-up:not(.seen)').forEach(el => {
          if (el.getBoundingClientRect().top < window.innerHeight + 400) el.classList.add('seen');
        });
      }, 2500);
    };

    cards.forEach(c => { if (!c.hidden) observarNuevos(c); });
    window.__observarNuevos = observarNuevos;
  }

  /* =====================================================================
     Onda al presionar botones
     ===================================================================== */
  document.addEventListener('pointerdown', (e) => {
    if (prefersReduced) return;
    const objetivo = e.target.closest('.btn, .ghost, .team, .step, .place');
    if (!objetivo) return;
    const r = objetivo.getBoundingClientRect();
    const d = Math.max(r.width, r.height);
    const onda = document.createElement('span');
    onda.className = 'ripple';
    onda.style.width = onda.style.height = d + 'px';
    onda.style.left = (e.clientX - r.left - d / 2) + 'px';
    onda.style.top = (e.clientY - r.top - d / 2) + 'px';
    if (getComputedStyle(objetivo).position === 'static') objetivo.style.position = 'relative';
    objetivo.appendChild(onda);
    setTimeout(() => onda.remove(), 640);
  }, { passive: true });

  /* ============ Parallax suave del fondo de cada tarjeta ============ */
  if (!prefersReduced) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        document.querySelectorAll('.card:not([hidden]) .card-bg').forEach(bg => {
          const r = bg.parentElement.getBoundingClientRect();
          if (r.bottom < -80 || r.top > window.innerHeight + 80) return;
          const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
          bg.style.transform = `translateY(${(p * 22).toFixed(1)}px) scale(1.06)`;
        });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ============ Confeti ============ */
  const canvas = $('confetti');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let rafId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function burst({ x, y, colors, count = 90 }) {
    if (prefersReduced) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 7;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: 4 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        life: 0,
        maxLife: 70 + Math.random() * 45,
        shape: Math.random() > 0.5 ? 'rect' : 'circle'
      });
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function tick() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles.forEach(p => {
      p.vy += 0.16;
      p.x += p.vx; p.y += p.vy;
      p.rot += p.vr; p.life++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    particles = particles.filter(p => p.life < p.maxLife);
    rafId = particles.length ? requestAnimationFrame(tick) : null;
  }
})();
