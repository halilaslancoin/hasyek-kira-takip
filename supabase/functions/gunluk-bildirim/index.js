/**
 * @openapi
 * @link https://supabase.com/docs/guides/edge-function-reference
 */

/**
 * WhatsApp Bildirim Fonksiyonu
 * - Otomatik bildirim gönderimi (gecikme/sozlesme)
 * - Manuel bildirim gönderimi (kiracı, malik, sözleşme)
 */

// Supabase SDK ve yardımcı fonksiyonlar
import { serve } from "https://deno.land/x/bunny@0.2.22/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.36.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SECRET = Deno.env.get("SUPABASE_SECRET") || "";
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_TOKEN") || "";
const WHATSAPP_PHONE_ID = Deno.env.get("WHATSAPP_PHONE_ID") || "";
const WHATSAPP_PHONE_NAME = Deno.env.get("WHATSAPP_PHONE_NAME") || "";

// Supabase client (anon key ile, limited)
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

/**
 * JWT doğrulama
 */
async function verifyJWT(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) {
    throw new Response(JSON.stringify({ error: "No JWT provided" }), { status: 401 });
  }

  const jwt = authHeader.substring(7);
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1]));
    const issuedAt = payload.iat;

    if (!issuedAt) throw new Error("JWT: no issuedAt");
    if (issuedAt < (Date.now() / 1000) - 300) throw new Error("JWT: expired 5 min ago");
    if (issuedAt > (Date.now() / 1000) + 300) throw new Error("JWT: not yet valid");

    const userRole = payload.role;
    const userId = payload.id;

    return {
      userId,
      userRole,
      ...payload
    };
  } catch (e) {
    throw new Response(JSON.stringify({ error: "Invalid JWT" }), { status: 401 });
  }
}

/**
 * WhatsApp mesaj gönder
 */
async function sendWhatsAppMessage(phone, text) {
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID) {
    console.error("WhatsApp credentials not configured");
    throw new Response(
      JSON.stringify({ error: "WhatsApp not configured" }),
      { status: 400 }
    );
  }

  const endpoint = `https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_ID}/messages`;

  const messagePayload = {
    messaging_product: "whatsapp",
    recipient: phone,
    messages: [
      {
        type: "text",
        text: {
          body: text
        }
      }
    ]
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${WHATSAPP_TOKEN}`
      },
      body: JSON.stringify(messagePayload)
    });

    const result = await response.json();

    if (response.status >= 400) {
      throw new Response(
        JSON.stringify({ ...result.errors }),
        { status: 400 }
      );
    }

    return result;
  } catch (e) {
    console.error("WhatsApp send error:", e);
    throw new Response(
      JSON.stringify({ error: "WhatsApp send failed: " + e.message }),
      { status: 500 }
    );
  }
}

/**
 * Verileri user_data'dan oku ve parse et
 */
async function readUserData(userId, keys) {
  const results = {};

  for (const key of keys) {
    const { data, error } = await supabase
      .from("user_data")
      .select("value")
      .eq("user_id", userId)
      .eq("key", key)
      .single();

    if (error || !data) {
      results[key] = null;
    } else {
      try {
        results[key] = JSON.parse(data.value);
      } catch {
        results[key] = null;
      }
    }
  }

  return results;
}

/**
 * Kiracı bildirimi için bildirim ayarlarını birleştir
 */
function getTenantNotificationSettings(tenant, generalSettings) {
  // Kiracı özel ayarı varsa onu kullan, yoksa genel ayar
  const settings = {
    // Kiracı özel ayarlar
    ...(tenant.bildirim_ayarlari || {}),
    // Genel ayarlar (kiracı yoksa kullanılır)
    ...generalSettings
  };

  return settings;
}

/**
 * Bildirim gönder (tüm kiracılar/malıklar için otomatik)
 */
async function sendAutoNotifications(db, userId, people, contracts, payments, settings) {
  const now = new Date();
  const notifications = [];

  // Malik bildirimi için
  const owner = people.find(p => p.id === userId && p.kullaniciRolü?.includes("owner"));
  if (owner && settings.malikeGonder) {
    const malikBildirim = {
      id: crypto.randomUUID(),
      userId,
      type: "malik-bildirim",
      date: now,
      message: "Yönetim bildirimi gönderildi."
    };
    notifications.push(malikBildirim);

    // Malik bildirimi gönder (sadece giriş yapmış malik için)
    if (owner.girisYapti && owner.role === "owner" && settings.malikeGonder) {
      await sendWhatsAppMessage(owner.email || owner.bildirim_ayarlari?.email || "", 
        `✅ Malik bildirimi gönderildi`
      );
    }
  }

  // Gecikme hatırlatmaları (kiracıya ve malike)
  if (settings.gecikmeKiracilaraGonder) {
    const gecikenler = payments.filter(p => {
      if (p.tenantId && contracts.find(c => c.id === p.tenantId)) {
        const contractEnd = new Date(contracts.find(c => c.id === p.tenantId)?.contractEnd || "0000-00-00");
        return p.dueDate && new Date(p.dueDate) < now && !p.olarandi;
      }
      return p.dueDate && new Date(p.dueDate) < now && !p.olarandi;
    });

    const gecikenKiracilari = new Set();
    const gecikenMalik = new Set();

    for (const payment of gecikenler) {
      if (payment.tenantId && contracts.find(c => c.id === payment.tenantId)) {
        const tenant = people.find(t => t.id === payment.tenantId);
        if (tenant) {
          gecikenKiracilari.add(tenant.id);
        }
      } else {
        gecikenMalik.add(userId);
      }
    }

    // Kiracılara bildirim
    const kiracilar = people.filter(t => 
      payments.some(p => p.tenantId === t.id) && 
      contracts.find(c => c.tenantId === t.id) &&
      (gecikmeKiracilaraGonder(settings) || !settings.sozlesmeGonder)
    );

    for (const tenant of kiracilar) {
      const mesaj = `🟠 Geciken borc hatırlatması: ${tenant.name || "Kiracı"}`;
      
      await sendWhatsAppMessage(tenant.email || tenant.bildirim_ayarlari?.email || "", mesaj);
      notifications.push({
        id: crypto.randomUUID(),
        userId: tenant.id,
        type: "gecikme-kiraci",
        date: now,
        message: mesaj
      });
    }
  }

  // Sözleşme yenileme hatırlatmaları
  if (settings.sozlesmeYenilemeHatirlatmaGonder) {
    const bitisTarihi = new Date();
    bitisTarihi.setDate(bitisTarihi.getDate() + 30); // 30 gün önce biten sözleşmeler

    const yenilecekler = contracts.filter(c => {
      const bitis = new Date(c.contractEnd || "0000-00-00");
      return bitis <= bitisTarihi && c.status !== "bitmis";
    });

    const kiracilarAlicilari = new Set();
    const malikAlicilari = new Set();

    for (const contract of yenilecekler) {
      if (contract.contractorId) {
        const contractor = people.find(p => p.id === contract.contractorId);
        if (contractor) kiracilarAlicilari.add(contractor.id);
        malikAlicilari.add(contractor.id);
      }
    }

    // Kiracı alıcılarına bildirim
    if (settings.kiracilaraGonder) {
      const tenants = kiracilarAlicilari;
      for (const tenantId of tenants) {
        const tenant = people.find(t => t.id === tenantId);
        if (tenant) {
          const mesaj = `🔵 Sözleşme yenileme hatırlatma: ${tenant.name || "Kiracı"}`;
          await sendWhatsAppMessage(tenant.email || tenant.bildirim_ayarlari?.email || "", mesaj);
          notifications.push({
            id: crypto.randomUUID(),
            userId: tenantId,
            type: "sozlesme-yenileme-kiraci",
            date: now,
            message: mesaj
          });
        }
      }
    }

    // Malik alıcı bildirimleri (sadece malik)
    if (settings.malikeGonder) {
      const owner = people.find(p => p.id === userId && p.kullaniciRolü?.includes("owner"));
      if (owner && owner.email) {
        const mesaj = `🔵 Sözleşme yenileme hatırlatma: ${yenilecekler.length} adet sözleşme`;
        await sendWhatsAppMessage(owner.email, mesaj);
        notifications.push({
          id: crypto.randomUUID(),
          userId: userId,
          type: "sozlesme-yenileme-malik",
          date: now,
          message: mesaj
        });
      }
    }
  }

  return notifications;
}

/**
 * Manuel bildirim gönder
 */
async function sendManualNotification(supabase, userId, body) {
  if (!userId) {
    throw new Response(JSON.stringify({ error: "User not authenticated" }), { status: 401 });
  }

  let zorla = false;
  const { type, zorla: zorlaParam, tenantId } = body;

  if (zorlaParam) zorla = true;

  // Güvenlik kontrolü: Sadece giriş yapmış malik zorla kullanabilir
  if (zorla && body.type === "malik-bildirim") {
    const people = await supabase.from("user_data")
      .select("value")
      .eq("user_id", userId)
      .eq("key", "hasyek:people")
      .maybeSingle();

    if (people.data) {
      const data = JSON.parse(people.data.value);
      const user = data.find(p => p.id === userId);
      if (user?.kullaniciRolü?.includes("owner") && !user?.girisYapti) {
        throw new Response(
          JSON.stringify({ error: "Zorla kullanımı için giriş yapmış malik olmalısınız" }),
          { status: 403 }
        );
      }
    }
  }

  // TenantId yoksa tüm kiracıları tara
  const notifications = [];

  const keys = ["hasyek:people", "hasyek:contracts", "hasyek:payments", "hasyek:bildirimAyarlari"];
  const data = await readUserData(userId, keys);

  const people = data.hasyek_people || data["hasyek:people"];
  const contracts = data.hasyek_contracts || data["hasyek:contracts"];
  const payments = data.hasyek_payments || data["hasyek:payments"];
  const tenantBildirimAyarlari = data.hasyek_bildirimAyarlari || data["hasyek:bildirimAyarlari"];

  // Genel ayarları oku
  const bildirimAyarlari = await supabase.from("user_data")
    .select("value")
    .eq("user_id", userId)
    .eq("key", "hasyek:bildirimAyarlari")
    .maybeSingle();

  const settings = {
    ...tenantBildirimAyarlari,
    ...(bildirimAyarlari?.data?.value ? JSON.parse(bildirimAyarlari.data.value) : {})
  };

  // TenantId varsa sadece o kiracının bildirimini gönder
  let targetedTenants = new Set();
  if (tenantId) {
    const tenant = people.find(t => t.id === tenantId);
    if (tenant) {
      targetedTenants.add(tenantId);
    }
  }

  // Bildirim türüne göre işlem yap
  if (!type && !tenantId) {
    // Tüm kiracılar için gönder (varsayılan)
    type = "gecikme-kiraci";
  }

  switch (type) {
    case "gecikme-kiraci":
    case "gecikme":
      const gecikenler = payments.filter(p => {
        if (p.tenantId && contracts.find(c => c.id === p.tenantId)) {
          return p.dueDate && new Date(p.dueDate) < now && !p.olarandi;
        }
        return false;
      });

      if (targetedTenants.size > 0) {
        const tenants = people.filter(t => targetedTenants.has(t.id));
        for (const tenant of tenants) {
          const mesaj = `🟠 Geciken borc hatırlatması: ${tenant.name || "Kiracı"}`;
          await sendWhatsAppMessage(tenant.email || tenant.bildirim_ayarlari?.email || "", mesaj);
          notifications.push({
            id: crypto.randomUUID(),
            userId: tenant.id,
            type: "gecikme-kiraci",
            date: now,
            message: mesaj
          });
        }
      } else {
        const kiracilar = people.filter(t => !targetedTenants.has(t.id));
        for (const tenant of kiracilar) {
          const mesaj = `🟠 Otomatik: Geciken borc hatırlatması: ${tenant.name || "Kiracı"}`;
          await sendWhatsAppMessage(tenant.email || tenant.bildirim_ayarlari?.email || "", mesaj);
          notifications.push({
            id: crypto.randomUUID(),
            userId: tenant.id,
            type: "gecikme-kiraci-otomatik",
            date: now,
            message: mesaj
          });
        }
      }
      break;

    case "sozlesme-yenileme":
      const bitisTarihi = new Date();
      bitisTarihi.setDate(bitisTarihi.getDate() + 30);

      const yenilecekler = contracts.filter(c => {
        const bitis = new Date(c.contractEnd || "0000-00-00");
        return bitis <= bitisTarihi && c.status !== "bitmis";
      });

      if (targetedTenants.size > 0) {
        const tenants = people.filter(t => targetedTenants.has(t.id));
        for (const tenant of tenants) {
          const mesaj = `🔵 Sözleşme yenileme hatırlatma: ${tenant.name || "Kiracı"}`;
          await sendWhatsAppMessage(tenant.email || tenant.bildirim_ayarlari?.email || "", mesaj);
          notifications.push({
            id: crypto.randomUUID(),
            userId: tenant.id,
            type: "sozlesme-yenileme-kiraci",
            date: now,
            message: mesaj
          });
        }
      } else {
        // Tüm kiracıları tara
        const kiracilar = people.filter(t => contracts.some(c => c.tenantId === t.id));
        for (const tenant of kiracilar) {
          const mesaj = `🔵 Otomatik: Sözleşme yenileme hatırlatma: ${tenant.name || "Kiracı"}`;
          await sendWhatsAppMessage(tenant.email || tenant.bildirim_ayarlari?.email || "", mesaj);
          notifications.push({
            id: crypto.randomUUID(),
            userId: tenant.id,
            type: "sozlesme-yenileme-kiraci-otomatik",
            date: now,
            message: mesaj
          });
        }
      }
      break;

    case "malik-bildirim":
      const owner = people.find(p => p.id === userId && p.kullaniciRolü?.includes("owner"));
      if (owner) {
        const mesaj = `🔴 Malik bildirimi gönderildi.`;
        await sendWhatsAppMessage(owner.email || owner.bildirim_ayarlari?.email || "", mesaj);
        notifications.push({
          id: crypto.randomUUID(),
          userId: userId,
          type: "malik-bildirim",
          date: now,
          message: mesaj
        });
      } else {
        throw new Response(
          JSON.stringify({ error: "Görüntülenen profil bir malik değil" }),
          { status: 403 }
        );
      }
      break;
  }

  return notifications;
}

/**
 * Ana endpoint
 */
export async function handler(request) {
  const authHeader = request.headers.get("authorization");
  
  // JWT doğrulama (service role ile çağrılabilir)
  if (authHeader) {
    const tokenInfo = await verifyJWT(authHeader);
    if (!tokenInfo) {
      throw new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const userId = tokenInfo.id;
  } else {
    throw new Response(JSON.stringify({ error: "No auth header provided" }), { status: 401 });
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let body;

    if (contentType.includes("application/json")) {
      const text = await request.text();
      body = text ? JSON.parse(text) : {};
    }

    const { zorla = false, type = "otomatik" } = body;

    if (type === "otomatik") {
      // Otomatik bildirim: Tüm kiracılar/malıklar için
      // user_data içindeki verileri oku
      const keys = ["hasyek:people", "hasyek:contracts", "hasyek:payments", "hasyek:bildirimAyarlari"];
      
      // Edge function'da doğrudan user_data'tan oku (JSON parse)
      const data = await readUserData(userId, keys);
      
      const people = data.hasyek_people || data["hasyek:people"];
      const contracts = data.hasyek_contracts || data["hasyek:contracts"];
      const payments = data.hasyek_payments || data["hasyek:payments"];
      
      // Bildirim ayarlarını birleştir
      const tenantBildirimAyarlari = data.hasyek_bildirimAyarlari || data["hasyek:bildirimAyarlari"];
      
      // Genel ayarları da kontrol et
      const genelBildirimAyarlari = await supabase.from("user_data")
        .select("value")
        .eq("user_id", userId)
        .eq("key", "hasyek:bildirimAyarlari")
        .maybeSingle();

      const settings = {
        ...(tenantBildirimAyarlari || {}),
        ...genelBildirimAyarlari?.data?.value 
          ? JSON.parse(genelBildirimAyarlari.data.value)
          : {}
      };

      const notifications = await sendAutoNotifications(null, userId, people || [], contracts || [], payments || [], settings);
      
      return Response.json({
        success: true,
        mesaj: `${notifications.length} bildirim gönderildi`,
        gonderilen: notifications.length,
        notifications
      });
    } else {
      // Manuel bildirim: Spesifik kiracı için
      const { tenantId } = body;
      
      if (!tenantId) {
        throw new Response(JSON.stringify({ error: "tenantId gerekli" }), { status: 400 });
      }

      const notifications = await sendManualNotification(supabase, userId, body);
      
      return Response.json({
        success: true,
        mesaj: `${notifications.length} bildirim gönderildi`,
        gonderilen: notifications.length,
        notifications
      });
    }
  } catch (error) {
    console.error("Error:", error);
    const message = error.message || "Unknown error";

    // 401 hatası için özel mesaj
    if (error.message === "Invalid JWT" || error.message === "Unauthorized" || error.message === "No JWT provided") {
      throw new Response(JSON.stringify({ error: message }), { status: 401 });
    }

    // 403 hatası (etkisiz yetki)
    if (error.message.includes("Zorla") || error.message.includes("etkisiz")) {
      throw new Response(JSON.stringify({ error: message }), { status: 403 });
    }

    throw new Response(JSON.stringify({ 
      success: false, 
      error: message 
    }), { status: 500 });
  }
}

serve(handler, { port: 3000 });