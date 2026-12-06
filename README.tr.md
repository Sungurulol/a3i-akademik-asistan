<div align="center">

# A³I — Akademik Asistan AI

![versiyon](https://img.shields.io/badge/versiyon-3.3.0-blue?style=flat-square)
![lisans](https://img.shields.io/badge/lisans-CC%20BY--NC%204.0-gray?style=flat-square)
![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgray?style=flat-square)
![claude](https://img.shields.io/badge/Claude%20Code%20üzerine-kurulu-orange?style=flat-square)
[![x](https://img.shields.io/badge/takip%20et-%40sungurulol-black?style=flat-square&logo=x)](https://x.com/sungurulol)

**Claude Code üzerine inşa edilmiş, yerel çalışan akademik araştırma asistanı.**  
Derin literatür taraması · Makale yazımı · Nitel analiz · Hakem incelemesi — hepsi web arayüzünden.

> [Cheng-I Wu](https://github.com/Imbad0202) tarafından geliştirilen [Academic Research Skills](https://github.com/Imbad0202/academic-research-skills) üzerine inşa edilmiştir — [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)

---

[🇬🇧 English](README.md) · [📦 İndir](#kurulum) · [🚀 Hızlı Başlangıç](#kullanım)

</div>

---

## A³I Nedir?

A³I, **yerel çalışan** bir akademik araştırma asistanıdır. Tamamen kendi bilgisayarınızda çalışır — verileriniz hiçbir yere gitmez. Claude Code'un çok ajanlı pipeline'ı sayesinde araştırmadan yayına hazır çıktıya kadar tüm akademik iş akışını yönetir.

```
Araştırma → Yazım → Bütünlük Kontrolü → Hakem İncelemesi → Revizyon → Finalizasyon
```

Uzun bir işe başlamadan önce A³I size birkaç şıklı soru sorar; böylece sonuç gerçekten istediğiniz şey olur. Tek bir cümle yazmadan, yalnızca şıklara tıklayarak bitmiş bir makaleye ulaşabilirsiniz.

---

## Özellikler

| | Özellik | Açıklama |
|---|---|---|
| 🔍 | **Derin Araştırma** | 13 ajanlı sistematik literatür taraması, PRISMA metodolojisi, APA 7.0 |
| ✍️ | **Makale Yaz** | Baştan sona akademik makale, atıf kontrolü |
| 🏷️ | **Nitel Analiz** | Gömülü kuram (Glaser'ci / Strauss'çu), açık–eksenel–seçici kodlama, **NVivo** ve **MAXQDA**'ya aktarılabilir kod defteri |
| ⭐ | **Hakem İncele** | 5 perspektiften peer review, 0–100 kalite puanı |
| ❓ | **Yönlendirici Sorular** | Uzun metin yerine, işe başlamadan önce en fazla 3 şıklı soru — her birinde "Diğer" alanıyla |
| 🧠 | **Model ve Çaba Kontrolü** | Opus 5 / Sonnet 5 / Haiku 4.5 ve düşünme çabası sohbet ortasında değiştirilebilir; oturum devam ettiği için bağlam korunur |
| 📄 | **DOCX · PDF · PPTX Çıktısı** | LaTeX kalitesinde akademik format, içeriğe dokunulmadan — ve her mesaj sunuma çevrilebilir |
| 📁 | **Dosyalar Bölümü** | Asistanın ürettiği her dosya saklanır ve kenar çubuğundan indirilir, türüne göre renklenir. Belgeler içeriğin başlığıyla adlandırılır (ör. "Kentsel Dönüşüm ve Mekânsal Adalet.docx") |
| 📎 | **Akıllı Dosya İşleme** | PDF'ler [opendataloader-pdf](https://github.com/opendataloader-project/opendataloader-pdf) ile ayrıştırılır (kıyaslamalarda 1. sırada); standarda uymayan PDF'ler önce otomatik onarılır. DOCX/PPTX/XLSX/CSV/TXT/MD için MarkItDown. Dosya başına 200 MB'a kadar; kitap gibi uzun belgelerin tamamı Claude'a açılır. Sürükle-bırak destekli |
| 💬 | **Canlı Streaming** | Token'lar üretilirken görünür; durum göstergesi yüzer, sayfayı hiç kaydırmaz |
| 💾 | **Yerel Bellek** | Sohbetler `Chats/` klasörüne kaydedilir; sabitleme ve başlık + mesaj içeriğinde arama |
| 🌗 | **Açık ve Karanlık Tema** | Apple tasarım diliyle kurulmuş, yay fizikli hareketleri olan uyarlanabilir arayüz |
| 🇹🇷 | **Türkçe Arayüz** | Tam Türkçe kullanım |

---

## Kurulum

**Önerilen — otomatik güncelleme için `git clone` ile indirin:**

```bash
git clone https://github.com/Sungurulol/a3i-akademik-asistan.git
```

Git kullanmıyorsanız GitHub'da **Code → Download ZIP** ile de indirebilirsiniz; A³I ilk başlatmada klasörü kendisi güncellenebilir hale getirir, yeniden indirmeniz gerekmez.

### macOS

```bash
# 1. macOS/ klasörüne girin
# 2. kurulum.command dosyasına çift tıklayın
# 3. Ekrandaki adımları takip edin
```

> "Açılamıyor, geliştirici doğrulanamadı" uyarısı çıkarsa: macOS 14 ve öncesinde dosyaya **sağ tıklayın → Aç → Aç**; macOS 15 ve sonrasında **Sistem Ayarları → Gizlilik ve Güvenlik → Yine de Aç** deyin. Kurulum bu işareti kaldırır, `baslat.command` bir daha sormaz.

### Windows

```bash
# 1. Windows\ klasörüne girin
# 2. kurulum.bat dosyasına sağ tıklayın → Yönetici olarak çalıştır
#    (çift tıklarsanız yönetici iznini kendisi ister)
# 3. Ekrandaki adımları takip edin
```

> "Windows bilgisayarınızı korudu" uyarısı çıkarsa **Ek bilgi → Yine de çalıştır** deyin.  
> Kurulumu A³I'yı kullanacağınız Windows hesabıyla yapın; Claude Code ve oturum o hesaba kurulur.

### Linux

```bash
# Linux/ klasöründe bir terminal açın ve çalıştırın:
bash kurulum.sh
```

> Ubuntu, Debian, Linux Mint, Pop!_OS, Fedora, RHEL/Rocky/Alma, Arch, Manjaro ve openSUSE desteklenir (apt, dnf, pacman, zypper). Betiği `sudo` ile **değil**, kendi kullanıcınızla çalıştırın; program kurmak gerektiğinde **sudo** şifreniz ayrıca istenir.  
> Kurulum uygulama menüsüne ve masaüstüne **A³I — Akademik Asistan** kısayolu ekler; sonraki açılışlarda terminal gerekmez.

> **Gereksinim:** [Claude](https://claude.ai) hesabı gereklidir. Claude Pro veya Max planı önerilir.

Kurulum otomatik olarak kurar:
- **macOS:** Homebrew · Git · Node.js · Python · MarkItDown · pikepdf · Java (Temurin) · Claude Code · Google Chrome (PDF çıktısı için; tarayıcı yoksa sorulur)
- **Windows:** Git · Node.js · Python · MarkItDown · pikepdf · Java (Temurin) · Claude Code — Windows'ta hazır gelen **winget** ile (winget yoksa Chocolatey ile)
- **Linux:** Git · Node.js · Python · MarkItDown · pikepdf · Java (OpenJDK) · Chromium (PDF çıktısı için; tarayıcı yoksa sorulur) · Claude Code — dağıtımın paket yöneticisiyle; depodaki Node.js eskiyse resmi LTS sürümü, Python eksikse [uv](https://github.com/astral-sh/uv) kullanıcı klasörüne kurulur

> PDF ayrıştırıcısı Java 11+ gerektirir; kurulum bunu sizin için yapar, elle bir adım yok.

---

## Kullanım

```bash
# macOS
baslat.command dosyasına çift tıklayın

# Windows
baslat.bat dosyasına çift tıklayın

# Linux
uygulama menüsünden ya da masaüstünden "A³I — Akademik Asistan"ı açın
# (ya da terminalde: bash baslat.sh)
```

Tarayıcı otomatik olarak `http://localhost:3000` adresinde açılır.  
Her başlatmada A³I **kendini son sürüme günceller** (kurulum değiştiyse yeniden çalıştırır), akademik skill dosyalarını **otomatik günceller** ve Claude oturumunuzu **otomatik yeniler**. Güncelleme yalnızca program dosyalarını değiştirir; **sohbetleriniz ve ürettiğiniz dosyalar silinmez**.

Durdurmak için pencereyi kapatın (macOS ve Linux'ta `Ctrl+C` da olur).

---

## Nasıl Çalışır?

```
┌─────────────────────────────────────────────┐
│           Web Arayüzü (Tarayıcı)            │
│         http://localhost:3000               │
└──────────────────┬──────────────────────────┘
                   │ WebSocket
┌──────────────────▼──────────────────────────┐
│           Node.js Backend                   │
│        (Express + WebSocket)                │
└──────────────────┬──────────────────────────┘
                   │ stream-json
┌──────────────────▼──────────────────────────┐
│   Claude Code (arka planda, yerel çalışır)  │
│   session tabanlı · 13 ajanlı pipeline      │
└──────────────────┬──────────────────────────┘
                   │ her başlatmada git pull
┌──────────────────▼──────────────────────────┐
│     academic-research-skills (Skill'ler)    │
│   github.com/Imbad0202/academic-research-skills │
└─────────────────────────────────────────────┘

PDF                          → opendataloader-pdf (Java) ─┐
  reddederse → pikepdf ile onar → opendataloader-pdf      │
  yine olmazsa → MarkItDown                                │
DOCX / PPTX / XLSX / TXT / MD → MarkItDown (.venv) ─────────┴→ temiz Markdown → prompt'a enjekte edilir

Üretilen dosyalar → downloads/ → kenar çubuğundaki Dosyalar bölümü
PDF çıktısı       → Chrome/Chromium (Windows'ta yoksa Edge) ile HTML'den
```

---

## Gereksinimler

| | macOS | Windows | Linux |
|---|---|---|---|
| İşletim Sistemi | macOS 12+ | Windows 10/11 | Ubuntu 22.04+, Debian 12+, Fedora, RHEL 9+, Arch, openSUSE (x86_64 / arm64) |
| Otomatik Kurulan | Homebrew, Git, Node.js 18+, Python 3.10+, MarkItDown, pikepdf, Java 11+, Claude Code | winget (yoksa Chocolatey), Git, Node.js 18+, Python 3.10+, MarkItDown, pikepdf, Java 11+, Claude Code | Git, Node.js 18+, Python 3.10+, MarkItDown, pikepdf, Java 11+, Chromium, Claude Code |
| PDF Çıktısı İçin | Chrome, Edge ya da Brave (yoksa kurulum Chrome'u önerir) | Chrome veya Edge (Windows'ta hazır gelir) | Chrome, Chromium, Edge ya da Brave (yoksa kurulum Chromium'u önerir) |
| Hesap | Claude Pro / Max | Claude Pro / Max | Claude Pro / Max |

---

## Sorun Giderme

| Sorun | Çözüm |
|---|---|
| "Kurulum bulunamadı" / "Claude Code bulunamadı" | Önce `kurulum.command` / `kurulum.bat` / `bash kurulum.sh` çalıştırın. Kurulumdan hemen sonraysa pencereyi kapatıp yeniden açın. |
| "3000 portu başka bir program tarafından kullanılıyor" | 3000 portunu kullanan programı (ör. başka bir geliştirme sunucusu) kapatın. A³I yalnızca kendi eski sunucusunu kapatır. |
| PDF yüklenmiyor | Java 11+ gerekir. Kurulumu yeniden çalıştırın ya da [adoptium.net](https://adoptium.net)'ten kurun. |
| "PDF'ten metin çıkarılamadı" | PDF taranmış (görüntü) olabilir; metni seçilebilen bir PDF yükleyin ya da önce OCR'dan geçirin. |
| "Dosya çok büyük" | Dosya başına sınır 200 MB. Büyük PDF'leri bölerek yükleyin. |
| Word / Excel / PowerPoint yüklenmiyor | MarkItDown kurulamamış olabilir; kurulumu yeniden çalıştırın ve "MarkItDown" adımındaki uyarıya bakın. |
| PDF çıktısı gelmiyor, yalnızca DOCX var | macOS'ta Google Chrome, Linux'ta Chrome ya da Chromium kurun. |
| Windows'ta kurulum yönetici izni istiyor | Programları kurmak için gereklidir; izni onaylayın. Kurulumu A³I'yı kullanacağınız hesapla yapın. |
| Windows'ta kurulum bir adımda donmuş gibi duruyor | İndirme sürüyordur, bekleyin. Pencerenin içine tıkladıysanız kurulum durur; **Enter**'a basınca devam eder. |
| Linux'ta `.sh` dosyası çift tıklayınca düzenleyicide açılıyor | Kurulumu terminalde `bash kurulum.sh` ile çalıştırın; sonrasında uygulama menüsündeki ya da masaüstündeki A³I kısayolunu kullanın. |
| Linux'ta masaüstü kısayolu açılmıyor | GNOME'da kısayola sağ tıklayıp **Başlatmaya İzin Ver**'i seçin. |
| "Bu betiği sudo ile değil, kendi kullanıcınızla çalıştırın" | `sudo` olmadan `bash kurulum.sh` ile çalıştırın. sudo ile kurulan her şey root kullanıcısına gider ve A³I'yı açan kullanıcı onları bulamaz. |
| Linux'ta kurulum "sudo bulunamadı" diyor | Sistem paketleri için sudo yetkisi gerekir. Yöneticinizden yetki isteyin ya da eksik paketleri (git, curl, Java, Chromium) yöneticiye kurdurun; Node.js ve Python sudo olmadan da kurulur. |

---

## Sürüm Notları

### v3.3.0

- Yeni skill: **[humanizer](https://github.com/blader/humanizer)**. Asistan uzun bir metni (makale, özet, rapor…) yazıp bitirince "Metni humanizer'dan geçireyim mi?" diye sorar; **Evet** derseniz metnin yapay zekâ kalıplarından (zorlama "sadece X değil, Y" karşıtlıkları, tek satırlık kapanışlar, zorlama üçlemeler, her yerde uzun tire, şişirilmiş önem cümleleri…) arındırılmış hâlini yazar. Dosya ürettiyse düzeltilmiş hâl "(Humanizer)" ekiyle ayrı bir dosyaya da kaydedilir. Atıflar, sayılar, alıntılar ve alan terimleri korunur
- "Bu metin yapay zekâ yazmış gibi duruyor", "daha doğal yaz" gibi isteklerde humanizer sormadan doğrudan kullanılır
- Yanıt yazılırken yukarıdaki metni okumak için yukarı kaydırınca sohbet artık en alta geri atmıyor. Yukarıdayken sağ altta bir ok belirir (yanıt hâlâ yazılıyorsa mavi); tıklayınca en alta iner ve yanıtı yeniden takip eder. Elle en alta inmek de takibi açar
- Skill kurulumda otomatik indirilir; mevcut kurulumlar güncellemeden sonraki ilk açılışta kurulumu bir kez yeniden çalıştırır, kurulu adımlar atlanır

### v3.2.2

- Arayüz artık internetten (cdnjs) kütüphane indirmiyor; Markdown ve kod renklendirme kütüphaneleri A³I'nın kendisinden yükleniyor. cdnjs'i engelleyen üniversite/kurum ağlarında arayüzün hiç açılmaması düzeltildi
- Bu kütüphaneler bir nedenle yüklenemezse arayüz çökmek yerine yanıtları düz metin olarak gösteriyor

### v3.2.1

**Hata ve güvenlik düzeltmeleri** (üç işletim sisteminde)
- Claude başlatılamadığında ilk mesajla birlikte sunucunun tamamen çökmesi düzeltildi
- Claude hata verdiğinde (ör. kullanım limiti doldu) indirilen DOCX/PDF'in içine makale yerine hata mesajının yazılması ve sohbet başlığının hata metni olması düzeltildi; bu durumda metin biçimlendirilmeden olduğu gibi indirilir, başlık mesajın başından alınır
- Asistanın yanıtındaki HTML artık ekrana basılmadan önce temizleniyor (DOMPurify). Yüklenen bir belge ya da web sayfası yanıta çalıştırılabilir kod sokamaz
- Başka web siteleri artık A³I sunucusuna dosya gönderemiyor ya da istek atamıyor; yalnızca A³I'nın kendi sayfası kabul ediliyor
- Aynı başlığı alan sohbetlerin (ör. hazır tuşlarla başlatılanlar) tek klasöre yazılıp birbirine karışması düzeltildi; ikinci sohbet `… (2)` adını alır. Önceden karışmış sohbetler kendiliğinden ayrılmaz
- Sohbet kaydında mesajların sırası artık bozulmuyor

### v3.2.0

**Linux desteği**
- A³I artık **Linux**'ta da çalışıyor; macOS ve Windows'taki özelliklerin hepsi aynen var (aynı sunucu ve arayüz dosyaları): otomatik güncelleme, ZIP kurulumunu güncellenebilir hale getirme, PDF onarımı, MarkItDown, DOCX/PDF/PPTX çıktısı, skill güncellemeleri
- `Linux/kurulum.sh` apt, dnf, pacman ve zypper kullanan dağıtımları tanır. Depodaki Node.js 18'den eskiyse resmi Node.js LTS kullanıcı klasörüne kurulur (SHA-256 doğrulamalı, sudo gerekmez); Python eksik ya da eskiyse uv kullanılır
- PDF çıktısı için Chrome/Chromium/Edge/Brave aranır (Ubuntu'nun snap Chromium'u dahil); hiçbiri yoksa Chromium kurulması önerilir
- Kurulum ve başlatma `sudo` ile çalıştırılırsa durup uyarır (yoksa her şey root kullanıcısına kurulur)

**macOS ve kurulum düzeltmeleri**
- macOS'ta da PDF çıktısı için tarayıcı aranıyor; Chrome, Edge ya da Brave yoksa kurulum Google Chrome'u öneriyor (önceden Safari kullananlar PDF çıktısını sessizce kaybediyordu). Brave artık tanınıyor
- macOS kurulumu Claude Code'u gereksiz yere iki kez (resmi kurulum + npm) kurmuyor
- Bu sürümde macOS kurulumu değiştiği için güncellemeden sonraki ilk açılışta kurulum bir kez yeniden çalışır; kurulu olan adımlar atlanır
- Uygulama menüsüne ve masaüstüne **A³I — Akademik Asistan** kısayolu eklenir; macOS ve Windows'taki gibi çift tıklayarak açılır

**Anlamlı dosya adları** (üç işletim sisteminde)
- İndirilen DOCX/PDF ve sunumlar artık rastgele kimlikle (`a3i-3f9a2c1b.docx`) değil, **içeriğin başlığıyla** adlandırılıyor: `Kentsel Dönüşüm ve Mekânsal Adalet - İstanbul Örneği.docx`, `… - Sunum.pptx`. "Özet", "Giriş" gibi bölüm başlıkları ad olarak kullanılmaz; başlık yoksa `A3I Belge 2026-10-29 14.32`
- Aynı ad varsa rastgele ek yerine `(2)`, `(3)` ekleniyor; DOCX ve PDF aynı adı paylaşıyor
- Asistanın ürettiği dosyalarda da `output.docx` gibi anlamsız adlar yerine başlıktan türetilmiş adlar kullanılıyor
- Adlar üç sistemde de geçerli: Windows'un yasak karakterleri ve ayrılmış adları (CON, NUL…) temizleniyor, Türkçe karakterler korunuyor
- Adında boşluk ya da `#` gibi karakterler olan dosyaların indirilememesi düzeltildi
- Başlığı olmayan metinler tarih yerine sohbetin başlığıyla adlandırılıyor; asistan bir dosyaya `output.docx`, `sunum_v2.pptx` gibi anlamsız bir ad verirse ad, dosyanın kendi başlığından ya da sohbetin konusundan türetiliyor (ör. `Kentsel Dönüşüm Raporu - Sunum.pptx`)

**Sohbet bağlamı düzeltmeleri** (üç işletim sisteminde)
- **Sohbetler birbirine karışıyordu:** geçmişten başka bir sohbet açılıp mesaj yazılınca mesaj önceki sohbetin asistanına gidiyor, asistan açılan sohbeti değil öncekini "hatırlıyordu". Sohbet değiştirilince önceki oturum kapatılıyor ve açılan sohbetin geçmişi yeni oturuma veriliyor
- **"Durdur"dan sonra asistan konuşmayı unutuyordu;** oturum kapandığında ya da uygulama yeniden başladığında da aynısı oluyordu. Artık bu durumlarda geçmiş bir sonraki mesajla yeniden veriliyor; bağlantı kopup aynı oturuma dönüldüğünde ise gereksiz yere tekrar gönderilmiyor
- Yeni bir sohbetin ikinci mesajında ilk konuşmanın tamamı gereksiz yere yeniden gönderiliyordu (uzun yanıtlarda ciddi token israfı); düzeltildi
- Model değiştirirken önceki oturum sürdürülemezse yeni oturuma konuşma geçmişi veriliyor; önceden bağlam kayboluyordu

**Dosya üretim düzeltmeleri** (üç işletim sisteminde)
- **DOCX/PDF'te metin kaybı düzeltildi:** `x<y`, `<Kurum Adı>` gibi ifadeler etiket sanılıyor, cümlenin geri kalanı belgeden siliniyordu. Ayrıca numaralı listeler artık numaralı kalıyor, kod bloklarındaki `*` korunuyor, tablolarda boş hücre sütunları kaydırmıyor, `#####` başlıkları ve bağlantılar dönüştürülüyor
- Model ya da mod değiştirildiğinde veya eski bir sohbete dönüldüğünde asistanın ürettiği dosyalar Dosyalar bölümünde `(2)`, `(3)` diye yinelenmiyor
- Asistanın sonradan güncellediği dosya (ör. "sonuç bölümü ekle") Dosyalar bölümündeki eski sürümün yerine geçiyor; önceden eski sürüm kalıyordu
- Dışa aktarılan DOCX/PDF'ler artık 1 saat sonra silinmiyor; diğer dosyalar gibi Dosyalar bölümünde kalıyor

**Dosya okuma düzeltmeleri** (üç işletim sisteminde)
- **Türkçe Windows metinleri bozuluyordu:** Notepad'in "ANSI" kaydı ve Türkçe Excel'in CSV dışa aktarması (cp1254) Çince karakterlere dönüşüyordu. Metin dosyaları artık kodlamaları (UTF-8, UTF-16, cp1254) tanınarak okunuyor; `;` ayraçlı CSV'ler doğru aktarılıyor
- **Taranmış PDF'ler fark edilmiyordu:** PDF'teki resimler metne kırık `![](…png)` bağlantıları olarak ekleniyor, yalnızca görüntüden oluşan PDF "okundu" sayılıyordu. Resimler artık metne eklenmiyor; taranmış PDF'te "metin çıkarılamadı" uyarısı veriliyor
- PDF'lerdeki bitişik harfler (`ﬁ`, `ﬂ`) normal harflere çevriliyor ("Graﬁk" → "Grafik")
- Boş dosya için yanıltıcı "MarkItDown kurulu olmayabilir" yerine "Dosya boş" deniyor; MarkItDown kuruluyken okunamayan dosya için "bozuk ya da parola korumalı olabilir" deniyor
- Eski Office biçimlerinde (`.doc`, `.xls`, `.ppt`) dosyanın yeni biçimde kaydedilmesi öneriliyor
- Kayıtlı bir sohbette yarım yazılmış tek bir satır (ör. bilgisayar kapanırken) sohbetin tamamını boş gösteriyordu; artık yalnızca o satır atlanıyor
- Yükleme sırasında uygulama kapanırsa kalan geçici dosyalar açılışta temizleniyor
- Hiç çalışmayan eski kod temizlendi (eski DOCX/HTML üreticileri, ulaşılamayan olay dalları, kullanılmayan bağlantı kaydı ve arayüz stilleri; ~110 satır)

### v3.1.0

**PDF onarımı**
- Standarda uymayan PDF'ler artık **otomatik onarılıyor**. opendataloader-pdf katı bir ayrıştırıcı ve yayıncı araçlarının ürettiği küçük kusurlar yüzünden sağlam kitapları bütünüyle reddedebiliyor. Sık rastlanan örnek: künye sözlüğüne boşluklu anahtar yazılması (`/Universal PDF(...)`, `/codeMantra, LLC(...)`). Bu durumda PDF [pikepdf](https://github.com/pikepdf/pikepdf) (qpdf) ile yeniden yazılıyor, yani iç dizin baştan oluşturuluyor ve künye atılıyor. Ardından opendataloader yeniden deneniyor; böylece başlık ve tablo yapısı korunuyor
- Onarımdan sonra bile açılmayan dosyalar MarkItDown ile okunuyor
- Okuma sırası: opendataloader → onarım + opendataloader → MarkItDown
- Kurulum pikepdf'i MarkItDown ile aynı `.venv`'e kuruyor; mevcut kurulumlar ilk başlatmada güncelleniyor

### v3.0.8

**PDF okuma**
- Sağlam olduğu halde "bozuk" denen PDF'ler artık okunuyor. opendataloader-pdf katı bir ayrıştırıcı: tek bir alışılmadık nesne yüzünden bütün dosyayı reddedebiliyor (ör. 222 sayfalık *The Urban Revolution*). Bu durumda ya da metin çıkmazsa PDF, MarkItDown'ın daha hoşgörülü okuyucusuyla yeniden deneniyor
- Yüzlerce sayfalık kitaplar için okuma süresi sınırı 30 saniyeden 3 dakikaya çıkarıldı
- MarkItDown kurulu değilse hata mesajı bunu söylüyor ("kurulumu yeniden çalıştırın")

### v3.0.7

**Dosya yükleme**
- **PDF yükleme hiç çalışmıyordu** (macOS ve Windows): yüklenen dosya uzantısız geçici bir adla kaydediliyor, PDF dönüştürücüsü de uzantısız dosyayı "PDF değil" diye reddediyordu. Kullanıcı Java kurmuş olsa bile "Java 11+ kurulu olmalı" hatası görüyordu. Dosyalar artık kendi uzantılarıyla işleniyor
- PDF hatası artık gerçek nedeni söylüyor: Java gerçekten yoksa Java uyarısı, varsa "dosya bozuk ya da parola korumalı olabilir"
- Türkçe karakterli dosya adları (ör. "Şehir Tarihi.pdf") bozuk görünmüyor

### v3.0.6

**Dosya yükleme**
- Yükleme sınırı 25 MB'tan **200 MB**'a çıkarıldı; kitaplar ve tezler yüklenebiliyor
- Bir dosya yüklenemezse mesaj artık gönderilmiyor ve nedeni gösteriliyor (ör. "Dosya çok büyük"). Önceden hata sessizce mesajın içine gömülüyordu; asistan dosyayı bulamayınca bilgisayardaki klasörlerde arıyordu
- Uzun belgelerin **tamamı** okunabiliyor: başı mesaja eklenir, tam metin bir dosyaya yazılır ve asistan gereken bölümleri oradan okur (önceden yalnızca ilk 12.000 karakter görülüyordu)
- Asistan, ulaşmayan bir ek için kullanıcının klasörlerinde arama yapmıyor; yeniden yüklenmesini istiyor
- Taranmış PDF'lerde yanıltıcı "Java kurulu olmalı" yerine doğru hata gösteriliyor; bozuk DOCX/PPTX/XLSX anlamsız karakter olarak eklenmiyor
- PPTX, XLSX ve CSV yüklemesi eklendi (desteklenmeyen eski .doc çıkarıldı)

**DOCX/PDF dışa aktarma**
- 12.000 karakterden uzun metinlerin dışa aktarılırken sonunun kesilmesi düzeltildi

### v3.0.5

**Genel akademik kullanım**
- Asistan artık tek bir alana (spor bilimleri) göre düşünmüyor; alanı mesajınızdan ve yüklediğiniz dosyalardan çıkarıp soruları, şıkları ve raporlama standartlarını o disipline göre kuruyor
- Hazır tuşlar (Araştırma, Makale yaz, Nitel Analiz, Hakem incele) artık hazır konu önermiyor; önce sizin konunuzu/fikrinizi soruyor, ayrıntıları sonra seçenekli pencerede netleştiriyor

**Otomatik güncelleme**
- ZIP ile indirilen kurulumlar da artık kendini güncelliyor (ilk başlatmada klasör yerinde güncellenebilir hale getirilir)
- Elle değiştirilmiş bir dosya güncellemeyi artık kilitlemiyor: değişiklik `git stash`'e yedeklenip son sürüme geçiliyor
- Güncelleme sohbetlere, oturumlara ve üretilen dosyalara dokunmuyor
- macOS'ta güncellemeden sonra başlatıcının yeni sürümüyle devam ediliyor; internet yoksa uyarı verip mevcut sürümle açılıyor
- Geliştirici kopyasında güncellemeyi kapatmak için depo köküne boş bir `.a3i-gelistirici` dosyası koymak yeterli

### v3.0.4

**Güvenlik**
- Sunucu artık yalnızca bu bilgisayardan erişilebilir (127.0.0.1). Daha önce aynı ağdaki (ör. okul/yurt Wi-Fi'ı) herhangi bir cihaz A³I'ya bağlanıp Claude'u onay sormadan bilgisayarınızda çalıştırabilirdi; Windows'taki Güvenlik Duvarı uyarısı da kalktı
- Tarayıcıda açık başka bir sitenin A³I'ya WebSocket ile bağlanması ve DNS rebinding ile API'ye erişmesi engellendi (Origin ve Host doğrulaması)

**Kurulum**
- MarkItDown ve skill indirmesi artık ilerleme gösteriyor; birkaç dakika süren adımlar donmuş gibi görünmüyor
- Önceki yarım denemeden kalan bozuk `.venv` otomatik yeniden oluşturuluyor
- Windows: PATH'te `.bat`/`.cmd` Python kısayolu (ör. pyenv-win) varsa kurulum yarıda kesilmiyor
- git hiçbir zaman görünmeyen bir kullanıcı adı/şifre sorusunda beklemiyor

### v3.0.3

**Windows kurulumu**
- Python kurulu değilken kurulum "Python kontrol ediliyor" adımında asılı kalıyordu: Windows'taki `python` / `py` kısayolu (WindowsApps) görünmeyen bir "Python kurulsun mu?" sorusuyla bekliyordu. Bu kısayollar artık atlanıyor, yalnızca gerçek Python kurulumları deneniyor
- Kurulumdaki ve sunucudaki tüm kontrol komutları hiçbir zaman klavye girdisi beklemiyor

### v3.0.2

**Windows kurulumu**
- Programlar artık Windows 10/11'de hazır gelen **winget** ile kuruluyor; Chocolatey yalnızca winget yoksa ya da bir paketi kuramazsa devreye giriyor. Bazı ağlarda `community.chocolatey.org`'dan indirme takıldığı için kurulum ilk adımda donmuş gibi kalıyordu
- Gerekli programların hepsi zaten kuruluysa paket yöneticisi hiç kurulmuyor
- Pencereye tıklamanın kurulumu durdurduğu (QuickEdit) başta uyarılıyor

### v3.0.1

**Kurulum ve başlatma düzeltmeleri**
- **Windows:** `npm`/`claude` çağrıları betiği yarıda kesiyordu, sunucu Claude'u başlatamıyordu (`.cmd` sorunu); Git kurulmuyordu, Chocolatey kurulduktan sonra bulunamıyordu. Kurulum artık yönetici iznini kendisi istiyor, Claude Code'u resmi Windows kurulumuyla kuruyor
- **Windows:** skill bağlantıları yönetici izni olmadan oluşmuyordu (artık junction); PDF dışa aktarma hiç çalışmıyordu (Chrome yoksa Edge kullanılıyor); `.bat` dosyaları CRLF/ASCII
- **macOS:** Homebrew Python'u `pip --user`'ı reddettiği için MarkItDown hiç kurulmuyordu; Python 3.10+, Node 18+ ve Java sürümleri artık doğrulanıyor, Claude Code resmi kurulumla kuruluyor
- **İki platform:** MarkItDown uygulamaya özel `.venv` içine kuruluyor; Türkçe karakterlerin bozulması (UTF-8 parça sınırı, Python/Java kod sayfası) giderildi; sunucu açılışta eski oturumları silerken skill dosyalarını silme riski kaldırıldı
- **İki platform:** başlatırken yalnızca eski A³I sunucusu kapatılıyor (porttaki başka programa dokunulmuyor); sunucu açılamazsa hata gösteriliyor; güncelleme çalışan betiği bozmuyor

### v3.0.0

**Arayüz — yeniden yazıldı**
- Apple tasarım diline göre baştan tasarım: uyarlanabilir **açık ve karanlık tema**, saydam materyal katmanları, sistem mavisi vurgu ve uçuş halindeyken kesilip geri çevrilebilen yay fizikli hareketler
- Çalışma modu kartlarıyla **karşılama ekranı** — boş ekran daha önce tamamen boştu
- Kenar çubuğunda **Dosyalar bölümü**: asistanın ürettiği her dosya saklanır, türüne göre renkli rozetle listelenir ve indirilir
- **Sohbet sabitleme** ve sohbet başlıkları ile mesaj içeriklerinde **tam metin arama**
- Genişliği ayarlanabilir kenar çubuğu, sürüklenip kapatılabilen pencereler, azaltılmış hareket / azaltılmış saydamlık / yüksek kontrast desteği
- Token çubuğu `display` ile açılıp kapandığı için her mesajda tüm sohbeti aşağı zıplatıyordu; artık sayfayı hiç kaydırmayan yüzer bir gösterge

**Yeni**
- **Yönlendirici sorular** — uzun bir işe başlamadan önce asistan en fazla 3 şıklı soru sorar (her birinde serbest metin alanı) ve yalnızca gerçekten belirsiz olanı sorar. Hazır tuşlar bu akışı tek tıkla başlatır; hiçbir şey yazmadan bitmiş bir makaleye ulaşılabilir
- **Nitel analiz** — gömülü kuramda Glaser'ci / Strauss'çu ayrımı, teorik doygunluk ve **NVivo** (`Üst Düğüm / Alt Düğüm`) ya da **MAXQDA** (`Üst Kod / Alt Kod`) biçiminde kod defteri; tanım, dahil–hariç ölçütü ve doğrudan alıntılarla
- **Model ve çaba kontrolü** — Opus 5 / Sonnet 5 / Haiku 4.5 ve düşük→maksimum düşünme çabası, sohbet ortasında değiştirilebilir; süreç `--resume` ile yeniden başladığı için konuşma bağlamı korunur
- **Sunum çıktısı** — herhangi bir asistan mesajı akademik `.pptx` dosyasına çevrilebilir
- **Sürükle-bırak** dosya yükleme
- **Kendini güncelleyen başlatıcı** — açılışta yeni sürümü indirir, kurulum değiştiyse yeniden çalıştırır, bağımlılıkları tazeler

**Değişenler**
- **PDF ayrıştırma MarkItDown'dan [opendataloader-pdf](https://github.com/opendataloader-project/opendataloader-pdf)'e taşındı** — çıkarım doğruluğunda 1. sırada (genelde 0.907'ye karşı 0.589, tablolarda 0.928'e karşı 0.273). Java 11+ gerektirir, kurulum artık bunu da hallediyor. Diğer biçimler hâlâ MarkItDown'dan geçiyor
- Varsayılan model **Sonnet 5**, varsayılan tema **karanlık**
- Hazır tuşlar elden geçirildi: **Planla** ve **Tam Sistem** kaldırıldı, **Nitel Analiz** eklendi. Yetenek kaybı yok — tam süreç ve plan/taslak/revizyon modları serbest metinle istendiğinde hâlâ çalışıyor
- `pptxgenjs`, `exceljs` ve `docx` pakete dahil edildi; asistan Office dosyalarını çalışma anında `npm install` yapmadan üretiyor

**Düzeltmeler**
- **Güvenlik:** sohbet ve oturum adları doğrudan dosya yollarına veriliyordu; özel hazırlanmış bir adla uygulama dışındaki klasörlere ulaşmak — en kötüsü silmek — mümkündü. Kısıtsız CORS bunu kullanıcının ziyaret ettiği herhangi bir siteden erişilebilir kılıyordu. Tüm yollar artık taban klasöre karşı doğrulanıyor, CORS tamamen kaldırıldı (arayüz zaten aynı origin'den servis ediliyor)
- Her yeni sohbet, mesaj gönderilmeden önce **8 saniye** boşuna bekliyordu: backend, Claude'un ancak ilk girdiden *sonra* yayınladığı bir init olayını bekliyordu
- Model değiştirmek, yerine geçen süreci öldürüp oturumu düşürüyordu; sohbet bitmiş gibi görünüyordu
- **Mod seçimi hiçbir işe yaramıyordu** — sistem promptu hazırlanıyor ama Claude'a hiç gönderilmiyordu, dolayısıyla hazır tuşlar dekoratifti
- İlk bağlam aktarımında mevcut mesaj iki kez gönderiliyordu
- **Windows:** `multer` bağımlılık listesinde yoktu, dosya yükleme çöküyordu
- Üretilen dosyalar her açılışta silinen bir klasöre yazılıyordu ve indirmenin bir yolu yoktu
- Sınıf adı çakışması yüzünden model seçicinin oku sürekli yanıp sönüyordu
- Tırnak içeren dosya adları HTML özniteliğinden çıkabiliyordu

### v2.0.1
- **Düzeltme:** Sohbet başlığı üretimi artık Türkçe (ASCII dışı) karakterlerde çökmüyor — prompt artık CLI argümanı yerine stdin üzerinden iletiliyor

### v2.0.0
- **MarkItDown entegrasyonu** — yüklenen dosyalar modele gitmeden önce temiz Markdown'a çevrilir, token kullanımını önemli ölçüde azaltır
- **Skill/araç göstergesi** — üretim sırasında aktif skill ve araç adı üst çubukta canlı gösterilir
- **Limit uyarı şeridi** — kullanım limitine yaklaşıldığında veya limite takıldığında görünür sarı/kırmızı şerit
- **Otomatik oturum yenileme** — her başlatmada `claude auth logout` + `claude auth login` otomatik çalışır
- **Windows kurulum eşitliği** — Python ve MarkItDown artık Windows'ta da otomatik kuruluyor

### v1.1.1
- **Bağlam sürekliliği** — eski bir sohbet açıldığında tüm konuşma geçmişi context olarak enjekte edilir, Claude bağlamı hatırlar
- **Oturum kararlılığı** — uygulama yeniden başlatıldığında çıkan "session already in use" hatası giderildi
- **Sessions temizliği** — eski session klasörleri her başlatmada temizlenir

### v1.1.0
- **Gerçek zamanlı streaming** — token'lar üretildikçe ekranda belirir
- **Canlı token sayacı** — üretim sırasında üst çubukta görünür
- **WebSocket kararlılığı** — heartbeat sistemi, otomatik yeniden bağlanma, kopmada session'a rejoin
- **Yerel bellek** — sohbetler `Chats/` klasörüne kaydedilir, uygulama yeniden açılınca yüklenir
- **Sohbet yönetimi** — yeniden adlandırma, onay penceresiyle silme
- **AI ile sohbet başlığı** — her konuşma için otomatik 3–5 kelimelik başlık
- **WS durum göstergesi** — yeşil / sarı / kırmızı bağlantı durumu
- **PDF iyileştirmeleri** — tüm kullanıcılar için daha geniş Chrome yolu tespiti

### v1.0.0
- İlk sürüm
- Claude Code çok ajanlı pipeline entegrasyonu
- LaTeX formatıyla DOCX & PDF çıktısı
- Türkçe web arayüzü
- macOS & Windows desteği

---

## Teşekkürler

Bu proje, [Cheng-I Wu](https://github.com/Imbad0202) tarafından geliştirilen ve [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) ile lisanslanan **[Academic Research Skills](https://github.com/Imbad0202/academic-research-skills)** üzerine inşa edilmiştir.

Nitel metodoloji **[grad-grounded-theory](https://github.com/asgard-ai-platform/skills)** skill'inden (Apache-2.0), akademik sunum yapısı ise Gabberflast tarafından geliştirilen **[academic-pptx-skill](https://github.com/Gabberflast/academic-pptx-skill)** skill'inden (MIT) gelmektedir. Yapay zekâ yazım kalıplarını temizleme Siqi Chen tarafından geliştirilen **[humanizer](https://github.com/blader/humanizer)** skill'i (MIT) ile yapılmaktadır.

PDF ayrıştırma **[opendataloader-pdf](https://github.com/opendataloader-project/opendataloader-pdf)** (Apache-2.0), PDF onarımı **[pikepdf](https://github.com/pikepdf/pikepdf)** (MPL-2.0), diğer dosya biçimleri ise Microsoft tarafından geliştirilen **[MarkItDown](https://github.com/microsoft/markitdown)** (MIT) ile yapılmaktadır.

---

## Geliştirici

[@sungurulol](https://x.com/sungurulol) tarafından geliştirildi

---

## Lisans

Bu proje [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) ile lisanslanmıştır — atıf vererek, ticari olmayan amaçlarla özgürce kullanılabilir ve paylaşılabilir.
