#!/bin/bash
# ═══════════════════════════════════════════════
#  A³I — Akademik Asistan AI
#  Linux Kurulum Scripti
#  Bir kere çalıştırmanız yeterli:  bash kurulum.sh
# ═══════════════════════════════════════════════

# `sh kurulum.sh` ile çağrıldıysa bash ile yeniden başlat (betik bash ister).
if [ -z "$BASH_VERSION" ]; then exec bash "$0" "$@"; fi

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Kullanıcı klasörüne kurulanlar (Claude Code, Node.js, uv) ~/.local/bin'de;
# Ubuntu'nun snap paketleri /snap/bin'de. PATH'te olmayabilirler. ~/.local/bin
# yeni bir sistemde henüz yoktur: PATH'e eklenmeden önce oluşturulur, yoksa
# oraya kurulan programlar bu betik içinde bulunamaz.
mkdir -p "$HOME/.local/bin"
for d in /snap/bin /usr/local/bin "$HOME/.local/bin"; do
  if [ -d "$d" ]; then
    case ":$PATH:" in *":$d:"*) ;; *) PATH="$d:$PATH" ;; esac
  fi
done
export PATH
# git hiçbir zaman ekranda görünmeyen bir kullanıcı adı/şifre sorusunda beklemesin.
export GIT_TERMINAL_PROMPT=0

# sudo ile çalıştırılırsa her şey root kullanıcısına kurulur (Claude Code,
# oturum, kısayollar); A³I'yı açan normal kullanıcı bunları bulamaz.
if [ "$(id -u)" = 0 ] && [ -n "$SUDO_USER" ]; then
  echo ""
  echo "  ✗ Bu betiği sudo ile değil, kendi kullanıcınızla çalıştırın:"
  echo "      bash kurulum.sh"
  echo "    Program kurmak gerektiğinde şifreniz ayrıca sorulur."
  echo ""
  exit 1
fi

clear
echo ""
echo "  ╔══════════════════════════════════════════╗"
echo "  ║     A³I — Akademik Asistan AI           ║"
echo "  ║     Linux Kurulum                        ║"
echo "  ╚══════════════════════════════════════════╝"
echo ""
echo "  İnternet bağlantısı gereklidir."
echo "  Yaklaşık 5-10 dakika sürebilir."
echo "  Program kurmak için yönetici (sudo) şifreniz istenebilir."
echo ""
echo "  Devam etmek için Enter'a basın..."
read -r

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()   { echo -e "  ${GREEN}✓${NC} $1"; }
info() { echo -e "  ${BLUE}→${NC} $1"; }
warn() { echo -e "  ${YELLOW}!${NC} $1"; }
fail() { echo -e "  ${RED}✗${NC} $1"; }
step() { echo ""; echo -e "  ${BLUE}━━━ $1 ━━━${NC}"; }
fail_exit() {
  fail "$1"
  echo ""
  echo "  Yukarıdaki mesajları kontrol edip 'bash kurulum.sh' ile yeniden çalıştırın."
  echo "  Enter ile kapatın..."
  read -r
  exit 1
}

# ── Paket yöneticisi ─────────────────────────
# Dağıtıma göre apt (Ubuntu, Debian, Mint, Pop!_OS), dnf/yum (Fedora, RHEL,
# Rocky, Alma), pacman (Arch, Manjaro, EndeavourOS) ya da zypper (openSUSE).
step "Sistem"
PM=""
for c in apt-get dnf yum pacman zypper; do
  if command -v "$c" &>/dev/null; then PM="$c"; break; fi
done
if [ "$(id -u)" = 0 ]; then
  SUDO=""
elif command -v sudo &>/dev/null; then
  SUDO="sudo"
else
  SUDO="YOK"
fi
DISTRO="$( . /etc/os-release 2>/dev/null && echo "${PRETTY_NAME:-$NAME}" )"
ok "${DISTRO:-Linux} — paket yöneticisi: ${PM:-bulunamadı}"
[ "$SUDO" = "YOK" ] && warn "sudo bulunamadı; sistem paketleri kurulamaz, yalnızca kullanıcı klasörüne kurulum yapılabilir."

APT_UPDATED=""
# Sistem paketi kurar. Başarısızsa 1 döner (çağıran bir sonraki yolu dener).
pkg_install() {
  [ -n "$PM" ] && [ "$SUDO" != "YOK" ] || return 1
  local rc=0
  case "$PM" in
    apt-get)
      if [ -z "$APT_UPDATED" ]; then $SUDO apt-get update; APT_UPDATED=1; fi
      $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y "$@" || rc=1 ;;
    dnf)    $SUDO dnf install -y "$@" || rc=1 ;;
    yum)    $SUDO yum install -y "$@" || rc=1 ;;
    pacman) $SUDO pacman -S --needed --noconfirm "$@" ||
              $SUDO pacman -Sy --needed --noconfirm "$@" || rc=1 ;;
    zypper) $SUDO zypper --non-interactive install "$@" || rc=1 ;;
  esac
  hash -r
  return $rc
}

# ── Git ve curl ──────────────────────────────
step "Git ve curl"
if ! curl --version &>/dev/null; then
  info "curl kuruluyor..."
  case "$PM" in
    apt-get) pkg_install curl ca-certificates ;;
    *)       pkg_install curl ;;
  esac
  curl --version &>/dev/null || fail_exit "curl kurulamadı"
fi
if ! git --version &>/dev/null; then
  info "Git kuruluyor..."
  pkg_install git
  git --version &>/dev/null || fail_exit "Git kurulamadı"
fi
ok "Git ve curl hazır"

# ── Node.js (18+) ────────────────────────────
step "Node.js"
node_ok() {
  command -v node &>/dev/null &&
    node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)" 2>/dev/null
}

# Dağıtım deposundaki Node.js 18+ mı? (Ubuntu 22.04'te 12; eski sürümü
# sisteme boşuna kurmamak için apt'de önce bakılır.)
distro_node_ok() {
  case "$PM" in
    apt-get)
      [ -z "$APT_UPDATED" ] && [ "$SUDO" != "YOK" ] && { $SUDO apt-get update; APT_UPDATED=1; }
      local v
      v=$(apt-cache policy nodejs 2>/dev/null | awk '/Candidate:/ {print $2}' | sed 's/^[0-9]*://')
      [ -n "$v" ] && [ "$v" != "(none)" ] && [ "${v%%.*}" -ge 18 ] 2>/dev/null ;;
    "") return 1 ;;
    *)  return 0 ;;   # dnf/pacman/zypper: kurup sürüme bakılır
  esac
}

# Resmi Node.js LTS'i sudo gerektirmeden ~/.local'a kurar (dağıtım deposu
# eskiyse ya da sudo yoksa). İndirilen arşivin SHA-256 özeti doğrulanır.
install_node_tarball() {
  local arch base sums file tmp dest="$HOME/.local/share/a3i-node"
  case "$(uname -m)" in
    x86_64|amd64)  arch=x64 ;;
    aarch64|arm64) arch=arm64 ;;
    *) warn "Bu işlemci mimarisi için hazır Node.js paketi yok: $(uname -m)"; return 1 ;;
  esac
  base="https://nodejs.org/dist/latest-v24.x"
  sums=$(curl -fsSL "$base/SHASUMS256.txt") || return 1
  file=$(echo "$sums" | awk -v s="-linux-$arch.tar.gz" 'index($2, s) && substr($2, length($2) - length(s) + 1) == s {print $2; exit}')
  [ -n "$file" ] || return 1
  tmp=$(mktemp -d)
  info "İndiriliyor: $file"
  if ! curl -fL --progress-bar "$base/$file" -o "$tmp/$file" ||
     ! (cd "$tmp" && echo "$sums" | grep " $file\$" | sha256sum -c --quiet -); then
    rm -rf "$tmp"; return 1
  fi
  rm -rf "$dest"; mkdir -p "$dest"
  tar -xzf "$tmp/$file" -C "$dest" --strip-components=1 || { rm -rf "$tmp"; return 1; }
  rm -rf "$tmp"
  for b in node npm npx; do ln -sf "$dest/bin/$b" "$HOME/.local/bin/$b"; done
  hash -r
}

if node_ok; then
  ok "Node.js kurulu ($(node --version))"
else
  info "Node.js kuruluyor..."
  if distro_node_ok; then
    case "$PM" in
      zypper) pkg_install nodejs-default npm-default || pkg_install nodejs22 npm22 || pkg_install nodejs20 npm20 ;;
      *)      pkg_install nodejs npm ;;
    esac
  fi
  if ! node_ok; then
    info "Dağıtım deposundaki sürüm uygun değil; resmi Node.js LTS kullanıcı klasörüne kuruluyor..."
    install_node_tarball
  fi
  node_ok || fail_exit "Node.js 18 veya üstü kurulamadı"
  ok "Node.js kuruldu ($(node --version))"
fi

# ── Python (3.10+), MarkItDown & pikepdf ─────
# MarkItDown 3.10+ ister. Her şey uygulamaya özel bir sanal ortama (.venv)
# kurulur; sistem Python'una dokunulmaz (Debian/Ubuntu'da PEP 668 zaten
# `pip install --user`'ı reddeder).
step "Python, MarkItDown ve pikepdf"
PY=""
find_python() {
  local c
  for c in python3.14 python3.13 python3.12 python3.11 python3.10 python3; do
    if command -v "$c" &>/dev/null &&
       "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)' 2>/dev/null; then
      PY="$(command -v "$c")"
      return 0
    fi
  done
  return 1
}
if find_python; then
  ok "Python kurulu ($("$PY" --version 2>&1))"
else
  info "Python kuruluyor..."
  case "$PM" in
    apt-get) pkg_install python3 python3-venv python3-pip ;;
    pacman)  pkg_install python python-pip ;;
    zypper)  pkg_install python313 || pkg_install python312 || pkg_install python311 || pkg_install python3 ;;
    *)       pkg_install python3 python3-pip ;;
  esac
  if find_python; then ok "Python kuruldu ($("$PY" --version 2>&1))"; fi
fi

VENV="$SCRIPT_DIR/.venv"
md_install() {
  [ -x "$VENV/bin/python" ] &&
    "$VENV/bin/python" -m pip install --upgrade --disable-pip-version-check \
      'markitdown[pdf,docx,pptx,xlsx]' pikepdf </dev/null
}
# Sistem Python'uyla sanal ortam. Debian/Ubuntu'da venv modülü ayrı pakettir
# (python3-venv / python3.X-venv); yoksa kurulup yeniden denenir.
make_venv() {
  [ -n "$PY" ] || return 1
  "$PY" -m venv --clear "$VENV" &>/dev/null && return 0
  if [ "$PM" = apt-get ]; then
    local ver
    ver=$("$PY" -c 'import sys; print(f"{sys.version_info[0]}.{sys.version_info[1]}")')
    info "Python sanal ortam modülü kuruluyor (python$ver-venv)..."
    pkg_install "python$ver-venv" || pkg_install python3-venv
    "$PY" -m venv --clear "$VENV" &>/dev/null && return 0
  fi
  return 1
}
# Son çare: uv ile kullanıcı klasörüne bağımsız bir Python kurulur (sudo
# gerekmez; dağıtımın Python'u eski ya da eksikse).
make_venv_uv() {
  if ! command -v uv &>/dev/null; then
    info "uv kuruluyor (Python için, kullanıcı klasörüne)..."
    curl -LsSf https://astral.sh/uv/install.sh | env UV_NO_MODIFY_PATH=1 sh || return 1
    hash -r
  fi
  command -v uv &>/dev/null || return 1
  rm -rf "$VENV"
  uv venv --seed --python 3.12 "$VENV"
}

info "MarkItDown ve pikepdf kuruluyor (dosya işleme ve PDF onarımı için, birkaç dakika sürebilir)..."
if { [ -x "$VENV/bin/python" ] && md_install; } ||
   { make_venv && md_install; } ||
   { info "Sistem Python'uyla olmadı, uv ile deneniyor..."; make_venv_uv && md_install; }; then
  ok "MarkItDown ve pikepdf kuruldu"
else
  warn "MarkItDown kurulamadı — Word/Excel/PowerPoint yükleme çalışmayabilir"
fi

# ── Java (11+, PDF işleme için) ──────────────
# `--version` yalnızca Java 9+ sürümlerinde çalışır (Java 8 varsa yenisi kurulur).
step "Java"
if java --version &>/dev/null; then
  ok "Java kurulu"
else
  info "Java kuruluyor (OpenJDK, PDF işleme için)..."
  case "$PM" in
    apt-get) pkg_install default-jre-headless ;;
    pacman)  pkg_install jre-openjdk-headless ;;
    "")      ;;
    *)       pkg_install java-21-openjdk-headless || pkg_install java-17-openjdk-headless ;;
  esac
  if java --version &>/dev/null; then
    ok "Java kuruldu"
  else
    warn "Java kurulamadı — PDF'ler yedek okuyucuyla (MarkItDown) okunacak"
  fi
fi

# ── PDF çıktısı için tarayıcı ────────────────
# DOCX'in yanında PDF de Chrome/Chromium/Edge ile üretilir (Windows'ta Edge
# hazır gelir). Linux'ta çoğu zaman yalnızca Firefox vardır; hiçbiri yoksa Chromium
# kurulması önerilir.
step "PDF çıktısı (Chromium)"
browser_ok() {
  local b
  for b in google-chrome-stable google-chrome chromium chromium-browser \
           microsoft-edge-stable microsoft-edge brave-browser; do
    command -v "$b" &>/dev/null && return 0
  done
  [ -x /snap/bin/chromium ] || [ -x /opt/google/chrome/chrome ]
}
if browser_ok; then
  ok "Chrome/Chromium bulundu"
else
  warn "PDF çıktısı için Chrome, Chromium, Edge ya da Brave bulunamadı; bunlar olmadan belgeler yalnızca DOCX olarak indirilir."
  # Büyük bir program olduğu için sorulur; Enter "evet" sayılır.
  printf "  Chromium kurulsun mu? [E/h] "
  read -r CEVAP
  case "$CEVAP" in
    [hHnN]*) warn "Chromium kurulmadı — belgeler yalnızca DOCX olarak indirilecek" ;;
    *)
      info "Chromium kuruluyor (PDF çıktısı için)..."
      case "$PM" in
        apt-get) pkg_install chromium || pkg_install chromium-browser ;;
        "")      ;;
        *)       pkg_install chromium ;;
      esac
      hash -r
      if browser_ok; then
        ok "Chromium kuruldu"
      else
        warn "Chromium kurulamadı — belgeler yalnızca DOCX olarak indirilecek (PDF için Chrome ya da Chromium kurun)"
      fi ;;
  esac
fi

# ── Claude Code ──────────────────────────────
step "Claude Code"
if command -v claude &>/dev/null; then
  ok "Claude Code kurulu"
else
  info "Claude Code kuruluyor..."
  curl -fsSL https://claude.ai/install.sh | bash
  hash -r
  if ! command -v claude &>/dev/null; then
    info "Resmi kurulum başarısız, npm ile deneniyor..."
    # sudo gerektirmesin diye kullanıcı klasörüne (~/.local/bin).
    npm install -g --prefix "$HOME/.local" @anthropic-ai/claude-code
    hash -r
  fi
  command -v claude &>/dev/null || fail_exit "Claude Code kurulamadı"
  ok "Claude Code kuruldu"
fi

# ~/.local/bin (Claude Code, Node.js, uv) kalıcı PATH'te yoksa eklenir.
for rc in "$HOME/.profile" "$HOME/.bashrc" "$HOME/.zshrc"; do
  [ "$rc" = "$HOME/.zshrc" ] && [ ! -f "$rc" ] && continue
  if ! grep -qs '\.local/bin' "$rc"; then
    printf '\n# A³I: kullanıcı klasörüne kurulan programlar\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$rc"
  fi
done

# ── npm paketleri ────────────────────────────
step "Backend paketleri"
cd "$SCRIPT_DIR/backend" || fail_exit "backend klasörü bulunamadı"
npm install --silent --no-fund --no-audit || fail_exit "Backend paketleri kurulamadı (npm install)"
cd "$SCRIPT_DIR"
ok "Paketler hazır"

# ── Skills repo ──────────────────────────────
step "Akademik Skill Dosyaları"
SKILLS_DIR="$SCRIPT_DIR/skills/academic-research-skills"
if [ -d "$SKILLS_DIR/.claude" ]; then
  ok "Skills zaten mevcut"
else
  info "GitHub'dan indiriliyor..."
  mkdir -p "$SCRIPT_DIR/skills"
  rm -rf "$SKILLS_DIR"   # yarım kalmış önceki indirme
  git clone --progress https://github.com/Imbad0202/academic-research-skills.git "$SKILLS_DIR"
  [ -d "$SKILLS_DIR/.claude" ] || fail_exit "Skill dosyaları indirilemedi"
  ok "Skills indirildi"
fi

# ── Ek skill: grad-grounded-theory ───────────
if [ -d "$SKILLS_DIR/grad-grounded-theory" ]; then
  ok "grad-grounded-theory skill zaten mevcut"
else
  info "grad-grounded-theory skill indiriliyor..."
  TMP_SKILLS_DIR=$(mktemp -d)
  if git clone --depth 1 --quiet https://github.com/asgard-ai-platform/skills.git "$TMP_SKILLS_DIR" 2>/dev/null \
    && [ -d "$TMP_SKILLS_DIR/grad-grounded-theory" ]; then
    cp -r "$TMP_SKILLS_DIR/grad-grounded-theory" "$SKILLS_DIR/"
    ok "grad-grounded-theory skill indirildi"
  else
    warn "grad-grounded-theory skill indirilemedi"
  fi
  rm -rf "$TMP_SKILLS_DIR"
fi

# ── Ek skill: academic-pptx-skill ────────────
if [ -d "$SKILLS_DIR/academic-pptx-skill" ]; then
  ok "academic-pptx-skill zaten mevcut"
else
  info "academic-pptx-skill indiriliyor..."
  TMP_PPTX_DIR=$(mktemp -d)
  if git clone --depth 1 --quiet https://github.com/Gabberflast/academic-pptx-skill.git "$TMP_PPTX_DIR" 2>/dev/null \
    && [ -f "$TMP_PPTX_DIR/SKILL.md" ]; then
    rm -rf "$TMP_PPTX_DIR/.git"
    cp -r "$TMP_PPTX_DIR" "$SKILLS_DIR/academic-pptx-skill"
    ok "academic-pptx-skill indirildi"
  else
    warn "academic-pptx-skill indirilemedi"
  fi
  rm -rf "$TMP_PPTX_DIR"
fi

# ── Ek skill: humanizer ──────────────────────
if [ -f "$SKILLS_DIR/humanizer/SKILL.md" ]; then
  ok "humanizer skill zaten mevcut"
else
  info "humanizer skill indiriliyor..."
  TMP_HUMANIZER_DIR=$(mktemp -d)
  if git clone --depth 1 --quiet https://github.com/blader/humanizer.git "$TMP_HUMANIZER_DIR" 2>/dev/null \
    && [ -f "$TMP_HUMANIZER_DIR/SKILL.md" ]; then
    mkdir -p "$SKILLS_DIR/humanizer"
    cp "$TMP_HUMANIZER_DIR/SKILL.md" "$TMP_HUMANIZER_DIR/LICENSE" "$SKILLS_DIR/humanizer/"
    ok "humanizer skill indirildi"
  else
    warn "humanizer skill indirilemedi"
  fi
  rm -rf "$TMP_HUMANIZER_DIR"
fi

# ── Claude oturumu ───────────────────────────
step "Claude Hesabı"
if claude auth status &>/dev/null; then
  ok "Oturum aktif"
else
  echo ""
  echo "  Tarayıcınız açılacak, Anthropic hesabınızla giriş yapın."
  echo "  (Tarayıcı açılmazsa ekrandaki bağlantıyı kopyalayıp açın.)"
  echo "  Hazır olunca Enter'a basın..."
  read -r
  claude auth login
fi

# ── İzinler ve kısayollar ────────────────────
chmod +x "$SCRIPT_DIR/baslat.sh" "$SCRIPT_DIR/kurulum.sh"

# Dosya yöneticileri .sh dosyasını çift tıklayınca çoğu zaman düzenleyicide
# açar. Uygulama menüsüne ve masaüstüne A³I kısayolu eklenir; terminal
# penceresinde baslat.sh'i çalıştırır (kapatınca A³I durur, macOS/Windows'taki gibi).
step "Kısayollar"
desktop_escape() {   # Desktop Entry "Exec" kuralları: \ " ` $ kaçışlanır, % → %%
  local s="$1"
  s=${s//\\/\\\\}; s=${s//\"/\\\"}; s=${s//\`/\\\`}; s=${s//\$/\\\$}; s=${s//%/%%}
  printf '%s' "$s"
}
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
DESKTOP_FILE="$APPS_DIR/a3i-akademik-asistan.desktop"
# Masaüstü kısayolu yalnızca ilk kurulumda eklenir: güncelleme kurulumu yeniden
# çalıştırdığında, kullanıcının sildiği kısayol geri gelmesin.
ILK_KURULUM=""; [ -e "$DESKTOP_FILE" ] || ILK_KURULUM=1
mkdir -p "$APPS_DIR"
cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=A³I — Akademik Asistan
Comment=Claude Code üzerine kurulu akademik araştırma asistanı
Exec=bash "$(desktop_escape "$SCRIPT_DIR/baslat.sh")"
Path=$SCRIPT_DIR
Terminal=true
Icon=accessories-dictionary
Categories=Education;Science;
EOF
chmod +x "$DESKTOP_FILE"
command -v update-desktop-database &>/dev/null && update-desktop-database "$APPS_DIR" &>/dev/null
ok "Uygulama menüsüne eklendi: A³I — Akademik Asistan"

DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null)"
[ -n "$DESKTOP_DIR" ] && [ "$DESKTOP_DIR" != "$HOME" ] || DESKTOP_DIR="$HOME/Desktop"
if [ -n "$ILK_KURULUM" ] && [ -d "$DESKTOP_DIR" ]; then
  cp "$DESKTOP_FILE" "$DESKTOP_DIR/"
  chmod +x "$DESKTOP_DIR/a3i-akademik-asistan.desktop"
  # GNOME masaüstü kısayolunu "güvenilir" işaretlemeden çalıştırmaz.
  gio set "$DESKTOP_DIR/a3i-akademik-asistan.desktop" metadata::trusted true &>/dev/null
  ok "Masaüstüne kısayol eklendi"
fi

echo ""
echo "  ╔══════════════════════════════════════════╗"
echo "  ║        Kurulum Tamamlandı! ✓             ║"
echo "  ╚══════════════════════════════════════════╝"
echo ""
echo "  → Uygulama menüsünden ya da masaüstünden 'A³I — Akademik Asistan'ı açın"
echo "    veya terminalde:  bash \"$SCRIPT_DIR/baslat.sh\""
echo ""
echo "  Enter ile kapatın..."
read -r
