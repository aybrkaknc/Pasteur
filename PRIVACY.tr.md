# Gizlilik Politikası

[English](PRIVACY.md) | Türkçe

Pasteur hiçbir kişisel veriyi toplamaz, iletmez veya paylaşmaz.

## Neler saklanır

- **Ayarlar:** seçenekleriniz (açık/kapalı durumu, bildirim konumu, arama motoru, hariç tutulan siteler ve benzerleri) tarayıcının senkronizasyon deposunda (`storage.sync`) saklanır. Firefox Sync kullanıyorsanız tarayıcı bu ayarları diğer tarayıcı ayarlarında olduğu gibi cihazlarınız arasında eşitleyebilir.
- **Vurgular:** vurguladığınız metin ve çevresindeki kısa bir bölüm, yalnızca cihazınızda (`storage.local`) sayfa adresi bazında saklanır. Tarayıcınızdan asla çıkmaz.

## Neler gönderilir

- Pasteur kendi başına hiçbir ağ isteği yapmaz. Sunucu, analitik ya da telemetri yoktur.
- **Çeviri (isteğe bağlı):** kendi DeepL API anahtarınızı eklerseniz, seçili metin yalnızca çevir düğmesine bastığınızda DeepL'e gönderilir. Aksi halde hiçbir şey gönderilmez. Anahtar yalnızca cihazınızda (`storage.local`) saklanır ve sadece DeepL'e gönderilir. DeepL'in kendi gizlilik politikası geçerlidir; DeepL'in ücretsiz API planı gönderilen metni hizmetini geliştirmek için kullanabilir. Anahtarı silmek DeepL erişim iznini de kaldırır.
- Arama düğmesi yalnızca siz tıkladığınızda, seçili metinle birlikte seçtiğiniz arama motorunu (Google, DuckDuckGo, Bing veya Yandex) yeni bir sekmede açar. Bu aramanın gizlilik koşulları arama motorunun kendi politikasına tabidir.

## İzinler

- **Panoya yazma:** istediğinizde seçili metni ya da bağlantıyı kopyalamak için.
- **Depolama:** yukarıda anlatılan ayarları ve vurguları saklamak için.
- **DeepL erişimi (isteğe bağlı, yalnızca anahtar kaydederken istenir):** çevirdiğiniz metni `api-free.deepl.com` veya `api.deepl.com` adresine göndermek için.
- **Aktif sekme ve tüm sayfalarda içerik betikleri:** metin seçtiğiniz yerde bildirimi göstermek için.

## İletişim

Bu politika hakkındaki sorularınızı proje deposundaki bir [issue](https://github.com/aybrkaknc/pasteur/issues/new/choose) üzerinden iletebilirsiniz.
