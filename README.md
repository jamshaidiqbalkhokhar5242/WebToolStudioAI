# 🛠️ WebToolStudioAI

> A production-ready, SaaS-style multi-tool web platform — static-first, zero backend, fully deployable on GitHub Pages + Netlify.

---

## 🌐 Live Demo

Deploy your own copy in minutes (see deployment guide below).

---

## ✨ Features

| Feature | Status |
|---------|--------|
| 📋 Multi-tool dashboard | ✅ |
| ✏️ Admin panel with code editor | ✅ |
| 🔍 Live tool preview (iframe sandbox) | ✅ |
| 💾 Persistent localStorage storage | ✅ |
| 🗂️ Category filtering | ✅ |
| 🔎 Real-time search | ✅ |
| 📦 Archive system (no tool ever deleted) | ✅ |
| 📊 Stats dashboard | ✅ |
| 📖 Article/SEO section per tool | ✅ |
| 📤 Export/Import JSON backup | ✅ |
| 📱 Mobile responsive | ✅ |
| ⌨️ Keyboard shortcuts (Ctrl+K, Esc) | ✅ |
| 🚀 GitHub + Netlify deploy | ✅ |
| ⚡ Zero backend / zero dependencies | ✅ |

---

## 🗂️ Project Structure

```
WebToolStudioAI/
├── index.html          # Main app shell (SPA entry point)
├── netlify.toml        # Netlify deployment config
├── css/
│   └── main.css        # Complete design system
└── js/
    ├── storage.js      # Storage layer (localStorage)
    └── app.js          # UI layer (routing, rendering, admin)
```

---

## 🚀 Deployment

### Option 1: Netlify (Recommended — 2 minutes)

1. Push this folder to a GitHub repo
2. Go to [netlify.com](https://netlify.com) → New Site from Git
3. Select your repo → Set publish directory to `.`
4. Click **Deploy Site** ✅

### Option 2: GitHub Pages

1. Push to GitHub
2. Settings → Pages → Source: `main` branch, `/ (root)`
3. Your site will be at `https://yourusername.github.io/repo-name` ✅

### Option 3: Any Static Host

Just upload all files to any web server. No build step needed.

---

## ⚙️ Admin Panel

1. Click **Admin Panel** in the sidebar
2. Default password: `admin123`
3. Change it in **Settings** after first login

### Creating a Tool

Each tool requires:
- **Name** — displayed in the library
- **Emoji** — icon for the card
- **Category** — text / calculator / seo / utility / converter / generator  
- **HTML** — your tool's UI layout
- **CSS** — styling (injected into iframe)
- **JavaScript** — functionality (sandboxed iframe)
- **Article** — SEO content shown alongside the tool

### Tool Storage

Tools are **never permanently deleted**. Archiving moves them to the Archive section where they can be restored anytime.

---

## 🔌 Architecture

```
┌──────────────────────────────────────┐
│           index.html (Shell)          │
│  Sidebar + Topbar + Page Container   │
└──────────────────┬───────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
   js/app.js             js/storage.js
   (UI Layer)            (Storage Layer)
   - Routing             - localStorage CRUD
   - Rendering           - Search & filter
   - Admin panel         - Export/Import
   - Tool viewer         - Never-delete policy
   - Toast system        - Meta tracking
        │
   css/main.css
   (Design System)
   - CSS variables
   - Dark SaaS theme
   - Responsive layout
   - Components
```

---

## 📈 Scalability

- **localStorage** supports ~5MB → ~200-400 tools depending on content size
- For 500+ tools: export JSON backup and re-import, or extend Storage layer to use IndexedDB
- All rendering is DOM-based, no virtual DOM overhead
- Tool cards use CSS Grid for automatic layout

---

## 🔑 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + K` | Focus search bar |
| `Esc` | Close tool viewer |

---

## 🛡️ Security

- Tool JavaScript runs in `sandbox="allow-scripts allow-forms allow-same-origin"` iframe
- Admin access is password-protected
- No external API calls in default mode

---

## 📄 License

MIT — Use freely for personal and commercial projects.

---

Built with ❤️ using vanilla HTML, CSS & JavaScript. No frameworks, no build tools, no backend.
