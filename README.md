# Sarıaltun İnşaat

Node 24 ile `node build.mjs` komutu dist/server/index.js dosyasını ve Sites yapılandırmasını oluşturur. Site Cloudflare Worker ve kalıcı BUCKET (R2) gerektirir. GitHub Pages tek başına paneli çalıştırmaz. Orijinal logolar kökte black.jpg ve white.jpg olarak varsa derlemeye eklenir. Kapak yapay zekâ ile hazırlanmış temsili bir görseldir.

## Yönetim

Site sahibi /admin üzerinden ChatGPT ile giriş yapar. Worker, Sites tarafından doğrulanmış kimlik ve sahip e-postası özeti ile yetki kontrolü yapar. Bu başlıklara dışarıdan değer atanabilen bir sunucuda çalıştırmayın. Hesap değişirse worker.mjs içindeki owner değerini yeni doğrulanmış e-postanın küçük harfli SHA-256 özetiyle güncelleyip yeniden dağıtın. Parola veya API anahtarı eklemeyin.

Proje başına bir JPEG veya PNG (3 MB) ve görsel açıklaması desteklenir. Kaydetme doğrudan yayınlar. Silme kalıcıdır. Fotoğrafların konum bilgilerini yüklemeden önce temizleyin. R2 yedeği ayrıca alınmalıdır. Küçük portföyler için tasarlanmıştır. Listeleme her projeyi okur. Cloudflare R2 standart ücretsiz aylık kotası genel olarak 10 GB-ay, 1 milyon A ve 10 milyon B sınıfı işlem içerir. Workers Free için günlük 100 bin istek sınırı vardır. Sites yönetimindeki hesapta plan ve kotalar farklı olabilir. Ücretli paket veya özel alan adı satın alınmadı.

## Test ve yayın

Playwright ve axe-core kurulu, /usr/bin/chromium bulunan ortamda derlemeden sonra TEST_EMAIL ortam değişkenine site sahibinin e-postasını vererek `node test.cjs` çalıştırın. Testler geçici bellek ve taklit kimlik kullanır. Gerçek giriş ve kalıcılık için Sites yayını sonrasında /admin üzerinden bir proje kaydedip yeniden açın, gizli pencerede panel erişimini kontrol edin. Yayın için Sites proje sahibinin dağıtım ve herkese açık erişim yetkileri gerekir. Kaynak kodun GitHub'a gönderilmesi Sites dağıtımını tetiklemez.
Panelde Firma logoları bölümünden siyah ve beyaz zeminli özgün JPEG dosyalarını ayrı ayrı yayınlayabilirsiniz. Bu dosyalar derlemedeki logolara göre önceliklidir.

## Cloudflare Pages

Cloudflare panelinde Workers & Pages → Create application → Pages → Import an existing Git repository üzerinden furkanbedran/sarialtun-insaat deposuna erişim verin. Proje adı `sarialtuninsaat`, dal `main`, çerçeve None, derleme `node pages.mjs`, çıktı klasörü `pages`. Kök dizini değiştirmeyin. Save and Deploy ile başlatın. İsim doluysa pages.mjs içindeki adresi tahsis edilen adrese göre düzeltin.

Pages, görselleri ve sayfayı kendi alan adından sunar. /admin mevcut Sites girişine yönlendirir. Projeler, logolar ve proje fotoğrafları yalnızca herkese açık okuma yollarından alınır. Mevcut Sites yayınını açık tutun. Son kontrolde /api/projects JSON döndürmeli ve /admin Sites oturumuna gitmelidir. Pages Functions çağrıları Workers planı kotasını tüketir.

Pages derlemesinde özgün `black.jpg` ve `white.jpg` dosyaları yedek olarak sunulur. CMS'deki geçerli logo önceliklidir; logo yoksa, alınamıyorsa veya özgün iki logodan birinin yanlış renk alanına yüklendiği dosya özetiyle kesin olarak saptanırsa ilgili özgün dosya kullanılır. Bu işlem CMS'deki kayıtları değiştirmez.

## Yeni Cloudflare Pages yönetim paneli

Yeni panel eski Sites veri kaynağını silmez. Cloudflare Pages üretim ortamında ayrı `INSAAT` KV bağlaması ve `ADMIN_PASSWORD_HASH` adlı secret gerekir. Secret biçimi UUID tuzu, iki nokta ve PBKDF2-SHA256 100000 iterasyon 32 bayt hex sonucudur. Düz şifreyi veya özeti GitHub'a eklemeyin. Bağlamalar eksikse mevcut site ve eski yönetim yönlendirmesi aynen çalışır. İlk kaydetme eski herkese açık proje listesini temel alır; eski panelle aynı anda düzenleme yapmayın. Yeni panelin ayarları KV'de saklanır; mevcut Sites yayını bağımsız şekilde korunur. KV güncellemeleri farklı bölgelerde gecikmeli görülebilir. Görseller en fazla 5 MB; biriken medyaları KV kotasına göre takip edin.
