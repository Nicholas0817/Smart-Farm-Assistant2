
// Detect user's location and update the header text
async function detectLocation() {
  const el = document.getElementById('location-text');
  if (!el) return;

  if (!('geolocation' in navigator)) {
    el.textContent = 'Location not supported';
    return;
  }

  el.textContent = 'Detecting location...';

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude, longitude } = pos.coords;

    try {
      // Reverse geocode using a public, no-key API
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      const data = await res.json();

      const city = data.city || data.locality || data.localityInfo?.administrative?.[0]?.name || '';
      const region = data.principalSubdivision || data.countryName || '';
      const text = [city, region].filter(Boolean).join(', ');

      el.textContent = text || `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    } catch (e) {
      el.textContent = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    }
  }, (err) => {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        el.textContent = 'Location permission denied';
        break;
      case err.POSITION_UNAVAILABLE:
        el.textContent = 'Location unavailable';
        break;
      case err.TIMEOUT:
        el.textContent = 'Location request timed out';
        break;
      default:
        el.textContent = 'Unable to detect location';
    }
  }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 });
}

// Run on page load
window.addEventListener('DOMContentLoaded', detectLocation);

// Theme toggle
function setupThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  // Load saved preference
  const saved = localStorage.getItem('sfa-theme');
  if (saved === 'light') {
    document.documentElement.classList.add('light');
    btn.textContent = '🌙';
    btn.setAttribute('aria-label', 'Switch to dark mode');
    btn.title = 'Dark mode';
  } else {
    btn.textContent = '🌞';
    btn.setAttribute('aria-label', 'Switch to light mode');
    btn.title = 'Light mode';
  }

  btn.addEventListener('click', () => {
    const root = document.documentElement;
    const isLight = root.classList.toggle('light');
    localStorage.setItem('sfa-theme', isLight ? 'light' : 'dark');
    btn.textContent = isLight ? '🌙' : '🌞';
    btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    btn.title = isLight ? 'Dark mode' : 'Light mode';
  });
}

// Simple farming Q&A knowledge base
const QA_DB = [
  {
    q: [/tomato|tomatoes/i],
    a: "Tomatoes prefer 6–8 hours of sun, well‑drained soil, and steady watering at the base. Space plants 45–60 cm apart, stake early, and feed with a balanced fertilizer every 2–3 weeks."
  },
  {
    q: [/pepper|chili|capsicum/i],
    a: "Peppers love warmth (day 24–30°C) and even moisture. Start indoors if your season is short, harden off before transplanting, and avoid over‑fertilizing with nitrogen."
  },
  {
    q: [/basil|herb/i],
    a: "Basil thrives in full sun and rich soil. Pinch tops to encourage bushiness, harvest regularly, and protect from temps below 10°C."
  },
  {
    q: [/compost|fertiliz(e|er)/i],
    a: "Use mature compost to improve soil structure and biology. For fertilizer, apply a balanced N‑P‑K for leafy growth early, then switch to lower‑N for fruiting crops."
  },
  {
    q: [/watering|how (often )?water/i],
    a: "Water deeply but less often—aim for 2.5–4 cm per week including rain. Morning watering reduces disease risk. Mulch to keep moisture."
  },
  {
    q: [/pest|aphid|slug|snail/i],
    a: "Encourage beneficials (ladybirds, lacewings), hand‑pick slugs at dusk, use beer traps or copper barriers, and keep plants healthy—stressed plants attract pests."
  },
  {
    q: [/soil|pH|amend/i],
    a: "Most vegetables prefer slightly acidic to neutral soil (pH 6.0–7.0). Add compost yearly, and test soil to guide lime or sulfur applications."
  },
  {
    q: [/planting time|when to plant|season/i],
    a: "Plant cool‑season crops (lettuce, peas, brassicas) in early spring/fall; warm‑season (tomato, pepper, squash) after frost when soil is >13°C."
  }
];

function findAnswer(question) {
  for (const item of QA_DB) {
    if (item.q.some((re) => re.test(question))) return item.a;
  }
  return "I’m not sure yet, but here’s a tip: include the crop (e.g., ‘tomato’), the problem (e.g., ‘yellow leaves’), and your climate/season for the best advice.";
}

// Chat History API (client-side)
const ChatAPI = (() => {
  const KEY = 'sfa-chat-history';
  const MAX = 200; // keep the last 200 messages
  return {
    getHistory() {
      try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
      catch { return []; }
    },
    append(role, text) {
      const item = { role, text, ts: Date.now() };
      const hist = this.getHistory();
      hist.push(item);
      const trimmed = hist.slice(Math.max(0, hist.length - MAX));
      localStorage.setItem(KEY, JSON.stringify(trimmed));
    },
    clear() { localStorage.removeItem(KEY); }
  };
})();

function renderMessage(role, text) {
  const wrap = document.createElement('div');
  wrap.className = `message ${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  wrap.appendChild(bubble);
  const list = document.getElementById('chat-messages');
  list.appendChild(wrap);
  list.scrollTop = list.scrollHeight;
}

function appendMessage(role, text) {
  renderMessage(role, text);
  ChatAPI.append(role, text);
}

function loadChatHistory() {
  const hist = ChatAPI.getHistory();
  if (!Array.isArray(hist) || hist.length === 0) return false;
  for (const m of hist) {
    renderMessage(m.role, m.text);
  }
  return true;
}

function sendChat() {
  const input = document.getElementById('chat-input');
  const msg = (input.value || '').trim();
  if (!msg) return;
  appendMessage('user', msg);
  input.value = '';

  setTimeout(() => {
    const reply = findAnswer(msg);
    appendMessage('bot', reply);
  }, 200);
}

function setupChat() {
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send');

  sendBtn.addEventListener('click', sendChat);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChat();
  });
}

// Modify Start Chatting to reveal chatbox and focus input
function startChatting() {
  const name = document.getElementById('userName').value.trim() || 'gardener';
  const type = document.getElementById('gardenType').value || 'beginner';
  const interest = document.getElementById('mainInterests').value || 'vegetables';

  const chat = document.getElementById('chat-section');
  chat.hidden = false;

  const hadHistory = loadChatHistory();
  if (!hadHistory) {
    appendMessage('bot', `Hi ${name}! I’m ready to help a ${type} interested in ${interest}. Ask me anything!`);
  }
  document.getElementById('chat-input').focus();
}

// Harvest countdown
const Harvest = (() => {
  const KEY = 'sfa-harvest';
  let timer = null;

  function save(targetISO, crop) {
    localStorage.setItem(KEY, JSON.stringify({ targetISO, crop }));
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  }
  function clearPersist() { localStorage.removeItem(KEY); }

  function updateStatus(msLeft, crop) {
    const status = document.getElementById('harvest-status');
    if (msLeft <= 0) {
      status.textContent = crop ? `${crop} harvest day is here!` : 'Harvest day is here!';
    } else {
      const days = Math.floor(msLeft / (1000 * 60 * 60 * 24));
      status.textContent = crop ? `${crop}: ${days} days remaining` : `${days} days remaining`;
    }
  }

  function tick(target) {
    const now = Date.now();
    const diff = target - now;

    const days = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
    const hours = Math.max(0, Math.floor((diff / (1000 * 60 * 60)) % 24));
    const mins = Math.max(0, Math.floor((diff / (1000 * 60)) % 60));
    const secs = Math.max(0, Math.floor((diff / 1000) % 60));

    document.getElementById('h-days').textContent = String(days);
    document.getElementById('h-hours').textContent = String(hours);
    document.getElementById('h-mins').textContent = String(mins);
    document.getElementById('h-secs').textContent = String(secs);

    const crop = (document.getElementById('harvest-crop').value || '').trim();
    updateStatus(diff, crop);

    if (diff <= 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function start() {
    const dateInput = document.getElementById('harvest-date');
    const cropInput = document.getElementById('harvest-crop');
    const iso = dateInput.value;
    if (!iso) return alert('Please choose a harvest date');

    const target = new Date(iso).getTime();
    save(iso, cropInput.value || '');

    if (timer) clearInterval(timer);
    tick(target);
    timer = setInterval(() => tick(target), 1000);
  }

  function clearAll() {
    const dateInput = document.getElementById('harvest-date');
    const cropInput = document.getElementById('harvest-crop');
    dateInput.value = '';
    cropInput.value = '';
    clearPersist();
    ['h-days','h-hours','h-mins','h-secs'].forEach(id => document.getElementById(id).textContent = '0');
    document.getElementById('harvest-status').textContent = '';
    if (timer) { clearInterval(timer); timer = null; }
  }

  function init() {
    const startBtn = document.getElementById('harvest-start');
    const clearBtn = document.getElementById('harvest-clear');
    startBtn.addEventListener('click', start);
    clearBtn.addEventListener('click', clearAll);

    const persisted = load();
    if (persisted.targetISO) {
      document.getElementById('harvest-date').value = persisted.targetISO;
      document.getElementById('harvest-crop').value = persisted.crop || '';
      const target = new Date(persisted.targetISO).getTime();
      if (!isNaN(target)) {
        if (timer) clearInterval(timer);
        tick(target);
        timer = setInterval(() => tick(target), 1000);
      }
    }
  }

  return { init };
})();

// Beginner-Friendly Farming
const Beginner = (() => {
  const KEY = 'sfa-beginner';

  const CROPS = {
    lettuce: {
      steps: [
        'Choose a sunny spot or bright window (4-6 hours of light).',
        'Fill container with well-draining potting mix.',
        'Sow seeds shallow (0.5 cm), lightly cover and water.',
        'Keep soil evenly moist, not soggy.',
        'Thin seedlings to 10-15 cm spacing.',
        'Harvest outer leaves when they reach ~10-12 cm.'
      ],
      mistakes: [
        'Overwatering leading to root rot.',
        'Planting too deep (poor germination).',
        'Insufficient light causing legginess.'
      ],
      recos: [
        'Loose-leaf lettuce varieties are most forgiving.',
        'Start in small containers for easy control.',
        'Use mulch to keep soil moisture stable.'
      ]
    },
    radish: {
      steps: [
        'Loosen soil; radishes prefer fluffy, well-drained soil.',
        'Sow seeds 1 cm deep, 5 cm apart.',
        'Water consistently; avoid letting soil dry completely.',
        'Thinning is key; crowded plants become woody.',
        'Harvest promptly when roots are 2-3 cm wide.'
      ],
      mistakes: [
        'Planting too close (leads to small, woody roots).',
        'Too much heat; radishes prefer cool weather.',
        'Irregular watering causing splitting.'
      ],
      recos: [
        'Cherry Belle and French Breakfast are reliable.',
        'Great for quick success—harvest in ~25-35 days.'
      ]
    },
    spinach: {
      steps: [
        'Sow 1-2 cm deep; keep soil cool and moist.',
        'Partial shade is okay; avoid peak summer heat.',
        'Thin to 10 cm spacing for leafy growth.',
        'Harvest by snipping outer leaves; don’t uproot.'
      ],
      mistakes: [
        'High temperatures cause bolting (flowering).',
        'Poor drainage leading to yellowing leaves.'
      ],
      recos: [
        'Baby leaf varieties for fast harvests.',
        'Succession sow every 2-3 weeks for continuous harvest.'
      ]
    },
    beans: {
      steps: [
        'Sow 3-4 cm deep once frost risk has passed.',
        'Provide support if using pole beans.',
        'Water at soil level; avoid wetting leaves.',
        'Harvest frequently to encourage more pods.'
      ],
      mistakes: [
        'Planting in cold soil; seeds may rot.',
        'Underwatering during flowering reduces yield.'
      ],
      recos: [
        'Bush beans for compact spaces and low maintenance.',
        'Mulch to retain soil moisture.'
      ]
    },
    marigold: {
      steps: [
        'Sow 0.5-1 cm deep; keep warm and bright.',
        'Transplant to full sun; marigolds love light.',
        'Water when top 2 cm of soil are dry.',
        'Deadhead spent blooms to prolong flowering.'
      ],
      mistakes: [
        'Overfertilizing causes lush leaves with fewer flowers.',
        'Too much shade leads to weak, leggy growth.'
      ],
      recos: [
        'Great companion plant deterring some pests.',
        'Choose dwarf varieties for containers.'
      ]
    }
  };

  const GLOSSARY = [
    { term: 'Germination', def: 'When a seed sprouts and begins to grow.' },
    { term: 'Bolting', def: 'Rapid flowering, often triggered by heat or stress.' },
    { term: 'Mulch', def: 'Material placed on soil surface to retain moisture and regulate temperature.' },
    { term: 'Thinning', def: 'Removing extra seedlings to give remaining plants space to grow.' },
    { term: 'Drainage', def: 'How quickly water moves through soil; poor drainage can cause root issues.' }
  ];

  function persist(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  }

  function renderList(listEl, items, { clickable = false, doneSet = new Set() } = {}) {
    listEl.innerHTML = '';
    items.forEach((text, idx) => {
      const li = document.createElement('li');
      li.textContent = text;
      if (clickable) {
        li.tabIndex = 0;
        li.role = 'button';
        li.addEventListener('click', () => toggleDone(idx));
        li.addEventListener('keydown', (e) => { if (e.key === 'Enter') toggleDone(idx); });
      }
      if (doneSet.has(idx)) li.classList.add('done');
      listEl.appendChild(li);
    });
  }

  function renderGlossary(dlEl, items) {
    dlEl.innerHTML = '';
    items.forEach(({ term, def }) => {
      const dt = document.createElement('dt');
      dt.textContent = term;
      const dd = document.createElement('dd');
      dd.textContent = def;
      dlEl.appendChild(dt);
      dlEl.appendChild(dd);
    });
  }

  let currentCrop = '';
  let doneSteps = new Set();

  function toggleDone(idx) {
    if (doneSteps.has(idx)) doneSteps.delete(idx); else doneSteps.add(idx);
    updateProgress();
    persist({ crop: currentCrop, done: Array.from(doneSteps) });
    renderSelected();
  }

  function updateProgress() {
    const steps = CROPS[currentCrop]?.steps || [];
    const total = steps.length;
    const done = doneSteps.size;
    const pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById('beginner-progress').style.width = pct + '%';
    document.getElementById('beginner-progress-text').textContent = `${done}/${total} steps complete`;
  }

  function renderSelected() {
    const stepsEl = document.getElementById('beginner-steps');
    const mistakesEl = document.getElementById('beginner-mistakes');
    const recosEl = document.getElementById('beginner-recos');
    const glossaryEl = document.getElementById('beginner-glossary');

    const crop = CROPS[currentCrop];
    if (!crop) {
      stepsEl.innerHTML = '';
      mistakesEl.innerHTML = '';
      recosEl.innerHTML = '';
      renderGlossary(glossaryEl, GLOSSARY);
      updateProgress();
      return;
    }

    renderList(stepsEl, crop.steps, { clickable: true, doneSet: doneSteps });
    renderList(mistakesEl, crop.mistakes);
    renderList(recosEl, crop.recos);
    renderGlossary(glossaryEl, GLOSSARY);
    updateProgress();
  }

  function onCropChange(e) {
    currentCrop = e.target.value || '';
    doneSteps = new Set();
    persist({ crop: currentCrop, done: [] });
    renderSelected();
  }
  function onModeChange(e) {
    const enabled = e.target.checked;
    document.querySelector('.beginner-card').style.filter = enabled ? 'saturate(1.1)' : 'none';
  }

  function init() {
    const cropSel = document.getElementById('beginner-crop');
    const modeTgl = document.getElementById('beginner-mode');

    cropSel.addEventListener('change', onCropChange);
    modeTgl.addEventListener('change', onModeChange);

    const saved = load();
    if (saved.crop) {
      cropSel.value = saved.crop;
      currentCrop = saved.crop;
      doneSteps = new Set(saved.done || []);
    }
    renderSelected();
  }

  return { init };
})();

// Hook into startup
window.addEventListener('DOMContentLoaded', () => {
  detectLocation();
  setupThemeToggle();
  setupChat();
  Harvest.init();
  Beginner.init();
});