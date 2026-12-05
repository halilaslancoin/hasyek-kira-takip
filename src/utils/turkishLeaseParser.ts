/** Turkish Rental Contract Parser */
export const parseTurkishLeaseText = (fullText: string): Record<string, string> => {
  if (!fullText || fullText.trim().length < 50) return {};
  const text = fullText;
  const results: Record<string, string> = {};
  const lines = text.split('\n').filter(l => l.trim().length > 0);
  
  for (const line of lines) {
    const lower = line.toLowerCase();
    const trimmed = line.trim();
    
    // Akdin Baslangıç Tarihi
    if (!results.akdinBaslangic && /akdin\s*baaslang[iı]c/.test(lower)) {
      const dateMatch = trimmed.match(/(\d{1,2}[./]\d{1,2}[./]\d{4})/);
      if (dateMatch) { results.akdinBaslangic = normalizeTarih(dateMatch[1]); }
    }
    
    // Aylık Kira Bedeli
    if (!results.aylikKira && /aylik\s*kira\s*bedeli/.test(lower)) {
      const priceMatch = trimmed.match(/(\d[\d.,]{2,})\s*TL/);
      if (priceMatch) { results.aylikKira = priceMatch[1].replace(/\./g, '').replace(/,/g, ''); }
    }
    
    // Yıllık Kira Bedeli
    if (!results.yillikKira && /yillik\s*kira\s*bedeli/.test(lower)) {
      const priceMatch = trimmed.match(/(\d[\d.,]{2,})\s*TL/);
      if (priceMatch) { results.yillikKira = priceMatch[1].replace(/\./g, '').replace(/,/g, ''); }
    }
    
    // Kiraya Veren (Malik)
    if (!results.malikAdi && /kiraya\s*veren/.test(lower)) {
      results.malikAdi = trimmed.replace(/kiraya\s*veren/gi, '').trim();
    }
    
    // Kiracı T.C. Kimlik No
    if (!results.kiraciTc && /kiracının\s*t\.?c\.?\s*kimlik/.test(lower)) {
      const tcMatch = trimmed.match(/(\d{10,11})/);
      if (tcMatch) { results.kiraciTc = tcMatch[1]; }
    }
    
    // Kiracı Telefon
    if (!results.kiraciTel && /tel\s*no/.test(lower)) {
      const telMatch = trimmed.match(/(\d{3,4}[- ]\d{3,4}([- ]\d{3,4})?)/);
      if (telMatch) { results.kiraciTel = telMatch[1]; }
    }
    
    // Kiracı Adresi
    if (!results.kiraciAdres && /kiracının\s*adresi/.test(lower)) {
      const addrLabel = 'kiracının adresi';
      const idx = trimmed.toLowerCase().indexOf(addrLabel);
      if (idx >= 0) { results.kiraciAdres = trimmed.substring(idx + addrLabel.length).trim(); }
    }
    
    // Ödeme Şekli
    if (!results.odemeSekli && /odeme\s*şekli/.test(lower)) {
      const lowerTrimmed = trimmed.toLowerCase();
      const idx = lowerTrimmed.indexOf('odemeşekli');
      if (idx >= 0) { results.odemeSekli = trimmed.substring(idx + 'odemeşekli'.length).trim(); }
      else { const idx2 = lowerTrimmed.indexOf('odeme şekli'); if (idx2 >= 0) { results.odemeSekli = trimmed.substring(idx2 + 'odeme şekli'.length).trim(); } }
    }
    
    // IBAN
    if (!results.iban && /TR\d{20,24}/.test(trimmed.replace(/\s/g, ''))) {
      const ibanMatch = trimmed.match(/TR\d{20,24}/);
      if (ibanMatch) { results.iban = ibanMatch[0]; }
    }
    
    // Depozito
    if (!results.depozito && /depozito/.test(lower)) {
      const depositMatch = trimmed.match(/(\d[\d.,]{2,})\s*TL/);
      if (depositMatch) { results.depozito = depositMatch[1].replace(/\./g, '').replace(/,/g, ''); }
    }
    
    // Blok ve Daire
    if (!results.blok && /[a-e]\s*blok/i.test(lower)) {
      const blokMatch = trimmed.match(/([a-e])\s*blok\s*(\d+)/i);
      if (blokMatch) { results.blok = blokMatch[1].toUpperCase(); results.unitNo = blokMatch[2]; }
    }
    
    // Mülk Adı / Detayı
    if (!results.mulkAdi && /kiralananın\s*cinsi/.test(lower)) {
      const idx = trimmed.toLowerCase().indexOf('kiralananıncinsi');
      if (idx >= 0) { results.mulkAdi = trimmed.substring(idx + 'kiralananıncinsi'.length).trim(); }
    }
    
    // İl / İlçe / Mahalle
    if (!results.ilIlce && /pendi/.test(lower)) {
      const locMatch = trimmed.match(/pendi[\s/]{0,5}([\w\s]+)/i);
      if (locMatch) { results.ilIlce = locMatch[1].trim(); }
    }
  }
  
  return results;
};

export const normalizeTarih = (dateStr: string): string => {
  if (!dateStr) return '';
  const match = dateStr.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/);
  if (match) {
    const [, day, month, year] = match;
    const monthNum = parseInt(month, 10);
    if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) return dateStr;
    return `${year}-${monthNum.toString().padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return dateStr;
};

export const parseTutar = (tutarStr: string): number => {
  if (!tutarStr) return 0;
  const match = tutarStr.match(/(\d[\d.,]*)/);
  if (match) { return parseFloat(match[1].replace(/\./g, '').replace(/,/g, '')); }
  return 0;
};