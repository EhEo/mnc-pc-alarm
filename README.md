# Project: Windows Desktop Alarm Application

## Overview

Build a production-ready desktop alarm application for Windows 11 using **Electron + React + TypeScript**. The app must run in the system tray, support flexible scheduling with custom audio files, and integrate natively with Windows (auto-start, notifications, tray icon). The UI follows the **Windows 11 Fluent Design** language (Mica/Acrylic effects, rounded corners, system accent colors) and supports **Korean / English** localization.

---

## Tech Stack

### Core

- **Electron** (latest stable, v33+) — desktop shell
- **React 18+** with **TypeScript** — UI layer
- **Vite** — build tool (use `electron-vite` template)
- **electron-builder** — packaging into NSIS installer (.exe)

### State & Data

- **Zustand** — global state (alarms, settings, snooze status)
- **electron-store** — persistent local storage (JSON-based, encrypted optional)
- **node-schedule** or **cron** — scheduling engine (supports cron expressions)
- **dayjs** — date/time handling with locale support

### UI / Styling

- **Tailwind CSS** + **Fluent UI React v9** (`@fluentui/react-components`) — Windows 11 native look
- **Lucide React** — icons
- **Framer Motion** — subtle micro-interactions
- Apply **Mica/Acrylic** background via Electron `BrowserWindow` options (`backgroundMaterial: 'mica'` on Win 11)

### Audio

- **HTML5 Audio API** in renderer for playback
- Support formats: **MP3, WAV, OGG, FLAC, M4A, AAC**
- Use Electron `dialog.showOpenDialog` with audio file filters

### i18n

- **react-i18next** with `ko` and `en` locale files
- Detect system language on first launch, allow manual switch in settings

---

## Core Features

### 1. Alarm Scheduling (Flexible)

Support both **simple presets** and **advanced cron expressions**:

**Simple presets:**

- One-time (specific date + time)
- Daily (every day at HH:MM)
- Weekly (select weekdays: Mon-Sun)
- Monthly (specific day of month, e.g., 15th at HH:MM)

**Advanced:**

- Custom **cron expression** input with live validation and human-readable preview (e.g., "Every Monday and Friday at 9:00 AM")
- Use a library like `cronstrue` for natural-language cron descriptions (with Korean locale)

### 2. Audio File Linking & Playback

- Each alarm links to a user-selected local audio file (absolute path stored)
- **Repeat count**: 1 / 3 / 5 / 10 / Infinite (until dismissed)
- **Volume slider** per alarm (0–100%)
- **Fade-in option** (gradually increase volume over 5–10 sec)
- Validate file existence on alarm trigger; show error notification if missing
- Pre-load audio on app startup for zero-latency triggering

### 3. Pause / Snooze System (All modes)

Implement **all four** pause behaviors:

- **(a) Skip Next**: Skip the upcoming single occurrence of a specific alarm
- **(b) Snooze All for Duration**: Mute all alarms for 15min / 30min / 1hr / 2hr / Custom — show countdown badge in tray
- **(c) Per-Alarm Toggle**: ON/OFF switch on each alarm card
- **(d) "Do Not Disturb" Master Switch**: Global mute with one click in tray menu

When an alarm triggers, show a modal with:

- "Stop" button
- "Snooze 5 / 10 min" buttons
- Audio stops on either action

### 4. System Tray Integration

- App launches **minimized to tray** by default (configurable)
- Tray icon with **right-click context menu**:
  - Open Window
  - Add New Alarm
  - Do Not Disturb (toggle with checkmark)
  - Pause All for... (submenu: 15min/30min/1hr/2hr)
  - Quit
- **Left-click**: toggle main window visibility
- **Tray icon badge/state**: change icon color when DND active or alarm pending soon
- Closing the main window only **hides** it (does not quit) — quit only via tray menu or settings

### 5. Windows Auto-Start

- Use Electron's `app.setLoginItemSettings()` API
- Toggle in Settings: "Start with Windows" (default: OFF, ask on first launch)
- When auto-started, launch directly to tray (silent mode, no window flash)

### 6. Local Data Persistence

- Store all alarms and settings in `electron-store` (JSON)
- Schema:

```typescript
  interface Alarm {
    id: string;
    name: string;
    enabled: boolean;
    schedule: {
      type: 'once' | 'daily' | 'weekly' | 'monthly' | 'cron';
      datetime?: string;        // for 'once'
      time?: string;            // HH:MM for daily/weekly/monthly
      weekdays?: number[];      // 0-6 for 'weekly'
      dayOfMonth?: number;      // for 'monthly'
      cron?: string;            // for 'cron'
    };
    audio: {
      filePath: string;
      repeatCount: number | 'infinite';
      volume: number;           // 0-100
      fadeIn: boolean;
    };
    skipNext?: boolean;
    createdAt: string;
  }

  interface Settings {
    language: 'ko' | 'en';
    theme: 'light' | 'dark' | 'system';
    autoStart: boolean;
    startMinimized: boolean;
    doNotDisturb: boolean;
    snoozeUntil?: string;       // ISO timestamp
  }
```

- No cloud sync. Export/Import JSON backup option in settings.

---

## UI / UX Specifications

### Design Language: Windows 11 Fluent

- **Mica background** on main window
- **Rounded corners** (8px radius), subtle shadows
- **Segoe UI Variable** font (fallback: Pretendard for Korean)
- System **accent color** integration (read from Windows registry or use `nativeTheme`)
- **Light / Dark / System** theme modes
- Smooth transitions, no harsh animations

### Layout

**Main window** (resizable, min 480×640, default 720×800):

1. **Header bar**

   - App title "Alarm" / "알람"
   - Search/filter alarms input
   - "+ New Alarm" button (primary, accent-colored)
   - Settings gear icon
2. **Master DND toggle banner** (visible when DND or snooze-all active)

   - Shows remaining time, "Resume" button
3. **Alarm list** (scrollable cards)

   - Each card: name, next trigger time, schedule summary (human-readable), audio file name, ON/OFF toggle, ⋯ menu (edit / duplicate / skip next / delete)
   - Sorted by next trigger time
   - Disabled alarms shown dimmed at bottom
4. **Empty state** — friendly illustration + "Add your first alarm" CTA

**Add/Edit Alarm dialog** (modal):

- Name input
- Schedule type tabs: Once / Daily / Weekly / Monthly / Advanced (Cron)
- Dynamic form per type
- Audio: file picker + preview play button + repeat count + volume slider + fade-in checkbox
- Cron input shows live human-readable preview below
- Save / Cancel buttons

**Settings page**:

- Language switcher (한국어 / English)
- Theme selector
- Start with Windows toggle
- Start minimized toggle
- Default snooze duration
- Backup: Export / Import alarms JSON
- About / Version

**Alarm-firing modal** (always-on-top):

- Large alarm name
- Current time
- Big "Stop" button
- "Snooze 5 min" / "Snooze 10 min" buttons
- Pulsing animation synced to audio

---

## Architecture

```
src/
├── main/                    # Electron main process
│   ├── index.ts             # entry, window creation, Mica setup
│   ├── tray.ts              # tray icon + context menu
│   ├── scheduler.ts         # node-schedule manager
│   ├── ipc.ts               # IPC handlers (CRUD alarms, trigger events)
│   ├── store.ts             # electron-store wrapper
│   └── autoStart.ts         # login item settings
├── preload/
│   └── index.ts             # contextBridge exposing safe APIs
├── renderer/                # React app
│   ├── App.tsx
│   ├── pages/
│   │   ├── AlarmList.tsx
│   │   ├── Settings.tsx
│   │   └── AlarmFiringModal.tsx
│   ├── components/
│   │   ├── AlarmCard.tsx
│   │   ├── AlarmEditor.tsx
│   │   ├── ScheduleForm/    # Once, Daily, Weekly, Monthly, Cron
│   │   ├── AudioPicker.tsx
│   │   └── DndBanner.tsx
│   ├── stores/
│   │   ├── alarmStore.ts    # Zustand
│   │   └── settingsStore.ts
│   ├── hooks/
│   │   ├── useAlarms.ts
│   │   └── useAudioPlayer.ts
│   ├── locales/
│   │   ├── ko.json
│   │   └── en.json
│   └── styles/
│       └── globals.css
└── shared/
    └── types.ts             # shared interfaces between main/renderer
```

### IPC Communication

Expose via `contextBridge`:

- `alarms.getAll() / create() / update() / delete() / toggle() / skipNext()`
- `settings.get() / update()`
- `audio.pickFile()` → returns absolute path
- `system.setAutoStart(boolean)`
- `system.minimizeToTray() / showWindow()`
- `dnd.toggle() / snoozeAll(minutes)`
- Events from main → renderer: `alarm:fired`, `alarm:snoozed`

---

## Quality Requirements

- **Type-safe**: strict TypeScript, no `any`
- **Error handling**: missing audio files, invalid cron, permission errors → user-friendly toasts
- **Edge cases**:
  - Multiple alarms firing simultaneously → queue them
  - System sleep/wake → reload schedules on resume
  - DST transitions → use cron carefully
  - Alarm in the past (one-time) → mark as expired, don't fire
- **Performance**: app should idle at <80MB RAM
- **Accessibility**: keyboard navigation, ARIA labels, focus rings
- **Testing**: at least unit tests for scheduler logic and store mutations (Vitest)

---

## Build & Distribution

- Configure `electron-builder` for **NSIS installer** (.exe)
- App icon (provide placeholder, document where to replace)
- Code signing config placeholder (commented out, with instructions)
- Build commands: `npm run dev`, `npm run build`, `npm run dist`

---

## Deliverables

1. Complete project scaffold with all files above
2. Working scheduler that survives app restart
3. All 4 pause/snooze modes functional
4. Tray with full context menu
5. Auto-start working on Windows
6. Korean + English UI complete
7. README.md (in Korean) with setup, build, and packaging instructions
8. Sample `.env.example` if needed

Start by setting up the `electron-vite` project, then implement features in this order:
**Main process scaffold → Store + types → Alarm CRUD UI → Scheduler → Audio playback → Tray → Auto-start → DND/Snooze system → i18n → Settings page → Polish & Mica styling**

Make the code production-ready, well-commented, and ready to package.
