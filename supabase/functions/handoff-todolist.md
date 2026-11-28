//
// Handoff: Preview Panel & Toplu Bildirim Mantığı Revizyonu
// Bu dosya, diğer agent'in yaptığı değişikliklerin referansıdır.
// Sonradan yapılan değişiklikleri uygulamak için kullanılır.
//

/* TODO: Bu dosyadaki değişiklikler, App.jsx'deki ilgili bölgelerde uygulanmalı */

// 1) Preview Panel Ekleme (TopluBildirimModal içinde)
// - Tab/accordion: "Önizleme"
// - Her seçili kiracı için:
//   - Tenant adı
//   - Mevcut ayarlar (hatirlatmaGun, gonderimSaati, eposta, whatsapp, kiracilaraGonder, malikeGonder)
//   - Yeni ayarlar (draft'tan hesaplanacak)
//   - Fark alanları: Hangi alanlar değişecek?
// - Toplam: "X kiracı güncellenecek"
// - Sync warning: "Yayındaki kiracılar birkaç saniye içinde kendiliğinden güncellenecektir."

// 2) topBildirimUygula Düzeltmesi
// - tenantBildirimDraft değerlerini de hesaba kat
// - Preview'da hesaplanan mantığı uygula
// - Tenant'lar yayında ise tenantAccess entry'yi güncelle