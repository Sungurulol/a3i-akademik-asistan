#!/bin/bash
# ═══════════════════════════════════════════════
#  A³I — Akademik Asistan AI
#  Linux Başlatma Scripti
# ═══════════════════════════════════════════════

# `sh baslat.sh` ile çağrıldıysa bash ile yeniden başlat (betik bash ister).
if [ -z "$BASH_VERSION" ]; then exec bash "$0" "$@"; fi

# Betiğin tamamı main() içinde: bash betiği satır satır okur; aşağıdaki
# `git pull` bu dosyayı değiştirirse okumaya değişmiş dosyadan devam edip
# bozuk komutlar çalıştırırdı. Fonksiyon önceden bütünüyle okunduğu için
# güvenli.
main() {

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Kullanıcı klasörüne kurulanlar (Claude Code, Node.js) ve snap paketleri
# PATH'te olmayabilir (ör. uygulama menüsünden açıldığında).
for d in /snap/bin /usr/local/bin "$HOME/.local/bin"; do
  if [ -d "$d" ]; then
    case ":$PATH:" in *":$d:"*) ;; *) PATH="$d:$PATH" ;; esac
  fi
done
export PATH
# git hiçbir zaman ekranda görünmeyen bir kullanıcı adı/şifre sorusunda beklemesin.
export GIT_TERMINAL_PROMPT=0

GREEN='\033[0;32m'; BLUE='\033[0;34m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
ok()   { echo -e "  ${GREEN}✓${NC} $1"; }
info() { echo -e "  ${BLUE}→${NC} $1"; }
warn() { echo -e "  ${YELLOW}!${NC} $1"; }
fail_exit() {
  echo -e "  ${RED}✗${NC} $1"
  echo "  Enter ile kapatın..."
  read -r
  exit 1
}

# sudo ile açılırsa root kullanıcısının (boş) Claude ayarları kullanılır.
[ "$(id -u)" = 0 ] && [ -n "$SUDO_USER" ] && fail_exit "A³I'yı sudo ile değil, kendi kullanıcınızla açın."

PORT=3000

# ── Kurulum kontrolü ─────────────────────────
[ -d "$SCRIPT_DIR/backend/node_modules" ] || fail_exit "Kurulum bulunamadı. Önce 'bash kurulum.sh' çalıştırın."
command -v node   &>/dev/null || fail_exit "Node.js bulunamadı. Önce 'bash kurulum.sh' çalıştırın."
command -v claude &>/dev/null || fail_exit "Claude Code bulunamadı. Önce 'bash kurulum.sh' çalıştırın."

clear
echo ""
echo "  ╔══════════════════════════════════════════╗"
echo "  ║     A³I — Akademik Asistan AI           ║"
echo "  ╚══════════════════════════════════════════╝"
echo ""

# ── A³I güncelleme kontrolü ──────────────────
# Kullanıcı verileri (Chats, sessions, uploads, downloads) .gitignore'dadır;
# buradaki adımlar yalnızca depodaki program dosyalarını değiştirir, sohbetlere
# dokunmaz. `git clean` bilerek KULLANILMAZ.
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_URL="https://github.com/Sungurulol/a3i-akademik-asistan.git"
G() { git -C "$REPO_DIR" "$@"; }

update_a3i() {
  local FORCE_SYNC="" DIRTY="" KUR=0 OLD_COMMIT NEW_COMMIT

  # Güncellemeden sonra yeni sürüm bu değişkenle yeniden başlatılır.
  [ -n "$A3I_GUNCELLENDI" ] && return 0
  if ! git --version &>/dev/null; then
    warn "Git bulunamadı, A³I güncellemesi atlandı"
    return 0
  fi
  # Geliştirici kopyası: üzerinde çalışılan dosyalar ezilmesin.
  if [ -e "$REPO_DIR/.a3i-gelistirici" ]; then
    info "Geliştirici kopyası — otomatik güncelleme kapalı"
    return 0
  fi

  if [ ! -e "$REPO_DIR/.git" ]; then
    # ZIP ile indirilmiş kurulum: klasör yerinde bir git deposuna çevrilir,
    # böylece o da güncelleme alır. Yanlış bir klasörü depoya çevirmemek için
    # önce buranın gerçekten A³I klasörü olduğu doğrulanır.
    [ -f "$REPO_DIR/README.tr.md" ] && [ -f "$REPO_DIR/Linux/baslat.sh" ] \
      && [ -f "$REPO_DIR/macOS/baslat.command" ] || return 0
    info "Otomatik güncelleme etkinleştiriliyor (ilk seferde biraz sürebilir)..."
    if G init --quiet &>/dev/null \
       && G symbolic-ref HEAD refs/heads/main \
       && G remote add origin "$REPO_URL" \
       && G fetch --quiet origin main &>/dev/null \
       && G reset --quiet origin/main &>/dev/null; then
      G branch --quiet --set-upstream-to=origin/main main &>/dev/null
      FORCE_SYNC=1
    else
      rm -rf "$REPO_DIR/.git"   # az önce oluşturuldu; sonraki açılışta yeniden denenir
      warn "Otomatik güncelleme etkinleştirilemedi (internet bağlantısı?). Mevcut sürümle devam ediliyor."
      return 0
    fi
  else
    info "A³I güncellemeleri kontrol ediliyor..."
    if ! G fetch --quiet &>/dev/null; then
      warn "Güncelleme kontrol edilemedi (internet bağlantısı?). Mevcut sürümle devam ediliyor."
      return 0
    fi
  fi

  OLD_COMMIT=$(G rev-parse --verify -q HEAD 2>/dev/null)
  NEW_COMMIT=$(G rev-parse --verify -q '@{u}' 2>/dev/null || G rev-parse --verify -q origin/main 2>/dev/null)
  [ -n "$OLD_COMMIT" ] && [ -n "$NEW_COMMIT" ] || return 0
  [ -n "$(G status --porcelain -uno 2>/dev/null)" ] && DIRTY=1

  if [ -n "$FORCE_SYNC" ]; then
    # ZIP'ten gelen dosyalar son sürümle aynıysa yapılacak iş yok.
    if [ -z "$DIRTY" ]; then ok "A³I güncel"; return 0; fi
  elif G merge-base --is-ancestor "$NEW_COMMIT" "$OLD_COMMIT" 2>/dev/null; then
    ok "A³I güncel"
    return 0
  fi

  info "Yeni güncelleme bulundu, indiriliyor..."
  G diff --quiet "$NEW_COMMIT" -- Linux/kurulum.sh &>/dev/null || KUR=1
  # Elle değiştirilmiş dosyalar güncellemeyi engellemesin: değişiklikler
  # git stash'e yedeklenir, sonra son sürüme geçilir.
  G -c user.name=A3I -c user.email=a3i@localhost stash push --quiet &>/dev/null
  G reset --hard --quiet "$NEW_COMMIT" &>/dev/null
  if [ "$(G rev-parse HEAD 2>/dev/null)" != "$NEW_COMMIT" ]; then
    warn "Güncelleme uygulanamadı. Mevcut sürümle devam ediliyor."
    return 0
  fi
  [ -n "$DIRTY" ] && [ -z "$FORCE_SYNC" ] && warn "Yerel değişiklikler yedeklendi (git stash)"
  # git, dosya izinlerini korur ama ZIP'ten dönüştürülen kopyada eksik olabilir.
  chmod +x "$SCRIPT_DIR/baslat.sh" "$SCRIPT_DIR/kurulum.sh" 2>/dev/null

  if [ "$KUR" = 1 ]; then
    info "Kurulum güncellendi, yeniden kuruluyor..."
    bash "$SCRIPT_DIR/kurulum.sh"
  fi
  info "Bağımlılıklar güncelleniyor..."
  (cd "$SCRIPT_DIR/backend" && npm install --silent --no-fund --no-audit)
  ok "A³I güncellendi"
  # Başlatıcının kendisi de değişmiş olabilir; yeni sürümüyle devam et.
  A3I_GUNCELLENDI=1 exec bash "$SCRIPT_DIR/baslat.sh"
}
update_a3i

# ── Skills güncelle ──────────────────────────
SKILLS_DIR="$SCRIPT_DIR/skills/academic-research-skills"
if ! git --version &>/dev/null; then
  warn "Git bulunamadı, skill güncellemesi atlandı"
elif [ -d "$SKILLS_DIR/.git" ]; then
  info "Akademik skill dosyaları güncelleniyor..."
  git -C "$SKILLS_DIR" pull --ff-only --quiet 2>/dev/null || true
  ok "Skills güncel"
else
  info "Skills indiriliyor..."
  mkdir -p "$SCRIPT_DIR/skills"
  if git clone --progress https://github.com/Imbad0202/academic-research-skills.git "$SKILLS_DIR"; then
    ok "Skills indirildi"
  else
    warn "Skills indirilemedi"
  fi
fi

# ── Claude oturumu yenile ────────────────────
info "Claude oturumu yenileniyor..."
claude auth logout &>/dev/null
claude auth login
ok "Oturum yenilendi"

# ── Önceki oturumu temizle ───────────────────
# Yalnızca eski A³I sunucusu kapatılır; port başka bir programdaysa ona
# dokunulmaz. lsof her dağıtımda kurulu gelmez; yoksa ss (iproute2) kullanılır.
port_pids() {
  if command -v lsof &>/dev/null; then
    lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null
  elif command -v ss &>/dev/null; then
    ss -tlnp 2>/dev/null | awk -v p=":$PORT" 'substr($4, length($4) - length(p) + 1) == p' \
      | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u
  fi
}
# Portu dinleyen biri var mı (süreci başka kullanıcıya ait olup görünmese bile)?
port_busy() {
  if command -v ss &>/dev/null; then
    [ -n "$(ss -tln 2>/dev/null | awk -v p=":$PORT" 'substr($4, length($4) - length(p) + 1) == p')" ]
  else
    curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$PORT/" 2>/dev/null
  fi
}
stop_server() {
  local busy=0 pid i
  for pid in $(port_pids); do
    if tr '\0' ' ' 2>/dev/null < "/proc/$pid/cmdline" | grep -q "backend/server.js"; then
      kill "$pid" 2>/dev/null
    else
      busy=1
    fi
  done
  # Kapatılan sunucunun portu bırakmasını bekle.
  for i in 1 2 3 4 5 6 7 8 9 10; do port_busy || break; sleep 0.3; done
  port_busy && busy=1
  return $busy
}
stop_server || fail_exit "$PORT portu başka bir program tarafından kullanılıyor. O programı kapatıp yeniden deneyin."

# ── Backend başlat ───────────────────────────
info "Sunucu başlatılıyor..."
node "$SCRIPT_DIR/backend/server.js" &
BACKEND_PID=$!
trap 'kill "$BACKEND_PID" 2>/dev/null' EXIT
trap 'exit 130' INT TERM HUP

# Hazır olmasını bekle (en fazla ~20 sn)
READY=0
for i in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:$PORT/api/health" &>/dev/null; then READY=1; break; fi
  kill -0 "$BACKEND_PID" 2>/dev/null || break   # sunucu çöktüyse bekleme
  sleep 0.5
done
[ "$READY" = 1 ] || fail_exit "Sunucu başlatılamadı. Yukarıdaki hata mesajlarına bakın."

ok "Sunucu hazır"
info "Tarayıcı açılıyor..."
# Tarayıcı ayrı bir oturumda açılır (setsid): yoksa bu pencere kapanınca
# daha önce açık olmayan tarayıcı da onunla birlikte kapanırdı.
open_browser() {
  local url="$1" cmd
  if [ -n "$WSL_DISTRO_NAME" ] && command -v wslview &>/dev/null; then
    cmd=(wslview "$url")
  elif [ -n "$WSL_DISTRO_NAME" ] && command -v explorer.exe &>/dev/null; then
    cmd=(explorer.exe "$url")   # WSL: Windows'un varsayılan tarayıcısı
  elif command -v xdg-open &>/dev/null && { [ -n "$DISPLAY" ] || [ -n "$WAYLAND_DISPLAY" ]; }; then
    cmd=(xdg-open "$url")
  elif command -v gio &>/dev/null && { [ -n "$DISPLAY" ] || [ -n "$WAYLAND_DISPLAY" ]; }; then
    cmd=(gio open "$url")
  else
    return 1
  fi
  if command -v setsid &>/dev/null; then
    # -f (çatallan ve dön) util-linux 2.30+; eskilerde arka planda çalıştırılır.
    setsid -f "${cmd[@]}" </dev/null &>/dev/null ||
      { setsid "${cmd[@]}" </dev/null &>/dev/null & }
  else
    nohup "${cmd[@]}" </dev/null &>/dev/null &
  fi
}
sleep 0.3
open_browser "http://localhost:$PORT" || warn "Tarayıcı açılamadı; adresi tarayıcınızda açın: http://localhost:$PORT"

echo ""
ok "A³I çalışıyor — http://localhost:$PORT"
echo ""
echo "  ─────────────────────────────────────────"
echo "  Durdurmak için: Ctrl+C veya pencereyi kapat"
echo "  ─────────────────────────────────────────"
echo ""

wait "$BACKEND_PID"
}

main "$@"
exit
