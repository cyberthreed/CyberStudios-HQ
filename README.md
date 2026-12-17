<div align="center">

# ✦ CyberStudios HQ

### Your whole life. One cute little window.

**A themeable desktop dashboard for brain dumps, tasks, projects, posts, money, habits and everything in between. Everything stays on your computer.**

![Electron](https://img.shields.io/badge/Electron-45-C6B6F3?style=for-the-badge&labelColor=202842)
![React](https://img.shields.io/badge/React-19-AED8F5?style=for-the-badge&labelColor=202842)
![Local first](https://img.shields.io/badge/data-local_only-A8E8DC?style=for-the-badge&labelColor=202842)
![License](https://img.shields.io/badge/license-MIT-F4C8EA?style=for-the-badge&labelColor=202842)

*A personal headquarters from [CyberStudios™](https://github.com/CyberStudiosTM).*

[Features](#-features) · [Rooms](#-the-rooms) · [Themes](#-themes--theme-studio) · [Getting Started](#01--getting-started) · [Your Data](#-your-data) · [Contributing](#-contributing)

---

**Make it yours. Keep it yours.**

</div>

---

## ◇ Meet HQ

Somewhere between your notes app, your calendar, your budget spreadsheet and the seventeen sticky notes on your monitor, your brain is trying to keep track of everything.

HQ puts it in one place. Type a messy thought, and HQ sorts it into tasks, posts, blog ideas, groceries, habits and events. Then dress the whole thing up in any look you like.

No account. No cloud. No subscription.

**Just you, your plans, and a window that actually looks like you.**

---

## ✧ Features

| | Capability | Description |
|---|---|---|
| 💭 | **Brain Dump** | Type everything at once. HQ splits it up and picks out dates, times and priorities (“friday 3pm !high”). |
| ⌨️ | **Quick Dump** | Press **Ctrl+Space** from anywhere to drop a thought in without opening the app. |
| 📄 | **Everything is a page** | Click any task, idea, feature, brief, post or project and it opens as its own full page: a big title, editable details and room to write, like Notion. |
| 🏠 | **Today** | Tasks due today, water, routines, releases, the week ahead, ideas and your mood on one screen. |
| 🎨 | **26 themes** | Sweet pastels, glossy aero, dark and dreamy, goth and scene, retro web and OS looks. |
| 🖌️ | **Theme Studio** | Build your own theme with your own pictures, GIFs, stickers, fonts and patterns. |
| 🔔 | **Reminders** | Tasks and events with a time pop a notification when it's time. |
| 🫥 | **Lives in the tray** | Close the window and HQ keeps listening for Ctrl+Space and reminders. |

---

## 🗂️ The Rooms

| | Room | What's inside |
|---|---|---|
| 🏠 | **Today** | Your day at a glance. |
| 💭 | **Brain Dump** | The sorter, plus a grocery list. |
| 🧷 | **Tasks** | Priorities, scopes and due dates. |
| 🗓️ | **Week & Calendar** | Events, tasks, releases, posts and meetings by day. |
| 🎯 | **Goals** | Three checklists for the big stuff. |
| 🍨 | **Projects** | Every project with status, platform, target launch, build and a pipeline board. |
| 🐛 | **Features, Bugs & Sprints** | Feature board, bug tracker, sprints with progress, your team, and research briefs with a reader, checklists and unread dots. |
| 🚀 | **Upcoming Releases** | Countdowns to every drop. |
| 💡 | **Idea Bank** | Tags, stars, statuses and review dates. |
| 💌 | **Social Studio** | Posting diary, idea jar, postbox, platforms, brand wardrobe and a copy library. |
| ✍️ | **Blog & Newsletter** | Its own idea page, a pipeline from outline to published, and a writing desk with word count, read time, keywords and meta descriptions. |
| 🍓 | **Shop & Products** | Products, stores, clients, invoices, OKRs, meetings and a content calendar. |
| 💸 | **Money** | Personal budget, studio money and side-hustle income, month by month. |
| 🌸 | **Routines & Habits** | Daily ticks, streaks and a 4-week heatmap. |
| 💧 | **Food & Water** | A water tracker and the grocery list. |
| 🌙 | **Cycle** | Period tracking, cycle day, a next-period guess, flow, symptoms and notes. |
| 📖 | **Books** | Reading list, progress and a pages-a-day goal that ticks your reading habit. |
| 📓 | **Journal & Mood** | A page a day, a daily prompt and a mood calendar. |
| 📝 | **Notes** | Sticky notes with templates, and longer pages. |
| ⏱️ | **Focus** | A pomodoro timer with a tiny pixel cat. |

---

## 🎀 Themes & Theme Studio

Pick a theme from the button in the top bar, or browse them all big in **Settings & Themes**.

Want something nobody else has? Open **🖌️ Theme Studio**:

- **✨ Quick mode:** choose light or dark and three colors, and HQ matches everything else.
- **🎛️ Everything mode:** every color, see-through cards and sidebar, fonts, heading size, roundness, card edges, glows and title bars.
- **Backgrounds:** one color, fade, stripes or glow, plus patterns like sparkles, checkers, hearts and spider webs.
- **Your pictures:** a background picture, a sidebar picture and up to 6 stickers you can drag anywhere and resize. GIFs keep moving.
- **Undo and redo** with Ctrl+Z / Ctrl+Y.
- **Share:** export a theme as a `.hqtheme` file (pictures included) and import other people's.

> **Note:** You can also **remix** any built-in theme to use it as a starting point.

---

## 01 / Getting Started

### Run it from source

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
cd app
npm install
npm run dev        # the page on http://localhost:5321 (data goes in your browser's storage)
npm start          # builds the page and opens the real desktop app
```

### Build an installer

```bash
cd app
npm run package:win   # on Windows: an installer + a portable zip in app/dist-app
npm run package:mac   # on a Mac: Apple Silicon + Intel .dmg files in app/dist-app
```

> **IMPORTANT**
> The builds aren't code-signed, so Windows SmartScreen and macOS Gatekeeper will warn you the first time you open them.

### Make it yours

Open **⚙️ Settings & Themes** and set:

- what HQ calls you
- the name of your HQ and the little line under it
- whether HQ opens quietly when your computer starts

---

## 02 / Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the page with live reload. |
| `npm start` | Builds and opens the desktop app. |
| `npm run build` | Type-checks and builds the page into `app/dist`. |
| `npm test` | Runs the brain-dump sorter tests. |
| `npm run package:win` / `package:mac` | Builds installers into `app/dist-app`. |

| Shortcut | What it does |
|---|---|
| **Ctrl+Space** | Quick dump from anywhere (falls back to Ctrl+Shift+Space if something else has it). |
| **Ctrl+\\** | Hide or show the sidebar. |
| **Ctrl+Z / Ctrl+Y** | Undo / redo in Theme Studio. |

---

## 🔐 Your Data

Everything is saved in plain JSON files on your computer:

| File | What's in it |
|---|---|
| `hq-data.json` | Everything you type into HQ. A `.bak` copy of the last save sits next to it. |
| `hq-images.json` | Pictures for your own themes. |

They live in your app-data folder (on Windows: `%APPDATA%\CyberStudios\CyberStudios HQ`). **Settings → open data folder** takes you there, and **save a backup** gives you a single file you can keep anywhere.

HQ never uploads anything. There's no account, no analytics and no network calls.

**Your plans are yours.**

---

## ☁️ Known Limitations

- There's no sync between computers. Copy your backup file over if you need to.
- The brain-dump sorter is a set of simple rules, not magic. When it guesses wrong, you can fix the type before filing.
- Reminders only fire while HQ is running (in the window or the tray).
- The Cycle room is a simple log with an average-based guess. It isn't medical advice and shouldn't be used for birth control.

---

## 🌱 Contributing

Ideas, bug reports and pull requests are welcome.

1. Fork the repo and make a branch.
2. Run `npm install` and `npm run dev` in `app/`.
3. Keep `npm run build` and `npm test` passing.
4. Open a pull request and tell us what you changed and why.

> **Note:** Please keep HQ local-first. Features that need an account or a server are a different app.

---

<div align="center">

### ✦ Built within CyberStudios™

*Creative technology, developer tools, and interactive experiences.*

**Dream in pixels. Create without limits.**

[CyberStudios™](https://github.com/CyberStudiosTM) · [Report a bug](../../issues) · [License](LICENSE)

MIT Licensed · © CyberStudios™

*made of pixels, daydreams & too many open tabs.* ♡

</div>
