/* ============================================================
   WebToolStudioAI — UI Layer
   Routing, rendering, interactions, tool viewer
   ============================================================ */

const App = (() => {
  // ── State ────────────────────────────────────────────────
  let state = {
    page: 'dashboard',
    filter: 'all',
    searchQuery: '',
    adminLoggedIn: false,
    editingTool: null,
    activeEditorTab: 'html',
    previewDebounce: null,
  };

  // ── DOM refs ─────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);

  // ── Init ─────────────────────────────────────────────────
  const init = () => {
    Storage.seedDefaults();
    _buildSidebar();
    _bindTopbar();
    _bindMobile();
    navigate('dashboard');
    _updateNavBadge();
  };

  // ── Navigation ───────────────────────────────────────────
  const navigate = (page, data = {}) => {
    state.page = page;

    // Update sidebar active state
    $$('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });

    // Update topbar title
    const titles = {
      dashboard: '🏠 Dashboard',
      tools: '🛠️ All Tools',
      admin: '⚙️ Admin Panel',
      settings: '⚙️ Settings',
      archived: '📦 Archived',
    };
    const titleEl = $('topbar-title');
    if (titleEl) titleEl.textContent = titles[page] || 'WebToolStudioAI';

    // Render page
    const content = $('page-content');
    if (!content) return;

    const renderers = {
      dashboard: renderDashboard,
      tools: renderTools,
      admin: renderAdmin,
      settings: renderSettings,
      archived: renderArchived,
    };

    if (renderers[page]) {
      content.innerHTML = '';
      renderers[page](content, data);
    }
  };

  // ── Sidebar Build ────────────────────────────────────────
  const _buildSidebar = () => {
    const nav = $('sidebar-nav');
    if (!nav) return;

    const items = [
      { section: 'Main' },
      { page: 'dashboard', icon: '🏠', label: 'Dashboard' },
      { page: 'tools',     icon: '🛠️', label: 'All Tools', badge: true },
      { section: 'Manage' },
      { page: 'admin',     icon: '✏️', label: 'Admin Panel' },
      { page: 'archived',  icon: '📦', label: 'Archived' },
      { page: 'settings',  icon: '⚙️', label: 'Settings' },
    ];

    nav.innerHTML = items.map(item => {
      if (item.section) return `<div class="nav-section-label">${item.section}</div>`;
      return `<div class="nav-item" data-page="${item.page}">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
        ${item.badge ? `<span class="nav-badge" id="nav-badge-tools">0</span>` : ''}
      </div>`;
    }).join('');

    nav.addEventListener('click', e => {
      const item = e.target.closest('.nav-item');
      if (item?.dataset.page) {
        navigate(item.dataset.page);
        // Close mobile sidebar
        $('sidebar')?.classList.remove('open');
      }
    });
  };

  const _updateNavBadge = () => {
    const badge = $('nav-badge-tools');
    if (badge) badge.textContent = Storage.search('', 'all').length;
  };

  // ── Topbar ───────────────────────────────────────────────
  const _bindTopbar = () => {
    const searchInput = $('topbar-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', e => {
        state.searchQuery = e.target.value;
        if (state.page === 'tools' || state.page === 'dashboard') {
          navigate('tools');
        }
      });
    }
  };

  const _bindMobile = () => {
    const ham = $('hamburger');
    const sidebar = $('sidebar');
    if (ham && sidebar) {
      ham.addEventListener('click', () => sidebar.classList.toggle('open'));
    }
  };

  // ══════════════════════════════════════════════════════════
  // DASHBOARD PAGE
  // ══════════════════════════════════════════════════════════
  const renderDashboard = (container) => {
    const tools = Storage.search('', 'all');
    const meta = Storage.getMeta();
    const cats = ['text', 'calculator', 'seo', 'utility', 'converter', 'generator'];
    const recent = tools.slice(0, 6);

    container.innerHTML = `
      <!-- Hero -->
      <div class="hero-section">
        <div class="hero-greeting">Welcome to WebToolStudioAI</div>
        <h1 class="hero-title">Your Growing <span>AI-Powered</span><br>Tool Library</h1>
        <p class="hero-subtitle">Build, manage and publish free web tools. A scalable SaaS-style platform for creators and developers.</p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" onclick="App.navigate('admin')">✏️ Create New Tool</button>
          <button class="btn btn-secondary btn-lg" onclick="App.navigate('tools')">🛠️ Browse Tools</button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-icon">🛠️</div>
          <div class="stat-value">${meta.totalTools}</div>
          <div class="stat-label">Total Tools</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon">📂</div>
          <div class="stat-value">${cats.filter(c => tools.some(t => t.category === c)).length}</div>
          <div class="stat-label">Categories</div>
        </div>
        <div class="stat-card teal">
          <div class="stat-icon">👁️</div>
          <div class="stat-value">${tools.reduce((s, t) => s + (t.views || 0), 0)}</div>
          <div class="stat-label">Total Views</div>
        </div>
        <div class="stat-card orange">
          <div class="stat-icon">📦</div>
          <div class="stat-value">${meta.totalArchived || 0}</div>
          <div class="stat-label">Archived</div>
        </div>
      </div>

      <!-- Recent Tools -->
      <div class="section-header">
        <div>
          <div class="section-title">Recently Added Tools</div>
          <div class="section-subtitle">Latest additions to your library</div>
        </div>
        <button class="btn btn-secondary btn-sm" onclick="App.navigate('tools')">View All →</button>
      </div>

      ${recent.length === 0
        ? `<div class="empty-state">
            <div class="empty-state-icon">🛠️</div>
            <h3>No tools yet</h3>
            <p>Create your first tool in the Admin Panel to get started.</p>
            <br>
            <button class="btn btn-primary" onclick="App.navigate('admin')">Create First Tool</button>
           </div>`
        : `<div class="recent-grid">${recent.map(t => `
          <div class="recent-tool-card" onclick="App.openTool('${t.id}')">
            <div style="font-size:1.6rem">${t.emoji || '🔧'}</div>
            <div>
              <div style="font-size:.88rem;font-weight:600;color:var(--text-primary)">${_esc(t.name)}</div>
              <div class="tool-category cat-${t.category}" style="margin-top:4px">${t.category}</div>
            </div>
          </div>`).join('')}
        </div>`
      }

      <!-- Categories -->
      <div class="divider"></div>
      <div class="section-header" style="margin-top:8px">
        <div class="section-title">Browse by Category</div>
      </div>
      <div class="tools-grid">
        ${cats.map(cat => {
          const count = tools.filter(t => t.category === cat).length;
          const icons = { text:'📝', calculator:'🔢', seo:'📈', utility:'⚙️', converter:'🔄', generator:'✨' };
          return `<div class="card" style="padding:20px;cursor:pointer;transition:all .2s" onclick="App.filterByCategory('${cat}')">
            <div style="font-size:1.8rem;margin-bottom:10px">${icons[cat] || '🔧'}</div>
            <div style="font-family:var(--font-display);font-size:.95rem;font-weight:600;margin-bottom:4px;text-transform:capitalize">${cat}</div>
            <div style="font-size:.8rem;color:var(--text-muted)">${count} tool${count !== 1 ? 's' : ''}</div>
          </div>`;
        }).join('')}
      </div>
    `;
  };

  // ══════════════════════════════════════════════════════════
  // TOOLS PAGE
  // ══════════════════════════════════════════════════════════
  const renderTools = (container) => {
    const tools = Storage.search(state.searchQuery, state.filter);
    const cats = ['all', 'text', 'calculator', 'seo', 'utility', 'converter', 'generator'];

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title">All Tools</div>
          <div class="section-subtitle">${tools.length} tool${tools.length !== 1 ? 's' : ''} found</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="App.navigate('admin')">+ Create Tool</button>
      </div>

      <div class="filter-bar">
        ${cats.map(c => `<span class="filter-chip ${state.filter === c ? 'active' : ''}"
          onclick="App.filterByCategory('${c}')">${c === 'all' ? '🌐 All' : c}</span>`).join('')}
      </div>

      ${tools.length === 0
        ? `<div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <h3>No tools found</h3>
            <p>Try a different search or category filter.</p>
           </div>`
        : `<div class="tools-grid">${tools.map(t => _toolCard(t)).join('')}</div>`
      }
    `;
  };

  const _toolCard = (t) => `
    <div class="tool-card">
      <div class="tool-card-header">
        <div class="tool-emoji">${t.emoji || '🔧'}</div>
        <div class="tool-info">
          <div class="tool-name">${_esc(t.name)}</div>
          <span class="tool-category cat-${t.category}">${t.category}</span>
        </div>
      </div>
      <div class="tool-card-body">
        <div class="tool-description">${_esc(t.description || '')}</div>
      </div>
      <div class="tool-card-footer">
        <span style="font-size:.75rem;color:var(--text-muted)">👁️ ${t.views || 0} views</span>
        <div class="tool-actions">
          <button class="btn btn-sm btn-secondary" onclick="App.openTool('${t.id}')">Open</button>
          <button class="btn btn-sm btn-ghost" onclick="App.editTool('${t.id}')">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="App.archiveTool('${t.id}')">🗑️</button>
        </div>
      </div>
    </div>`;

  // ══════════════════════════════════════════════════════════
  // ADMIN PAGE
  // ══════════════════════════════════════════════════════════
  const renderAdmin = (container, data = {}) => {
    // Check admin auth
    if (!state.adminLoggedIn) {
      _renderAdminLogin(container);
      return;
    }

    const tool = state.editingTool;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title">${tool?.id ? '✏️ Edit Tool' : '✨ Create New Tool'}</div>
          <div class="section-subtitle">Build and publish web tools with live preview</div>
        </div>
        <div style="display:flex;gap:10px">
          ${tool?.id ? `<button class="btn btn-secondary btn-sm" onclick="App.newTool()">+ New Tool</button>` : ''}
          <button class="btn btn-secondary btn-sm" onclick="App.navigate('tools')">← Back to Tools</button>
        </div>
      </div>

      <div class="admin-layout">
        <!-- Left: Form -->
        <div>
          <!-- Meta -->
          <div class="editor-panel" style="margin-bottom:18px">
            <div class="editor-panel-header">
              <span style="font-size:1.1rem">📋</span>
              <span class="editor-panel-title">Tool Information</span>
            </div>
            <div class="editor-panel-body">
              <div class="form-grid">
                <div class="form-group-row">
                  <div class="form-group">
                    <label class="form-label">Tool Name <span class="required">*</span></label>
                    <input class="form-input" id="f-name" placeholder="e.g. Word Counter" value="${_esc(tool?.name || '')}">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Emoji Icon</label>
                    <input class="form-input" id="f-emoji" placeholder="📝" maxlength="4" value="${_esc(tool?.emoji || '')}">
                  </div>
                </div>
                <div class="form-group-row">
                  <div class="form-group">
                    <label class="form-label">Category <span class="required">*</span></label>
                    <select class="form-select" id="f-category">
                      ${['text','calculator','seo','utility','converter','generator']
                        .map(c => `<option value="${c}" ${tool?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Tags (comma-separated)</label>
                    <input class="form-input" id="f-tags" placeholder="seo, text, tools" value="${_esc((tool?.tags || []).join(', '))}">
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Description</label>
                  <textarea class="form-input" id="f-desc" rows="2" placeholder="Describe what this tool does...">${_esc(tool?.description || '')}</textarea>
                </div>
              </div>
            </div>
          </div>

          <!-- Code Editor -->
          <div class="editor-panel">
            <div class="editor-tabs">
              ${[
                {id:'html', label:'HTML', cls:'tab-html'},
                {id:'css',  label:'CSS',  cls:'tab-css'},
                {id:'js',   label:'JavaScript', cls:'tab-js'},
                {id:'art',  label:'Article (SEO)', cls:'tab-art'},
              ].map(tab => `
                <div class="editor-tab ${tab.cls} ${state.activeEditorTab === tab.id ? 'active' : ''}"
                  onclick="App.switchTab('${tab.id}')">
                  <span class="editor-tab-dot"></span>${tab.label}
                </div>`).join('')}
            </div>
            <div style="padding:16px">
              ${['html','css','js','art'].map(id => `
                <div id="tab-panel-${id}" style="display:${state.activeEditorTab === id ? 'block' : 'none'}">
                  <textarea class="code-editor" id="f-${id}" rows="14"
                    placeholder="${_tabPlaceholder(id)}">${_esc(tool?.[id === 'art' ? 'article' : id] || '')}</textarea>
                </div>`).join('')}
            </div>
          </div>

          <!-- Actions -->
          <div style="display:flex;gap:12px;margin-top:18px">
            <button class="btn btn-primary btn-lg" onclick="App.saveTool()">
              💾 ${tool?.id ? 'Update Tool' : 'Publish Tool'}
            </button>
            <button class="btn btn-secondary btn-lg" onclick="App.refreshPreview()">
              🔍 Preview
            </button>
            ${tool?.id ? `<button class="btn btn-success btn-lg" onclick="App.openTool('${tool.id}')">
              🚀 Open Tool
            </button>` : ''}
          </div>
        </div>

        <!-- Right: Preview -->
        <div>
          <div class="editor-panel" style="position:sticky;top:76px">
            <div class="editor-panel-header">
              <span>🔍</span>
              <span class="editor-panel-title">Live Preview</span>
              <button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="App.refreshPreview()">⟳ Refresh</button>
            </div>
            <div style="padding:14px">
              <div class="preview-panel">
                <div class="preview-bar">
                  <div class="preview-dots">
                    <div class="preview-dot"></div>
                    <div class="preview-dot"></div>
                    <div class="preview-dot"></div>
                  </div>
                  <div class="preview-url">tool-preview.wtsa.local</div>
                </div>
                <iframe class="preview-iframe" id="preview-iframe" sandbox="allow-scripts allow-forms allow-same-origin"></iframe>
              </div>
            </div>

            <!-- Quick Tools List -->
            <div style="padding:0 14px 14px">
              <div class="divider"></div>
              <div style="font-size:.8rem;font-weight:600;color:var(--text-secondary);margin-bottom:10px">Existing Tools — click to edit</div>
              <div style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
                ${Storage.search('', 'all').slice(0, 15).map(t => `
                  <div onclick="App.editTool('${t.id}')"
                    style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:6px;cursor:pointer;background:var(--bg-raised);border:1px solid var(--border);transition:.2s"
                    onmouseover="this.style.borderColor='var(--accent)'"
                    onmouseout="this.style.borderColor='var(--border)'">
                    <span>${t.emoji || '🔧'}</span>
                    <span style="font-size:.82rem;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_esc(t.name)}</span>
                    <span class="tool-category cat-${t.category}" style="font-size:.65rem">${t.category}</span>
                  </div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Auto-preview
    setTimeout(refreshPreview, 100);

    // Bind live preview on typing
    ['f-html','f-css','f-js'].forEach(id => {
      const el = $(id);
      if (el) el.addEventListener('input', () => {
        clearTimeout(state.previewDebounce);
        state.previewDebounce = setTimeout(refreshPreview, 800);
      });
    });
  };

  const _tabPlaceholder = (id) => {
    if (id === 'html') return '<div class="tool">\n  <!-- Your tool UI -->\n</div>';
    if (id === 'css')  return 'body { font-family: sans-serif; padding: 20px; }\n/* Your styles */';
    if (id === 'js')   return '// Your JavaScript code\nconsole.log("Tool loaded!");';
    if (id === 'art')  return '<h2>About This Tool</h2>\n<p>Explain what this tool does...</p>';
    return '';
  };

  const _renderAdminLogin = (container) => {
    container.innerHTML = `
      <div style="max-width:400px;margin:60px auto">
        <div class="card">
          <div class="card-header" style="text-align:center">
            <div style="font-size:2rem;margin-bottom:8px">🔐</div>
            <div class="section-title">Admin Access</div>
            <div style="font-size:.82rem;color:var(--text-muted);margin-top:4px">Enter your admin password to continue</div>
          </div>
          <div class="card-body">
            <div class="form-group">
              <label class="form-label">Admin Password</label>
              <input class="form-input" type="password" id="admin-pw" placeholder="Enter password"
                onkeydown="if(event.key==='Enter') App.adminLogin()">
            </div>
            <div style="font-size:.75rem;color:var(--text-muted);margin-top:8px">Default: admin123</div>
          </div>
          <div class="card-footer">
            <button class="btn btn-primary" style="width:100%" onclick="App.adminLogin()">Login →</button>
          </div>
        </div>
      </div>`;
  };

  // ══════════════════════════════════════════════════════════
  // SETTINGS PAGE
  // ══════════════════════════════════════════════════════════
  const renderSettings = (container) => {
    if (!state.adminLoggedIn) { _renderAdminLogin(container); return; }
    const s = Storage.getSettings();

    container.innerHTML = `
      <div class="section-header">
        <div class="section-title">Platform Settings</div>
      </div>

      <div style="max-width:600px;display:flex;flex-direction:column;gap:20px">
        <div class="card">
          <div class="card-header"><b>Site Information</b></div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Platform Name</label>
                <input class="form-input" id="s-name" value="${_esc(s.siteName || '')}">
              </div>
              <div class="form-group">
                <label class="form-label">Tagline</label>
                <input class="form-input" id="s-tag" value="${_esc(s.tagline || '')}">
              </div>
              <div class="form-group">
                <label class="form-label">New Admin Password</label>
                <input class="form-input" type="password" id="s-pw" placeholder="Leave blank to keep current">
              </div>
            </div>
          </div>
          <div class="card-footer">
            <button class="btn btn-primary btn-sm" onclick="App.saveSettings()">Save Settings</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><b>Data Management</b></div>
          <div class="card-body">
            <div style="display:flex;flex-direction:column;gap:12px">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <div>
                  <div style="font-size:.9rem;font-weight:500">Export All Tools</div>
                  <div style="font-size:.78rem;color:var(--text-muted)">Download a JSON backup of all your tools</div>
                </div>
                <button class="btn btn-secondary btn-sm" onclick="Storage.exportAll()">⬇ Export</button>
              </div>
              <div class="divider"></div>
              <div style="display:flex;align-items:center;justify-content:space-between">
                <div>
                  <div style="font-size:.9rem;font-weight:500">Import Tools</div>
                  <div style="font-size:.78rem;color:var(--text-muted)">Restore from a JSON backup file</div>
                </div>
                <label class="btn btn-secondary btn-sm" style="cursor:pointer">
                  ⬆ Import <input type="file" accept=".json" style="display:none" onchange="App.importData(this)">
                </label>
              </div>
              <div class="divider"></div>
              <div style="display:flex;align-items:center;justify-content:space-between">
                <div>
                  <div style="font-size:.9rem;font-weight:500">Total Tools in Storage</div>
                  <div style="font-size:.78rem;color:var(--text-muted)">${Storage.getAll().length} tools stored (including archived)</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><b>Deployment Info</b></div>
          <div class="card-body" style="font-size:.85rem;color:var(--text-secondary);line-height:1.8">
            <p>✅ <b>GitHub Pages compatible</b> — push to /docs or root</p>
            <p>✅ <b>Netlify ready</b> — no build step required, deploy as static</p>
            <p>✅ <b>Zero backend</b> — all data stored in localStorage</p>
            <p>✅ <b>Offline capable</b> — works without internet after first load</p>
            <p>⚡ <b>Scalable</b> — supports 100-500+ tools efficiently</p>
          </div>
        </div>

        <div style="text-align:center">
          <button class="btn btn-ghost btn-sm" onclick="App.adminLogout()">🔒 Logout from Admin</button>
        </div>
      </div>
    `;
  };

  // ══════════════════════════════════════════════════════════
  // ARCHIVED PAGE
  // ══════════════════════════════════════════════════════════
  const renderArchived = (container) => {
    const tools = Storage.search('', 'all', true).filter(t => t.archived);

    container.innerHTML = `
      <div class="section-header">
        <div class="section-title">📦 Archived Tools</div>
        <div class="section-subtitle">${tools.length} archived tool${tools.length !== 1 ? 's' : ''}</div>
      </div>

      <div style="background:rgba(255,181,71,0.08);border:1px solid rgba(255,181,71,0.2);border-radius:var(--radius-md);padding:12px 16px;margin-bottom:20px;font-size:.82rem;color:var(--warning)">
        ⚠️ Archived tools are never deleted — they can be restored at any time.
      </div>

      ${tools.length === 0
        ? `<div class="empty-state">
            <div class="empty-state-icon">📦</div>
            <h3>No archived tools</h3>
            <p>Tools you archive will appear here. They are never permanently deleted.</p>
           </div>`
        : `<div class="tools-grid">${tools.map(t => `
          <div class="tool-card" style="opacity:.7">
            <div class="tool-card-header">
              <div class="tool-emoji">${t.emoji || '🔧'}</div>
              <div class="tool-info">
                <div class="tool-name">${_esc(t.name)}</div>
                <span class="tool-category cat-${t.category}">${t.category}</span>
              </div>
            </div>
            <div class="tool-card-body">
              <div class="tool-description">${_esc(t.description || '')}</div>
            </div>
            <div class="tool-card-footer">
              <span style="font-size:.72rem;color:var(--text-muted)">Archived ${_timeAgo(t.archivedAt)}</span>
              <div class="tool-actions">
                <button class="btn btn-sm btn-success" onclick="App.restoreTool('${t.id}')">♻️ Restore</button>
              </div>
            </div>
          </div>`).join('')}
        </div>`
      }
    `;
  };

  // ══════════════════════════════════════════════════════════
  // TOOL VIEWER
  // ══════════════════════════════════════════════════════════
  const openTool = (id) => {
    const tool = Storage.getById(id);
    if (!tool) return;
    Storage.incrementViews(id);

    const viewer = $('tool-viewer');
    if (!viewer) return;

    viewer.classList.add('open');

    $('viewer-title').textContent = `${tool.emoji || '🔧'} ${tool.name}`;

    const iframe = $('viewer-iframe');
    _writeIframe(iframe, tool.html || '', tool.css || '', tool.js || '');

    $('viewer-article').innerHTML = `
      <div class="article-title">${_esc(tool.name)}</div>
      <div class="tool-category cat-${tool.category}" style="margin-bottom:14px">${tool.category}</div>
      <div class="article-content">${tool.article || '<p>No article content provided.</p>'}</div>
      <div class="divider"></div>
      <div style="font-size:.75rem;color:var(--text-muted)">
        Added ${_timeAgo(tool.createdAt)} · ${tool.views || 0} views
        ${tool.tags?.length ? `<br>Tags: ${tool.tags.join(', ')}` : ''}
      </div>
    `;
  };

  const closeTool = () => {
    const viewer = $('tool-viewer');
    if (viewer) viewer.classList.remove('open');
  };

  // ══════════════════════════════════════════════════════════
  // ADMIN ACTIONS
  // ══════════════════════════════════════════════════════════
  const adminLogin = () => {
    const pw = $('admin-pw')?.value || '';
    const correct = Storage.getSettings().adminPassword || 'admin123';
    if (pw === correct) {
      state.adminLoggedIn = true;
      toast('✅ Logged in as Admin', 'success');
      navigate('admin');
    } else {
      toast('❌ Incorrect password', 'error');
    }
  };

  const adminLogout = () => {
    state.adminLoggedIn = false;
    state.editingTool = null;
    toast('🔒 Logged out', 'info');
    navigate('dashboard');
  };

  const newTool = () => {
    state.editingTool = null;
    navigate('admin');
  };

  const editTool = (id) => {
    const tool = Storage.getById(id);
    if (!tool) return;
    if (!state.adminLoggedIn) {
      toast('🔐 Please login to admin first', 'error');
      navigate('admin');
      return;
    }
    state.editingTool = tool;
    state.activeEditorTab = 'html';
    navigate('admin');
  };

  const switchTab = (tab) => {
    state.activeEditorTab = tab;
    ['html','css','js','art'].forEach(id => {
      const panel = $('tab-panel-' + id);
      const tabEl = document.querySelector(`.editor-tab.tab-${id === 'art' ? 'art' : id}`);
      if (panel) panel.style.display = (id === tab) ? 'block' : 'none';
      if (tabEl) tabEl.classList.toggle('active', id === tab);
    });
  };

  const refreshPreview = () => {
    const iframe = $('preview-iframe');
    if (!iframe) return;
    const html = $('f-html')?.value || '';
    const css  = $('f-css')?.value  || '';
    const js   = $('f-js')?.value   || '';
    _writeIframe(iframe, html, css, js);
  };

  const saveTool = () => {
    const name = $('f-name')?.value?.trim();
    const html = $('f-html')?.value?.trim();

    if (!name) { toast('⚠️ Tool name is required', 'error'); return; }
    if (!html) { toast('⚠️ HTML content is required', 'error'); return; }

    const tags = ($('f-tags')?.value || '').split(',').map(t => t.trim()).filter(Boolean);
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const toolData = {
      ...(state.editingTool || {}),
      name,
      slug,
      emoji:       $('f-emoji')?.value?.trim() || '🔧',
      category:    $('f-category')?.value || 'utility',
      description: $('f-desc')?.value?.trim() || '',
      html:        html,
      css:         $('f-css')?.value || '',
      js:          $('f-js')?.value || '',
      article:     $('f-art')?.value || '',
      tags,
    };

    Storage.save(toolData);
    _updateNavBadge();
    toast(`✅ Tool "${name}" saved successfully!`, 'success');

    if (!state.editingTool) {
      state.editingTool = null;
      navigate('tools');
    }
  };

  const archiveTool = (id) => {
    if (!confirm('Archive this tool? It can be restored anytime.')) return;
    Storage.archive(id);
    _updateNavBadge();
    toast('📦 Tool archived (never deleted)', 'info');
    navigate('tools');
  };

  const restoreTool = (id) => {
    Storage.restore(id);
    _updateNavBadge();
    toast('♻️ Tool restored successfully', 'success');
    navigate('archived');
  };

  const filterByCategory = (cat) => {
    state.filter = cat;
    navigate('tools');
  };

  const saveSettings = () => {
    const name = $('s-name')?.value?.trim();
    const tag  = $('s-tag')?.value?.trim();
    const pw   = $('s-pw')?.value?.trim();
    const data = {};
    if (name) data.siteName = name;
    if (tag)  data.tagline  = tag;
    if (pw)   data.adminPassword = pw;
    Storage.saveSettings(data);
    toast('✅ Settings saved', 'success');
  };

  const importData = (input) => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const ok = Storage.importAll(e.target.result);
      if (ok) {
        toast('✅ Data imported successfully', 'success');
        _updateNavBadge();
        navigate('tools');
      } else {
        toast('❌ Invalid backup file', 'error');
      }
    };
    reader.readAsText(file);
  };

  // ══════════════════════════════════════════════════════════
  // UTILITIES
  // ══════════════════════════════════════════════════════════
  const _writeIframe = (iframe, html, css, js) => {
    const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; }
${css}
</style>
</head>
<body>
${html}
<script>
(function() {
  try {
    ${js}
  } catch(e) {
    var d = document.createElement('div');
    d.style.cssText = 'background:#fff0f0;border:1px solid #fcc;padding:10px;margin:10px;border-radius:6px;font-family:monospace;font-size:13px;color:#c00';
    d.textContent = 'JS Error: ' + e.message;
    document.body.prepend(d);
  }
})();
<\/script>
</body>
</html>`;
    iframe.srcdoc = doc;
  };

  const _esc = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const _timeAgo = (iso) => {
    if (!iso) return 'unknown time';
    const diff = (Date.now() - new Date(iso)) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  };

  // ── Toast System ─────────────────────────────────────────
  const toast = (msg, type = 'info') => {
    const container = $('toast-container');
    if (!container) return;
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = '.3s';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  };

  // ── Public API ───────────────────────────────────────────
  return {
    init, navigate, openTool, closeTool, editTool, newTool,
    switchTab, refreshPreview, saveTool, archiveTool, restoreTool,
    filterByCategory, adminLogin, adminLogout, saveSettings, importData,
    toast,
  };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
