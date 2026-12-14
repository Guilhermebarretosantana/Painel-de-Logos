/* =====================================================================
   PAINEL DE LOGOS ANIMADAS – script.js
   ===================================================================== */
(function () {
  'use strict';

  /* ===================== CONFIGURAÇÃO (edite aqui) ===================== */
  const CONFIG = {
    titulo: 'Grupo de empresários',                 // deixe '' para esconder
    subtitulo: 'Empresas participantes',  // deixe '' para esconder

    // ---------- CADASTRO DAS LOGOS ----------
    // 1) Coloque o arquivo na pasta "logos/"
    // 2) Escreva o nome dele aqui (PNG, JPG, JPEG, SVG ou WebP)
    // Para remover uma logo: apague a linha (ou coloque // na frente).
    // Formato: { arquivo: 'logo.png', nome: 'Nome que aparece na lista do Pitch' },
    pastaLogos: 'logos/',
    logos: [
      { arquivo: 'loureiro.jpeg', nome: 'Loureiro Gestão de Riscos' },
      { arquivo: 'vmstudio4.jpeg', nome: 'VMStudio4 Automação Industrial' },
      { arquivo: 'anna-santana.jpeg', nome: 'Anna Santana Produtos de Beleza' },
      // Para mostrar uma foto ao lado da logo, use: { arquivo: 'logo.png', foto: 'foto.jpg' },
      { arquivo: 'alessandro.jpeg', nome: 'Alessandro Produtos' },
      { arquivo: 'marcia-castro.jpeg', nome: 'Márcia Castro Estética' },
      { arquivo: 'fran-alves.jpeg', nome: 'Fran Alves' },
      { arquivo: 'cop-pisos.jpeg', nome: 'Cop-Pisos' },
      { arquivo: 'ana-park.jpg', nome: 'Ana Park Administração' },
      { arquivo: 'breder.jpg', nome: 'Breder Planos de Saúde' },
      { arquivo: 'proporbem.jpg', nome: 'Proporbem Arquitetura' },
      { arquivo: 'aflaudizia-lisboa.jpg', nome: 'Aflaudizia Lisboa Advogada' },
      { arquivo: 'plak-flex.jpg', nome: 'Plak Flex' },
      { arquivo: 'pae-barbearia.jpg', nome: 'Pae Barbearia' },
      { arquivo: 'autcontrol.jpg', nome: 'AutControl' },
      { arquivo: 'sportbike.jpg', nome: 'Sportbike' },
      { arquivo: 'neves-parafusos.jpg', nome: 'Neves Parafusos' },
      { arquivo: 'mediar-sucessos.jpg', nome: 'Mediar Sucessos' },
      { arquivo: 'rafael-assis.jpg', nome: 'Rafael Assis Advogado' },
      { arquivo: 'brilho-estilo.jpg', nome: 'Brilho & Estilo' },
      { arquivo: 'gbs-tech.jpg', nome: 'GBS Tech Solutions' },
      { arquivo: 'ge-veiculos.jpg', nome: 'GE Veículos & Lava Rápido' },
      { arquivo: 'capretz.jpg', nome: 'Capretz Studio' },
      { arquivo: 'imagens-aereas.jpg', nome: 'Imagens Aéreas' },
      { arquivo: 'geovana-pazzotto.jpg', nome: 'Geovana Pazzotto Advocacia' },
      { arquivo: 'jairo-junior.jpg', nome: 'Dr. Jairo Junior Advogado' },
      { arquivo: 'verisure.jpg', nome: 'Verisure' },
      { arquivo: 'daros.jpg', nome: 'Darós Portas e Acessórios' },
      { arquivo: 'antares.jpg', nome: 'Antares Análises Clínicas' },
      { arquivo: 'on-street.jpg', nome: 'On Street' },
      { arquivo: 'madame-pisos.jpg', nome: 'Madâme Pisos' },
      { arquivo: 'azul-imoveis.jpg', nome: 'Azul Imóveis' },
      { arquivo: 'tata-bike.jpg', nome: 'Tata Bike Service' },
    ],

    // ---------- VELOCIDADE GERAL ----------
    // 1 = normal | 0.5 = metade | 2 = dobro (também ajustável no painel)
    velocidade: 1,
    // Velocidade de cada fileira (pixels/segundo em tela de 1080p)
    velocidadesBase: [42, 62, 50, 72],

    // ---------- PITCH (uma empresa por vez, em tela cheia) ----------
    // Ordem em que as empresas vão apresentar (nomes dos arquivos).
    // [] = mesma ordem da lista de logos acima. Exemplo: ['cop-pisos.jpeg', 'loureiro.jpeg']
    ordemPitch: [],

    // true  = todas as logos aparecem na tela ao mesmo tempo (cartões menores, mais fileiras)
    // false = cartões maiores, mas só parte das logos fica visível; o resto entra rolando
    mostrarTodas: true,
    maxFileiras: 6,
    fileiras: 'auto',        // 'auto' ou um número (1 a 8)
    espacamento: 0.28,       // espaço entre logos (proporção da altura do cartão)
    modoTeste: false,        // true = abre já com logos de exemplo
    quantidadeTeste: 12,
    ocultarControlesApos: 3500, // ms sem mexer o mouse
  };
  /* ==================================================================== */

  const ASPECTO_MIN = 0.8, ASPECTO_MAX = 3.4;
  const $ = (id) => document.getElementById(id);
  const els = {
    header: $('header'), titulo: $('titulo'), subtitulo: $('subtitulo'), stage: $('stage'),
    controls: $('controls'), btnFull: $('btnFull'), btnPause: $('btnPause'), btnDemo: $('btnDemo'),
    speed: $('speed'), speedOut: $('speedOut'), status: $('status'), pausado: $('pausado'),
    spotlight: $('spotlight'), spCard: $('spCard'), btnPitch: $('btnPitch'), btnPrev: $('btnPrev'),
    btnNext: $('btnNext'), pitchNav: $('pitchNav'), pitchSelect: $('pitchSelect'),
    btnSortear: $('btnSortear'), btnVoz: $('btnVoz'), btnReset: $('btnReset'), micDot: $('micDot'),
  };
  const params = new URLSearchParams(location.search);
  const state = {
    paused: false,
    speed: parseFloat(params.get('velocidade')) || CONFIG.velocidade,
    demo: params.get('teste') === '1' || CONFIG.modoTeste,
    real: null, demoList: null, lanes: [], last: 0, wake: null,
    pitch: false, pList: [], pIndex: 0,
    sort: false, sorteando: false, usadas: new Set(), hist: [], voz: false, vozPausaAte: 0,
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (a, n) => ((a % n) + n) % n;

  /* ---------- Carregamento das imagens (tolerante a falhas) ---------- */
  function loadOne(src, name) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve({ ok: true, src, name, w: img.naturalWidth || 400, h: img.naturalHeight || 200 });
      img.onerror = () => resolve({ ok: false, name });
      img.src = src;
    });
  }
  async function loadAll(items) {
    const res = await Promise.all(items.map(async (it) => {
      const r = await loadOne(it.src, it.name);
      r.label = it.label || it.name;
      if (r.ok && it.foto) { // foto é opcional: se faltar, mostra só a logo
        const f = await loadOne(it.foto, it.name + ' (foto)');
        if (f.ok) r.foto = it.foto; else console.warn('Foto não encontrada:', it.foto);
      }
      return r;
    }));
    return { ok: res.filter((r) => r.ok), failed: res.filter((r) => !r.ok).map((r) => r.name) };
  }

  /* ---------- Logos de exemplo (SVG gerado no código) ---------- */
  const PALETAS = [['#f5c451','#b8860b'],['#4cc9f0','#4361ee'],['#f72585','#7209b7'],['#80ed99','#2d6a4f'],
    ['#ff9f1c','#e71d36'],['#c77dff','#5a189a'],['#2ec4b6','#0b525b'],['#ffd166','#ef476f'],
    ['#90e0ef','#0077b6'],['#b5e48c','#168aad'],['#f4a261','#6d597a'],['#e9c46a','#264653']];
  const FORMATOS = [[640,320],[480,480],[800,260],[640,360],[560,420],[720,300]];
  function logoExemplo(i) {
    const [c1, c2] = PALETAS[i % PALETAS.length];
    const [w, h] = FORMATOS[i % FORMATOS.length];
    const n = String(i + 1).padStart(2, '0');
    const fs = Math.min(h * 0.14, w * 0.09);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="100%" height="100%" fill="#0d1220"/>
<circle cx="${w/2}" cy="${h*0.36}" r="${h*0.17}" fill="url(#g)"/>
<text x="${w/2}" y="${h*0.72}" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="${fs}" font-weight="700" fill="#fff" letter-spacing="3">EMPRESA</text>
<text x="${w/2}" y="${h*0.72 + fs*1.15}" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="${fs}" fill="${c1}">${n}</text></svg>`;
    return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), name: 'Exemplo ' + n };
  }

  /* ---------- Status e controles ---------- */
  let statusTimer;
  function setStatus(msg, ms) {
    els.status.textContent = msg;
    clearTimeout(statusTimer);
    if (msg) statusTimer = setTimeout(() => { els.status.textContent = ''; }, ms || 7000);
  }
  let hideTimer;
  function showControls() {
    els.controls.classList.remove('oculto');
    document.body.classList.remove('sem-cursor');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideControls, CONFIG.ocultarControlesApos);
  }
  function hideControls() {
    if (els.controls.matches(':hover') || els.controls.contains(document.activeElement)) { showControls(); return; }
    els.controls.classList.add('oculto');
    document.body.classList.add('sem-cursor');
  }
  function setSpeed(v) {
    state.speed = clamp(Math.round(v * 10) / 10, 0.2, 3);
    els.speed.value = state.speed;
    els.speedOut.textContent = state.speed.toFixed(1).replace('.', ',') + '×';
  }
  function setPaused(p) {
    state.paused = p;
    els.btnPause.textContent = p ? 'Retomar (Espaço)' : 'Pausar (Espaço)';
    els.pausado.hidden = !p;
  }
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const r = document.documentElement.requestFullscreen;
      if (r) r.call(document.documentElement).catch(() => {});
    } else {
      document.exitFullscreen();
    }
  }
  async function keepAwake() { // evita que a tela apague durante o evento
    try {
      if ('wakeLock' in navigator && !state.wake) {
        state.wake = await navigator.wakeLock.request('screen');
        state.wake.addEventListener('release', () => { state.wake = null; });
      }
    } catch (e) { /* sem suporte: ignore */ }
  }

  /* ---------- Montagem das fileiras ---------- */
  function build() {
    els.stage.textContent = '';
    state.lanes = [];
    const list = state.demo ? state.demoList : state.real.ok;
    if (!list || !list.length) return;

    const W = els.stage.clientWidth, H = els.stage.clientHeight;
    if (!W || !H) return;
    const larg = (l, ch) => ch * clamp(l.w / l.h, ASPECTO_MIN, ASPECTO_MAX) + (l.foto ? ch : 0);
    // Distribui as logos entre n fileiras deixando todas com comprimento parecido
    const dimensionar = (n) => {
      const rowH = H / n, cardH = Math.max(40, Math.min(rowH * 0.72, W * 0.4)), gap = cardH * CONFIG.espacamento;
      const tot = new Array(n).fill(0), groups = Array.from({ length: n }, () => []);
      list.forEach((l) => {
        let k = 0;
        for (let j = 1; j < n; j++) if (tot[j] < tot[k]) k = j;
        groups[k].push(l);
        tot[k] += larg(l, cardH) + gap;
      });
      return { n, rowH, cardH, gap, groups, maxLen: Math.max.apply(null, tot) };
    };
    let lay;
    if (CONFIG.fileiras !== 'auto') {
      lay = dimensionar(Math.min(clamp(+CONFIG.fileiras || 3, 1, 8), list.length));
    } else if (CONFIG.mostrarTodas) {
      // usa o MENOR número de fileiras em que TODAS as logos cabem na tela ao mesmo tempo
      const maxN = Math.min(CONFIG.maxFileiras, list.length);
      for (let n = Math.min(2, maxN); n <= maxN; n++) { lay = dimensionar(n); if (lay.maxLen <= W * 0.88) break; }
    } else {
      lay = dimensionar(Math.min(clamp(Math.round(H / 260), 2, 4), list.length));
    }
    const { rowH, cardH, gap, groups } = lay;
    const escala = window.innerHeight / 1080;

    groups.forEach((group, li) => {
      // gira a ordem para fileiras vizinhas não ficarem alinhadas
      const base = group.slice(li % group.length).concat(group.slice(0, li % group.length));
      const widths = base.map((l) => cardH * clamp(l.w / l.h, ASPECTO_MIN, ASPECTO_MAX) + (l.foto ? cardH : 0));
      const setLen = widths.reduce((s, w) => s + w + gap, 0);
      const maxW = Math.max.apply(null, widths);
      const reps = Math.max(1, Math.ceil((W + maxW + gap * 2) / setLen));

      const laneEl = document.createElement('div');
      laneEl.className = 'lane';
      laneEl.style.top = li * rowH + 'px';
      laneEl.style.height = rowH + 'px';

      const items = [];
      let p = 0;
      for (let r = 0; r < reps; r++) {
        base.forEach((l, k) => {
          const card = document.createElement('div');
          card.className = 'logo-card';
          card.style.width = widths[k] + 'px';
          card.style.height = cardH + 'px';
          card.style.top = (rowH - cardH) / 2 + 'px';
          card.style.borderRadius = cardH * 0.09 + 'px';
          const img = document.createElement('img');
          img.alt = l.name || '';
          img.decoding = 'async';
          img.draggable = false;
          img.onerror = () => { card.style.visibility = 'hidden'; }; // arquivo sumiu: só esconde
          img.src = l.src;
          if (l.foto) { // cartão duplo: foto quadrada + logo
            card.classList.add('com-foto');
            const f = document.createElement('img');
            f.className = 'foto'; f.alt = 'Foto'; f.decoding = 'async'; f.draggable = false;
            f.style.width = cardH + 'px';
            f.onerror = () => { f.style.visibility = 'hidden'; };
            f.src = l.foto;
            img.style.width = (widths[k] - cardH) + 'px';
            card.appendChild(f);
          }
          card.appendChild(img);
          laneEl.appendChild(card);
          items.push({ el: card, p: p });
          p += widths[k] + gap;
        });
      }
      els.stage.appendChild(laneEl);
      const L = p; // comprimento do ciclo: sempre >= W + maior logo => sem buracos
      state.lanes.push({
        items, L, lm: maxW,
        dir: li % 2 === 0 ? -1 : 1,                 // alterna esquerda / direita
        speed: CONFIG.velocidadesBase[li % CONFIG.velocidadesBase.length] * escala,
        s: Math.random() * L,
      });
    });
    render(0);
  }

  /* ---------- Animação ---------- */
  function render(dt) {
    const k = dt * state.speed;
    for (const lane of state.lanes) {
      lane.s = mod(lane.s + lane.dir * lane.speed * k, lane.L);
      for (const it of lane.items) {
        const x = mod(it.p + lane.s, lane.L) - lane.lm;
        it.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      }
    }
  }
  function tick(t) {
    requestAnimationFrame(tick);
    const dt = Math.min((t - state.last) / 1000, 0.1); // evita saltos após travamentos
    state.last = t;
    if (!state.paused && !state.pitch && dt > 0) render(dt);
  }

  /* ---------- Modo teste x logos reais ---------- */
  async function applyMode() {
    if (state.demo && !state.demoList) {
      const items = Array.from({ length: CONFIG.quantidadeTeste }, (_, i) => logoExemplo(i));
      state.demoList = (await loadAll(items)).ok;
    }
    if (!state.demo && !state.real.ok.length) {
      state.demo = true; // nenhuma logo real: usa exemplos para não ficar tela vazia
      if (!state.demoList) {
        state.demoList = (await loadAll(Array.from({ length: CONFIG.quantidadeTeste }, (_, i) => logoExemplo(i)))).ok;
      }
      setStatus('Nenhuma logo encontrada na pasta "' + CONFIG.pastaLogos + '". Mostrando exemplos.', 15000);
    }
    els.btnDemo.setAttribute('aria-pressed', String(state.demo));
    els.btnDemo.textContent = state.demo ? 'Modo teste: LIGADO (T)' : 'Modo teste (T)';
    exitPitch();
    preparePitch();
    build();
  }

  /* ---------- PITCH: só a marca de quem está apresentando ---------- */
  function bonito(nome) {
    return nome.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  }
  function preparePitch() {
    const list = (state.demo ? state.demoList : state.real.ok) || [];
    const ordem = CONFIG.ordemPitch || [];
    const first = ordem.map((n) => list.find((l) => l.name === n)).filter(Boolean);
    state.pList = first.concat(list.filter((l) => first.indexOf(l) < 0));
    state.pIndex = 0; state.usadas = new Set(); state.hist = [];
    const sel = els.pitchSelect;
    sel.textContent = '';
    sel.appendChild(new Option('Ir para empresa…', ''));
    state.pList.forEach((l, i) => sel.appendChild(new Option((i + 1) + '. ' + l.label, String(i))));
    sel.value = '';
  }
  function fillSpot(item) {
    if (!item) return;
    const bw = window.innerWidth * 0.86, bh = window.innerHeight * 0.8;
    const asp = item.w / item.h, tot = asp + (item.foto ? 1 : 0);
    const ch = Math.min(bh, bw / tot);
    const card = els.spCard;
    card.textContent = '';
    card.style.width = ch * tot + 'px';
    card.style.height = ch + 'px';
    card.style.borderRadius = Math.min(ch * 0.04, 28) + 'px';
    if (item.foto) {
      const f = new Image(); f.className = 'sp-foto'; f.alt = ''; f.style.width = ch + 'px'; f.src = item.foto;
      card.appendChild(f);
    }
    const im = new Image(); im.alt = item.label || ''; im.style.width = ch * asp + 'px'; im.src = item.src;
    card.appendChild(im);
  }
  let spToken = 0;
  function showSpot(i, animar) {
    state.pIndex = i;
    const item = state.pList[i], tk = ++spToken;
    const trocar = () => { if (tk !== spToken) return; fillSpot(item); els.spCard.classList.remove('sp-out'); };
    if (animar) { els.spCard.classList.add('sp-out'); setTimeout(trocar, 250); } else trocar();
    els.pitchSelect.value = String(i);
    setStatus((i + 1) + ' de ' + state.pList.length + ' — ' + item.label, 4000);
  }
  function enterPitch(i) {
    if (!state.pList.length) return;
    const jaAtivo = state.pitch;
    state.sort = false; sorteioTk++; state.sorteando = false;
    state.pitch = true;
    els.spotlight.classList.add('ativo');
    els.btnPitch.setAttribute('aria-pressed', 'true');
    els.btnPitch.textContent = 'Sair do pitch (P)';
    els.pitchNav.hidden = false;
    showSpot(clamp(i, 0, state.pList.length - 1), jaAtivo);
  }
  function exitPitch() {
    if (!state.pitch) return;
    state.sort = false; sorteioTk++; state.sorteando = false;
    state.pitch = false;
    els.spotlight.classList.remove('ativo');
    els.btnPitch.setAttribute('aria-pressed', 'false');
    els.btnPitch.textContent = 'Pitch (P)';
    els.pitchNav.hidden = true;
    els.pitchSelect.value = '';
  }
  function togglePitch() { if (state.pitch) exitPitch(); else enterPitch(state.pIndex); }
  function nextPitch() {
    if (!state.pitch) return;
    if (state.pIndex < state.pList.length - 1) showSpot(state.pIndex + 1, true);
    else { state.pIndex = 0; exitPitch(); } // depois da última, volta ao painel animado
  }
  function prevPitch() { if (state.pitch && state.pIndex > 0) showSpot(state.pIndex - 1, true); }

  /* ---------- SORTEIO: sorteia uma empresa (sem repetir) e mostra só a marca ---------- */
  let sorteioTk = 0;
  function aleatorio(n) { // aleatório "de verdade" do navegador (crypto)
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    return Math.floor(a[0] / 4294967296 * n);
  }
  function sortear(pular) {
    if (state.sorteando) return;
    const todas = state.pList;
    if (!todas.length) return;
    let evitar = null;
    if (pular && state.hist.length) { evitar = state.hist.pop(); state.usadas.delete(evitar.name); }
    let pool = todas.filter((l) => !state.usadas.has(l.name) && l !== evitar);
    if (!pool.length) pool = todas.filter((l) => !state.usadas.has(l.name));
    if (!pool.length) {
      exitPitch();
      setStatus('Todas as ' + todas.length + ' empresas já foram sorteadas. Aperte R para reiniciar.', 20000);
      showControls();
      return;
    }
    const alvo = pool[aleatorio(pool.length)];
    state.usadas.add(alvo.name); state.hist.push(alvo);
    state.sorteando = true;
    const tk = ++sorteioTk;
    state.pitch = true; state.sort = true;
    els.spotlight.classList.add('ativo');
    els.btnPitch.setAttribute('aria-pressed', 'true');
    els.btnPitch.textContent = 'Sair do pitch (P)';
    els.pitchNav.hidden = true;
    els.pitchSelect.value = '';
    els.spCard.classList.remove('sp-win', 'sp-out');
    let atraso = 70;
    const girar = () => { // roleta que vai desacelerando até parar na sorteada
      if (tk !== sorteioTk) return;
      const fim = atraso > 380;
      fillSpot(fim ? alvo : todas[aleatorio(todas.length)]);
      if (fim) {
        state.sorteando = false;
        els.spCard.classList.add('sp-win');
        setStatus('Sorteada ' + state.hist.length + ' de ' + todas.length + ': ' + alvo.label, 10000);
        return;
      }
      atraso *= 1.13;
      setTimeout(girar, atraso);
    };
    girar();
  }
  function reiniciarSorteio() {
    state.usadas = new Set(); state.hist = [];
    setStatus('Sorteio reiniciado: as ' + state.pList.length + ' empresas voltaram ao sorteio.', 8000);
    showControls();
  }

  /* ---------- VOZ: o apresentador fala e o painel obedece (Chrome + internet) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function marcarVoz(estado) { // '' = desligada | 'ok' = ouvindo | 'erro'
    els.micDot.hidden = !estado;
    els.micDot.className = 'mic-dot ' + estado;
    els.btnVoz.setAttribute('aria-pressed', String(!!estado && estado !== 'erro'));
    els.btnVoz.textContent = state.voz ? 'Voz: LIGADA (V)' : 'Voz (V)';
  }
  function comandoDeVoz(txt) {
    if (Date.now() < state.vozPausaAte) return false;
    const t = norm(txt);
    let cmd = null;
    if (/\bpainel\b|\bencerrar\b/.test(t)) cmd = 'painel';
    else if (/\bpular\b|\boutro\b|\boutra\b|de novo|novamente/.test(t)) cmd = 'pular';
    else if (/sortei|sortear/.test(t)) cmd = 'sortear';
    if (!cmd) return false;
    state.vozPausaAte = Date.now() + 4500; // evita disparar duas vezes
    if (cmd === 'painel') exitPitch(); else sortear(cmd === 'pular');
    return true;
  }
  function ligarVoz() {
    if (!SR) { setStatus('Este navegador não tem reconhecimento de voz. Use o Google Chrome (ou aperte S).', 15000); showControls(); return; }
    if (rec) return;
    state.voz = true;
    rec = new SR();
    rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = true;
    const feitos = new Set();
    rec.onstart = () => marcarVoz('ok');
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!feitos.has(i) && comandoDeVoz(e.results[i][0].transcript)) feitos.add(i);
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        desligarVoz();
        marcarVoz('erro');
        setStatus('Microfone bloqueado. Clique no cadeado ao lado do endereço e permita o microfone. Enquanto isso use a tecla S.', 20000);
        showControls();
      } else if (e.error === 'network') {
        marcarVoz('erro');
        setStatus('Sem internet: a voz do Chrome precisa de conexão. Use a tecla S.', 15000);
        showControls();
      }
    };
    rec.onend = () => { // o Chrome encerra de tempos em tempos: religa sozinho
      feitos.clear();
      if (state.voz && rec) setTimeout(() => { try { rec.start(); } catch (e) { /* já iniciado */ } }, 500);
    };
    try { rec.start(); } catch (e) { /* ignora */ }
    marcarVoz('ok');
  }
  function desligarVoz() {
    state.voz = false;
    if (rec) { rec.onend = null; try { rec.stop(); } catch (e) { /* ok */ } rec = null; }
    marcarVoz('');
  }
  function alternarVoz() { if (state.voz) desligarVoz(); else ligarVoz(); }

  /* ---------- Inicialização ---------- */
  async function init() {
    if (CONFIG.titulo || CONFIG.subtitulo) {
      els.titulo.textContent = CONFIG.titulo;
      els.subtitulo.textContent = CONFIG.subtitulo;
      els.header.hidden = false;
    }
    setSpeed(state.speed);

    els.btnFull.onclick = toggleFullscreen;
    els.btnPause.onclick = () => setPaused(!state.paused);
    els.btnDemo.onclick = () => { state.demo = !state.demo; applyMode(); };
    els.speed.oninput = () => setSpeed(parseFloat(els.speed.value));
    els.stage.ondblclick = toggleFullscreen;
    els.btnPitch.onclick = togglePitch;
    els.btnSortear.onclick = () => sortear(false);
    els.btnVoz.onclick = alternarVoz;
    els.btnReset.onclick = reiniciarSorteio;
    els.controls.addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') e.target.blur(); });
    els.btnNext.onclick = nextPitch;
    els.btnPrev.onclick = prevPitch;
    els.pitchSelect.onchange = () => {
      const v = els.pitchSelect.value;
      if (v !== '') enterPitch(parseInt(v, 10));
      els.pitchSelect.blur();
    };

    ['mousemove', 'pointerdown', 'touchstart'].forEach((e) => document.addEventListener(e, showControls, { passive: true }));
    document.addEventListener('pointerdown', keepAwake, { once: true });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
    document.addEventListener('keydown', (e) => {
      showControls();
      const k = e.key.toLowerCase();
      const emControle = /^(button|input|select)$/i.test(e.target.tagName);
      const seq = state.pitch && !state.sort; // pitch em ordem da lista (P) x sorteio (S)
      if (k === 'v' && !emControle) { alternarVoz(); return; }
      if (k === 'r' && !emControle) { reiniciarSorteio(); return; }
      if (k === 's' || (!seq && !emControle && (k === 'enter' || k === 'pagedown' || (state.sort && k === ' ')))) {
        e.preventDefault(); sortear(false); return;
      }
      if (k === 'p') { e.preventDefault(); togglePitch(); return; }
      if (seq) { // navegação estilo slides (funciona com passador de slides/clicker)
        if (['arrowright', 'arrowdown', 'pagedown'].includes(k) || (k === ' ' && !emControle)) { e.preventDefault(); nextPitch(); return; }
        if (['arrowleft', 'arrowup', 'pageup'].includes(k)) { e.preventDefault(); prevPitch(); return; }
      }
      if (state.pitch && k === 'escape') { exitPitch(); return; }
      if (k === 'f') toggleFullscreen();
      else if (k === 't') { state.demo = !state.demo; applyMode(); }
      else if (k === ' ' && !emControle) { e.preventDefault(); setPaused(!state.paused); }
      else if (k === '+' || k === '=') setSpeed(state.speed + 0.1);
      else if (k === '-') setSpeed(state.speed - 0.1);
      else if (k === '0') setSpeed(CONFIG.velocidade);
    });
    document.addEventListener('fullscreenchange', () => {
      els.btnFull.textContent = document.fullscreenElement ? 'Sair da tela cheia (F)' : 'Tela cheia (F)';
    });

    let rt;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (state.pitch) fillSpot(state.pList[state.pIndex]); }, 200); };
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(els.stage);
    else window.addEventListener('resize', onResize);

    const itens = CONFIG.logos.map((e) => {
      const o = typeof e === 'string' ? { arquivo: e } : e;
      return {
        src: encodeURI(CONFIG.pastaLogos + o.arquivo), name: o.arquivo, label: o.nome || bonito(o.arquivo),
        foto: o.foto ? encodeURI(CONFIG.pastaLogos + o.foto) : null,
      };
    });
    state.real = await loadAll(itens);
    if (state.real.failed.length) {
      console.warn('Logos não encontradas:', state.real.failed);
      setStatus('Não encontrada(s): ' + state.real.failed.join(', '), 20000);
    }
    await applyMode();
    keepAwake();
    showControls();
    state.last = performance.now();
    requestAnimationFrame(tick);
  }
  init();
})();
