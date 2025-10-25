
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


// Simple farming Q&A knowledge base
const QA_DB = [
  // Water Management
  {
    category: "water",
    q: [/watering|how (often )?water|irrigation|dry|moist|drought|overwater/i],
    a: "Water deeply but less often—aim for 2.5–4 cm per week including rain. Morning watering reduces disease risk. Mulch to keep moisture. Most vegetables need more water in hot weather."
  },
  // Fertilization
  {
    category: "nutrients",
    q: [/compost|fertiliz(e|er)|feed|nutrient|manure|organic matter|nitrogen|phosphorus|potassium/i],
    a: "Use mature compost to improve soil structure and biology. For fertilizer, apply a balanced N‑P‑K for leafy growth early, then switch to lower‑N for fruiting crops. Different plants have different needs."
  },
  // Pest Management
  {
    category: "pests",
    q: [/pest|aphid|slug|snail|insect|bug|beetle|caterpillar|mite|disease|fungus|mildew/i],
    a: "Encourage beneficials (ladybirds, lacewings), hand‑pick slugs at dusk, use beer traps or copper barriers, and keep plants healthy—stressed plants attract pests. For organic control, try neem oil or insecticidal soap."
  },
  // Soil Health
  {
    category: "soil",
    q: [/soil|pH|amend|mulch|drainage|clay|sandy|loam|organic matter/i],
    a: "Most vegetables prefer slightly acidic to neutral soil (pH 6.0–7.0). Add compost yearly, and test soil to guide lime or sulfur applications. Mulch with organic materials to conserve moisture and suppress weeds."
  },
  // Planting Times
  {
    category: "planting",
    q: [/planting time|when to plant|season|calendar|schedule|frost date|germination/i],
    a: "Plant cool‑season crops (lettuce, peas, brassicas) in early spring/fall; warm‑season (tomato, pepper, squash) after frost when soil is >13°C. Check your local frost dates for specific timing."
  },
  // Specific Crops - Tomatoes
  {
    category: "crops",
    q: [/tomato|tomatoes/i],
    a: "Tomatoes prefer 6–8 hours of sun, well‑drained soil, and steady watering at the base. Space plants 45–60 cm apart, stake early, and feed with a balanced fertilizer every 2–3 weeks. Avoid overhead watering to prevent disease."
  },
  // Specific Crops - Peppers
  {
    category: "crops",
    q: [/pepper|chili|capsicum/i],
    a: "Peppers love warmth (day 24–30°C) and even moisture. Start indoors if your season is short, harden off before transplanting, and avoid over‑fertilizing with nitrogen."
  },
  // Herbs
  {
    category: "crops",
    q: [/basil|herb/i],
    a: "Basil thrives in full sun and rich soil. Pinch tops to encourage bushiness, harvest regularly, and protect from temps below 10°C."
  },
  // Leafy Greens
  {
    category: "crops",
    q: [/lettuce|spinach|kale|greens|salad|leafy/i],
    a: "Leafy greens prefer cool weather and partial shade in summer. Harvest outer leaves for 'cut and come again' production. Succession plant every 2-3 weeks for continuous harvest."
  },
  // Container Gardening
  {
    category: "containers",
    q: [/container|pot|patio|balcony|small space|urban|vertical/i],
    a: "Container gardens need larger pots (minimum 12 inches deep), quality potting mix, and more frequent watering and fertilizing. Choose compact varieties labeled for containers."
  },
  // General Planting Instructions
  {
    category: "planting_general",
    q: [/how to plant|way to plant|planting instructions|planting guide|how do I plant|steps to plant|method to plant/i],
    a: "For most plants: 1) Prepare soil with compost, 2) Dig a hole twice as wide as the root ball, 3) Place plant at same depth as it was in pot, 4) Backfill with soil, 5) Water thoroughly, and 6) Apply mulch around base. Specific plants may have different requirements."
  },
  // Vegetable Planting
  {
    category: "planting_vegetables",
    q: [/how to plant (vegetables|veggie|veg)|way to plant (vegetables|veggie|veg)|planting vegetables/i],
    a: "For vegetables: 1) Choose a sunny location with 6-8 hours of light, 2) Prepare soil with compost, 3) Follow seed packet spacing instructions, 4) Plant at proper depth (usually 2-3 times seed diameter), 5) Water gently, and 6) Thin seedlings as needed. Cool-season crops like lettuce and peas prefer spring/fall, while warm-season crops like tomatoes need warmer soil."
  },
  // Flower Planting
  {
    category: "planting_flowers",
    q: [/how to plant (flowers|flower)|way to plant (flowers|flower)|planting flowers/i],
    a: "For flowers: 1) Choose appropriate location based on sun requirements, 2) Prepare soil with organic matter, 3) For seeds, follow packet instructions for depth and spacing, 4) For transplants, dig hole slightly larger than root ball, 5) Water thoroughly after planting, 6) Apply mulch to retain moisture. Annuals provide quick color while perennials return year after year."
  },
  // Tree and Shrub Planting
  {
    category: "planting_trees",
    q: [/how to plant (trees|tree|shrubs|shrub)|way to plant (trees|tree|shrubs|shrub)|planting (trees|tree|shrubs|shrub)/i],
    a: "For trees and shrubs: 1) Dig hole 2-3 times wider than root ball but same depth, 2) Remove burlap/container, 3) Place tree in hole with root flare at soil level, 4) Backfill with original soil, 5) Create water basin around trunk, 6) Water deeply, and 7) Apply 2-3 inches of mulch keeping it away from trunk. Water regularly for first year until established."
  },
  // Herb Planting
  {
    category: "planting_herbs",
    q: [/how to plant (herbs|herb)|way to plant (herbs|herb)|planting herbs/i],
    a: "For herbs: 1) Choose sunny location with 6+ hours of light, 2) Ensure well-draining soil, 3) Space according to mature size, 4) Plant at same depth as nursery pot, 5) Water at base of plants, not leaves. Most herbs prefer slightly dry conditions over wet soil. Mediterranean herbs like rosemary and thyme need excellent drainage, while basil and parsley prefer more consistent moisture."
  }
];

function findAnswer(question) {
  // Normalize the question
  const normalizedQuestion = question.toLowerCase().trim();
  
  // First try to find exact category matches
  for (const item of QA_DB) {
    if (item.q.some((re) => re.test(normalizedQuestion))) {
      return item.a;
    }
  }
  
  // If no direct match, look for partial keyword matches
  const words = normalizedQuestion.split(/\s+/);
  const matches = [];
  
  for (const item of QA_DB) {
    // Convert regex patterns to strings to check for keyword matches
    const patterns = item.q.map(re => re.toString().replace(/^\/|\/i$/g, '').split('|'));
    const flatPatterns = [].concat(...patterns);
    
    // Count how many keywords match
    let matchCount = 0;
    for (const word of words) {
      if (word.length < 3) continue; // Skip very short words
      if (flatPatterns.some(pattern => word.includes(pattern) || pattern.includes(word))) {
        matchCount++;
      }
    }
    
    if (matchCount > 0) {
      matches.push({ item, score: matchCount });
    }
  }
  
  // Return the best match if any found
  if (matches.length > 0) {
    matches.sort((a, b) => b.score - a.score);
    return matches[0].item.a;
  }
  
  return "I'm not sure about that specific question, but I can help with topics like watering, fertilizing, pest control, soil health, or specific plants. Could you provide more details about what you're growing or the specific issue you're facing?";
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