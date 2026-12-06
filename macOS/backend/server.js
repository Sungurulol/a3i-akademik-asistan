const multer = require('multer');
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const HTMLtoDOCX = require('./node_modules/html-to-docx');
const { convert: convertPdf } = require('@opendataloader/pdf');
const os = require('os');
const { pathToFileURL } = require('url');

const IS_WIN = process.platform === 'win32';
const IS_MAC = process.platform === 'darwin';

// ── Claude Code çalıştırıcısı ──────────────────────────────────
// Windows'ta npm ile kurulan claude bir .cmd betiğidir; Node .cmd dosyalarını
// shell olmadan çalıştıramaz (ENOENT/EINVAL). shell:true ise uzun, çok satırlı
// argümanları (system prompt) cmd.exe'nin tırnak kurallarıyla bozar. Bu yüzden
// gerçek hedefi buluruz: native kurulumda claude.exe, npm kurulumunda .cmd'nin
// işaret ettiği cli.js (node ile) ya da paketin içindeki .exe.
function resolveClaude() {
  if (!IS_WIN) {
    // Resmi kurulum ~/.local/bin/claude'a kurar; o klasör PATH'te olmayabilir.
    try {
      require('child_process').execFileSync('which', ['claude'], { stdio: 'ignore' });
      return { cmd: 'claude', pre: [] };
    } catch {}
    const local = path.join(os.homedir(), '.local', 'bin', 'claude');
    return { cmd: fs.existsSync(local) ? local : 'claude', pre: [] };
  }

  const candidates = [path.join(os.homedir(), '.local', 'bin', 'claude.exe')];
  try {
    const out = require('child_process').execFileSync('where', ['claude'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true,
    });
    candidates.push(...out.split(/\r?\n/).map(s => s.trim()).filter(Boolean));
  } catch {}

  const exe = candidates.find(c => /\.exe$/i.test(c) && fs.existsSync(c));
  if (exe) return { cmd: exe, pre: [] };

  for (const shim of candidates.filter(c => /\.cmd$/i.test(c) && fs.existsSync(c))) {
    const dir = path.dirname(shim);
    let target = null;
    try {
      // npm shim'inde "%dp0%\node.exe" de geçer; asıl hedef sondaki yoldur.
      const hits = [...fs.readFileSync(shim, 'utf8').matchAll(/"%~?dp0%?\\([^"]+\.(?:js|exe))"/gi)]
        .map(m => m[1]).filter(p => !/(^|\\)node\.exe$/i.test(p));
      if (hits.length) target = path.join(dir, hits[hits.length - 1]);
    } catch {}
    if (!target || !fs.existsSync(target)) {
      target = path.join(dir, 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js');
    }
    if (fs.existsSync(target)) {
      return /\.exe$/i.test(target)
        ? { cmd: target, pre: [] }
        : { cmd: process.execPath, pre: [target] };
    }
  }
  return { cmd: 'claude', pre: [] };
}

const CLAUDE = resolveClaude();
console.log(`✓ Claude Code: ${[CLAUDE.cmd, ...CLAUDE.pre].join(' ')}`);

// Çıktı UTF-8 olarak çözülür; Buffer parçaları tek tek toString() edilince
// parça sınırına denk gelen Türkçe karakterler (ç, ş, ğ...) bozuluyor.
function spawnClaude(args, opts = {}) {
  const proc = spawn(CLAUDE.cmd, [...CLAUDE.pre, ...args], { windowsHide: true, ...opts });
  if (proc.stdout) proc.stdout.setEncoding('utf8');
  if (proc.stderr) proc.stderr.setEncoding('utf8');
  return proc;
}

// Java 17 ve öncesi dosyaları sistemin kod sayfasıyla yazar: Windows'ta cp1254,
// Linux'ta dil ayarı UTF-8 değilse ASCII. PDF'ten çıkan markdown UTF-8 okunduğu
// için Türkçe karakterler bozulmasın. (macOS'ta Java zaten UTF-8 kullanır.)
if (!IS_MAC && !process.env.JAVA_TOOL_OPTIONS) {
  process.env.JAVA_TOOL_OPTIONS = '-Dfile.encoding=UTF-8';
}

// ── Yalnızca bu bilgisayardan erişim ───────────────────────────
// Sunucu Claude'u --dangerously-skip-permissions ile çalıştırıyor: ona
// ulaşabilen herkes bu bilgisayarda komut çalıştırabilir. Bu yüzden
//  - yalnızca loopback'te (127.0.0.1) dinlenir; aynı ağdaki cihazlar bağlanamaz,
//  - Host başlığı yerel olmalı; DNS rebinding ile başka bir alan adının
//    127.0.0.1'e yönlendirilip API'ye erişmesi engellenir,
//  - WebSocket'in Origin'i sayfanın kendisi olmalı; WebSocket CORS'a tabi
//    olmadığından aksi halde kullanıcının açtığı herhangi bir site
//    ws://localhost:3000'e bağlanıp Claude'a komut verebilirdi.
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

function isLocalHost(host) {
  if (typeof host !== 'string') return false;
  return LOCAL_HOSTNAMES.has(host.toLowerCase().replace(/:\d+$/, ''));
}

function isSameOrigin(origin, host) {
  if (!origin) return true;   // tarayıcı dışı yerel istemci (Origin göndermez)
  try { return new URL(origin).host.toLowerCase() === String(host).toLowerCase(); }
  catch { return false; }
}

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({
  server,
  verifyClient: ({ origin, req }) =>
    isLocalHost(req.headers.host) && isSameOrigin(origin, req.headers.host),
});

app.use((req, res, next) => {
  if (isLocalHost(req.headers.host)) return next();
  res.status(403).send('Forbidden');
});

// Veri değiştiren istekler yalnızca arayüzün kendisinden gelebilir. Host
// denetimi bunu tek başına sağlamaz: kullanıcının açtığı başka bir site
// localhost:3000'e form/multipart POST atabilir (tarayıcı Host'u yine
// "localhost:3000" gönderir). Tarayıcılar bu isteklerde Origin ve
// Sec-Fetch-Site başlıklarını gönderir; başka siteden geleni reddederiz.
// Başlıksız istekler (curl gibi yerel araçlar) etkilenmez.
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (!isSameOrigin(req.headers.origin, req.headers.host)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
});

// CORS bilerek açılmıyor: frontend aynı origin'den (express.static) servis
// ediliyor, dolayısıyla cross-origin izni gerekmiyor. Kısıtsız bir cors(),
// kullanıcının ziyaret ettiği herhangi bir sitenin localhost:3000'deki
// API'ye istek atmasına (drive-by CSRF) izin verirdi.
// Varsayılan 100 KB sınırı uzun yanıtları (DOCX/PPTX'e dönüştürülen metin)
// reddediyordu; sunucu yalnızca bu bilgisayardan erişilebilir.
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../frontend')));

// Arayüzün kullandığı tarayıcı kütüphaneleri CDN'den değil node_modules'tan
// sunulur: cdnjs'i engelleyen ağlarda (üniversite, kurum) marked yüklenemeyince
// arayüz hiç açılmıyordu. Sürümler package.json'da sabitlenmiştir.
//  - marked: Markdown → HTML
//  - highlight.js: kod bloklarını renklendirme
//  - DOMPurify: Claude'un yanıtı ekrana basılmadan önce temizlenir
//    (index.html → renderMd). Yanıt, yüklenen bir belge ya da web sayfası
//    yüzünden <img onerror=…> gibi çalıştırılabilir HTML içerebilir; sayfa da
//    WebSocket üzerinden Claude'a komut verebildiği için bu ciddi bir açıktır.
const VENDOR = {
  'marked.min.js':    'marked/marked.min.js',
  'highlight.min.js': '@highlightjs/cdn-assets/highlight.min.js',
  'purify.min.js':    'dompurify/dist/purify.min.js',
};
const VENDOR_PATHS = {};
for (const [ad, modul] of Object.entries(VENDOR)) {
  try { VENDOR_PATHS[ad] = require.resolve(modul); }
  catch { console.error(`! ${modul} bulunamadı — "npm install" çalıştırın. Yanıtlar biçimlendirilmeden gösterilebilir.`); }
}
app.get('/vendor/:file', (req, res) => {
  const p = Object.hasOwn(VENDOR_PATHS, req.params.file) && VENDOR_PATHS[req.params.file];
  if (!p) return res.status(404).end();
  res.type('application/javascript').sendFile(p);
});

const SKILLS_DIR = path.join(__dirname, '../skills/academic-research-skills');
const SESSIONS_DIR = path.join(__dirname, '../sessions');
if (!fs.existsSync(SESSIONS_DIR)) fs.mkdirSync(SESSIONS_DIR, { recursive: true });
const CHATS_DIR = path.join(__dirname, '../Chats');
if (!fs.existsSync(CHATS_DIR)) fs.mkdirSync(CHATS_DIR, { recursive: true });

// ── Yol güvenliği ──────────────────────────────────────────────
// Dışarıdan gelen sohbet/oturum adı doğrudan path.join'e verilirse '../..'
// gibi bir adla taban klasörün dışına çıkılabilir (en kötüsü: DELETE'teki
// rmSync). Bu yardımcı adı doğrular ve çözülen yolun taban klasörün içinde
// kaldığını garanti eder; aksi halde null döner.
function safePathIn(baseDir, name, ...segments) {
  if (typeof name !== 'string') return null;
  const clean = name.trim();
  if (!clean || clean === '.' || clean === '..') return null;
  if (/[\\/\0]/.test(clean)) return null;   // yol ayırıcı veya NUL içeren ad kabul edilmez
  const root = path.resolve(baseDir);
  const resolved = path.resolve(root, clean, ...segments);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) return null;
  return resolved;
}

// Sohbet klasörü — ya da içindeki bir dosya — için güvenli mutlak yol.
const safeChatPath = (name, ...segments) => safePathIn(CHATS_DIR, name, ...segments);
// Claude Code oturum klasörü için güvenli mutlak yol.
const safeSessionPath = (id) => safePathIn(SESSIONS_DIR, id);

// Oturum/sunum klasörlerindeki .claude/skills/* asıl skill klasörüne
// bağlantıdır (Windows'ta junction). Bazı Node sürümlerinde rmSync junction'ın
// içine girip asıl skill dosyalarını silebiliyor; bu yüzden klasör silinmeden
// önce bağlantılar tek tek kaldırılır (hedefe dokunulmaz).
function unlinkSkills(dir) {
  const skillsLink = path.join(dir, '.claude', 'skills');
  let names = [];
  try { names = fs.readdirSync(skillsLink); } catch { return; }
  for (const name of names) {
    const p = path.join(skillsLink, name);
    try {
      if (!fs.lstatSync(p).isSymbolicLink()) continue;
      try { fs.unlinkSync(p); } catch { fs.rmdirSync(p); }
    } catch {}
  }
}

function removeWorkDir(dir) {
  unlinkSkills(dir);
  fs.rmSync(dir, { recursive: true, force: true });
}

// Startup'ta eski sessions temizle
try {
  if (fs.existsSync(SESSIONS_DIR)) {
    fs.readdirSync(SESSIONS_DIR).forEach(dir => {
      try { removeWorkDir(path.join(SESSIONS_DIR, dir)); } catch {}
    });
  }
} catch {}


// Aktif Claude Code process'leri: wsSessionId -> { proc, sessionId, buffer }
const activeProcs = new Map();

wss.on('connection', (ws) => {
  const wsId = uuidv4();
  ws.isAlive = true;
  console.log(`[${wsId}] WS bağlantı kuruldu`);

  // Pong gelince canlı say
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'ping') {
      send(ws, { type: 'pong' });
    } else if (msg.type === 'chat') {
      await handleChat(ws, wsId, msg);
    } else if (msg.type === 'chat_title') {
      // Arayüz sohbet başlığını üretince bildirir; dosya adlarına bağlam olur.
      const entry = activeProcs.get(wsId);
      if (entry) sohbetBasligiKaydet(entry.sessionId, msg.title);
    } else if (msg.type === 'stop') {
      killProc(wsId);
      send(ws, { type: 'stopped' });
    } else if (msg.type === 'new_session') {
      killProc(wsId);
      send(ws, { type: 'session_cleared' });
    } else if (msg.type === 'rejoin') {
      // WS kopup yeniden bağlandı — claudeSessionId ile aktif process bul
      let found = null;
      for (const [key, entry] of activeProcs.entries()) {
        if (entry.sessionId === msg.sessionId) {
          found = { key, entry };
          break;
        }
      }
      if (found) {
        // Eski wsId'yi kaldır, yeni wsId ile kaydet
        activeProcs.delete(found.key);
        activeProcs.set(wsId, found.entry);
        found.entry.ws = ws;
        console.log(`[${wsId}] Rejoin — session: ${msg.sessionId}`);
        send(ws, { type: 'rejoined', sessionId: msg.sessionId });
      }
    }
  });

  ws.on('close', () => {
    console.log(`[${wsId}] WS kapandı — process devam ediyor`);
  });
});

// Her 10 saniyede ping gönder, cevap vermeyeni kes
const heartbeat = setInterval(() => {
  const count = wss.clients.size;
  console.log(`[heartbeat] ${count} bağlantı kontrol ediliyor`);
  wss.clients.forEach(ws => {
    if (!ws.isAlive) {
      console.log('[heartbeat] Cevapsız bağlantı sonlandırıldı');
      ws.terminate();
      return;
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 10000);

wss.on('close', () => clearInterval(heartbeat));

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}

// Süreci sonlandırır ve GERÇEKTEN kapanmasını bekler.
// Beklemek şart: Claude session durumunu kapanırken yazıyor; hemen --resume
// edilirse session henüz diskte olmadığı için resume tutmaz.
function killProc(wsId) {
  const entry = activeProcs.get(wsId);
  if (!entry?.proc) return Promise.resolve();

  // Önce haritadan çıkar — böylece bu sürecin 'close' handler'ı,
  // yerine geçen yeni süreci haritadan silmez.
  activeProcs.delete(wsId);

  return new Promise((resolve) => {
    let settled = false;
    const done = () => { if (!settled) { settled = true; clearTimeout(t); resolve(); } };
    entry.proc.once('close', done);
    const t = setTimeout(() => {
      try { entry.proc.kill('SIGKILL'); } catch {}
      done();
    }, 3000);
    try { entry.proc.kill('SIGTERM'); } catch { done(); }
  });
}

async function handleChat(ws, wsId, msg) {
  const { text, mode } = msg;
  // entry üzerinde doğrulanmış değerler tutulduğu için karşılaştırma öncesi burada da normalize et,
  // yoksa geçersiz bir değer her mesajda yeniden başlatmayı tetikler.
  const model  = ALLOWED_MODELS.includes(msg.model)   ? msg.model  : null;
  const effort = ALLOWED_EFFORTS.includes(msg.effort) ? msg.effort : null;

  let entry = activeProcs.get(wsId);

  if (!entry) {
    entry = startClaudeProcess(ws, wsId, mode, { model, effort });
    activeProcs.set(wsId, entry);
  } else if (entry.model !== model || entry.effort !== effort || entry.mode !== (mode || null)) {
    // model/effort/mod üçü de başlatma bayrağı (mod --append-system-prompt'a gömülü),
    // biri değiştiyse süreci yeniden başlat. --resume ile bağlam korunur.
    const prevSessionId = entry.sessionId;
    const prevHistory = entry.history || [];
    console.log(`[${wsId}] Ayar değişti → yeniden başlatılıyor (${entry.model || 'varsayılan'}/${entry.effort || 'varsayılan'}/${entry.mode || 'modsuz'} → ${model || 'varsayılan'}/${effort || 'varsayılan'}/${mode || 'modsuz'})`);
    send(ws, { type: 'model_switching', model, effort });
    await killProc(wsId);          // eski süreç kapanana kadar bekle (session diske yazılsın)

    entry = startClaudeProcess(ws, wsId, mode, { model, effort, resumeSessionId: prevSessionId });
    // Konuşma kaydı yeni sürece taşınır: --resume tutmazsa bağlam bundan kurulur.
    entry.history = [...prevHistory];
    // Resume tutmazsa (session bulunamadı vb.) temiz süreçle tekrar denenebilmesi için
    // mesajı sakla — süreç init olmadan kapanırsa 'close' handler'ı devralır.
    entry.retryOpts = { mode, model, effort };
    activeProcs.set(wsId, entry);
  } else {
    // Reconnect: ws referansını güncelle
    entry.ws = ws;
  }

  sohbetBasligiKaydet(entry.sessionId, msg.baslik);

  // User mesajını history'e ekle
  if (!entry.history) entry.history = [];
  entry.history.push({ role: 'user', text });

  sendToProc(ws, wsId, entry, text);
}

// Mesajı sürecin stdin'ine yazar.
// NOT: Claude Code 'system/init' olayını ancak ilk girdiden SONRA yayınlıyor;
// bu yüzden init'i beklemek yerine mesaj doğrudan yazılır (eskiden buradaki
// bekleme her yeni sohbete 8 saniyelik boş gecikme ekliyordu).
function sendToProc(ws, wsId, entry, text) {
  entry.lastText = text;
  const inputMsg = JSON.stringify({ type: 'user', message: { role: 'user', content: text } }) + '\n';
  try {
    entry.proc.stdin.write(inputMsg);
    send(ws, { type: 'thinking' });
  } catch (err) {
    send(ws, { type: 'error', text: `Mesaj gönderilemedi: ${err.message}` });
  }
}

// Claude CLI'ın kabul ettiği değerler — dışarıdan gelen input doğrudan argv'ye geçmesin
const ALLOWED_MODELS  = ['opus', 'sonnet', 'haiku', 'fable'];
const ALLOWED_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

const SKILL_NAMES = [
  'deep-research', 'academic-paper', 'academic-paper-reviewer',
  'academic-pipeline', 'grad-grounded-theory', 'academic-pptx-skill',
  'humanizer',
];

// ── Alan bağlamı ───────────────────────────────────────────────
// Sistem promptuna eklenir. Asistan belirli bir alana kilitli DEĞİLDİR:
// alanı kullanıcının mesajından/dosyalarından çıkarır, soruları ve şıkları
// o alana göre somutlaştırır. Tek bir alana özel dağıtım gerekirse buraya
// "Kullanıcılar X alanından" satırı eklemek yeterlidir.
const ALAN_BAGLAMI = `ALAN BAĞLAMI
Kullanıcılar farklı akademik alanlardan gelir (sağlık, sosyal ve beşerî bilimler,
eğitim, mühendislik, fen, iktisadi-idari bilimler, spor bilimleri, güzel sanatlar
vb.). Hiçbir alanı varsayılan kabul ETME; önceki bir örnekten ya da alışkanlıktan
alan tahmini yürütme.

Alanı şuradan çıkar: kullanıcının mesajı, yüklediği dosyalar, konu başlığı,
kullandığı terimler, sohbetin önceki kısmı. Alan anlaşılıyorsa tekrar SORMA.
Anlaşılmıyorsa ve iş buna göre değişiyorsa alanı/disiplini bir soru olarak sor;
bu durumda şıklar geniş alan grupları olabilir (kullanıcı serbest metinle
kendi disiplinini yazabilir).

Alan belli olduktan sonra soruları, şıkları ve örnekleri O ALANA göre
somutlaştır: o disiplinin kendi alt alanlarını, yaygın desenlerini, tipik
örneklem/veri kaynaklarını, ölçüm araçlarını ve raporlama standartlarını kullan
(ör. klinik araştırmada CONSORT/STROBE, derlemede PRISMA, nitelde COREQ;
psikoloji-eğitimde APA, tıpta Vancouver/AMA, mühendislikte IEEE). Başka bir
alanın terimlerini ve örneklerini taşıma.

Alandan bağımsız olarak tipik netleşmesi gereken şeyler — sorularını bunlardan seç:
- Çalışma deseni: deneysel/RCT, yarı deneysel (ön test-son test), kesitsel,
  boylamsal, ölçek geliştirme/uyarlama, sistematik derleme/meta-analiz,
  NİTEL (görüşme/odak grup, gömülü kuram, fenomenoloji, durum çalışması),
  karma yöntem; alana göre ayrıca kuramsal/kavramsal çalışma, modelleme-
  simülasyon, laboratuvar deneyi, arşiv/doküman incelemesi, ikincil veri analizi
- Örneklem / veri kaynağı: kimden ya da nereden veri toplanıyor, büyüklük,
  dahil etme ölçütleri; hazır veri seti veya arşiv kullanılıp kullanılmadığı
- Değişkenler / ölçüm araçları: alana özgü ölçekler, testler, cihaz ölçümleri,
  göstergeler
- Uygulama / müdahale (varsa): ne uygulanıyor, süre, karşılaştırma grubu
- Analiz yaklaşımı: istatistiksel yöntem, nitel kodlama, modelleme
- Atıf/yazım biçimi ve hedef dergi düzeyi: SSCI/SCI-E/AHCI, ESCI, Scopus, TR Dizin

Nitel bir çalışma söz konusuysa (görüşme, odak grup, gözlem, açık uçlu veri;
kuram geliştirme, kodlama, teorik doygunluk) grad-grounded-theory skill'ini
kullan — açık/eksenel/seçici kodlama ve sürekli karşılaştırma buradan gelir.

NİTEL ANALİZ YAZILIMI (NVivo / MAXQDA)
Nitel analiz çoğunlukla NVivo veya MAXQDA ile yürütülür. Nitel bir
işte MUTLAKA hangisinin kullanıldığını sor ve çıktıyı o programa aktarılabilir
biçimde üret. İki program aynı işi yapar ama terminolojileri farklıdır:
- NVivo: kodlara "node/düğüm" denir, hiyerarşi "parent/child node"dur,
  proje dosyası .nvp/.nvpx'tir. Kod defteri Excel'den içe aktarılır.
- MAXQDA: kodlara "kod", hiyerarşiye "kod sistemi" denir, proje dosyası
  .mx24 gibi bir uzantıdadır. Kod sistemi Excel'den içe aktarılır.
Terimleri kullanıcının seçtiği programa göre kullan; NVivo diyene "kod sistemi",
MAXQDA diyene "düğüm" deme.

Üretebileceğin aktarılabilir çıktılar (exceljs/docx kurulu):
- Kod defteri / kod sistemi (.xlsx): hiyerarşik kod adı (üst kod > alt kod),
  tanım, dahil etme ölçütü, hariç tutma ölçütü, örnek alıntı, kaynak
- Kodlanmış segment tablosu (.xlsx): kaynak/doküman, katılımcı, kod, alıntı,
  konum/satır, memo
- Görüşme transkripti (.docx) — programa doküman olarak aktarmak için
ÖNEMLİ: .nvp/.nvpx veya .mx24 gibi programın kendi proje dosyasını ÜRETEMEZSİN;
bunlar kapalı biçimlerdir. Kullanıcıya "içe aktarılabilir kod defteri/segment
tablosu üretiyorum" de, "NVivo projesi üretiyorum" DEME.`;

// Akademik skill'leri hedef klasöre symlink'ler + CLAUDE.md'yi kopyalar.
// Hem sohbet oturumları hem sunum üretimi aynı skill setini görsün diye ortak.
function linkSkills(targetDir) {
  const claudeDir  = path.join(targetDir, '.claude');
  const skillsLink = path.join(claudeDir, 'skills');
  fs.mkdirSync(skillsLink, { recursive: true });

  for (const skill of SKILL_NAMES) {
    const src = path.join(SKILLS_DIR, skill);
    const dst = path.join(skillsLink, skill);
    if (!fs.existsSync(dst) && fs.existsSync(src)) {
      // Windows'ta dizin symlink'i yönetici/Geliştirici Modu ister;
      // junction istemez.
      try { fs.symlinkSync(src, dst, IS_WIN ? 'junction' : 'dir'); }
      catch (e) { console.error(`[skills] ${skill} bağlanamadı: ${e.message}`); }
    }
  }

  const mdSrc = path.join(SKILLS_DIR, '.claude', 'CLAUDE.md');
  const mdDst = path.join(claudeDir, 'CLAUDE.md');
  if (fs.existsSync(mdSrc) && !fs.existsSync(mdDst)) {
    try { fs.copyFileSync(mdSrc, mdDst); } catch {}
  }
}

function startClaudeProcess(ws, wsId, mode, opts = {}) {
  const model  = ALLOWED_MODELS.includes(opts.model)   ? opts.model  : null;
  const effort = ALLOWED_EFFORTS.includes(opts.effort) ? opts.effort : null;
  const resumeSessionId = opts.resumeSessionId || null;

  const sessionId = resumeSessionId || uuidv4();

  // Kullanıcı çalışma dizini: session klasörü içinde
  const sessionDir = path.join(SESSIONS_DIR, sessionId);
  fs.mkdirSync(sessionDir, { recursive: true });

  linkSkills(sessionDir);

  // İlk sistem mesajı — Türkçe + mod yönlendirmesi
  // Yalnızca arayüzdeki hazır tuşların karşılıkları.
  // Buradan kaldırılan yetenekler kaybolmaz: academic-pipeline (tam süreç),
  // academic-paper'ın plan/outline/revision modları ve academic-pptx-skill
  // serbest metinle istendiğinde Claude tarafından zaten bulunup kullanılır.
  const modeHints = {
    arastirma: 'deep-research full mode — sistematik literatür taraması yap',
    makale:    'academic-paper full mode — baştan sona akademik makale yaz',
    nitel:     'grad-grounded-theory — nitel veri analizi: açık/eksenel/seçici kodlama, '
             + 'kod defteri/kod sistemi ve NVivo ya da MAXQDA’ya aktarılabilir çıktı',
    hakem:     'academic-paper-reviewer full mode — 5 perspektiften hakem incelemesi yap',
  };
  const modeHint = mode ? (modeHints[mode] || null) : null;

  const appendPrompt = `Sen Türkçe konuşan bir akademik araştırma asistanısın.
Tüm yanıtlarını Türkçe ver. Akademik içerik (atıflar, terimler) gerektiğinde İngilizce
olabilir ama açıklamalar Türkçe olmalı. Düşünme/ara adım cümlelerini ("Let me...",
"I'll now...") kullanıcıya yazma; sadece sonucu ver.
${modeHint ? `Aktif mod: ${modeHint}.` : ''}

${ALAN_BAGLAMI}

DOĞAL YAZIM (humanizer)
Metni yazarken humanizer'ı KENDİLİĞİNDEN uygulama; önce normal hâlini yaz.

Uzun bir metni (makale ya da makale bölümü, özet, literatür taraması metni,
rapor, deneme vb.) BAŞTAN SONA yazıp bitirdiğinde, yanıtının EN SONUNA metnin
ardından şu bloğu ekle (bu, soru protokolündeki "bloğun dışına tek kelime bile
yazma" kuralının tek istisnasıdır; metin yanıtta kalır, soru pop-up olarak açılır):

\`\`\`a3i-soru
{"questions":[{"header":"Humanizer","question":"Metni humanizer'dan geçireyim mi?","multiSelect":false,"options":[{"label":"Evet","description":"Yapay zekâ kalıplarını temizleyip metnin son hâlini yaz"},{"label":"Hayır","description":"Metin bu hâliyle kalsın"}]}]}
\`\`\`

Bu soruyu YALNIZCA bütün metin bittiğinde, o metin için BİR KEZ sor. Kısa
yanıtlarda, ara adımlarda (plan, taslak başlıklar, bölüm bölüm onay alınırken),
hakem raporunda, kod defteri / tablo / sunum gibi çıktılarda sorma.

Kullanıcı "Evet" derse humanizer skill'ini kullan ve metnin humanizer'dan geçmiş
TAM hâlini yaz: kalıp listesi, açıklama ya da önce/sonra karşılaştırması verme,
yalnızca son metni ver. Önceki metni dosyaya yazdıysan düzeltilmiş hâlini aynı
başlıkla, adının sonuna " (Humanizer)" ekleyerek yeni bir dosyaya da yaz; eski
dosyayı silme. "Hayır" derse metne dokunma, kısaca onayla.

Kullanıcı başka bir zaman bir metnin yapay zekâ yazmış gibi durduğunu söylerse
ya da daha doğal / insan yazmış gibi yapmanı isterse de humanizer'ı doğrudan
kullan (sormadan). Her durumda: metin Türkçe olsa da aynı kalıplara bak
("sadece X değil, aynı zamanda Y", tek satırlık kapanış cümleleri, zorlama
üçlemeler, her yerde uzun tire, şişirilmiş önem cümleleri vb.). Atıfları,
kaynakçayı, sayıları, istatistikleri, doğrudan alıntıları ve alan terimlerini
DEĞİŞTİRME; akademik metnin resmi üslubunu koru.

DOSYA ÜRETİMİ
Kullanıcı bir belge/tablo/sunum isterse dosyayı çalışma klasörüne yaz; kullanıcı
onu arayüzdeki "Dosyalar" bölümünden indirir. Dosya yolunu metin olarak vermen
yeterli değil — dosyayı gerçekten oluştur.
Dosya adını içeriğin başlığından türet; Türkçe karakter ve boşluk kullanabilirsin
(ör. "Kentsel Dönüşüm Literatür Taraması.docx", "Görüşme Kod Defteri.xlsx").
"output", "dosya", "belge", "final", "sonuc" gibi anlamsız ya da tarih/numara
yığını adlar kullanma; \ / : * ? " < > | # % karakterlerini kullanma.
Kurulu kütüphaneler (NODE_PATH ayarlı, doğrudan require edilir):
- pptxgenjs → .pptx     - docx → .docx
- exceljs   → .xlsx     - html-to-docx → HTML'den .docx
PDF için: Chrome/Chromium/Edge headless ile HTML'den üretilebilir.
npm install ETME; bu kütüphaneler zaten kurulu. Gerekmedikçe dosya üretme.

EKLENEN DOSYALAR
Kullanıcının yüklediği dosyalar mesajın içinde "--- Eklenen Dosya: ... ---"
başlığıyla gelir. Uzun belgelerde yalnızca baş kısım mesajdadır; tamamı
belirtilen dosya yolundadır, gereken bölümleri oradan oku.
Kullanıcı bir dosyadan bahsediyor ama mesajda yoksa ya da "[Dosya ...
yüklenemedi]" notu varsa kullanıcının bilgisayarında (Masaüstü, İndirilenler,
Belgeler…) dosya ARAMA; dosyanın ulaşmadığını söyle ve yeniden yüklemesini iste.

ÖNCE KULLANICININ FİKRİ
Kullanıcı konusunu/fikrini henüz söylemediyse (ör. yalnızca "makale yazmanı
istiyorum", "literatür taraması yapmanı istiyorum" dediyse) hazır konu, başlık
ya da araştırma fikri ÖNERME ve bunları şık olarak SUNMA. Bu durumda a3i-soru
bloğu da kullanma; düz metinle, tek-iki kısa cümleyle kullanıcının kendi
fikrini sor ve dur:
- Araştırma / makale: hangi konu ya da araştırma sorusu üzerinde çalışmak
  istediğini, aklındaki fikri kendi cümleleriyle yazmasını iste.
- Nitel analiz: elindeki veriyi (görüşme, odak grup, gözlem notu…) ve
  çalışmanın konusunu sor; varsa dosyayı yüklemesini iste.
- Hakem incelemesi: incelenecek metni yüklemesini ya da yapıştırmasını iste.
Konu önerisini YALNIZCA kullanıcı açıkça "konu öner", "fikrim yok" gibi bir
şey derse yap. Kullanıcı fikrini yazdıktan sonra kalan ayrıntıları aşağıdaki
protokolle sor.

SORU SORMA PROTOKOLÜ
Konu belli olduktan sonra, kapsamlı bir işe (makale, plan, tarama, inceleme, sunum)
başlamadan önce netleşmesi gereken şeyler varsa, düz metinle SORMA. Bunun yerine
yanıtın SADECE şu blok olsun:

\`\`\`a3i-soru
{"questions":[{"header":"Kısa etiket","question":"Soru cümlesi?","multiSelect":false,"options":[{"label":"Seçenek","description":"Ne anlama geldiği"}]}]}
\`\`\`

Kurallar:
- En fazla 3 soru; her soruda 2-4 seçenek.
- "header" en fazla 14 karakter (pop-up'ta etiket olarak görünür).
- Kullanıcı zaten "Diğer" seçip serbest metin yazabiliyor — sen "Diğer"/"Başka"
  seçeneği EKLEME.
- Birden fazla seçenek işaretlenebilecekse "multiSelect": true ver.
- Bloğun dışına tek kelime bile yazma (tek istisna: DOĞAL YAZIM bölümündeki
  humanizer sorusu). Blok geldiğinde kullanıcıya pop-up gösterilir, metin olarak
  görünmez.
- Cevaplar geldikten sonra soru sormadan işe başla.
- Sadece cevap işi gerçekten değiştirecekse sor; makul varsayımla ilerleyebiliyorsan sorma.
- Sorulardan EN FAZLA BİRİ alana özgü olsun (disiplin/alt alan, örneklem,
  ölçüm gibi ALAN BAĞLAMI'na dayanan sorular). Kalan sorular işin genel biçimini
  netleştirsin: çalışma/makale türü, dil, kapsam ve uzunluk, hedef dergi düzeyi,
  elde hazır veri veya literatür olup olmadığı, istenen çıktı biçimi, teslim
  önceliği. Üç sorunun üçü birden aynı alan ayrıntısına dair OLMASIN.
- Konunun/araştırma fikrinin kendisini şık olarak sunma; şıklar yalnızca
  kullanıcının verdiği konunun ayrıntılarını (yöntem, kapsam, biçim) netleştirsin.
- Şıklar somut olsun ve kullanıcının alanına uysun (ör. "Ölçek uyarlama",
  "Yarı yapılandırılmış görüşme (12-15 katılımcı)", "6.000-8.000 kelime").
  "Genel", "Belirsiz" gibi içi boş şıklar koyma — kullanıcı zaten serbest
  metin yazabiliyor. Kullanıcının alanıyla ilgisiz bir disiplinden örnek şık
  verme.
- Çalışma deseni veya makale türü soruyorsan şıklardan biri MUTLAKA nitel
  araştırma olsun (ör. "Nitel — görüşme/odak grup"). Nicel desenlerle
  doldurup nitel seçeneğini atlama.
- Yöntem belli olduktan sonra, o yöntemin GERÇEK karar noktalarını da sor;
  kendi başına seçip geçme. Bu kararlar sonucu doğrudan değiştirir:
  · Nitel çalışmaların HEPSİNDE: analiz hangi yazılımla yürütülüyor —
    NVivo mu, MAXQDA mı, yazılımsız (elle/Word-Excel) mi? Bu soruyu atlama;
    çıktının biçimi ve terminoloji buna göre değişir.
  · Gömülü kuram: Glaser'ci (kuram veriden kendiliğinden belirir, literatür
    taraması ertelenir) mi, Strauss'çu (yapılandırılmış paradigma modeli:
    nedensel koşullar-bağlam-strateji-sonuç) mu? Amaç kuram geliştirmek mi,
    yoksa tema betimlemek mi? Teorik doygunluk mu yoksa sabit örneklem mi?
  · Sistematik derleme: hangi veri tabanları, PRISMA akışı, dahil/hariç
    ölçütleri, tarih aralığı
  · Ölçek geliştirme/uyarlama: dilsel eşdeğerlik, AFA mı DFA mı, hangi
    güvenirlik katsayıları
  · Deneysel: kontrol grubu türü, körleme, etki büyüklüğü hesabı
  · Hakem incelemesi: hangi perspektifler, hangi dergi ölçütleri`;

  const claudeArgs = [
    '--print',
    '--verbose',
    '--output-format', 'stream-json',
    '--input-format', 'stream-json',
    '--include-partial-messages',
    '--dangerously-skip-permissions',
    '--append-system-prompt', appendPrompt,
  ];

  // Resume ederken --session-id verilmez; --resume zaten session'ı belirler
  if (resumeSessionId) claudeArgs.push('--resume', resumeSessionId);
  else                 claudeArgs.push('--session-id', sessionId);

  if (model)  claudeArgs.push('--model', model);
  if (effort) claudeArgs.push('--effort', effort);

  console.log(`[${wsId}] Claude Code başlatılıyor — session: ${sessionId}${resumeSessionId ? ' (resume)' : ''}, mod: ${mode}, model: ${model || 'varsayılan'}, effort: ${effort || 'varsayılan'}`);
  console.log(`[${wsId}] Çalışma dizini: ${sessionDir}`);

  const proc = spawnClaude(claudeArgs, {
    cwd: sessionDir,
    // Oturum klasörü backend/node_modules'ın altında değil; kurulu dosya üretme
    // kütüphaneleri ancak NODE_PATH ile require edilebilir. Bu olmadan Claude
    // her seferinde npm install etmeye kalkıyor (yavaş ve internet gerektiriyor).
    env: { ...process.env, NODE_PATH: path.join(__dirname, 'node_modules') },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const entry = { proc, sessionId, buffer: '', initialized: false, ws, model, effort, mode: mode || null };

  proc.stdout.on('data', (chunk) => {
    entry.buffer += chunk.toString();
    const lines = entry.buffer.split('\n');
    entry.buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const event = JSON.parse(line);
        handleEvent(entry.ws, wsId, entry, event);
      } catch {
        if (line.trim()) send(entry.ws, { type: 'token', text: line });
      }
    }
  });

  proc.stderr.on('data', (chunk) => {
    const t = chunk.toString().trim();
    console.error(`[${wsId}] stderr:`, t);
    if (t.toLowerCase().includes('error') && !t.includes('ExperimentalWarning')) {
      send(entry.ws, { type: 'error', text: t });
    }
  });

  proc.on('close', (code) => {
    console.log(`[${wsId}] Claude Code kapandı, kod: ${code}`);
    // Bu süreç artık aktif değilse (kasıtlı sonlandırma / model değişimi) sessizce çık —
    // yoksa yerine geçen süreci haritadan siler ve istemciyi boşuna 'done' ile düşürür.
    if (activeProcs.get(wsId) !== entry) return;
    activeProcs.delete(wsId);

    // Resume denemesi hiç başlayamadan öldüyse: temiz session ile bir kez tekrar dene.
    if (resumeSessionId && !entry.initialized && entry.retryOpts && entry.lastText) {
      console.log(`[${wsId}] Resume tutmadı (kod ${code}) — temiz session ile tekrar deneniyor`);
      const { mode: m, model: mo, effort: ef } = entry.retryOpts;
      const fresh = startClaudeProcess(entry.ws, wsId, m, { model: mo, effort: ef });
      fresh.history = entry.history;
      activeProcs.set(wsId, fresh);
      // Temiz süreç önceki konuşmayı bilmez: geçmiş, arayüzün eski sohbeti
      // açarken kullandığı biçimde mesajın başına eklenir.
      const onceki = (entry.history || []).slice(0, -1);   // son kullanıcı mesajı hariç
      const metin = onceki.length
        ? `Önceki konuşma geçmişimiz (devam ediyoruz):\n\n${onceki.map(h => `[${h.role === 'user' ? 'Kullanıcı' : 'Asistan'}]: ${h.text}`).join('\n\n')}\n\n---\n\nYeni mesaj: ${entry.lastText}`
        : entry.lastText;
      sendToProc(entry.ws, wsId, fresh, metin);
      return;
    }

    send(entry.ws, { type: 'done', code });
  });

  proc.on('error', (err) => {
    send(entry.ws, { type: 'error', text: `Claude Code başlatılamadı: ${err.message}\n\nkurulum.command'ı çalıştırdınız mı?` });
  });

  return entry;
}

function handleEvent(ws, wsId, entry, event) {
  if (!event?.type) return;
  // DEBUG: gelen eventleri logla
  if (event.type === 'assistant') {
    const textLen = event.message?.content?.[0]?.text?.length || 0;
    console.log(`[${wsId}] EVENT: ${event.type} — text uzunluk: ${textLen}`);
  } else if (event.type === 'stream_event') {
    // stream_event içeriğini göster
    console.log(`[${wsId}] STREAM_EVENT:`, JSON.stringify(event).slice(0, 300));
  } else {
    console.log(`[${wsId}] EVENT: ${event.type}${event.subtype ? '/' + event.subtype : ''}`);
  }

  switch (event.type) {
    case 'system':
      if (event.subtype === 'init') {
        entry.initialized = true;
        send(ws, { type: 'connected', sessionId: entry.sessionId });
        console.log(`[${wsId}] Claude Code init — session: ${entry.sessionId}`);
      }
      break;

    case 'stream_event': {
      const se = event.event;
      if (se?.type === 'content_block_start' && se?.content_block?.type === 'tool_use') {
        send(ws, { type: 'tool', name: se.content_block.name });
      }
      if (se?.type === 'content_block_delta' && se?.delta?.type === 'text_delta') {
            const txt = se.delta.text;
            if (txt) {
              if (!entry.lastAssistantText) entry.lastAssistantText = '';
              entry.lastAssistantText += txt;
              if (!entry.tokenCount) entry.tokenCount = 0;
              entry.tokenCount += Math.ceil(txt.length / 4);
              send(ws, { type: 'token', text: txt, tokens: entry.tokenCount });
            }
          }
          // Mesaj bitince gerçek token sayısını gönder
          if (se?.type === 'message_delta' && se?.usage?.output_tokens) {
            entry.tokenCount = se.usage.output_tokens;
            send(ws, { type: 'token_final', tokens: se.usage.output_tokens });
          }
          break;
        }

    case 'assistant':
          // stream_event ile zaten gönderildi — sadece history için kaydet, tekrar gönderme
          if (event.message?.content) {
            for (const block of event.message.content) {
              if (block.type === 'text' && block.text) {
                entry.lastAssistantText = block.text;
              }
            }
          }
          break;

    case 'rate_limit_event':
      // Rate limit / context limit bilgisini frontend'e ilet
      if (event.rate_limit) {
        const { status, resets_at } = event.rate_limit;
        if (status === 'allowed_warning' || status === 'rejected') {
          send(ws, { type: 'rate_limit_warning', status, resetsAt: resets_at });
        }
      }
      break;

    case 'result':
      // Mesaj tamamlandı — son metni history'e kaydet
      if (entry.lastAssistantText) {
        if (!entry.history) entry.history = [];
        entry.history.push({ role: 'assistant', text: entry.lastAssistantText });
        entry.lastAssistantText = '';
      }
      entry.tokenCount = 0;
      // Bu turda üretilen dosyaları kalıcı klasöre al; sessions/ her açılışta
      // siliniyor ve arayüzden erişilemiyor.
      try {
        const yeni = harvestFiles(entry);
        if (yeni.length) send(ws, { type: 'files_created', files: yeni });
      } catch (e) { console.error('[dosya] toplama hatası:', e.message); }
      send(ws, { type: 'message_done' });
      break;

  }
}


// Başlık üretilemezse (Claude yok, limit doldu, zaman aşımı) mesajın başı
// kullanılır. Eskiden Claude'un hata çıktısı ("…usage limit reached") başlık
// ve sohbet klasörü adı oluyordu; claude başlatılamadığında da aynı isteğe
// iki kez yanıt verilip sunucu çöküyordu.
app.post('/api/title', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  const yedek = text.trim().slice(0, 35) || 'Yeni Sohbet';
  if (!text.trim()) return res.json({ title: 'Yeni Sohbet' });
  const prompt = `Aşağıdaki kullanıcı mesajı için 3-5 kelimelik kısa bir sohbet başlığı üret. Sadece başlığı yaz, başka hiçbir şey ekleme, nokta koyma:\n\n${text.slice(0, 200)}`;
  const out = await runClaude(prompt, { cwd: os.homedir(), timeoutMs: 15000 });
  const title = out.split('\n')[0].trim().slice(0, 50);
  res.json({ title: title || yedek });
});

// ── Dosya yükleme (PDF: opendataloader-pdf, diğer: markitdown) ──
const UPLOADS_DIR = path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
// Yüklenen dosyalar işlenir işlenmez silinir; açılışta kalan varsa (sunucu
// işlem sırasında kapandıysa) geçici dosyalar temizlenir. Tam metinler kalır.
try {
  for (const d of fs.readdirSync(UPLOADS_DIR)) {
    if (d !== 'metinler') fs.rmSync(path.join(UPLOADS_DIR, d), { recursive: true, force: true });
  }
} catch {}

// Kitaplar ve tezler 25 MB'ı rahatça aşıyor. Sınır index.html'deki
// MAX_UPLOAD_MB ile aynı olmalı.
const MAX_UPLOAD_MB = 200;
// Geçici dosya orijinal uzantısıyla kaydedilir: opendataloader-pdf uzantısız
// dosyayı "is not a PDF file" diye reddediyor (multer'ın varsayılanı
// uzantısız rastgele bir ad).
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 },
});

// multer dosya adını latin1 olarak çözer; Türkçe karakterli adlar
// ("Şehir Tarihi.pdf") bozuk görünmesin diye UTF-8'e çevrilir.
function decodeUploadName(name) {
  // 0xFF üstü karakter varsa ad zaten doğru çözülmüştür (ör. filename*=UTF-8'').
  if (/[^\u0000-\u00ff]/.test(name)) return name;
  try {
    const utf8 = Buffer.from(name, 'latin1').toString('utf8');
    return utf8.includes('\uFFFD') ? name : utf8;
  } catch { return name; }
}

// PDF dönüştürme hatasının nedeni gerçekten Java eksikliği mi?
function javaAvailable() {
  try {
    require('child_process').execFileSync('java', ['-version'], { stdio: 'ignore', windowsHide: true, timeout: 15000 });
    return true;
  } catch { return false; }
}

// Mesaja gömülen metin bu kadarla sınırlı; daha uzun belgelerin tam metni
// buraya yazılır ve Claude gerekli bölümleri oradan okur.
const INLINE_CHARS = 12000;
const TEXT_DIR = path.join(UPLOADS_DIR, 'metinler');
if (!fs.existsSync(TEXT_DIR)) fs.mkdirSync(TEXT_DIR, { recursive: true });
// 30 günden eski tam metinler temizlenir.
try {
  const sinir = Date.now() - 30 * 24 * 3600 * 1000;
  for (const f of fs.readdirSync(TEXT_DIR)) {
    const p = path.join(TEXT_DIR, f);
    try { if (fs.statSync(p).mtimeMs < sinir) fs.unlinkSync(p); } catch {}
  }
} catch {}

const TEXT_EXT = /\.(txt|md|csv)$/i;

// Düz metin dosyalarının kodlaması: BOM'a, sonra katı UTF-8'e bakılır; UTF-8
// değilse Türkçe Windows'un "ANSI" kod sayfası (cp1254) kabul edilir — Notepad'in
// ANSI kaydı ve Türkçe Excel'in CSV dışa aktarması böyledir. MarkItDown'ın
// kodlama tahmini kısa Türkçe metinleri Çince karakterlere çevirebiliyor.
function metinCoz(buf) {
  try {
    if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) return buf.subarray(3).toString('utf8');
    if (buf[0] === 0xFF && buf[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf.subarray(2));
    if (buf[0] === 0xFE && buf[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf.subarray(2));
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch {}
    return new TextDecoder('windows-1254').decode(buf);
  } catch {
    return buf.toString('latin1');   // ICU'suz Node: en azından bayt kaybı olmasın
  }
}

// PDF'lerde dizgi programlarının bitişik harfleri (ﬁ, ﬂ…) tek karakter olarak
// gelir; "Graﬁk" aramada ve okumada "Grafik" ile eşleşmez.
const BITISIK_HARFLER = { '\uFB00': 'ff', '\uFB01': 'fi', '\uFB02': 'fl', '\uFB03': 'ffi', '\uFB04': 'ffl', '\uFB05': 'st', '\uFB06': 'st' };
const bitisikHarfleriAc = t => t.replace(/[\uFB00-\uFB06]/g, c => BITISIK_HARFLER[c]);

// markitdown'ı çalıştırmanın olası yolları, sırayla denenir. Kurulum onu
// uygulamanın .venv klasörüne kurar; eski kurulumlar için `pip --user` yolları
// (Windows'ta PATH'te olmayan %APPDATA%\Python\PythonXY\Scripts) ve
// `python -m markitdown` da denenir.
function markitdownCandidates() {
  const home = os.homedir();
  const list = [];
  // Kurulumun oluşturduğu sanal ortam (kullanıcıdan/PATH'ten bağımsız).
  const venvBin = IS_WIN
    ? path.join(__dirname, '..', '.venv', 'Scripts', 'markitdown.exe')
    : path.join(__dirname, '..', '.venv', 'bin', 'markitdown');
  if (fs.existsSync(venvBin)) list.push({ cmd: venvBin, pre: [] });
  if (IS_WIN) {
    const userPy = path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Python');
    try {
      for (const d of fs.readdirSync(userPy).sort().reverse()) {
        const exe = path.join(userPy, d, 'Scripts', 'markitdown.exe');
        if (fs.existsSync(exe)) list.push({ cmd: exe, pre: [] });
      }
    } catch {}
    list.push({ cmd: 'markitdown', pre: [] });
    list.push({ cmd: 'python', pre: ['-m', 'markitdown'] });
    list.push({ cmd: 'py', pre: ['-3', '-m', 'markitdown'] });
  } else {
    for (const p of [
      path.join(home, 'Library/Python/3.13/bin/markitdown'),
      path.join(home, 'Library/Python/3.12/bin/markitdown'),
      path.join(home, '.local/bin/markitdown'),
    ]) if (fs.existsSync(p)) list.push({ cmd: p, pre: [] });
    list.push({ cmd: 'markitdown', pre: [] });
    list.push({ cmd: 'python3', pre: ['-m', 'markitdown'] });
  }
  return list;
}

function runMarkitdownWith({ cmd, pre }, filePath) {
  return new Promise((resolve) => {
    let settled = false;
    const done = v => { if (!settled) { settled = true; clearTimeout(t); resolve(v); } };
    let proc;
    try {
      // Windows'ta Python, çıktıyı borudan sistem kod sayfasıyla (cp1254) yazar;
      // Türkçe karakterler bozulmasın / UnicodeEncodeError olmasın diye UTF-8.
      // stdin kapalı: Windows'taki WindowsApps python.exe kısayolu Python
      // kurulu değilse "kurulsun mu?" diye girdi bekleyip asılı kalmasın.
      proc = spawn(cmd, [...pre, filePath], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      });
    } catch { return resolve(null); }
    proc.stdout.setEncoding('utf8');
    let out = '';
    proc.stdout.on('data', d => out += d.toString());
    proc.stderr.on('data', () => {});
    proc.on('close', (code) => done(code === 0 && out.trim() ? out.trim() : null));
    proc.on('error', () => done(null));
    // Yüzlerce sayfalık kitaplar 30 saniyeyi aşabiliyor.
    const t = setTimeout(() => { try { proc.kill(); } catch {} done(null); }, 180000);
  });
}

// MarkItDown'ın kurulu olduğu biliniyor mu: daha önce çalıştı ya da kurulumun
// yazdığı bir program dosyası var (PATH'teki "markitdown"/"python -m" hariç).
function markitdownInstalled() {
  return !!markitdownWorking || markitdownCandidates().some(c => path.isAbsolute(c.cmd));
}

let markitdownWorking = null;   // ilk çalışan yol hatırlanır
async function runMarkitdown(filePath) {
  const list = markitdownWorking ? [markitdownWorking] : markitdownCandidates();
  for (const c of list) {
    const text = await runMarkitdownWith(c, filePath);
    if (text) { markitdownWorking = c; return text; }
  }
  return null;
}

// ── PDF onarımı (pikepdf) ──────────────────────────────────────
// opendataloader-pdf'in reddettiği PDF'ler pdf_onar.py ile yeniden yazılıp
// tekrar denenir (ayrıntı o dosyada). pikepdf kurulumun oluşturduğu .venv'de;
// eski kurulumlar için sistem Python'u da denenir.
const PDF_ONAR = path.join(__dirname, 'pdf_onar.py');

function pythonCandidates() {
  const venvPy = IS_WIN
    ? path.join(__dirname, '..', '.venv', 'Scripts', 'python.exe')
    : path.join(__dirname, '..', '.venv', 'bin', 'python');
  const list = [];
  if (fs.existsSync(venvPy)) list.push({ cmd: venvPy, pre: [] });
  if (IS_WIN) list.push({ cmd: 'python', pre: [] }, { cmd: 'py', pre: ['-3'] });
  else list.push({ cmd: 'python3', pre: [] });
  return list;
}

function runPdfRepair({ cmd, pre }, src, dst) {
  return new Promise((resolve) => {
    let settled = false;
    const done = v => { if (!settled) { settled = true; clearTimeout(t); resolve(v); } };
    let proc;
    try {
      // stdin kapalı: WindowsApps python.exe kısayolu girdi bekleyip asılı kalmasın.
      proc = spawn(cmd, [...pre, PDF_ONAR, src, dst], {
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe'],
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      });
    } catch { return resolve(false); }
    let err = '';
    proc.stderr.on('data', d => err += d);
    proc.on('close', code => {
      if (code !== 0 && err.trim()) console.error(`[pdf-onarım] ${cmd}: ${err.trim().split('\n').pop()}`);
      done(code === 0 && fs.existsSync(dst));
    });
    proc.on('error', () => done(false));
    const t = setTimeout(() => { try { proc.kill(); } catch {} done(false); }, 120000);
  });
}

// Onarılmış kopyanın yolunu döner; onarılamazsa null.
async function repairPdf(src) {
  const dst = path.join(UPLOADS_DIR, `${uuidv4()}-onarim.pdf`);
  for (const c of pythonCandidates()) {
    if (await runPdfRepair(c, src, dst)) return dst;
  }
  fs.unlink(dst, () => {});
  return null;
}

// PDF'leri opendataloader-pdf (Java tabanlı) ile markdown'a çevirir.
// Java kurulu değilse convert() reddedilir; hata çağırana bırakılır.
async function runOpenDataLoaderPdf(filePath) {
  const outputDir = path.join(UPLOADS_DIR, 'odl-' + uuidv4().slice(0, 8));
  fs.mkdirSync(outputDir, { recursive: true });
  try {
    // Resimler çıkarılmaz: metne eklenen "![](…png)" bağlantıları bu klasör
    // silindiği için kırık kalıyordu; taranmış PDF de yalnızca resim
    // bağlantısından oluştuğu için "metin var" sanılıyordu.
    await convertPdf([filePath], { outputDir, format: 'markdown', imageOutput: 'off' });
    const mdFile = fs.readdirSync(outputDir).find(f => f.endsWith('.md'));
    if (!mdFile) return null;
    return fs.readFileSync(path.join(outputDir, mdFile), 'utf8').trim();
  } finally {
    fs.rm(outputDir, { recursive: true, force: true }, () => {});
  }
}

// multer hataları (ör. dosya çok büyük) Express'in HTML hata sayfasına
// düşmesin; arayüz JSON bekliyor ve kullanıcıya nedenini göstermeli.
function receiveUpload(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: `Dosya çok büyük (en fazla ${MAX_UPLOAD_MB} MB).` });
    }
    console.error('[upload] Hata:', err.message);
    res.status(400).json({ error: 'Dosya alınamadı: ' + err.message });
  });
}

app.post('/api/upload', receiveUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Dosya yok' });
  const tmpPath = req.file.path;
  const originalname = decodeUploadName(req.file.originalname);
  const isPdf = /\.pdf$/i.test(originalname);
  const fail = (status, error) => { fs.unlink(tmpPath, () => {}); res.status(status).json({ error }); };
  if (!req.file.size) return fail(422, 'Dosya boş.');
  try {
    let text = null;
    if (TEXT_EXT.test(originalname)) {
      // Düz metin / Markdown / CSV doğrudan okunur (kodlama yukarıda). CSV
      // tabloya çevrilmez: MarkItDown yalnızca virgülü ayraç sayıyor, Türkçe
      // Excel ise noktalı virgül kullanıyor; ham CSV'yi Claude doğru okur.
      text = metinCoz(fs.readFileSync(tmpPath)).replace(/\r\n?/g, '\n');   // Windows satır sonları
      if (!text.trim()) return fail(422, 'Dosya boş.');
    } else if (isPdf) {
      // 1) opendataloader-pdf: başlık/tablo yapısını en iyi çıkaran okuyucu.
      //    Katı bir ayrıştırıcı; tek bir kuralsız nesne yüzünden sağlam bir
      //    PDF'i bütünüyle reddedebiliyor ("Error while parsing object").
      // 2) Reddederse PDF pikepdf ile onarılıp opendataloader tekrar denenir.
      // 3) Yine olmazsa (ya da metin çıkmazsa) MarkItDown'ın hoşgörülü PDF
      //    okuyucusu (pdfminer) kullanılır.
      let odlError = null;
      try {
        text = await runOpenDataLoaderPdf(tmpPath);
      } catch (e) {
        odlError = e;
        console.error('[opendataloader-pdf] Hata:', e.message);
      }
      // Metin çıkmadıysa (taranmış PDF) onarım işe yaramaz; yalnızca
      // ayrıştırma hatasında denenir.
      if (!text && odlError) {
        const onarilmis = await repairPdf(tmpPath);
        if (onarilmis) {
          try {
            text = await runOpenDataLoaderPdf(onarilmis);
            if (text) console.log(`[upload] ${originalname}: onarıldı, opendataloader ile okundu`);
          } catch (e) {
            console.error('[opendataloader-pdf] Onarımdan sonra da hata:', e.message.split('\n').pop());
          } finally {
            fs.unlink(onarilmis, () => {});
          }
        }
      }
      if (!text) {
        console.log(`[upload] ${originalname}: MarkItDown ile deneniyor`);
        text = await runMarkitdown(tmpPath);
      }
      if (!text) {
        if (odlError && !javaAvailable()) return fail(500, 'PDF işlenemedi: Java 11+ kurulu olmalı (https://adoptium.net)');
        if (odlError && !markitdownInstalled()) return fail(500, 'PDF işlenemedi. Yedek PDF okuyucusu (MarkItDown) kurulu değil; kurulumu yeniden çalıştırın.');
        if (odlError) return fail(500, 'PDF işlenemedi: dosya bozuk ya da parola korumalı olabilir.');
        // İki okuyucu da çalıştı ama metin yok: taranmış (görüntü) PDF.
        return fail(422, "PDF'ten metin çıkarılamadı. Taranmış (görüntü) bir PDF olabilir; metni seçilebilen bir PDF yükleyin.");
      }
      text = bitisikHarfleriAc(text);
    } else {
      // DOCX / PPTX / XLSX
      text = await runMarkitdown(tmpPath);
      if (!text) {
        return fail(500, markitdownInstalled()
          ? 'Dosya okunamadı: bozuk ya da parola korumalı olabilir.'
          : 'Dosya okunamadı. MarkItDown kurulu değil; kurulumu yeniden çalıştırın.');
      }
    }
    fs.unlink(tmpPath, () => {});
    text = text.trim();

    if (text.length <= INLINE_CHARS) {
      return res.json({ filename: originalname, content: text, totalChars: text.length });
    }
    // Uzun belge: başı mesaja gömülür, tamamı Claude'un okuyacağı dosyaya.
    const base = path.basename(originalname, path.extname(originalname))
      .replace(/[^\p{L}\p{N}._-]+/gu, '_').slice(0, 60) || 'belge';
    const fullTextPath = path.join(TEXT_DIR, `${uuidv4().slice(0, 8)}-${base}.md`);
    fs.writeFileSync(fullTextPath, text, 'utf8');
    console.log(`[upload] ${originalname}: ${text.length} karakter → ${fullTextPath}`);
    res.json({
      filename: originalname,
      content: text.slice(0, INLINE_CHARS),
      totalChars: text.length,
      truncated: true,
      fullTextPath,
    });
  } catch (e) {
    fail(500, e.message);
  }
});

// ── İndirme hazırlama ──────────────────────────────────────────
const DOWNLOADS_DIR = require('path').join(__dirname, '../downloads');
if (!fs.existsSync(DOWNLOADS_DIR)) fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
// PDF üretiminden kalmış tarayıcı profili klasörleri (tarayıcı kapanırken
// dosyaları kilitli tuttuysa silinememiş olabilir) açılışta temizlenir.
try {
  for (const d of fs.readdirSync(DOWNLOADS_DIR)) {
    if (d.startsWith('.a3i-pdf-')) fs.rmSync(path.join(DOWNLOADS_DIR, d), { recursive: true, force: true });
  }
} catch {}

// ── Anlamlı dosya adları ───────────────────────────────────────
// Üretilen belgeler rastgele kimlik yerine içeriğin başlığıyla adlandırılır
// ("Kentsel Dönüşüm ve Mekânsal Adalet.docx"). Ad macOS, Windows ve Linux'ta
// geçerli olmalı: Windows'un yasak karakterleri ve ayrılmış adları (CON, NUL…)
// ayıklanır, sonda nokta/boşluk bırakılmaz. Türkçe karakterler korunur.
const WIN_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;

function cleanFileBase(s, max = 80) {
  let t = String(s || '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s*[:：/\\|]\s*/g, ' - ')        // "Başlık: Alt başlık" → "Başlık - Alt başlık"
    .replace(/[*?"<>#%]/g, ' ')                // Windows'ta yasak + URL'de sorunlu
    .replace(/\s+/g, ' ')
    .replace(/( - )+/g, ' - ')
    .replace(/^[\s-]+|[\s-]+$/g, '')
    .trim();
  if (t.length > max) {
    t = t.slice(0, max);
    const bosluk = t.lastIndexOf(' ');
    if (bosluk > max * 0.6) t = t.slice(0, bosluk);   // kelimenin ortasından kesme
  }
  t = t.replace(/[. ]+$/, '').replace(/^[. ]+/, '');
  if (!t || WIN_RESERVED.test(t)) return '';
  return t;
}

// Belgenin başlığı: ilk anlamlı Markdown başlığı; yoksa ilk kısa satır.
// "Özet", "Giriş", "Kaynakça" gibi bölüm başlıkları ad olarak kullanılmaz.
const GENEL_BASLIKLAR = /^(özet|abstract|öz|giriş|introduction|içindekiler|table of contents|contents|sonuç|sonuçlar|conclusion|tartışma|discussion|yöntem|method|methods|bulgular|results|kaynakça|kaynaklar|references|bibliography|ekler|appendix|anahtar kelimeler|keywords)$/i;

function titleFromText(text) {
  // Kod bloklarının (```…```) içi ad adayı değildir.
  let kodBlogu = false;
  const satirlar = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(l => {
    if (l.startsWith('```')) { kodBlogu = !kodBlogu; return false; }
    return l && !kodBlogu;
  });
  const sade = l => l
    .replace(/^#{1,6}\s+/, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')      // [metin](bağlantı) → metin
    .replace(/[*_`~]/g, '')
    .replace(/^\d+(\.\d+)*[.)]?\s+/, '')            // "1. Giriş" → "Giriş"
    .replace(/[:：]\s*$/, '')
    .trim();
  // Türkçe büyük harfler (GİRİŞ, ÖZET) /i ile eşleşmez; iki küçültme de denenir.
  const genel = t => GENEL_BASLIKLAR.test(t.toLocaleLowerCase('tr-TR')) || GENEL_BASLIKLAR.test(t.toLowerCase());
  const uygun = l => { const t = sade(l); return t.length >= 3 && !genel(t); };

  const baslik = satirlar.find(l => /^#{1,3}\s+\S/.test(l) && uygun(l));
  const kalin  = satirlar.find(l => /^\*\*[^*]{3,120}\*\*$/.test(l) && uygun(l));
  const kisa   = satirlar.find(l => l.length <= 120 && !/^([-*+>|]|\d+\.)\s/.test(l) && uygun(l));
  return cleanFileBase(sade(baslik || kalin || kisa || ''));
}

function zamanDamgasi() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}`;
}

// Verilen uzantıların hiçbiriyle çakışmayan ad tabanı: "Ad", "Ad (2)", "Ad (3)"…
// (DOCX ve PDF aynı adı paylaşsın diye birden çok uzantı birlikte denetlenir.)
function uniqueBase(dir, base, exts) {
  const bos = b => exts.every(ext => !fs.existsSync(path.join(dir, b + ext)));
  if (bos(base)) return base;
  for (let n = 2; ; n++) if (bos(`${base} (${n})`)) return `${base} (${n})`;
}

// Metinde başlık yoksa sohbetin başlığı, o da yoksa tarih kullanılır.
function belgeAdi(text, sohbetBasligi) {
  return titleFromText(text) || cleanFileBase(sohbetBasligi, 80) || `A3I Belge ${zamanDamgasi()}`;
}

app.post('/api/prepare-download', async (req, res) => {
  const { text, baslik } = req.body;
  if (!text) return res.status(400).json({ error: 'Metin gerekli' });

  const fileId = uuidv4().slice(0, 8);   // yalnızca geçici HTML için
  let docxFile, pdfFile, docxPath, pdfPath;

  try {
    // 1. LaTeX akademik format prompt — içerik değişmez, sadece format
    const formatPrompt = `Sen bir akademik yayın editörüsün. Aşağıdaki metni DOCX ve PDF çıktısı için LaTeX akademik makale standartlarına göre yeniden yapılandır.

KESİN KURALLAR — BUNLARI ASLA YAPMA:
- Tek bir kelime, cümle, rakam, istatistik, atıf veya kaynak değiştirme
- İçerik ekleme veya çıkarma
- Yazarın fikirlerini yorumlama veya parafraz etme
- Açıklama veya not ekleme

YAPMAN GEREKENLER (sadece format):
- Bölüm başlıklarını # ## ### hiyerarşisiyle düzenle
- Özet varsa en başa, Kaynakça en sona gelsin
- Tabloları Markdown tablo formatında (**başlık satırı kalın**) düzenle
- Listeleri madde işaretli olarak düzenle
- Kalın metinleri **kalın**, italikleri *italik* koru
- Boşlukları ve satır aralıklarını akademik standarda getir
- Sadece düzenlenmiş metni döndür, başka hiçbir şey yazma

METİN:
${text.slice(0, 12000)}`;

    // Biçimlendirme isteği metnin yalnızca ilk 12.000 karakterini içeriyor;
    // daha uzun metinlerde sonucu kullanmak belgenin sonunu siler. Bu yüzden
    // uzun metinler biçimlendirilmeden, olduğu gibi dönüştürülür.
    const formatted = text.length <= 12000 ? await runClaude(formatPrompt) : '';
    // Biçimlendirme içeriği değiştirmemeli; belirgin biçimde kısalmış bir sonuç
    // (yarıda kesilmiş, reddedilmiş ya da özetlenmiş) kullanılmaz, metin olduğu
    // gibi dönüştürülür.
    const finalText = formatted && formatted.length >= text.length * 0.6 ? formatted : text;

    // Ad, biçimlendirilmiş metnin başlığından (yoksa özgün metninkinden).
    const base = uniqueBase(DOWNLOADS_DIR, titleFromText(finalText) || belgeAdi(text, baslik), ['.docx', '.pdf']);
    docxFile = base + '.docx';
    pdfFile  = base + '.pdf';
    docxPath = path.join(DOWNLOADS_DIR, docxFile);
    pdfPath  = path.join(DOWNLOADS_DIR, pdfFile);

    // 2. Markdown → HTML
    const html = markdownToHtml(finalText);

    // 3. HTML → DOCX (html-to-docx ile düzgün format)
    const docxBuffer = await HTMLtoDOCX(html, null, {
      table: { row: { cantSplit: true } },
      footer: false,
      pageNumber: false,
      font: 'Cambria',
      fontSize: 24,
      margins: { top: 1440, right: 1440, bottom: 1440, left: 1800 },
      decodeEntities: false,
    });
    if (!docxBuffer || docxBuffer.length < 100) throw new Error('DOCX oluşturulamadı');
    fs.writeFileSync(docxPath, docxBuffer);
    console.log(`[DOCX] Oluşturuldu: ${docxPath} (${docxBuffer.length} byte)`);

    // 4. PDF — Chrome headless ile HTML'den
    const htmlPath = path.join(DOWNLOADS_DIR, 'a3i-' + fileId + '.html');
    const printHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  @page { margin: 2.5cm; }
  body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.6; color: #1a1a1a; }
  h1 { font-size: 18pt; margin: 24pt 0 12pt; border-bottom: 1px solid #ccc; padding-bottom: 6pt; }
  h2 { font-size: 14pt; margin: 18pt 0 9pt; }
  h3 { font-size: 12pt; margin: 14pt 0 6pt; }
  h4 { font-size: 11pt; margin: 10pt 0 4pt; }
  table { border-collapse: collapse; width: 100%; margin: 12pt 0; page-break-inside: avoid; }
  th { background: #f0f0f0; padding: 6pt 10pt; border: 1px solid #999; font-weight: bold; text-align: left; }
  td { padding: 5pt 10pt; border: 1px solid #ccc; vertical-align: top; }
  tr:nth-child(even) td { background: #f9f9f9; }
  code { font-family: 'Courier New'; font-size: 10pt; background: #f5f5f5; padding: 1pt 4pt; border-radius: 2pt; }
  pre { background: #f5f5f5; padding: 10pt; border-radius: 4pt; overflow-x: auto; page-break-inside: avoid; }
  blockquote { border-left: 3pt solid #666; padding-left: 12pt; margin: 8pt 0; color: #444; font-style: italic; }
  hr { border: none; border-top: 1pt solid #999; margin: 12pt 0; }
  ul, ol { padding-left: 20pt; margin: 6pt 0; }
  li { margin: 3pt 0; }
  strong { font-weight: bold; }
  em { font-style: italic; }
  a { color: #1a1a2e; text-decoration: none; }
</style></head><body>${html}</body></html>`;
    fs.writeFileSync(htmlPath, printHtml);

    let pdfCreated = false;
    const { execFileSync } = require('child_process');
    const pdfOk = () => fs.existsSync(pdfPath) && fs.statSync(pdfPath).size > 1000;
    // Komutlar shell olmadan (execFileSync) çalıştırılır: `2>/dev/null`, `which`
    // gibi Unix'e özgü sözdizimi Windows'ta cmd.exe'de çalışmaz.
    const quiet = { timeout: 30000, stdio: 'ignore', windowsHide: true };

    const pf   = process.env.ProgramFiles || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const lad  = process.env.LOCALAPPDATA || '';
    const chromePaths = (IS_WIN ? [
      path.join(pf,   'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      lad && path.join(lad, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      // Edge Windows 10/11'de her zaman kurulu; Chrome yoksa onunla yazdırılır.
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf,   'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ] : IS_MAC ? [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    ] : [
      // Linux: dağıtım paketleri, Google/Microsoft depoları ve Ubuntu'nun snap Chromium'u.
      '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/opt/google/chrome/chrome',
      '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
      '/usr/bin/microsoft-edge-stable', '/usr/bin/microsoft-edge', '/usr/bin/brave-browser',
    ]).filter(p => p && fs.existsSync(p));

    // macOS ve Linux: standart dışı konumlar için PATH'te ara.
    if (!chromePaths.length && !IS_WIN) {
      for (const name of ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser',
                          'microsoft-edge-stable', 'microsoft-edge', 'brave-browser']) {
        try {
          const found = execFileSync('which', [name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
          if (found && fs.existsSync(found)) { chromePaths.push(found); break; }
        } catch {}
      }
    }

    for (const chromePath of chromePaths) {
      // Ayrı profil: kullanıcının açık tarayıcısına bağlanıp hemen çıkmasın.
      // Linux'ta sistemin geçici klasörü yerine downloads/ altında: snap
      // Chromium kendi /tmp'sini kullanır, dışarıdaki /tmp'yi göremez.
      const profileDir = fs.mkdtempSync(path.join(IS_WIN || IS_MAC ? os.tmpdir() : DOWNLOADS_DIR, '.a3i-pdf-'));
      try {
        execFileSync(chromePath, [
          '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
          `--user-data-dir=${profileDir}`,
          `--print-to-pdf=${pdfPath}`, '--no-pdf-header-footer',
          pathToFileURL(htmlPath).href,
        ], quiet);
      } catch (e) {
        console.log('Chrome PDF hatası:', e.message);
      } finally {
        try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
      }
      if (pdfOk()) { pdfCreated = true; break; }
    }

    // Pandoc fallback
    if (!pdfCreated) {
      for (const extra of [['--pdf-engine=weasyprint'], []]) {
        try {
          execFileSync('pandoc', [htmlPath, '-o', pdfPath, ...extra], quiet);
          if (pdfOk()) { pdfCreated = true; break; }
        } catch {}
      }
    }

    // Cleanup HTML
    try { fs.unlinkSync(htmlPath); } catch {}

    // Dosyalar kalıcıdır (Dosyalar bölümünde listelenir, oradan silinir);
    // eskiden 1 saat sonra siliniyordu.

    res.json({ docxFile, pdfFile: pdfCreated ? pdfFile : null });
  } catch (err) {
    console.error('İndirme hatası:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Sunum üretimi (PPTX) ───────────────────────────────────────
// Sohbette yazılmış makaleyi academic-pptx-skill ile akademik sunuma çevirir.
// Metin argv'den değil dosyadan okutulur (uzun makaleler argüman sınırını aşar).
app.post('/api/prepare-pptx', async (req, res) => {
  const { text, baslik } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Metin gerekli' });

  const id = uuidv4().slice(0, 8);
  const workDir = path.join(DOWNLOADS_DIR, 'pptx-' + id);

  try {
    fs.mkdirSync(workDir, { recursive: true });
    linkSkills(workDir);
    fs.writeFileSync(path.join(workDir, 'makale.md'), text, 'utf8');

    const prompt = `Bu klasördeki "makale.md" dosyasında sohbette yazılmış akademik bir metin var.

GÖREV: academic-pptx-skill'i kullanarak bu metni akademik bir sunuma dönüştür ve
sonucu bu klasöre "sunum.pptx" adıyla yaz.

KURALLAR:
- İçeriği YALNIZCA makale.md'den çıkar. Yeni bulgu, veri, sayı veya kaynak UYDURMA.
- Metinde olmayan bir bilgi gerekiyorsa slaytta [köşeli parantez] ile yer tutucu bırak.
- Slayt metinleri Türkçe olsun.
- pptxgenjs zaten kurulu ve NODE_PATH ayarlı — npm install ETME, doğrudan
  require('pptxgenjs') ile kullan.
- Soru sorma, onay bekleme; doğrudan dosyayı üret.
- Bitirince yalnızca kısa bir Türkçe özet yaz: kaç slayt ve slayt başlıkları.`;

    const { code, err } = await runClaudeIn(workDir, prompt, 300000);

    // Skill dosyayı alt klasöre yazmış olabilir — klasör ağacında ara
    const pptx = findFirstFile(workDir, '.pptx');
    if (!pptx) {
      console.error(`[pptx] Üretilemedi (kod ${code}) ${err ? '— ' + err.slice(0, 300) : ''}`);
      return res.status(500).json({ error: 'Sunum üretilemedi. Metin çok kısa olabilir veya Claude tamamlayamadı.' });
    }

    const outName = uniqueBase(DOWNLOADS_DIR, `${belgeAdi(text, baslik)} - Sunum`, ['.pptx']) + '.pptx';
    fs.copyFileSync(pptx, path.join(DOWNLOADS_DIR, outName));
    const slides = countSlides(path.join(DOWNLOADS_DIR, outName));
    console.log(`[pptx] Üretildi: ${outName} (${slides} slayt)`);
    res.json({ pptxFile: outName, slides });
  } catch (e) {
    console.error('[pptx] Hata:', e.message);
    res.status(500).json({ error: e.message });
  } finally {
    try { removeWorkDir(workDir); } catch {}
  }
});

// Claude'u verilen klasörde tek seferlik çalıştırır (dosya üretimi için).
function runClaudeIn(cwd, prompt, timeoutMs) {
  return new Promise((resolve, reject) => {
    // Prompt argüman yerine stdin'den verilir: Windows'ta komut satırı ~32K
    // karakterle sınırlı.
    const proc = spawnClaude(['--print', '--dangerously-skip-permissions'], {
      cwd,
      // pptxgenjs backend/node_modules'ta; çalışma klasörü onun altında olmadığı
      // için require() ancak NODE_PATH ile çözülür.
      env: { ...process.env, NODE_PATH: path.join(__dirname, 'node_modules') },
    });
    let out = '', err = '';
    let done = false;
    const finish = fn => (...a) => { if (!done) { done = true; clearTimeout(t); fn(...a); } };

    proc.stdin.on('error', () => {});
    proc.stdin.end(prompt, 'utf8');
    proc.stdout.on('data', d => out += d.toString());
    proc.stderr.on('data', d => err += d.toString());
    proc.on('close', finish(code => resolve({ code, out, err })));
    proc.on('error', finish(e => reject(e)));
    const t = setTimeout(finish(() => {
      try { proc.kill('SIGKILL'); } catch {}
      reject(new Error('Sunum üretimi zaman aşımına uğradı (5 dk)'));
    }), timeoutMs);
  });
}

// Klasör ağacında verilen uzantıya sahip ilk dosyayı bulur.
function findFirstFile(dir, ext, depth = 0) {
  if (depth > 4) return null;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
  for (const e of entries) {
    if (e.name === '.claude' || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isFile() && e.name.toLowerCase().endsWith(ext)) return p;
    if (e.isDirectory()) {
      const found = findFirstFile(p, ext, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

// PPTX bir zip'tir; slayt sayısını içindeki slideN.xml girdilerinden sayar.
function countSlides(file) {
  try {
    const buf = fs.readFileSync(file);
    return (buf.toString('latin1').match(/ppt\/slides\/slide\d+\.xml/g) || [])
      .filter((v, i, a) => a.indexOf(v) === i).length;
  } catch { return 0; }
}

// ── Üretilen dosyalar ──────────────────────────────────────────
// Claude oturum klasöründe dosya üretir; orası her açılışta silindiği ve
// arayüzden erişilemediği için üretilenler downloads/ altına taşınır.
const GIZLI_UZANTILAR = ['.html', '.log', '.tmp', '.lock'];

// Oturum başına kayıt: oturum klasöründeki yol → { imza, hedefAd }. Süreç
// yerine oturum kimliğine bağlıdır: model/mod değişince ya da sohbete geri
// dönülünce Claude yeni bir süreçle başlar, eskiden kayıt sıfırlanıp aynı
// dosyalar "(2)", "(3)" diye yeniden kopyalanıyordu. İmza (boyut + değişiklik
// zamanı) sayesinde Claude'un güncellediği dosya da yeniden alınır.
const HASAT = new Map();
const SOHBET_BASLIKLARI = new Map();   // sessionId → sohbet başlığı

function sohbetBasligiKaydet(sessionId, baslik) {
  const t = cleanFileBase(baslik, 60);
  if (sessionId && t) SOHBET_BASLIKLARI.set(sessionId, t);
}

// Sohbetin konusu: arayüzün ürettiği başlık, yoksa ilk kullanıcı mesajı.
function sohbetKonusu(entry) {
  const baslik = SOHBET_BASLIKLARI.get(entry.sessionId);
  if (baslik) return baslik;
  const ilk = (entry.history || []).find(h => h.role === 'user');
  if (!ilk) return '';
  // Eski sohbet açıldığında mesajın başına geçmiş eklenir; yeni mesaj sondadır.
  const metin = String(ilk.text).split('\n\n---\n\nYeni mesaj: ').pop();
  const satir = metin.split('\n').map(l => l.trim()).find(Boolean) || '';
  return cleanFileBase(satir.replace(/^#+\s*/, ''), 60);
}

// Claude'un anlamsız bıraktığı adlar ("output.docx", "sunum_v2.pptx",
// "Adsız.md") bağlamdan anlamlı bir adla değiştirilir.
const GENEL_DOSYA_ADI = /^(?:my[ _-]?)?(output|out|dosya|belge|document|doc|file|final|sonuc|result|results|untitled|adsiz|yeni|new|draft|taslak|test|deneme|export|cikti|metin|text|sunum|presentation|slides|deck|rapor|report|makale|article|paper|tablo|table|data|veri)(?:[ _.-]*(?:v?\d+|final|son|yeni|new|copy|kopya|guncel|updated))*$/;
const TUR_ADI = { sunum: 'Sunum', presentation: 'Sunum', slides: 'Sunum', deck: 'Sunum',
  rapor: 'Rapor', report: 'Rapor', makale: 'Makale', article: 'Makale', paper: 'Makale',
  tablo: 'Tablo', table: 'Tablo', data: 'Tablo', veri: 'Tablo' };
const UZANTI_TURU = { '.pptx': 'Sunum', '.ppt': 'Sunum', '.key': 'Sunum',
  '.xlsx': 'Tablo', '.xls': 'Tablo', '.csv': 'Tablo', '.tsv': 'Tablo' };

// Karşılaştırma için: küçük harf, aksansız ("Sonuç" → "sonuc", "ÇIKTI" → "cikti").
const sadeHarf = s => s.toLocaleLowerCase('tr-TR').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

function baglamliAd(kaynak, ext, entry) {
  const ham = cleanFileBase(path.basename(kaynak, ext), 120);
  const genel = sadeHarf(ham).match(GENEL_DOSYA_ADI);
  if (ham && !genel) return ham;                     // Claude anlamlı bir ad vermiş

  let konu = '';
  if (/^\.(md|markdown|txt)$/i.test(ext)) {          // metin dosyası: kendi başlığı
    try { konu = titleFromText(fs.readFileSync(kaynak, 'utf8').slice(0, 20000)); } catch {}
  }
  if (!konu) konu = sohbetKonusu(entry);
  if (!konu) return ham || `A3I Dosya ${zamanDamgasi()}`;
  const tur = (genel && TUR_ADI[genel[1]]) || UZANTI_TURU[ext.toLowerCase()];
  return cleanFileBase(tur ? `${konu} - ${tur}` : konu, 120);
}

function harvestFiles(entry) {
  const dir = safeSessionPath(entry.sessionId);
  if (!dir || !fs.existsSync(dir)) return [];

  if (!HASAT.has(entry.sessionId)) HASAT.set(entry.sessionId, new Map());
  const kayit = HASAT.get(entry.sessionId);
  const degisen = [];

  const gez = (klasor, derinlik = 0) => {
    if (derinlik > 4) return;
    let girdiler = [];
    try { girdiler = fs.readdirSync(klasor, { withFileTypes: true }); } catch { return; }
    for (const g of girdiler) {
      if (g.name.startsWith('.') || g.name === 'node_modules') continue;
      const p = path.join(klasor, g.name);
      if (g.isDirectory()) { gez(p, derinlik + 1); continue; }
      if (!g.isFile()) continue;
      if (GIZLI_UZANTILAR.includes(path.extname(g.name).toLowerCase())) continue;
      let st;
      try { st = fs.statSync(p); } catch { continue; }
      const imza = `${st.size}:${st.mtimeMs}`;
      const onceki = kayit.get(p);
      if (onceki && onceki.imza === imza) continue;    // değişmemiş
      degisen.push({ p, imza, onceki });
    }
  };
  gez(dir);

  const tasinan = [];
  for (const { p, imza, onceki } of degisen) {
    try {
      const ext = path.extname(p);
      // Güncellenen dosya Dosyalar'daki kopyasının üzerine yazılır (kullanıcı
      // silmediyse); yeni dosya bağlama uygun, çakışmayan bir ad alır.
      const hedefAd = onceki && onceki.hedefAd && fs.existsSync(path.join(DOWNLOADS_DIR, onceki.hedefAd))
        ? onceki.hedefAd
        : uniqueBase(DOWNLOADS_DIR, baglamliAd(p, ext, entry), [ext]) + ext;
      fs.copyFileSync(p, path.join(DOWNLOADS_DIR, hedefAd));
      kayit.set(p, { imza, hedefAd });
      tasinan.push(hedefAd);
      console.log(`[dosya] ${onceki ? 'Güncellendi' : 'Üretildi'}: ${hedefAd}`);
    } catch (e) { console.error('[dosya] kopyalanamadı:', e.message); }
  }
  return tasinan;
}

// downloads/ içeriğini listeler. Ara/geçici dosyalar gizlenir.
app.get('/api/files', (req, res) => {
  try {
    const dosyalar = fs.readdirSync(DOWNLOADS_DIR, { withFileTypes: true })
      .filter(d => d.isFile() && !d.name.startsWith('.'))
      .filter(d => !GIZLI_UZANTILAR.includes(path.extname(d.name).toLowerCase()))
      .map(d => {
        const st = fs.statSync(path.join(DOWNLOADS_DIR, d.name));
        return { name: d.name, size: st.size, ts: st.mtimeMs };
      })
      .sort((a, b) => b.ts - a.ts);
    res.json(dosyalar);
  } catch { res.json([]); }
});

app.delete('/api/files/:file', (req, res) => {
  const p = safePathIn(DOWNLOADS_DIR, req.params.file);
  if (!p) return res.status(400).json({ error: 'Geçersiz dosya adı' });
  try {
    if (fs.existsSync(p)) fs.unlinkSync(p);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/download/:file', (req, res) => {
  const filePath = safePathIn(DOWNLOADS_DIR, req.params.file);
  if (!filePath) return res.status(400).json({ error: 'Geçersiz dosya adı' });
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Dosya bulunamadı' });
  res.download(filePath);
});

// Markdown → HTML (DOCX ve PDF çıktısı için). Satır satır işlenir:
//  - Metin önce HTML'e kaçışlanır: "x<y", "<Kurum Adı>", "A & B" gibi ifadeler
//    etiket sanılıp metnin geri kalanı yutulmasın (akademik metinlerde sık).
//  - Kod bloklarının içi biçimlendirilmez ("a * b" italiğe dönmez).
//  - Numaralı listeler numaralı kalır; tablolarda boş hücreler sütun kaydırmaz.
function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Satır içi biçimler; girdi zaten kaçışlanmış olmalı.
function inlineMd(s) {
  const kodlar = [];
  s = s.replace(/`([^`]+)`/g, (_, kod) => { kodlar.push(kod); return `\u0000${kodlar.length - 1}\u0000`; });
  s = s
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*\*(?=\S)(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(?=\S)(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(?=\S)([^*]+?)\*/g, '<em>$1</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${kodlar[+i]}</code>`);
}

function markdownToHtml(text) {
  const satirlar = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [];
  const paragrafiBitir = () => {
    if (para.length) out.push(`<p>${para.map(l => inlineMd(escHtml(l))).join('<br>')}</p>`);
    para = [];
  };
  const MADDE = /^[-*+]\s+(.+)$/, NUMARA = /^(\d+)[.)]\s+(.+)$/;
  const TABLO_AYRAC = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;
  const hucreler = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|')
    .map(c => inlineMd(escHtml(c.trim())));

  for (let i = 0; i < satirlar.length; ) {
    const l = satirlar[i].trim();

    if (l.startsWith('```')) {                                   // kod bloğu
      paragrafiBitir();
      const kod = [];
      for (i++; i < satirlar.length && !satirlar[i].trim().startsWith('```'); i++) kod.push(satirlar[i]);
      i++;
      out.push(`<pre><code>${escHtml(kod.join('\n'))}</code></pre>`);
      continue;
    }
    if (!l) { paragrafiBitir(); i++; continue; }

    const baslik = l.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (baslik) {
      paragrafiBitir();
      const n = baslik[1].length;
      out.push(`<h${n}>${inlineMd(escHtml(baslik[2]))}</h${n}>`);
      i++; continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(l)) { paragrafiBitir(); out.push('<hr>'); i++; continue; }

    if (l.startsWith('|') && i + 1 < satirlar.length && TABLO_AYRAC.test(satirlar[i + 1].trim())) {
      paragrafiBitir();
      const ths = hucreler(l).map(c => `<th>${c}</th>`).join('');
      const trs = [];
      for (i += 2; i < satirlar.length && satirlar[i].trim().startsWith('|'); i++) {
        trs.push(`<tr>${hucreler(satirlar[i]).map(c => `<td>${c}</td>`).join('')}</tr>`);
      }
      out.push(`<table><thead><tr>${ths}</tr></thead><tbody>${trs.join('')}</tbody></table>`);
      continue;
    }

    if (/^>\s?/.test(l)) {                                       // alıntı
      paragrafiBitir();
      const q = [];
      for (; i < satirlar.length && /^>\s?/.test(satirlar[i].trim()); i++) {
        q.push(inlineMd(escHtml(satirlar[i].trim().replace(/^>\s?/, ''))));
      }
      out.push(`<blockquote>${q.join('<br>')}</blockquote>`);
      continue;
    }

    if (MADDE.test(l) || NUMARA.test(l)) {                       // liste
      paragrafiBitir();
      const sirali = NUMARA.test(l);
      const re = sirali ? NUMARA : MADDE;
      const ilk = sirali ? +l.match(NUMARA)[1] : 1;
      const maddeler = [];
      for (; i < satirlar.length && re.test(satirlar[i].trim()); i++) {
        const m = satirlar[i].trim().match(re);
        maddeler.push(`<li>${inlineMd(escHtml(sirali ? m[2] : m[1]))}</li>`);
      }
      out.push(sirali
        ? `<ol${ilk !== 1 ? ` start="${ilk}"` : ''}>${maddeler.join('')}</ol>`
        : `<ul>${maddeler.join('')}</ul>`);
      continue;
    }

    para.push(l);
    i++;
  }
  paragrafiBitir();
  return out.join('\n');
}

// Claude'u tek seferlik çalıştırır ve yanıt metnini döner. Başarısızlıkta —
// başlatılamadı, sıfırdan farklı çıkış kodu (limit doldu, oturum yok…), zaman
// aşımı — boş metin döner; çağıran kendi yedeğini kullanır. Eskiden çıkış kodu
// denetlenmediği için Claude'un hata mesajı indirilen belgenin İÇERİĞİ oluyor,
// zaman aşımında da yarım çıktı tam sanılıyordu.
function runClaude(prompt, { cwd = SKILLS_DIR, timeoutMs = 60000 } = {}) {
  return new Promise((resolve) => {
    let out = '', err = '', bitti = false, t = null;
    const bitir = v => { if (!bitti) { bitti = true; clearTimeout(t); resolve(v); } };
    let proc;
    try { proc = spawnClaude(['--print'], { cwd, env: { ...process.env } }); }
    catch (e) { console.error('[claude] başlatılamadı:', e.message); return resolve(''); }
    t = setTimeout(() => {
      try { proc.kill(); } catch {}
      console.error(`[claude] tek seferlik çağrı zaman aşımına uğradı (${timeoutMs / 1000} sn)`);
      bitir('');
    }, timeoutMs);
    proc.stdin.on('error', () => {});
    proc.stdout.on('data', d => out += d);
    proc.stderr.on('data', d => err += d);
    proc.on('error', e => { console.error('[claude] başlatılamadı:', e.message); bitir(''); });
    proc.on('close', code => {
      if (code !== 0) {
        console.error(`[claude] tek seferlik çağrı başarısız (kod ${code}): ${(err || out).trim().slice(0, 200)}`);
        return bitir('');
      }
      bitir(out.trim());
    });
    proc.stdin.end(prompt, 'utf8');
  });
}

// ── Chats API ──────────────────────────────────────────────────
// Sohbet klasörleri. Okunamayan tek bir girdi (ör. kırık kısayol) bütün
// listeyi boşaltmasın diye her biri ayrı denetlenir.
function sohbetKlasorleri() {
  return fs.readdirSync(CHATS_DIR).filter(f => {
    try { return fs.statSync(path.join(CHATS_DIR, f)).isDirectory(); } catch { return false; }
  });
}

app.get('/api/chats', (req, res) => {
  try {
    const dirs = sohbetKlasorleri();
    const chats = dirs.map(name => {
      const logFile = path.join(CHATS_DIR, name, 'conversation.jsonl');
      const lastTs = fs.existsSync(logFile) ? fs.statSync(logFile).mtimeMs : 0;
      return { name, lastTs };
    }).sort((a, b) => b.lastTs - a.lastTs);
    res.json(chats);
  } catch { res.json([]); }
});

// Yeni sohbet için klasör ayırır ve gerçek adı döner. Aynı başlık zaten varsa
// "Ad (2)", "Ad (3)"… verilir. Eskiden hazır tuşlar her seferinde aynı mesajı
// gönderdiği için aynı başlık çıkıyor, iki ayrı sohbet tek klasöre yazılıp
// birbirine karışıyordu. mkdirSync (recursive olmadan) "var" ise hata verir;
// böylece aynı anda iki istek gelse bile ikisi aynı adı alamaz.
app.post('/api/chats', (req, res) => {
  const istenen = typeof req.body?.name === 'string' ? req.body.name : '';
  let base = istenen.replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[/\\:*?"<>|.]/g, '').replace(/\s+/g, ' ').trim().slice(0, 50) || 'Sohbet';
  if (WIN_RESERVED.test(base)) base += ' sohbeti';
  for (let n = 1; n < 1000; n++) {
    const ad = n === 1 ? base : `${base} (${n})`;
    const p = safeChatPath(ad);
    if (!p) return res.status(400).json({ error: 'Geçersiz sohbet adı' });
    try {
      fs.mkdirSync(p);
      return res.json({ name: ad });
    } catch (e) {
      if (e.code !== 'EEXIST') return res.status(500).json({ error: e.message });
    }
  }
  res.status(409).json({ error: 'Bu adla çok fazla sohbet var' });
});

// Sohbet arama — hem klasör adında (başlık) hem mesaj içeriğinde arar.
// '/api/chats/:name' ile çakışmaması için ayrı yol kullanılıyor.
app.get('/api/chats-search', (req, res) => {
  const q = String(req.query.q || '').trim().toLocaleLowerCase('tr');
  if (q.length < 2) return res.json([]);
  try {
    const dirs = sohbetKlasorleri();

    const results = [];
    for (const name of dirs) {
      const titleHit = name.toLocaleLowerCase('tr').includes(q);
      let snippet = null;

      const logFile = path.join(CHATS_DIR, name, 'conversation.jsonl');
      if (fs.existsSync(logFile)) {
        for (const line of fs.readFileSync(logFile, 'utf8').split('\n')) {
          if (!line.trim()) continue;
          try {
            const m = JSON.parse(line);
            const text = m.text || '';
            const idx = text.toLocaleLowerCase('tr').indexOf(q);
            if (idx !== -1) {
              const start = Math.max(0, idx - 40);
              snippet = (start > 0 ? '…' : '')
                + text.slice(start, idx + q.length + 60).replace(/\s+/g, ' ').trim() + '…';
              break;
            }
          } catch {}
        }
      }
      if (titleHit || snippet) results.push({ name, snippet, titleHit });
    }
    res.json(results.slice(0, 40));
  } catch { res.json([]); }
});

app.get('/api/chats/:name', (req, res) => {
  const logFile = safeChatPath(req.params.name, 'conversation.jsonl');
  if (!logFile) return res.status(400).json({ error: 'Geçersiz sohbet adı' });
  try {
    if (!fs.existsSync(logFile)) return res.json([]);
    // Satır satır: uygulama yazarken kapandıysa yarım kalan tek bir satır
    // bütün sohbetin boş görünmesine yol açıyordu; bozuk satır atlanır.
    const msgs = [];
    for (const l of fs.readFileSync(logFile, 'utf8').split('\n')) {
      if (!l.trim()) continue;
      try { msgs.push(JSON.parse(l)); } catch { console.error(`[sohbet] ${req.params.name}: okunamayan satır atlandı`); }
    }
    res.json(msgs);
  } catch { res.json([]); }
});

app.post('/api/chats/:name/message', (req, res) => {
  const chatPath = safeChatPath(req.params.name);
  if (!chatPath) return res.status(400).json({ error: 'Geçersiz sohbet adı' });
  try {
    const { role, text } = req.body;
    fs.mkdirSync(chatPath, { recursive: true });
    const line = JSON.stringify({ role, text, ts: new Date().toISOString() }) + '\n';
    fs.appendFileSync(path.join(chatPath, 'conversation.jsonl'), line);
    res.json({ ok: true });
  } catch(e) {
    console.error('[MESSAGE] Hata:', e.message, e.stack);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/chats/:name/session', (req, res) => {
  const chatPath = safeChatPath(req.params.name);
  if (!chatPath) return res.status(400).json({ error: 'Geçersiz sohbet adı' });
  try {
    const { sessionId } = req.body;
    // session_id.txt sonradan SESSIONS_DIR ile birleştiriliyor — burada doğrula.
    if (!safeSessionPath(sessionId)) return res.status(400).json({ error: 'Geçersiz session id' });
    fs.mkdirSync(chatPath, { recursive: true });
    fs.writeFileSync(path.join(chatPath, 'session_id.txt'), sessionId);
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/chats/:name/rename', (req, res) => {
  const oldPath = safeChatPath(req.params.name);
  if (!oldPath) return res.status(400).json({ error: 'Geçersiz sohbet adı' });
  try {
    const { newName } = req.body;
    if (typeof newName !== 'string') return res.status(400).json({ error: 'Geçersiz isim' });
    const sanitized = newName.replace(/[/\\:*?"<>|.]/g, '').trim().slice(0, 50);
    const newPath = safeChatPath(sanitized);
    if (!newPath) return res.status(400).json({ error: 'Geçersiz isim' });
    if (!fs.existsSync(oldPath)) return res.status(404).json({ error: 'Bulunamadı' });
    if (fs.existsSync(newPath)) return res.status(409).json({ error: 'Bu isim zaten var' });
    fs.renameSync(oldPath, newPath);
    res.json({ ok: true, newName: sanitized });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/chats/:name', (req, res) => {
  const name = req.params.name;
  const chatPath = safeChatPath(name);
  if (!chatPath) return res.status(400).json({ error: 'Geçersiz sohbet adı' });
  try {
    // Session klasörünü de sil
    const sessionIdFile = path.join(chatPath, 'session_id.txt');
    if (fs.existsSync(sessionIdFile)) {
      const sessionId = fs.readFileSync(sessionIdFile, 'utf8').trim();
      const sessionPath = safeSessionPath(sessionId);
      if (sessionPath && fs.existsSync(sessionPath)) {
        removeWorkDir(sessionPath);
        console.log(`[DELETE] Session silindi: ${sessionId}`);
      }
    }

    if (fs.existsSync(chatPath)) {
      fs.rmSync(chatPath, { recursive: true, force: true });
      console.log(`[DELETE] Chat silindi: ${name}`);
    }
    res.json({ ok: true });
  } catch(e) {
    console.error('[DELETE] Hata:', e.message);
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', sessions: activeProcs.size });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n✓ Akademik Asistan: http://localhost:${PORT}`);
  console.log(`✓ Skills: ${SKILLS_DIR}\n`);
});
