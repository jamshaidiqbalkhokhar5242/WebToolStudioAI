/* ============================================================
   WebToolStudioAI — Storage Layer
   Handles all localStorage operations for tools & settings
   ============================================================ */

const Storage = (() => {
  const KEYS = {
    TOOLS:    'wtsa_tools',
    SETTINGS: 'wtsa_settings',
    META:     'wtsa_meta',
  };

  // ── Serialize / Deserialize ──────────────────────────────
  const _get = (key, fallback = null) => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };

  const _set = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { console.error('Storage write failed:', e); return false; }
  };

  // ── Tool CRUD ────────────────────────────────────────────

  const getAll = () => _get(KEYS.TOOLS, []);

  const getById = (id) => getAll().find(t => t.id === id) || null;

  const save = (toolData) => {
    const tools = getAll();
    const now = new Date().toISOString();

    if (toolData.id) {
      // Update existing
      const idx = tools.findIndex(t => t.id === toolData.id);
      if (idx >= 0) {
        tools[idx] = { ...tools[idx], ...toolData, updatedAt: now };
      } else {
        tools.push({ ...toolData, createdAt: now, updatedAt: now });
      }
    } else {
      // New tool
      const newTool = {
        ...toolData,
        id: 'tool_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        createdAt: now,
        updatedAt: now,
        views: 0,
      };
      tools.push(newTool);
    }

    _set(KEYS.TOOLS, tools);
    _updateMeta();
    return tools;
  };

  // Tools are NEVER deleted — this is archived instead
  const archive = (id) => {
    const tools = getAll();
    const idx = tools.findIndex(t => t.id === id);
    if (idx >= 0) {
      tools[idx].archived = true;
      tools[idx].archivedAt = new Date().toISOString();
      _set(KEYS.TOOLS, tools);
      _updateMeta();
    }
  };

  const restore = (id) => {
    const tools = getAll();
    const idx = tools.findIndex(t => t.id === id);
    if (idx >= 0) {
      tools[idx].archived = false;
      delete tools[idx].archivedAt;
      _set(KEYS.TOOLS, tools);
    }
  };

  const incrementViews = (id) => {
    const tools = getAll();
    const idx = tools.findIndex(t => t.id === id);
    if (idx >= 0) { tools[idx].views = (tools[idx].views || 0) + 1; _set(KEYS.TOOLS, tools); }
  };

  // ── Meta ────────────────────────────────────────────────
  const _updateMeta = () => {
    const tools = getAll();
    _set(KEYS.META, {
      totalTools: tools.filter(t => !t.archived).length,
      totalArchived: tools.filter(t => t.archived).length,
      lastUpdated: new Date().toISOString(),
      categories: [...new Set(tools.filter(t => !t.archived).map(t => t.category))],
    });
  };

  const getMeta = () => _get(KEYS.META, { totalTools: 0, categories: [] });

  // ── Settings ─────────────────────────────────────────────
  const getSettings = () => _get(KEYS.SETTINGS, {
    siteName: 'WebToolStudioAI',
    tagline: 'Free Web Tools for Everyone',
    adminPassword: 'admin123',
  });

  const saveSettings = (s) => _set(KEYS.SETTINGS, { ...getSettings(), ...s });

  // ── Export / Import ──────────────────────────────────────
  const exportAll = () => {
    const data = { tools: getAll(), settings: getSettings(), exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'wtsa-backup-' + Date.now() + '.json';
    a.click(); URL.revokeObjectURL(url);
  };

  const importAll = (jsonStr) => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.tools) _set(KEYS.TOOLS, data.tools);
      if (data.settings) _set(KEYS.SETTINGS, data.settings);
      _updateMeta();
      return true;
    } catch { return false; }
  };

  // ── Search & Filter ──────────────────────────────────────
  const search = (query = '', category = 'all', includeArchived = false) => {
    let tools = getAll();
    if (!includeArchived) tools = tools.filter(t => !t.archived);
    if (category !== 'all') tools = tools.filter(t => t.category === category);
    if (query.trim()) {
      const q = query.toLowerCase();
      tools = tools.filter(t =>
        t.name.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
      );
    }
    return tools.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  // ── Init default seed tools ──────────────────────────────
  const seedDefaults = () => {
    if (getAll().length > 0) return; // Already seeded

    const defaults = [
      {
        name: 'Word Counter',
        slug: 'word-counter',
        category: 'text',
        emoji: '📝',
        description: 'Count words, characters, sentences, and paragraphs in your text instantly.',
        html: `<div class="tool-wrap">
  <textarea id="inp" placeholder="Paste or type your text here..." rows="8"></textarea>
  <div class="stats">
    <div class="stat"><span id="words">0</span><label>Words</label></div>
    <div class="stat"><span id="chars">0</span><label>Chars</label></div>
    <div class="stat"><span id="sents">0</span><label>Sentences</label></div>
    <div class="stat"><span id="paras">0</span><label>Paragraphs</label></div>
  </div>
</div>`,
        css: `body{font-family:system-ui,sans-serif;padding:20px;background:#f8f9fa}
.tool-wrap{max-width:680px;margin:0 auto}
textarea{width:100%;border:2px solid #e2e8f0;border-radius:10px;padding:14px;font-size:15px;resize:vertical;outline:none;transition:.2s}
textarea:focus{border-color:#4f7bff}
.stats{display:flex;gap:16px;margin-top:16px}
.stat{flex:1;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:16px;text-align:center}
.stat span{display:block;font-size:2rem;font-weight:700;color:#4f7bff}
.stat label{font-size:.8rem;color:#64748b;margin-top:4px;display:block}`,
        js: `const inp=document.getElementById('inp');
inp.addEventListener('input',()=>{
  const t=inp.value;
  const words=t.trim()?t.trim().split(/\s+/).length:0;
  const chars=t.length;
  const sents=t.split(/[.!?]+/).filter(s=>s.trim()).length;
  const paras=t.split(/\n\n+/).filter(p=>p.trim()).length||Math.min(1,words);
  document.getElementById('words').textContent=words;
  document.getElementById('chars').textContent=chars;
  document.getElementById('sents').textContent=sents;
  document.getElementById('paras').textContent=paras;
});`,
        article: `<h2>What is a Word Counter?</h2>
<p>A word counter is an essential tool for writers, students, and content creators. It helps you track the length of your content and ensure you meet specific word count requirements.</p>
<h2>How to Use</h2>
<p>Simply paste or type your text in the box above. The tool will instantly count your words, characters, sentences, and paragraphs in real time.</p>
<h2>Why Word Count Matters</h2>
<p>Word count is important for SEO, academic submissions, social media posts, and professional writing. Use this tool to stay within your target range.</p>`,
        tags: ['writing', 'text', 'seo'],
      },
      {
        name: 'Percentage Calculator',
        slug: 'percentage-calculator',
        category: 'calculator',
        emoji: '🔢',
        description: 'Calculate percentages, percentage changes, and find what percentage one number is of another.',
        html: `<div class="calc">
  <h2>Percentage Calculator</h2>
  <div class="section">
    <label>What is <input id="pct" type="number" placeholder="%" min="0"> % of <input id="of" type="number" placeholder="number">?</label>
    <button onclick="calc1()">Calculate</button>
    <div class="result" id="r1"></div>
  </div>
  <div class="section">
    <label><input id="num1" type="number" placeholder="num"> is what % of <input id="num2" type="number" placeholder="num">?</label>
    <button onclick="calc2()">Calculate</button>
    <div class="result" id="r2"></div>
  </div>
  <div class="section">
    <label>% change from <input id="from" type="number" placeholder="from"> to <input id="to" type="number" placeholder="to"></label>
    <button onclick="calc3()">Calculate</button>
    <div class="result" id="r3"></div>
  </div>
</div>`,
        css: `body{font-family:system-ui,sans-serif;padding:20px;background:#f0f4ff}
.calc{max-width:560px;margin:0 auto}
h2{font-size:1.3rem;margin-bottom:20px;color:#1e293b}
.section{background:#fff;border-radius:12px;padding:20px;margin-bottom:14px;box-shadow:0 2px 8px rgba(0,0,0,.06)}
label{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.9rem;color:#334155}
input{width:90px;border:2px solid #e2e8f0;border-radius:6px;padding:7px 10px;font-size:.9rem;outline:none}
input:focus{border-color:#4f7bff}
button{display:block;margin-top:12px;background:#4f7bff;color:#fff;border:none;border-radius:8px;padding:9px 20px;cursor:pointer;font-size:.9rem}
button:hover{background:#3d6ae8}
.result{margin-top:10px;font-size:1.1rem;font-weight:600;color:#4f7bff;min-height:24px}`,
        js: `function calc1(){const p=+document.getElementById('pct').value,o=+document.getElementById('of').value;document.getElementById('r1').textContent=isNaN(p*o)?'':'= '+(p/100*o).toFixed(4).replace(/\.?0+$/,'')}
function calc2(){const n1=+document.getElementById('num1').value,n2=+document.getElementById('num2').value;document.getElementById('r2').textContent=n2?'= '+(n1/n2*100).toFixed(4).replace(/\.?0+$/,'')+'%':''}
function calc3(){const f=+document.getElementById('from').value,t=+document.getElementById('to').value;if(f===0){document.getElementById('r3').textContent='Cannot divide by 0';return}document.getElementById('r3').textContent='= '+((t-f)/Math.abs(f)*100).toFixed(2)+'%'}`,
        article: `<h2>Percentage Calculator</h2>
<p>This free online percentage calculator lets you solve three common percentage problems instantly. Whether you're calculating discounts, grades, or growth rates — we've got you covered.</p>
<h2>Three Calculations in One</h2>
<p>Find what percentage of a number is, determine what percent one number is of another, and calculate the percentage change between two values.</p>
<h2>Common Use Cases</h2>
<p>Use this tool for calculating shopping discounts, tax amounts, exam scores, business growth rates, and statistical analysis.</p>`,
        tags: ['math', 'finance', 'calculator'],
      },
      {
        name: 'Text Case Converter',
        slug: 'text-case-converter',
        category: 'text',
        emoji: '🔤',
        description: 'Convert text to UPPERCASE, lowercase, Title Case, camelCase, and more.',
        html: `<div class="tc">
  <textarea id="inp" placeholder="Enter your text here..." rows="5"></textarea>
  <div class="btns">
    <button onclick="convert('upper')">UPPERCASE</button>
    <button onclick="convert('lower')">lowercase</button>
    <button onclick="convert('title')">Title Case</button>
    <button onclick="convert('camel')">camelCase</button>
    <button onclick="convert('snake')">snake_case</button>
    <button onclick="convert('kebab')">kebab-case</button>
    <button onclick="convert('sentence')">Sentence case</button>
    <button class="clear" onclick="clear_()">Clear</button>
  </div>
  <div id="out"></div>
</div>`,
        css: `body{font-family:system-ui,sans-serif;padding:20px;background:#fafbff}
.tc{max-width:640px;margin:0 auto}
textarea{width:100%;border:2px solid #e2e8f0;border-radius:10px;padding:14px;font-size:15px;resize:vertical;outline:none}
textarea:focus{border-color:#4f7bff}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
button{background:#4f7bff;color:#fff;border:none;border-radius:7px;padding:8px 16px;cursor:pointer;font-size:.82rem}
button:hover{background:#3d6ae8}
.clear{background:#ef4444}
.clear:hover{background:#dc2626}
#out{background:#fff;border:2px solid #e2e8f0;border-radius:10px;padding:14px;min-height:80px;white-space:pre-wrap;word-break:break-all;font-size:.9rem;line-height:1.6}`,
        js: `const inp=document.getElementById('inp'),out=document.getElementById('out');
function convert(type){
  const t=inp.value;
  if(!t.trim()){out.textContent='Please enter some text first.';return}
  let r=t;
  if(type==='upper')r=t.toUpperCase();
  else if(type==='lower')r=t.toLowerCase();
  else if(type==='title')r=t.replace(/\w\S*/g,w=>w.charAt(0).toUpperCase()+w.slice(1).toLowerCase());
  else if(type==='camel')r=t.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g,(_,c)=>c.toUpperCase());
  else if(type==='snake')r=t.toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,'');
  else if(type==='kebab')r=t.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'');
  else if(type==='sentence')r=t.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g,c=>c.toUpperCase());
  out.textContent=r;
}
function clear_(){inp.value='';out.textContent=''}`,
        article: `<h2>Text Case Converter Tool</h2>
<p>Need to change the capitalization of your text quickly? Our text case converter transforms any text into your preferred format with a single click.</p>
<h2>Supported Formats</h2>
<p>Convert between UPPERCASE, lowercase, Title Case (for headlines), camelCase (for code), snake_case (for databases), kebab-case (for URLs), and Sentence case.</p>
<h2>Who Is This For?</h2>
<p>Developers, writers, content marketers, and students use this tool daily to format text correctly without manual editing.</p>`,
        tags: ['text', 'developer', 'writing'],
      },
    ];

    defaults.forEach(d => save(d));
  };

  return { getAll, getById, save, archive, restore, search, getMeta, exportAll, importAll, getSettings, saveSettings, incrementViews, seedDefaults };
})();
