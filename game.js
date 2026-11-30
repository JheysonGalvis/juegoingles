/* =========================================================
   ¡Un salto de manos y estrellas! — Leo & Max
   Videojuego educativo 2D en Pixel Art (LSC + Inglés)
   ========================================================= */

(() => {
  'use strict';

  // --- DOM Elements ---
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const hudLives = document.getElementById('hud-lives');
  const hudStars = document.getElementById('hud-stars');
  const hudScore = document.getElementById('hud-score');
  const hudPlanet = document.getElementById('hud-planet');
  const hudSignsCount = document.getElementById('hud-signs-count');

  const overlayStart = document.getElementById('overlay-start');
  const overlaySign = document.getElementById('overlay-sign');
  const overlayDict = document.getElementById('overlay-dictionary');
  const overlayEnd = document.getElementById('overlay-end');

  const btnPlay = document.getElementById('btn-play');
  const btnSound = document.getElementById('btn-sound');
  const btnToggleControls = document.getElementById('btn-toggle-controls');
  const btnDictionary = document.getElementById('btn-dictionary');
  const btnCloseDict = document.getElementById('btn-close-dict');
  const btnContinueSign = document.getElementById('btn-continue-sign');
  const btnSpeakEn = document.getElementById('btn-speak-en');
  const btnSpeakEs = document.getElementById('btn-speak-es');
  const btnEndAction = document.getElementById('btn-end-action');
  const mobileControlsEl = document.getElementById('mobile-controls');

  // --- Constants ---
  const LOGICAL_W = 960;
  const LOGICAL_H = 540;
  const GRAVITY = 1480;
  const MOVE_SPEED = 290;
  const JUMP_VEL = -590;

  // --- Audio Synthesizer (Web Audio API 8-bit) ---
  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    tone(freq, duration, type = 'square', gainVal = 0.08, slideTo = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }
    jump() { this.tone(320, 0.14, 'square', 0.07, 640); }
    shoot() { this.tone(760, 0.11, 'sawtooth', 0.06, 220); }
    star() {
      this.tone(660, 0.08, 'triangle', 0.09);
      setTimeout(() => this.tone(990, 0.12, 'triangle', 0.09), 60);
    }
    meteorPop() { this.tone(240, 0.15, 'sawtooth', 0.08, 70); }
    hurt() { this.tone(180, 0.25, 'sawtooth', 0.1, 65); }
    magicBlock() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.12, 'triangle', 0.09), i * 70);
      });
    }
    levelWin() {
      [523, 659, 784, 659, 1046].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.15, 'square', 0.07), i * 100);
      });
    }
  }
  const sfx = new SoundFX();

  // --- Speech Synthesis Helper ---
  function speakWord(text, lang) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.92;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  }

  // --- LSC + English Magic Signs Database (12 Signs) ---
  const SIGNS_DB = [
    {
      id: 'hola',
      es: 'Hola',
      en: 'Hello',
      desc: 'Lleva la mano abierta cerca de tu frente o sien y muévela suavemente hacia afuera saludando con una sonrisa.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <rect x="24" y="28" width="16" height="22" rx="4" fill="#f4a261"/>
        <rect x="20" y="14" width="4" height="16" rx="2" fill="#f4a261"/>
        <rect x="26" y="10" width="4" height="20" rx="2" fill="#f4a261"/>
        <rect x="32" y="10" width="4" height="20" rx="2" fill="#f4a261"/>
        <rect x="38" y="14" width="4" height="16" rx="2" fill="#f4a261"/>
        <rect x="14" y="30" width="10" height="5" rx="2" fill="#f4a261"/>
        <path d="M46 16 Q54 24 46 32" stroke="#ffd166" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M51 12 Q60 24 51 36" stroke="#06d6a0" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'estrella',
      es: 'Estrella',
      en: 'Star',
      desc: 'Con ambos dedos índices apuntando hacia arriba, frótalos alternadamente mirando al cielo como si brillaran.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <polygon points="32,6 38,22 55,22 41,32 46,48 32,38 18,48 23,32 9,22 26,22" fill="#ffd166" stroke="#fff3b0" stroke-width="2"/>
        <circle cx="16" cy="14" r="2.5" fill="#4cc9f0"/>
        <circle cx="50" cy="48" r="2.5" fill="#06d6a0"/>
      </svg>`
    },
    {
      id: 'perro',
      es: 'Perro',
      en: 'Dog',
      desc: 'Da dos palmaditas suaves sobre tu muslo o chasquea los dedos llamando a Max con alegría.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <circle cx="32" cy="34" r="18" fill="#8d99ae" stroke="#4cc9f0" stroke-width="3"/>
        <polygon points="18,22 24,10 28,22" fill="#5c677d"/>
        <polygon points="46,22 40,10 36,22" fill="#5c677d"/>
        <rect x="22" y="26" width="8" height="3" fill="#fff"/>
        <rect x="34" y="26" width="8" height="3" fill="#fff"/>
        <circle cx="26" cy="31" r="2" fill="#111"/>
        <circle cx="38" cy="31" r="2" fill="#111"/>
        <polygon points="29,35 35,35 32,39" fill="#111"/>
        <rect x="24" y="39" width="16" height="6" rx="2" fill="#edf2f4"/>
      </svg>`
    },
    {
      id: 'amigo',
      es: 'Amigo',
      en: 'Friend',
      desc: 'Engancha los dos dedos índices entre sí y luego inviértelos, mostrando unión y amistad.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <path d="M14 34 C22 22, 34 22, 34 34" stroke="#f4a261" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M50 30 C42 42, 30 42, 30 30" stroke="#06d6a0" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="32" cy="16" r="4" fill="#ef476f"/>
      </svg>`
    },
    {
      id: 'planeta',
      es: 'Planeta',
      en: 'Planet',
      desc: 'Forma un puño con una mano (el planeta) y rodea alrededor con la otra mano dibujando su órbita.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <circle cx="32" cy="32" r="14" fill="#4cc9f0"/>
        <ellipse cx="32" cy="32" rx="26" ry="8" transform="rotate(-20 32 32)" fill="none" stroke="#ffd166" stroke-width="4"/>
      </svg>`
    },
    {
      id: 'saltar',
      es: 'Saltar',
      en: 'Jump',
      desc: 'Coloca dos dedos (índice y medio) sobre tu otra palma abierta y hazlos brincar hacia arriba.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <rect x="14" y="44" width="36" height="6" rx="3" fill="#b8c0ff"/>
        <path d="M26 38 L26 20 M38 38 L38 20" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>
        <path d="M32 10 L26 16 M32 10 L38 16" stroke="#06d6a0" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'gracias',
      es: 'Gracias',
      en: 'Thank you',
      desc: 'Toca suavemente tu barbilla con las yemas de los dedos y lleva la mano hacia adelante con gratitud.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <circle cx="32" cy="20" r="10" fill="#f4a261"/>
        <path d="M26 32 L38 32 L44 48 L20 48 Z" fill="#06d6a0"/>
        <path d="M34 28 Q46 32 52 40" stroke="#ffd166" stroke-width="4" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'feliz',
      es: 'Feliz',
      en: 'Happy',
      desc: 'Con las manos abiertas frente al pecho, haz círculos hacia arriba mostrando mucha alegría.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <circle cx="32" cy="32" r="18" fill="#ffd166"/>
        <circle cx="25" cy="27" r="2.5" fill="#141636"/>
        <circle cx="39" cy="27" r="2.5" fill="#141636"/>
        <path d="M23 36 Q32 45 41 36" stroke="#141636" stroke-width="3" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'aprender',
      es: 'Aprender',
      en: 'Learn',
      desc: 'Toma conocimiento de tu palma abierta y llévalo cerrando los dedos hacia tu frente.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <rect x="16" y="34" width="32" height="16" rx="3" fill="#4cc9f0"/>
        <line x1="32" y1="34" x2="32" y2="50" stroke="#141636" stroke-width="2"/>
        <path d="M32 28 L32 14 M26 20 L32 14 L38 20" stroke="#ffd166" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'universo',
      es: 'Universo',
      en: 'Universe',
      desc: 'Cruza las manos formando la letra U y ábrelas en un gran arco por encima de tu cabeza.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <circle cx="32" cy="32" r="22" fill="none" stroke="#b8c0ff" stroke-width="2" stroke-dasharray="4 4"/>
        <circle cx="32" cy="32" r="8" fill="#ef476f"/>
        <circle cx="16" cy="20" r="3" fill="#ffd166"/>
        <circle cx="48" cy="44" r="3" fill="#06d6a0"/>
        <circle cx="48" cy="18" r="2" fill="#4cc9f0"/>
      </svg>`
    },
    {
      id: 'juntos',
      es: 'Juntos',
      en: 'Together',
      desc: 'Junta ambos puños con los pulgares arriba y muévelos en círculo hacia adelante al mismo tiempo.',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <circle cx="24" cy="34" r="10" fill="#4cc9f0"/>
        <circle cx="40" cy="34" r="10" fill="#ffd166"/>
        <path d="M22 18 L32 12 L42 18" stroke="#06d6a0" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'amor',
      es: 'Amor',
      en: 'Love',
      desc: 'En LSC y lengua de señas internacional: levanta el pulgar, el índice y el meñique (🤟 "¡Te quiero!").',
      svg: `<svg viewBox="0 0 64 64" width="96" height="96">
        <path d="M32 52 C14 40, 12 22, 24 18 C30 16, 32 22, 32 22 C32 22, 34 16, 40 18 C52 22, 50 40, 32 52 Z" fill="#ef476f"/>
        <text x="32" y="38" text-anchor="middle" font-size="14" fill="#fff" font-weight="bold">🤟</text>
      </svg>`
    }
  ];

  // --- Level Definitions (3 Colorful Planets) ---
  const LEVELS = [
    {
      name: '🪐 Planeta 1: Arcoíris',
      skyTop: '#191447',
      skyBottom: '#3c1e70',
      planetColor: '#06d6a0',
      groundTop: '#06d6a0',
      groundBody: '#1b4332',
      worldWidth: 2400,
      platforms: [
        { x: 0, y: 470, w: 620, h: 70 },
        { x: 700, y: 470, w: 520, h: 70 },
        { x: 1300, y: 470, w: 500, h: 70 },
        { x: 1880, y: 470, w: 520, h: 70 },
        { x: 260, y: 365, w: 160, h: 22 },
        { x: 520, y: 295, w: 150, h: 22 },
        { x: 820, y: 350, w: 180, h: 22 },
        { x: 1120, y: 270, w: 170, h: 22 },
        { x: 1440, y: 355, w: 190, h: 22 },
        { x: 1740, y: 285, w: 170, h: 22 },
        { x: 2020, y: 360, w: 150, h: 22 }
      ],
      magicBlocks: [
        { x: 320, y: 245, signId: 'hola' },
        { x: 890, y: 225, signId: 'estrella' },
        { x: 1510, y: 230, signId: 'perro' },
        { x: 2075, y: 235, signId: 'amigo' }
      ],
      stars: [
        [200, 420], [290, 320], [360, 320], [560, 250], [620, 250],
        [780, 420], [870, 305], [940, 305], [1170, 225], [1230, 225],
        [1390, 420], [1500, 310], [1570, 310], [1790, 240], [1850, 240],
        [1960, 420], [2080, 315], [2180, 420]
      ],
      meteors: [
        { x: 500, y: 200, vx: -85, vy: 35, r: 22 },
        { x: 960, y: 170, vx: -100, vy: -30, r: 24 },
        { x: 1400, y: 190, vx: -110, vy: 40, r: 22 },
        { x: 1850, y: 160, vx: -115, vy: -35, r: 25 }
      ],
      portalX: 2270
    },
    {
      name: '💎 Planeta 2: Cristales',
      skyTop: '#0f173a',
      skyBottom: '#2a1b5e',
      planetColor: '#4cc9f0',
      groundTop: '#4cc9f0',
      groundBody: '#1d3557',
      worldWidth: 2600,
      platforms: [
        { x: 0, y: 470, w: 480, h: 70 },
        { x: 580, y: 430, w: 220, h: 24 },
        { x: 900, y: 370, w: 220, h: 24 },
        { x: 1220, y: 470, w: 460, h: 70 },
        { x: 1780, y: 400, w: 220, h: 24 },
        { x: 2100, y: 470, w: 500, h: 70 },
        { x: 300, y: 345, w: 150, h: 22 },
        { x: 660, y: 270, w: 160, h: 22 },
        { x: 1360, y: 335, w: 180, h: 22 },
        { x: 1620, y: 255, w: 160, h: 22 },
        { x: 2200, y: 340, w: 170, h: 22 }
      ],
      magicBlocks: [
        { x: 355, y: 220, signId: 'planeta' },
        { x: 720, y: 145, signId: 'saltar' },
        { x: 1430, y: 210, signId: 'gracias' },
        { x: 2265, y: 215, signId: 'feliz' }
      ],
      stars: [
        [180, 420], [330, 300], [390, 300], [640, 380], [710, 225],
        [960, 320], [1030, 320], [1280, 420], [1400, 290], [1480, 290],
        [1670, 210], [1840, 350], [1920, 350], [2180, 420], [2270, 295], [2360, 420]
      ],
      meteors: [
        { x: 460, y: 180, vx: -115, vy: 45, r: 23 },
        { x: 860, y: 150, vx: -125, vy: -45, r: 24 },
        { x: 1320, y: 210, vx: -130, vy: 50, r: 24 },
        { x: 1760, y: 140, vx: -135, vy: -40, r: 26 },
        { x: 2150, y: 180, vx: -140, vy: 45, r: 25 }
      ],
      portalX: 2460
    },
    {
      name: '🌌 Planeta 3: Galaxia',
      skyTop: '#16092b',
      skyBottom: '#4a124e',
      planetColor: '#ef476f',
      groundTop: '#f72585',
      groundBody: '#3a0ca3',
      worldWidth: 2800,
      platforms: [
        { x: 0, y: 470, w: 440, h: 70 },
        { x: 540, y: 405, w: 180, h: 22 },
        { x: 820, y: 340, w: 180, h: 22 },
        { x: 1100, y: 275, w: 180, h: 22 },
        { x: 1380, y: 470, w: 460, h: 70 },
        { x: 1940, y: 390, w: 190, h: 22 },
        { x: 2230, y: 470, w: 570, h: 70 },
        { x: 240, y: 345, w: 150, h: 22 },
        { x: 1520, y: 340, w: 180, h: 22 },
        { x: 2340, y: 340, w: 180, h: 22 }
      ],
      magicBlocks: [
        { x: 295, y: 220, signId: 'aprender' },
        { x: 1170, y: 150, signId: 'universo' },
        { x: 1590, y: 215, signId: 'juntos' },
        { x: 2410, y: 215, signId: 'amor' }
      ],
      stars: [
        [150, 420], [280, 300], [340, 300], [600, 360], [880, 295],
        [1160, 230], [1220, 230], [1450, 420], [1560, 295], [1640, 295],
        [2010, 345], [2290, 420], [2390, 295], [2470, 295], [2560, 420]
      ],
      meteors: [
        { x: 450, y: 160, vx: -135, vy: 55, r: 24 },
        { x: 780, y: 130, vx: -145, vy: -50, r: 25 },
        { x: 1180, y: 190, vx: -150, vy: 55, r: 26 },
        { x: 1600, y: 140, vx: -155, vy: -55, r: 25 },
        { x: 2050, y: 170, vx: -160, vy: 60, r: 27 },
        { x: 2420, y: 140, vx: -165, vy: -50, r: 26 }
      ],
      portalX: 2660
    }
  ];

  // --- Game State ---
  const state = {
    mode: 'start', // 'start' | 'playing' | 'paused_sign' | 'paused_dict' | 'level_end' | 'game_over' | 'victory'
    levelIdx: 0,
    lives: 3,
    stars: 0,
    score: 0,
    unlockedSigns: new Set(),
    cameraX: 0,
    time: 0,
    bgStars: Array.from({ length: 70 }, () => ({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * (LOGICAL_H - 120),
      size: Math.random() < 0.7 ? 2 : 3,
      twinkle: Math.random() * Math.PI * 2
    }))
  };

  // --- Input State ---
  const keys = { left: false, right: false, up: false, down: false };
  let jumpPressedJustNow = false;
  let shootCooldown = 0;

  // --- Entities ---
  let leo = null;
  let maxDog = null;
  let platforms = [];
  let magicBlocks = [];
  let starsList = [];
  let meteors = [];
  let bullets = [];
  let particles = [];
  let portal = null;
  let lastSafePos = { x: 80, y: 380 };

  function loadLevel(idx) {
    state.levelIdx = idx;
    const lvl = LEVELS[idx];
    hudPlanet.textContent = lvl.name;

    leo = {
      x: 80,
      y: 380,
      w: 36,
      h: 52,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      crouching: false,
      invuln: 0,
      walkAnim: 0,
      shootAnim: 0
    };
    lastSafePos = { x: 80, y: 380 };

    maxDog = {
      x: 36,
      y: 410,
      w: 34,
      h: 32,
      vx: 0,
      vy: 0,
      facing: 1,
      barkTimer: 0,
      barkText: ''
    };

    platforms = lvl.platforms.map(p => ({ ...p }));
    magicBlocks = lvl.magicBlocks.map(b => ({
      x: b.x,
      y: b.y,
      w: 44,
      h: 44,
      signId: b.signId,
      used: state.unlockedSigns.has(b.signId),
      bounceY: 0
    }));
    starsList = lvl.stars.map(([x, y]) => ({
      x,
      y,
      r: 13,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2
    }));
    meteors = lvl.meteors.map(m => ({
      ...m,
      startX: m.x,
      startY: m.y,
      alive: true,
      rot: 0
    }));

    bullets = [];
    particles = [];
    portal = { x: lvl.portalX, y: 374, w: 62, h: 96 };
    state.cameraX = 0;
    updateHUD();
  }

  function updateHUD() {
    hudLives.textContent = state.lives;
    hudStars.textContent = state.stars;
    hudScore.textContent = state.score;
    hudSignsCount.textContent = state.unlockedSigns.size;
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 190;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 3 + Math.floor(Math.random() * 4),
        color,
        life: 0.45 + Math.random() * 0.35
      });
    }
  }

  // --- Shooting ---
  function shoot(targetCanvasX = null, targetCanvasY = null) {
    if (state.mode !== 'playing' || shootCooldown > 0) return;
    shootCooldown = 0.22;
    leo.shootAnim = 0.16;
    sfx.shoot();

    const originX = leo.x + leo.w / 2 + leo.facing * 16;
    const originY = leo.y + (leo.crouching ? 28 : 22);

    let vx = leo.facing * 620;
    let vy = 0;

    if (targetCanvasX !== null && targetCanvasY !== null) {
      const worldTargetX = targetCanvasX + state.cameraX;
      const dx = worldTargetX - originX;
      const dy = targetCanvasY - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        vx = (dx / dist) * 640;
        vy = (dy / dist) * 640;
        leo.facing = dx >= 0 ? 1 : -1;
      }
    }

    bullets.push({
      x: originX,
      y: originY,
      vx,
      vy,
      r: 6,
      life: 1.4
    });

    spawnParticles(originX, originY, '#4cc9f0', 5);
  }

  // --- Sign Modal & Dictionary ---
  function openSignModal(signId) {
    const sign = SIGNS_DB.find(s => s.id === signId);
    if (!sign) return;

    const isNew = !state.unlockedSigns.has(sign.id);
    if (isNew) {
      state.unlockedSigns.add(sign.id);
      state.score += 100;
      updateHUD();
    }

    document.getElementById('sign-svg-container').innerHTML = sign.svg;
    document.getElementById('sign-word-es').textContent = sign.es;
    document.getElementById('sign-word-en').textContent = sign.en;
    document.getElementById('sign-description').textContent = sign.desc;

    btnSpeakEn.onclick = () => speakWord(sign.en, 'en-US');
    btnSpeakEs.onclick = () => speakWord(sign.es, 'es-CO');

    state.mode = 'paused_sign';
    overlaySign.classList.add('active');
    sfx.magicBlock();
    maxDog.barkTimer = 1.6;
    maxDog.barkText = '¡Guau! 🤟';
  }

  function renderDictionary() {
    const grid = document.getElementById('dict-grid');
    grid.innerHTML = '';
    SIGNS_DB.forEach(sign => {
      const unlocked = state.unlockedSigns.has(sign.id);
      const card = document.createElement('div');
      card.className = `dict-item ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <div class="dict-item-svg">${unlocked ? sign.svg : '<svg viewBox="0 0 64 64" width="56" height="56"><rect x="12" y="12" width="40" height="40" rx="8" fill="#2b2f66"/><text x="32" y="39" text-anchor="middle" font-size="22" fill="#ffd166">?</text></svg>'}</div>
        <div class="dict-item-words">${unlocked ? sign.es : 'Bloqueado'}</div>
        <div class="dict-item-en">${unlocked ? sign.en : '???'}</div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          overlayDict.classList.remove('active');
          openSignModal(sign.id);
        });
      }
      grid.appendChild(card);
    });
  }

  // --- Controls Binding (Web + Mobile) ---
  window.addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
    if (e.key === 'ArrowUp') {
      if (!keys.up) jumpPressedJustNow = true;
      keys.up = true;
    }
    if (e.key === 'ArrowDown') keys.down = true;
    if ((e.key === 'Enter' || e.key === ' ') && state.mode === 'paused_sign') {
      closeSignModal();
    }
  });

  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
    if (e.key === 'ArrowUp') keys.up = false;
    if (e.key === 'ArrowDown') keys.down = false;
  });

  // Left-click on canvas to shoot
  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    if (state.mode !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const scaleY = LOGICAL_H / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    shoot(cx, cy);
  });

  // Mobile on-screen buttons (multi-touch pointer events)
  document.querySelectorAll('.ctrl-btn').forEach(btn => {
    const action = btn.dataset.action;
    const press = e => {
      e.preventDefault();
      btn.classList.add('pressed');
      if (action === 'left') keys.left = true;
      if (action === 'right') keys.right = true;
      if (action === 'up') {
        if (!keys.up) jumpPressedJustNow = true;
        keys.up = true;
      }
      if (action === 'down') keys.down = true;
      if (action === 'shoot') shoot();
    };
    const release = e => {
      e.preventDefault();
      btn.classList.remove('pressed');
      if (action === 'left') keys.left = false;
      if (action === 'right') keys.right = false;
      if (action === 'up') keys.up = false;
      if (action === 'down') keys.down = false;
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  // UI Buttons
  btnPlay.addEventListener('click', () => {
    sfx.init();
    overlayStart.classList.remove('active');
    state.lives = 3;
    state.stars = 0;
    state.score = 0;
    state.unlockedSigns.clear();
    loadLevel(0);
    state.mode = 'playing';
  });

  function closeSignModal() {
    overlaySign.classList.remove('active');
    state.mode = 'playing';
  }
  btnContinueSign.addEventListener('click', closeSignModal);

  btnSound.addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    btnSound.textContent = sfx.enabled ? '🔊' : '🔇';
  });

  btnToggleControls.addEventListener('click', () => {
    mobileControlsEl.classList.toggle('visible');
  });

  btnDictionary.addEventListener('click', () => {
    if (state.mode === 'playing') {
      state.mode = 'paused_dict';
      renderDictionary();
      overlayDict.classList.add('active');
    } else if (state.mode === 'paused_dict') {
      overlayDict.classList.remove('active');
      state.mode = 'playing';
    }
  });

  btnCloseDict.addEventListener('click', () => {
    overlayDict.classList.remove('active');
    if (state.mode === 'paused_dict') state.mode = 'playing';
  });

  btnEndAction.addEventListener('click', () => {
    overlayEnd.classList.remove('active');
    if (state.mode === 'level_end') {
      loadLevel(state.levelIdx + 1);
      state.mode = 'playing';
    } else {
      state.lives = 3;
      state.stars = 0;
      state.score = 0;
      state.unlockedSigns.clear();
      loadLevel(0);
      state.mode = 'playing';
    }
  });

  function showEndModal(type) {
    state.mode = type;
    const badge = document.getElementById('end-badge');
    const title = document.getElementById('end-title');
    const msg = document.getElementById('end-message');

    document.getElementById('end-stars').textContent = state.stars;
    document.getElementById('end-score').textContent = state.score;
    document.getElementById('end-signs').textContent = `${state.unlockedSigns.size}/${SIGNS_DB.length}`;

    if (type === 'level_end') {
      badge.textContent = '🌟 ¡PLANETA COMPLETADO! 🌟';
      title.textContent = '¡Gran salto, Leo y Max!';
      msg.textContent = '¡Sigan viajando juntos para descubrir más señas mágicas en inglés y LSC!';
      btnEndAction.textContent = 'Siguiente Planeta 🚀';
      sfx.levelWin();
    } else if (type === 'victory') {
      badge.textContent = '🏆 ¡AVENTURA UNIVERSAL COMPLETADA! 🏆';
      title.textContent = '¡Son héroes de las estrellas!';
      msg.textContent = '¡Porque aprender y jugar juntos es la mejor aventura del universo!';
      btnEndAction.textContent = 'Jugar de Nuevo ✨';
      sfx.levelWin();
    } else {
      badge.textContent = '💫 ¡CASI LO LOGRAN! 💫';
      title.textContent = '¡Inténtalo otra vez!';
      msg.textContent = 'Leo y Max están listos para otro salto espacial lleno de buena vibra.';
      btnEndAction.textContent = 'Reintentar 🚀';
    }
    overlayEnd.classList.add('active');
  }

  // --- Physics & Update ---
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function update(dt) {
    state.time += dt;
    if (state.mode !== 'playing') return;

    const lvl = LEVELS[state.levelIdx];
    if (shootCooldown > 0) shootCooldown -= dt;
    if (leo.shootAnim > 0) leo.shootAnim -= dt;
    if (leo.invuln > 0) leo.invuln -= dt;

    // Horizontal movement
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;
    leo.vx = moveDir * MOVE_SPEED;
    if (moveDir !== 0) {
      leo.facing = moveDir;
      leo.walkAnim += dt * 10;
    } else {
      leo.walkAnim = 0;
    }

    // Crouch / fast-fall
    leo.crouching = keys.down && leo.onGround;
    if (keys.down && !leo.onGround) {
      leo.vy += GRAVITY * 1.15 * dt;
    }

    // Jump with coyote time
    if (leo.onGround) leo.coyoteTimer = 0.11;
    else leo.coyoteTimer -= dt;

    if (jumpPressedJustNow && leo.coyoteTimer > 0) {
      leo.vy = JUMP_VEL;
      leo.onGround = false;
      leo.coyoteTimer = 0;
      sfx.jump();
      spawnParticles(leo.x + leo.w / 2, leo.y + leo.h, '#ffd166', 6);
    }
    jumpPressedJustNow = false;

    // Gravity
    leo.vy = Math.min(leo.vy + GRAVITY * dt, 900);

    // Move X & clamp to world
    leo.x += leo.vx * dt;
    if (leo.x < 0) leo.x = 0;
    if (leo.x + leo.w > lvl.worldWidth) leo.x = lvl.worldWidth - leo.w;

    // Move Y & Platform Collisions
    const prevBottom = leo.y + leo.h;
    leo.y += leo.vy * dt;
    leo.onGround = false;

    for (const p of platforms) {
      const withinX = leo.x + leo.w - 6 > p.x && leo.x + 6 < p.x + p.w;
      if (withinX && leo.vy >= 0 && prevBottom <= p.y + 12 && leo.y + leo.h >= p.y) {
        leo.y = p.y - leo.h;
        leo.vy = 0;
        leo.onGround = true;
        lastSafePos = { x: leo.x, y: leo.y - 4 };
      }
    }

    // Magic Blocks Collision (hit from below OR touch!)
    for (const b of magicBlocks) {
      if (b.bounceY < 0) {
        b.bounceY = Math.min(0, b.bounceY + 90 * dt);
      }
      if (rectsOverlap(leo, b)) {
        // Solid bounce if hitting from below
        if (leo.vy < 0 && leo.y > b.y + b.h * 0.4) {
          leo.vy = 120;
        }
        if (!b.used) {
          b.used = true;
          b.bounceY = -12;
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#ffd166', 18);
          openSignModal(b.signId);
          return;
        }
      }
    }

    // Fall off planet -> respawn safely (-1 heart)
    if (leo.y > LOGICAL_H + 60) {
      hurtLeo(true);
    }

    // Max the Schnauzer follows Leo smoothly!
    const targetMaxX = leo.x - leo.facing * 42;
    const dxMax = targetMaxX - maxDog.x;
    maxDog.x += dxMax * Math.min(1, dt * 7);
    maxDog.facing = Math.abs(dxMax) > 4 ? (dxMax > 0 ? 1 : -1) : leo.facing;
    const targetMaxY = leo.y + leo.h - maxDog.h;
    maxDog.y += (targetMaxY - maxDog.y) * Math.min(1, dt * 10);
    if (maxDog.barkTimer > 0) maxDog.barkTimer -= dt;

    // Collect Stars
    for (const s of starsList) {
      if (s.collected) continue;
      const dist = Math.hypot((leo.x + leo.w / 2) - s.x, (leo.y + leo.h / 2) - s.y);
      if (dist < 34) {
        s.collected = true;
        state.stars += 1;
        state.score += 25;
        updateHUD();
        sfx.star();
        spawnParticles(s.x, s.y, '#ffd166', 12);
      }
    }

    // Bullets vs Meteors
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) {
        bullets.splice(i, 1);
        continue;
      }
      for (const m of meteors) {
        if (!m.alive) continue;
        if (Math.hypot(b.x - m.x, b.y - m.y) < m.r + b.r) {
          m.alive = false;
          b.life = 0;
          state.score += 50;
          updateHUD();
          sfx.meteorPop();
          spawnParticles(m.x, m.y, '#ff6b6b', 16);
          spawnParticles(m.x, m.y, '#ffd166', 10);
          maxDog.barkTimer = 1.0;
          maxDog.barkText = '¡Genial!';
          break;
        }
      }
    }

    // Meteors Patrol & Collision with Leo
    for (const m of meteors) {
      if (!m.alive) continue;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += dt * 3;
      if (m.x < m.startX - 240 || m.x > m.startX + 140) m.vx *= -1;
      if (m.y < 90 || m.y > 410) m.vy *= -1;

      if (leo.invuln <= 0) {
        const dist = Math.hypot((leo.x + leo.w / 2) - m.x, (leo.y + leo.h / 2) - m.y);
        if (dist < m.r + 18) {
          hurtLeo(false);
        }
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Portal Check
    if (rectsOverlap(leo, portal)) {
      if (state.levelIdx < LEVELS.length - 1) {
        showEndModal('level_end');
      } else {
        showEndModal('victory');
      }
    }

    // Smooth Camera
    const targetCamX = Math.max(0, Math.min(lvl.worldWidth - LOGICAL_W, leo.x - LOGICAL_W * 0.35));
    state.cameraX += (targetCamX - state.cameraX) * Math.min(1, dt * 8);
  }

  function hurtLeo(fell) {
    state.lives -= 1;
    updateHUD();
    sfx.hurt();
    spawnParticles(leo.x + leo.w / 2, leo.y + leo.h / 2, '#ef476f', 16);

    if (state.lives <= 0) {
      showEndModal('game_over');
      return;
    }
    leo.invuln = 1.6;
    if (fell) {
      leo.x = lastSafePos.x;
      leo.y = lastSafePos.y - 20;
      leo.vy = 0;
    } else {
      leo.vy = -260;
    }
  }

  // --- Pixel-Art Rendering ---
  function drawBackground(lvl) {
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    grad.addColorStop(0, lvl.skyTop);
    grad.addColorStop(1, lvl.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Twinkling pixel stars (parallax)
    for (const st of state.bgStars) {
      const px = ((st.x - state.cameraX * 0.15) % LOGICAL_W + LOGICAL_W) % LOGICAL_W;
      const alpha = 0.45 + 0.55 * Math.sin(state.time * 3 + st.twinkle);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.floor(px), Math.floor(st.y), st.size, st.size);
    }

    // Colorful distant pixel planets (parallax)
    const p1x = 220 - (state.cameraX * 0.22) % 900;
    drawPixelPlanet(p1x, 110, 44, lvl.planetColor, '#ffd166');
    drawPixelPlanet(p1x + 520, 150, 30, '#ff9f1c', null);
  }

  function drawPixelPlanet(cx, cy, r, color, ringColor) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.28, cy - r * 0.25, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    if (ringColor) {
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.65, r * 0.35, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLeo() {
    if (leo.invuln > 0 && Math.floor(state.time * 16) % 2 === 0) return;

    const x = Math.floor(leo.x - state.cameraX);
    const crouchOffset = leo.crouching ? 10 : 0;
    const y = Math.floor(leo.y + crouchOffset);
    const f = leo.facing;
    const legSwing = Math.sin(leo.walkAnim) * 5;

    ctx.save();
    ctx.translate(x + leo.w / 2, y);
    ctx.scale(f, 1);

    // Boots / Legs
    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(-10, 36 - crouchOffset * 0.5 + legSwing, 8, 16 - crouchOffset * 0.5);
    ctx.fillRect(2, 36 - crouchOffset * 0.5 - legSwing, 8, 16 - crouchOffset * 0.5);

    // Body (Cheerful Teacher Space Vest)
    ctx.fillStyle = '#06d6a0';
    ctx.fillRect(-12, 18, 24, 20);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-4, 18, 8, 20); // Gold stripe

    // Head
    ctx.fillStyle = '#e09f67';
    ctx.fillRect(-10, 0, 20, 18);
    // Curly Hair
    ctx.fillStyle = '#3d2616';
    ctx.fillRect(-12, -4, 24, 7);
    ctx.fillRect(-12, 0, 4, 9);
    // Happy Eye & Smile
    ctx.fillStyle = '#141636';
    ctx.fillRect(3, 6, 3, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 13, 6, 2);

    // Space Pistol in hand
    const recoil = leo.shootAnim > 0 ? -4 : 0;
    ctx.fillStyle = '#e09f67';
    ctx.fillRect(6 + recoil, 22, 8, 5);
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(12 + recoil, 19, 14, 7);
    ctx.fillStyle = '#ef476f';
    ctx.fillRect(22 + recoil, 20, 5, 5);

    ctx.restore();
  }

  function drawMaxSchnauzer() {
    const x = Math.floor(maxDog.x - state.cameraX);
    const y = Math.floor(maxDog.y);

    ctx.save();
    ctx.translate(x + maxDog.w / 2, y + maxDog.h / 2);
    ctx.scale(maxDog.facing, 1);

    // Wagging tail
    const wag = Math.sin(state.time * 14) * 3;
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(-16, -2 + wag, 5, 5);

    // Body & Legs
    ctx.fillStyle = '#8d99ae';
    ctx.fillRect(-12, -2, 20, 12);
    ctx.fillRect(-11, 9, 5, 7);
    ctx.fillRect(2, 9, 5, 7);

    // Schnauzer Head (bushy eyebrows + beard)
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(2, -11, 13, 12);
    // Pointy ears
    ctx.fillRect(2, -16, 4, 5);
    ctx.fillRect(9, -16, 4, 5);
    // White Schnauzer beard & eyebrows
    ctx.fillStyle = '#edf2f4';
    ctx.fillRect(9, -3, 8, 6);
    ctx.fillRect(8, -9, 5, 2);
    // Eye & Nose
    ctx.fillStyle = '#111';
    ctx.fillRect(9, -7, 2, 2);
    ctx.fillRect(15, -4, 3, 3);

    // Translucent Space Helmet
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(76, 201, 240, 0.22)';
    ctx.beginPath();
    ctx.arc(8, -5, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    if (maxDog.barkTimer > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(maxDog.barkText, x + maxDog.w / 2, y - 14);
    }
  }

  function render() {
    const lvl = LEVELS[state.levelIdx];
    drawBackground(lvl);

    // Platforms
    for (const p of platforms) {
      const px = Math.floor(p.x - state.cameraX);
      if (px + p.w < 0 || px > LOGICAL_W) continue;
      ctx.fillStyle = lvl.groundBody;
      ctx.fillRect(px, p.y, p.w, p.h);
      ctx.fillStyle = lvl.groundTop;
      ctx.fillRect(px, p.y, p.w, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(px, p.y, p.w, 3);
    }

    // Magic Sign Blocks
    for (const b of magicBlocks) {
      const bx = Math.floor(b.x - state.cameraX);
      const by = Math.floor(b.y + b.bounceY);
      ctx.fillStyle = b.used ? '#495057' : '#ffd166';
      ctx.fillRect(bx, by, b.w, b.h);
      ctx.strokeStyle = b.used ? '#adb5bd' : '#fff3b0';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, b.w, b.h);

      ctx.fillStyle = b.used ? '#dee2e6' : '#141636';
      ctx.font = 'bold 22px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.used ? '✓' : '?', bx + b.w / 2, by + b.h / 2 + 2);
    }

    // Shiny Stars
    for (const s of starsList) {
      if (s.collected) continue;
      const sx = Math.floor(s.x - state.cameraX);
      const sy = Math.floor(s.y + Math.sin(state.time * 4 + s.bobOffset) * 5);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const r = s.r;
        const px = sx + Math.cos(a) * r;
        const py = sy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }

    // Mischievous Meteors
    for (const m of meteors) {
      if (!m.alive) continue;
      const mx = Math.floor(m.x - state.cameraX);
      const my = Math.floor(m.y);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(m.rot);
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(-m.r * 0.5, -m.r * 0.5, m.r, m.r);
      ctx.restore();

      // Goofy mischievous eyes
      ctx.fillStyle = '#fff';
      ctx.fillRect(mx - 8, my - 5, 5, 5);
      ctx.fillRect(mx + 3, my - 5, 5, 5);
      ctx.fillStyle = '#111';
      ctx.fillRect(mx - 6, my - 3, 2, 3);
      ctx.fillRect(mx + 5, my - 3, 2, 3);
    }

    // Space Portal
    const portX = Math.floor(portal.x - state.cameraX);
    const pulse = Math.sin(state.time * 5) * 4;
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(76, 201, 240, 0.35)';
    ctx.beginPath();
    ctx.ellipse(portX + portal.w / 2, portal.y + portal.h / 2, 26 + pulse * 0.4, 44 + pulse * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bullets
    for (const b of bullets) {
      const bx = Math.floor(b.x - state.cameraX);
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath();
      ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 2, b.y - 2, 4, 4);
    }

    // Particles
    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.floor(p.x - state.cameraX), Math.floor(p.y), p.size, p.size);
    }

    drawMaxSchnauzer();
    drawLeo();
  }

  // --- Main Loop ---
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  loadLevel(0);
  requestAnimationFrame(loop);
})();
