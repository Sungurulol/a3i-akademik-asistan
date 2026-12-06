<div align="center">

# A³I — Akademik Asistan AI

![version](https://img.shields.io/badge/version-3.3.0-blue?style=flat-square)
![license](https://img.shields.io/badge/license-CC%20BY--NC%204.0-gray?style=flat-square)
![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgray?style=flat-square)
![claude](https://img.shields.io/badge/built%20on-Claude%20Code-orange?style=flat-square)
[![x](https://img.shields.io/badge/follow-%40sungurulol-black?style=flat-square&logo=x)](https://x.com/sungurulol)

**A locally-run academic research assistant built on Claude Code.**  
Deep literature review · Paper writing · Qualitative analysis · Peer review — all from a web interface.

> Built on [Academic Research Skills](https://github.com/Imbad0202/academic-research-skills) by [Cheng-I Wu](https://github.com/Imbad0202) — [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)

---

[🇹🇷 Türkçe](README.tr.md) · [📦 Download](#installation) · [🚀 Quick Start](#usage)

</div>

---

## What is A³I?

A³I is a **local-first** academic research assistant. It runs entirely on your machine — no data leaves your computer. Powered by Claude Code's multi-agent pipeline, it handles the full academic workflow from research to publication-ready output.

```
Research → Write → Integrity Check → Peer Review → Revise → Finalize
```

Before starting a long task, A³I asks a few multiple-choice questions so the result matches what you actually need — you can get to a finished paper without typing a single sentence.

---

## Features

| | Feature | Description |
|---|---|---|
| 🔍 | **Deep Research** | 13-agent systematic literature review, PRISMA methodology, APA 7.0 |
| ✍️ | **Write Paper** | Full academic paper from scratch with citation check |
| 🏷️ | **Qualitative Analysis** | Grounded theory (Glaserian / Straussian), open–axial–selective coding, codebook export for **NVivo** and **MAXQDA** |
| ⭐ | **Peer Review** | 5-perspective review with 0–100 quality scoring |
| ❓ | **Guided Questions** | Instead of a wall of prose, A³I asks up to 3 multiple-choice questions — each with a free-text option — before it starts |
| 🧠 | **Model & Effort Control** | Switch between Opus 5 / Sonnet 5 / Haiku 4.5 and thinking effort mid-conversation; the session is resumed, so context is kept |
| 📄 | **DOCX · PDF · PPTX Export** | LaTeX-quality academic formatting, content untouched — and any message can be turned into a slide deck |
| 📁 | **Files Pane** | Every file the assistant produces is kept and downloadable from the sidebar, colour-coded by type. Documents are named after their title (e.g. "Urban Renewal and Spatial Justice.docx") |
| 📎 | **Smart File Processing** | PDFs are parsed by [opendataloader-pdf](https://github.com/opendataloader-project/opendataloader-pdf) (#1 in extraction benchmarks); non-conforming PDFs are repaired automatically first. DOCX/PPTX/XLSX/CSV/TXT/MD via MarkItDown. Up to 200 MB per file; long documents such as books are fully available to Claude. Drag & drop supported |
| 💬 | **Live Streaming** | Real-time token streaming with a floating activity indicator that never shifts the page |
| 💾 | **Local Memory** | Conversations saved to `Chats/`, with pinning and full-text search across titles and messages |
| 🌗 | **Light & Dark Theme** | Adaptive interface built on Apple's design language, with spring-based motion |
| 🇹🇷 | **Turkish UI** | Fully Turkish interface |

---

## Installation

**Recommended — clone with `git` so A³I can update itself:**

```bash
git clone https://github.com/Sungurulol/a3i-akademik-asistan.git
```

Without Git you can use **Code → Download ZIP** on GitHub; on first launch A³I makes the folder updatable in place, so you never need to re-download.

### macOS

```bash
# 1. Open the macOS/ folder
# 2. Double-click kurulum.command
# 3. Follow the on-screen steps
```

> If macOS says the developer cannot be verified: on macOS 14 and earlier **right-click → Open → Open**; on macOS 15 and later go to **System Settings → Privacy & Security → Open Anyway**. Setup clears this flag, so `baslat.command` won't ask again.

### Windows

```bash
# 1. Open the Windows\ folder
# 2. Right-click kurulum.bat → Run as Administrator
#    (double-clicking also works; it asks for admin rights itself)
# 3. Follow the on-screen steps
```

> If you see "Windows protected your PC", click **More info → Run anyway**.  
> Run the setup from the Windows account you will use A³I with; Claude Code and its login are installed per user.

### Linux

```bash
# Open a terminal in the Linux/ folder and run:
bash kurulum.sh
```

> Supports Ubuntu, Debian, Linux Mint, Pop!_OS, Fedora, RHEL/Rocky/Alma, Arch, Manjaro and openSUSE (apt, dnf, pacman, zypper). Run the script as your own user, **not** with `sudo`; your **sudo** password is asked separately when packages need to be installed.  
> Setup adds an **A³I — Akademik Asistan** launcher to the application menu and the desktop, so no terminal is needed afterwards.

> **Requirements:** A [Claude](https://claude.ai) account is required. Claude Pro or Max plan is recommended.

The installer automatically sets up:
- **macOS:** Homebrew · Git · Node.js · Python · MarkItDown · pikepdf · Java (Temurin) · Claude Code · Google Chrome (for PDF export; asked if no browser is found)
- **Windows:** Git · Node.js · Python · MarkItDown · pikepdf · Java (Temurin) · Claude Code — via the built-in **winget** (Chocolatey if winget is missing)
- **Linux:** Git · Node.js · Python · MarkItDown · pikepdf · Java (OpenJDK) · Chromium (for PDF export; asked if no browser is found) · Claude Code — via the distribution's package manager; if its Node.js is too old the official LTS, and if Python is missing [uv](https://github.com/astral-sh/uv), is installed into your home folder

> Java 11+ is required by the PDF parser and is installed for you — no manual step.

---

## Usage

```bash
# macOS
double-click baslat.command

# Windows
double-click baslat.bat

# Linux
open "A³I — Akademik Asistan" from the application menu or the desktop
# (or in a terminal: bash baslat.sh)
```

The browser opens automatically at `http://localhost:3000`.  
On every launch A³I **updates itself to the latest version** (re-running the installer if it changed), **auto-updates the academic skill files** and **refreshes your Claude session**. Updates only replace program files; **your chats and generated files are never deleted**.

To stop it, close the window (or press `Ctrl+C` on macOS and Linux).

---

## How It Works

```
┌─────────────────────────────────────────────┐
│              Web UI (Browser)               │
│         http://localhost:3000               │
└──────────────────┬──────────────────────────┘
                   │ WebSocket
┌──────────────────▼──────────────────────────┐
│           Node.js Backend                   │
│        (Express + WebSocket)                │
└──────────────────┬──────────────────────────┘
                   │ stream-json
┌──────────────────▼──────────────────────────┐
│   Claude Code (runs locally, background)    │
│   session-based · 13-agent pipeline         │
└──────────────────┬──────────────────────────┘
                   │ git pull on every launch
┌──────────────────▼──────────────────────────┐
│     academic-research-skills (Skills)       │
│   github.com/Imbad0202/academic-research-skills │
└─────────────────────────────────────────────┘

PDF                           → opendataloader-pdf (Java) ─┐
  if rejected → repair with pikepdf → opendataloader-pdf   │
  still failing → MarkItDown                                │
DOCX / PPTX / XLSX / TXT / MD → MarkItDown (.venv) ─────────┴→ clean Markdown → injected into prompt

Generated files → downloads/ → Files pane in the sidebar
PDF export      → Chrome/Chromium (Edge on Windows if Chrome is missing), from HTML
```

---

## Requirements

| | macOS | Windows | Linux |
|---|---|---|---|
| OS | macOS 12+ | Windows 10/11 | Ubuntu 22.04+, Debian 12+, Fedora, RHEL 9+, Arch, openSUSE (x86_64 / arm64) |
| Auto-installed | Homebrew, Git, Node.js 18+, Python 3.10+, MarkItDown, pikepdf, Java 11+, Claude Code | winget (or Chocolatey), Git, Node.js 18+, Python 3.10+, MarkItDown, pikepdf, Java 11+, Claude Code | Git, Node.js 18+, Python 3.10+, MarkItDown, pikepdf, Java 11+, Chromium, Claude Code |
| For PDF export | Chrome, Edge or Brave (setup offers Chrome if none) | Chrome or Edge (built into Windows) | Chrome, Chromium, Edge or Brave (setup offers Chromium if none) |
| Account | Claude Pro / Max | Claude Pro / Max | Claude Pro / Max |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Kurulum bulunamadı" / "Claude Code bulunamadı" (setup / Claude Code not found) | Run `kurulum.command` / `kurulum.bat` / `bash kurulum.sh` first. If you just installed, close and reopen the window. |
| Port 3000 is used by another program | Close the program using port 3000 (e.g. another dev server). A³I only stops its own previous server. |
| PDFs won't upload | Java 11+ is required. Re-run setup or install it from [adoptium.net](https://adoptium.net). |
| "PDF'ten metin çıkarılamadı" (no text in PDF) | The PDF is probably scanned (images only); upload a PDF with selectable text or run OCR first. |
| "Dosya çok büyük" (file too large) | The limit is 200 MB per file. Split large PDFs before uploading. |
| Word / Excel / PowerPoint files won't upload | MarkItDown may have failed to install; re-run setup and check the warning in the MarkItDown step. |
| Only DOCX is produced, no PDF | Install Google Chrome on macOS, or Chrome/Chromium on Linux. |
| Windows setup asks for admin rights | Needed to install programs; approve the prompt. Run setup from the account you'll use A³I with. |
| Windows setup looks frozen on a step | A download is probably still running — wait. If you clicked inside the window, setup pauses; press **Enter** to resume. |
| On Linux, double-clicking a `.sh` file opens a text editor | Run setup in a terminal with `bash kurulum.sh`; afterwards use the A³I launcher in the application menu or on the desktop. |
| On Linux, the desktop launcher won't start | On GNOME, right-click the launcher and choose **Allow Launching**. |
| "Bu betiği sudo ile değil…" (don't run with sudo) | Run `bash kurulum.sh` without `sudo`. Anything installed with sudo goes to the root user, and the user who opens A³I can't find it. |
| On Linux, setup says "sudo bulunamadı" (no sudo) | System packages need sudo. Ask your administrator, or have them install git, curl, Java and Chromium; Node.js and Python are installed without sudo. |

---

## Changelog

### v3.3.0

- New skill: **[humanizer](https://github.com/blader/humanizer)**. After the assistant finishes a long text (paper, abstract, report…) it asks whether to run it through humanizer; on **Yes** it writes a version cleaned of AI writing patterns (forced "not just X but Y" contrasts, one-line closers, forced triads, dashes everywhere, inflated significance…). If it wrote a file, the cleaned version is also saved as a separate file with a "(Humanizer)" suffix. Citations, numbers, quotes and field terms stay unchanged
- Asking to make a text sound less AI-written or more natural runs humanizer directly, without the question
- Scrolling up to read earlier text while a reply is being written no longer snaps the chat back to the bottom. While scrolled up, an arrow appears in the bottom-right corner (blue while the reply is still streaming); clicking it jumps to the bottom and resumes following. Scrolling back down by hand also resumes following
- The skill is downloaded during setup; existing installs re-run setup once on the first launch after the update, skipping steps that are already done

### v3.2.2

- The UI no longer downloads libraries from the internet (cdnjs); the Markdown and code-highlighting libraries are served by A³I itself. Fixes the UI not opening at all on university/corporate networks that block cdnjs
- If these libraries fail to load for any reason, the UI shows replies as plain text instead of breaking

### v3.2.1

**Bug and security fixes** (all three operating systems)
- Fixed the server crashing on the first message when Claude Code could not be started
- Fixed the downloaded DOCX/PDF containing Claude's error message (e.g. usage limit reached) instead of the article, and the chat title becoming that error text; the text is now exported unformatted and the title falls back to the start of the message
- The assistant's HTML output is now sanitised (DOMPurify) before it is rendered, so an uploaded document or web page cannot inject runnable code into the page
- Other websites can no longer send files or requests to the A³I server; only A³I's own page is accepted
- Chats that get the same title (e.g. those started with the preset buttons) no longer write into one folder and get mixed up; the second one is named `… (2)`. Chats that were already merged are not split automatically
- Messages are no longer saved out of order in the chat log

### v3.2.0

**Linux support**
- A³I now runs on **Linux** with every macOS/Windows feature intact (same server and UI files): self-update, turning a ZIP download into an updatable install, PDF repair, MarkItDown, DOCX/PDF/PPTX export, skill updates
- `Linux/kurulum.sh` detects apt, dnf, pacman and zypper distributions. If the distribution's Node.js is older than 18, the official Node.js LTS is installed into the home folder (SHA-256 verified, no sudo); uv is used when Python is missing or too old
- PDF export looks for Chrome/Chromium/Edge/Brave (including Ubuntu's snap Chromium) and offers to install Chromium if none is found
- Setup and launch stop with a warning when run with `sudo` (otherwise everything would be installed for the root user)

**macOS and setup fixes**
- macOS now also checks for a PDF-capable browser; if Chrome, Edge or Brave is missing, setup offers to install Google Chrome (Safari users previously lost PDF export silently). Brave is now recognised
- macOS setup no longer installs Claude Code twice (official installer + npm)
- Because macOS setup changed in this release, it re-runs once on the first launch after updating; installed steps are skipped
- Adds an **A³I — Akademik Asistan** launcher to the application menu and desktop, so it opens with a double-click like on macOS and Windows

**Meaningful file names** (all three operating systems)
- Downloaded DOCX/PDF files and presentations are named after the **document's title** instead of a random id (`a3i-3f9a2c1b.docx`): `Kentsel Dönüşüm ve Mekânsal Adalet - İstanbul Örneği.docx`, `… - Sunum.pptx`. Section headings such as "Özet"/"Abstract" are skipped; without a title: `A3I Belge 2026-10-29 14.32`
- Name clashes get `(2)`, `(3)` instead of a random suffix; DOCX and PDF share the same name
- Files the assistant creates get title-based names instead of `output.docx`
- Names are valid on all three systems: Windows-forbidden characters and reserved names (CON, NUL…) are removed, Turkish characters are kept
- Fixed downloads failing for names containing spaces or characters like `#`
- Texts without a title are named after the chat title instead of a timestamp; if the assistant gives a file a meaningless name such as `output.docx` or `sunum_v2.pptx`, the name is derived from the file's own title or the chat topic (e.g. `Kentsel Dönüşüm Raporu - Sunum.pptx`)

**Chat context fixes** (all three operating systems)
- **Chats were mixing up:** opening another chat from the history and sending a message delivered it to the previous chat's assistant, which "remembered" the wrong conversation. Switching chats now closes the previous session and gives the opened chat's history to a new one
- **The assistant forgot the conversation after "Stop",** and likewise when its session ended or the app restarted. The history is now re-sent with the next message in these cases, and not needlessly re-sent when a dropped connection rejoins the same session
- The second message of a new chat needlessly re-sent the whole first exchange (significant token waste with long answers); fixed
- If the previous session can't be resumed when switching model, the new session now receives the conversation history; previously the context was lost

**File generation fixes** (all three operating systems)
- **Fixed text loss in DOCX/PDF:** expressions like `x<y` or `<Kurum Adı>` were treated as HTML tags and the rest of the sentence was dropped. Numbered lists now stay numbered, `*` inside code blocks is kept, empty table cells no longer shift columns, and `#####` headings and links are converted
- Files created by the assistant are no longer duplicated as `(2)`, `(3)` in the Files pane after switching model or mode, or reopening a chat
- A file the assistant updates later (e.g. "add a conclusion") replaces the old version in the Files pane; previously the stale version stayed
- Exported DOCX/PDF files are no longer deleted after one hour; they stay in the Files pane like other files

**File reading fixes** (all three operating systems)
- **Turkish Windows text was garbled:** Notepad "ANSI" files and Turkish Excel CSV exports (cp1254) turned into Chinese characters. Text files are now decoded by detecting their encoding (UTF-8, UTF-16, cp1254); `;`-separated CSVs come through correctly
- **Scanned PDFs went unnoticed:** images inside PDFs were added to the text as broken `![](…png)` links, so an image-only PDF counted as "read". Images are no longer added; scanned PDFs now get the "no text could be extracted" warning
- Ligatures in PDFs (`ﬁ`, `ﬂ`) are expanded to normal letters ("Graﬁk" → "Grafik")
- Empty files say "Dosya boş" (file is empty) instead of the misleading "MarkItDown may not be installed"; unreadable files with MarkItDown installed are reported as possibly corrupt or password-protected
- Legacy Office formats (`.doc`, `.xls`, `.ppt`) get a hint to re-save in the new format
- A single half-written line in a saved chat (e.g. after a power loss) made the whole chat appear empty; now only that line is skipped
- Temporary upload files left behind by a crash are cleaned up at startup
- Removed code that never ran (old DOCX/HTML generators, unreachable event branches, an unused connection registry and UI styles; ~110 lines)

### v3.1.0

**PDF repair**
- Non-conforming PDFs are now **repaired automatically**. opendataloader-pdf is a strict parser and can reject sound books entirely over small defects produced by publishing tools. A common example is keys with spaces in the document-info dictionary (`/Universal PDF(...)`, `/codeMantra, LLC(...)`). In that case the PDF is rewritten with [pikepdf](https://github.com/pikepdf/pikepdf) (qpdf), which rebuilds the cross-reference table and drops the info dictionary. opendataloader then runs again, so heading and table structure is preserved
- Files that still fail after repair are read with MarkItDown
- Reading order: opendataloader → repair + opendataloader → MarkItDown
- Setup installs pikepdf into the same `.venv` as MarkItDown; existing installs update on the next launch

### v3.0.8

**PDF reading**
- Valid PDFs reported as "corrupt" are now read. opendataloader-pdf is a strict parser and can reject a whole file over a single unusual object (e.g. the 222-page *The Urban Revolution*). In that case, or when it extracts no text, the PDF is retried with MarkItDown's more lenient reader
- Read timeout raised from 30 seconds to 3 minutes for books with hundreds of pages
- If MarkItDown is missing, the error says so ("re-run setup")

### v3.0.7

**File uploads**
- **PDF uploads never worked** (macOS and Windows): uploads were saved under an extensionless temp name and the PDF converter rejected them as "not a PDF file". Users saw "Java 11+ required" even with Java installed. Files are now processed with their original extension
- The PDF error now states the real cause: the Java warning only when Java is actually missing, otherwise "the file may be corrupt or password-protected"
- File names with Turkish characters (e.g. "Şehir Tarihi.pdf") are no longer garbled

### v3.0.6

**File uploads**
- Upload limit raised from 25 MB to **200 MB**, so books and theses can be uploaded
- If a file fails to upload, the message is no longer sent and the reason is shown (e.g. "file too large"). Previously the error was silently embedded in the message and the assistant went searching the computer's folders for the missing file
- Long documents are now **fully** readable: the beginning is embedded in the message, the full text is written to a file and the assistant reads the parts it needs (previously only the first 12,000 characters were seen)
- The assistant no longer searches the user's folders for an attachment that didn't arrive; it asks for a re-upload
- Scanned PDFs get an accurate error instead of the misleading "Java required"; corrupt DOCX/PPTX/XLSX files are no longer attached as garbage text
- Added PPTX, XLSX and CSV uploads (removed the unsupported legacy .doc)

**DOCX/PDF export**
- Fixed texts longer than 12,000 characters being cut off on export

### v3.0.5

**General academic use**
- The assistant no longer assumes a single field (sports science); it infers the field from your message and uploaded files and shapes its questions, options and reporting standards to that discipline
- The quick-start buttons (**Araştırma**, **Makale yaz**, **Nitel Analiz**, **Hakem incele**) no longer suggest ready-made topics; they first ask for your own topic/idea and clarify the details afterwards in the options pop-up

**Auto-update**
- ZIP installs now update themselves too (the folder is made updatable in place on first launch)
- A hand-edited file no longer blocks updates: the change is saved to `git stash`, then the latest version is applied
- Updates never touch chats, sessions or generated files
- macOS continues with the new launcher right after updating; with no internet it warns and starts the current version
- To switch updates off on a development copy, put an empty `.a3i-gelistirici` file in the repo root

### v3.0.4

**Security**
- The server is now reachable only from this computer (127.0.0.1). Previously any device on the same network (e.g. school/dorm Wi-Fi) could connect to A³I and run Claude on your machine without confirmation; this also removes the Windows Firewall prompt
- Other websites open in the browser can no longer connect to A³I over WebSocket or reach the API via DNS rebinding (Origin and Host validation)

**Setup**
- MarkItDown and skill downloads now show progress, so multi-minute steps no longer look frozen
- A broken `.venv` left by an earlier partial attempt is recreated automatically
- Windows: a `.bat`/`.cmd` Python shim on PATH (e.g. pyenv-win) no longer aborts setup
- git never waits on an invisible username/password prompt

### v3.0.3

**Windows setup**
- Setup hung at "Python kontrol ediliyor" when Python wasn't installed: Windows' `python` / `py` shortcuts (WindowsApps) waited on an invisible "install Python?" prompt. These shortcuts are now skipped and only real Python installs are tried
- All check commands in setup and the server never wait for keyboard input

### v3.0.2

**Windows setup**
- Programs are now installed with the built-in **winget**; Chocolatey is only used if winget is missing or fails for a package. On some networks the download from `community.chocolatey.org` hung, so setup looked frozen at the first step
- If everything is already installed, no package manager is installed at all
- Warns up front that clicking inside the window pauses setup (QuickEdit)

### v3.0.1

**Setup and launch fixes**
- **Windows:** `npm`/`claude` calls aborted the scripts and the server could not start Claude (`.cmd` issue); Git was not installed and Chocolatey was not found right after installing it. Setup now elevates itself and installs Claude Code with the official Windows installer
- **Windows:** skill links failed without admin rights (now junctions); PDF export never worked (falls back to Edge when Chrome is missing); `.bat` files are CRLF/ASCII
- **macOS:** MarkItDown was never installed because Homebrew Python rejects `pip --user`; Python 3.10+, Node 18+ and Java versions are now verified, Claude Code uses the official installer
- **Both:** MarkItDown is installed into an app-local `.venv`; garbled Turkish characters fixed (UTF-8 chunk boundaries, Python/Java code pages); removed the risk of deleting skill files when old sessions are cleaned up at startup
- **Both:** launch only stops a previous A³I server (other programs on the port are left alone), reports when the server fails to start, and updates no longer corrupt the running script

### v3.0.0

**Interface — rebuilt**
- Complete redesign following Apple's design language: adaptive **light and dark themes**, translucent materials, system-blue accent, and spring-based motion that can be interrupted and reversed mid-flight
- **Welcome screen** with work-mode cards — the empty state was previously blank
- **Files pane** in the sidebar: every file the assistant generates is preserved and downloadable, with colour-coded type badges
- **Chat pinning** and **full-text search** across chat titles and message contents
- Resizable sidebar, drag-to-dismiss dialogs, reduced-motion / reduced-transparency / high-contrast support
- The token bar used to appear and disappear with `display`, pushing the whole conversation down on every message; it is now a floating indicator that never shifts the page

**New**
- **Guided questions** — before a long task the assistant asks up to 3 multiple-choice questions, each with a free-text option, and only asks what is genuinely undetermined. Preset buttons start this flow with a single click, so a paper can be produced without typing anything
- **Qualitative analysis** — grounded theory with the Glaserian / Straussian distinction, theoretical saturation, and codebook export tailored to **NVivo** (`Parent Node / Child Node`) or **MAXQDA** (`Parent Code / Child Code`), including definitions, inclusion–exclusion criteria and verbatim quotes
- **Model and effort control** — Opus 5 / Sonnet 5 / Haiku 4.5 and low→max thinking effort, switchable mid-conversation; the process restarts with `--resume` so the conversation context survives
- **Presentation export** — any assistant message can be converted into an academic `.pptx`
- **Drag & drop** file upload
- **Self-updating launcher** — on start-up the app fetches, pulls, re-runs the installer when it changed, and refreshes dependencies

**Changed**
- **PDF parsing moved from MarkItDown to [opendataloader-pdf](https://github.com/opendataloader-project/opendataloader-pdf)** — ranked #1 for extraction accuracy (0.907 vs 0.589 overall, 0.928 vs 0.273 on tables). Requires Java 11+, which the installer now handles. Other formats still go through MarkItDown
- Default model is **Sonnet 5**; default theme is **dark**
- Preset buttons reworked: **Planla** and **Tam Sistem** removed, **Nitel Analiz** added. Neither capability is lost — the full pipeline and the plan/outline/revision modes are still reached by asking in plain language
- `pptxgenjs`, `exceljs` and `docx` are bundled, so the assistant generates Office files without a runtime `npm install`

**Fixed**
- **Security:** chat and session names were passed straight into file paths, so a crafted name could reach folders outside the app — the worst case being deletion. Unrestricted CORS made this reachable from any website the user visited. All paths are now validated against their base folder, and CORS was removed entirely (the interface is served from the same origin)
- Every new conversation stalled for **8 seconds** before the message was sent: the backend waited for an init event that Claude only emits *after* the first input
- Switching model terminated the replacement process and dropped the session, so the conversation appeared to end
- **Mode selection had no effect** — the system prompt was assembled but never passed to Claude, leaving the preset buttons decorative
- The first context injection sent the current message twice
- **Windows:** `multer` was missing from the dependency list, so file upload crashed
- Generated files were written into a folder that is wiped on every launch, with no way to download them
- A class-name collision made the model selector's chevron blink continuously
- Filenames containing quotes could break out of an HTML attribute

### v2.0.1
- **Fix:** Chat title generation no longer crashes with Turkish (non-ASCII) characters — prompt is now passed via stdin instead of as a CLI argument

### v2.0.0
- **MarkItDown integration** — uploaded files (PDF, DOCX, PPTX, XLSX) are converted to clean Markdown before reaching the model, cutting token usage significantly
- **Skill/tool indicator** — the active skill and tool name are shown live in the top bar during generation
- **Rate limit warning banner** — a visible yellow/red banner appears when approaching or hitting usage limits
- **Automatic session refresh** — `claude auth logout` + `claude auth login` run automatically on every launch
- **Windows installer parity** — Python and MarkItDown are now installed automatically on Windows as well

### v1.1.1
- **Context continuity** — reopening an old chat injects the full conversation history so Claude remembers the context
- **Session stability** — fixed "session already in use" error on app restart
- **Sessions cleanup** — old session folders are cleaned up on every launch

### v1.1.0
- **Real-time streaming** — tokens appear as they are generated
- **Live token counter** — visible in the top bar during generation
- **WebSocket stability** — heartbeat system, auto-reconnect, session rejoin on disconnect
- **Local memory** — conversations saved to `Chats/` folder, reload on app restart
- **Chat management** — rename, delete with confirmation popup
- **AI-generated chat titles** — automatic 3–5 word title per conversation
- **WS status indicator** — green / yellow / red connection state
- **PDF improvements** — broader Chrome path detection for all users

### v1.0.0
- Initial release
- Claude Code multi-agent pipeline integration
- DOCX & PDF export with LaTeX formatting
- Turkish web interface
- macOS & Windows support

---

## Credits

This project is built on top of **[Academic Research Skills](https://github.com/Imbad0202/academic-research-skills)** by [Cheng-I Wu](https://github.com/Imbad0202), licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).

Qualitative methodology comes from the **[grad-grounded-theory](https://github.com/asgard-ai-platform/skills)** skill (Apache-2.0), and academic presentation structure from **[academic-pptx-skill](https://github.com/Gabberflast/academic-pptx-skill)** by Gabberflast (MIT). AI writing pattern cleanup uses the **[humanizer](https://github.com/blader/humanizer)** skill by Siqi Chen (MIT).

PDF parsing is powered by **[opendataloader-pdf](https://github.com/opendataloader-project/opendataloader-pdf)** (Apache-2.0); PDF repair by **[pikepdf](https://github.com/pikepdf/pikepdf)** (MPL-2.0); other file formats by **[MarkItDown](https://github.com/microsoft/markitdown)** by Microsoft (MIT).

---

## Author

Made by [@sungurulol](https://x.com/sungurulol)

---

## License

This project is licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) — free to use and share with attribution, non-commercial only.
