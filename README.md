# Sarıaltun İnşaat

Node 24 ile `node build.mjs` komutu dist/server/index.js dosyasını ve Sites yapılandırmasını oluşturur. Site Cloudflare Worker ve kalıcı BUCKET (R2) gerektirir. GitHub Pages tek başına paneli çalıştırmaz. Orijinal logolar kökte black.jpg ve white.jpg olarak varsa derlemeye eklenir. Kapak yapay zekâ ile hazırlanmış temsili bir görseldir.

## Yönetim

Site sahibi /admin üzerinden ChatGPT ile giriş yapar. Worker, Sites tarafından doğrulanmış kimlik ve sahip e-postası özeti ile yetki kontrolü yapar. Bu başlıklara dışarıdan değer atanabilen bir sunucuda çalıştırmayın. Hesap değişirse worker.mjs içindeki owner değerini yeni doğrulanmış e-postanın küçük harfli SHA-256 özetiyle güncelleyip yeniden dağıtın. Parola veya API anahtarı eklemeyin.

Proje başına bir JPEG veya PNG (3 MB) ve görsel açıklaması desteklenir. Kaydetme doğrudan yayınlar. Silme kalıcıdır. Fotoğrafların konum bilgilerini yüklemeden önce temizleyin. R2 yedeği ayrıca alınmalıdır. Küçük portföyler için tasarlanmıştır. Listeleme her projeyi okur. Cloudflare R2 standart ücretsiz aylık kotası genel olarak 10 GB-ay, 1 milyon A ve 10 milyon B sınıfı işlem içerir. Workers Free için günlük 100 bin istek sınırı vardır. Sites yönetimindeki hesapta plan ve kotalar farklı olabilir. Ücretli paket veya özel alan adı satın alınmadı.

## Test ve yayın

Playwright ve axe-core kurulu, /usr/bin/chromium bulunan ortamda derlemeden sonra TEST_EMAIL ortam değişkenine site sahibinin e-postasını vererek `node test.cjs` çalıştırın. Testler geçici bellek ve taklit kimlik kullanır. Gerçek giriş ve kalıcılık için Sites yayını sonrasında /admin üzerinden bir proje kaydedip yeniden açın, gizli pencerede panel erişimini kontrol edin. Yayın için Sites proje sahibinin dağıtım ve herkese açık erişim yetkileri gerekir. Kaynak kodun GitHub'a gönderilmesi Sites dağıtımını tetiklemez.
Panelde Firma logoları bölümünden siyah ve beyaz zeminli özgün JPEG dosyalarını ayrı ayrı yayınlayabilirsiniz. Bu dosyalar derlemedeki logolara göre önceliklidir.
