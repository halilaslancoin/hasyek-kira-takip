#!/usr/bin/env python3
"""PDF -> OCR (PaddleOCR) pipeline for HasYek Kira Takip."""

import argparse
import json
import logging
import os
import sys
import time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeoutError

import numpy as np
from PIL import Image
import cv2
import fitz
from paddleocr import PaddleOCR

LOG_FILE = os.environ.get("OCR_LOG_FILE", "ocr_pipeline.log")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE, encoding="utf-8"),
        logging.StreamHandler(sys.stdout),
    ],
)
logger = logging.getLogger("ocr-pipeline")

def pdf_to_images(pdf_path: str, dpi: int = 300) -> list:
    if not os.path.isfile(pdf_path):
        raise FileNotFoundError(f"PDF dosyası bulunamadı: {pdf_path}")
    try:
        doc = fitz.open(pdf_path)
    except Exception as e:
        raise ValueError(f"PDF açılırken hata (şifreli/bozuk olabilir): {e}")
    if doc.page_count == 0:
        doc.close()
        raise ValueError("PDF sayfa sayısı 0 (boş PDF).")
    images = []
    for idx in range(doc.page_count):
        try:
            page = doc[idx]
            rect = page.rect
            mat = fitz.Matrix(float(dpi) / 72.0, float(dpi) / 72.0)
            pix = page.get_pixmap(matrix=mat, colorspace="rgb")
            img_data = pix.tobytes("png")
            img = Image.open(__import__("io").BytesIO(img_data))
            width, height = img.size
            total_pixels = width * height
            MAX_IMAGE_PIXELS = int(os.environ.get("MAX_IMAGE_PIXELS", "20000000"))
            if total_pixels > MAX_IMAGE_PIXELS:
                scale = (MAX_IMAGE_PIXELS / total_pixels) ** 0.5
                new_size = (max(1, int(width * scale)), max(1, int(height * scale)))
                img = img.resize(new_size, Image.LANCZOS)
                logger.info(
                    f"Sayfa {idx+1}: {width}x{height} -> {new_size} (bellek limitinden kucultulmus)"
                )
            images.append(img)
        except Exception as e:
            logger.warning(f"Sayfa {idx+1} islenirken hata atlandi (gecici atlama): {e}")
            continue
        finally:
            try:
                doc[idx] = None
            except Exception:
                pass
    doc.close()
    logger.info(f"Toplam {len(images)} sayfa PDF'ten goruntuye çevrildi.")
    return images
# ----------------------------------------------------------------
# 2) OpenCV ön İşleme pipeline'ı
# ----------------------------------------------------------------
def preprocess_image(gray: np.ndarray) -> np.ndarray:
    """
    Telefon çekimlerindeki gölge, düşük kontrast, gürültüyi azaltmak için
    çok katmanlı OpenCV ön işleme uygular.

    Adımlar:
      1) Arka plan normalizasyonu: dilate → medianBlur → absdiff → normalize
      2) Hafif gürültü azaltma: fastNlMeansDenoising
      3) Kontrast iyileştirme: adaptiveThreshold (eğik/gölgeli taramalar için üstün)

    Gri (single-channel) numpy dizesi alıp, aynı channel'ı döndürür.
    """
    if gray is None or gray.size == 0:
        raise ValueError("Bos gri goruntu.")
    # ---------- 1) Arka plan normalizasyonu ----------
    dilated = cv2.dilate(gray, None, iterations=2)
    median = cv2.medianBlur(dilated, 3)
    abs_diff = cv2.absdiff(gray, median)
    normalized = cv2.normalize(abs_diff, None, 0, 255, cv2.NORM_MINMAX)
    # ---------- 2) Hafif gürültü azaltma ----------
    denoised = cv2.fastNlMeansDenoising(normalized, h=10, templateWindowSize=7, searchWindowSize=21)
    # ---------- 3) Kontrast iyileştirme ----------
    thresh = cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2
    )
    return thresh
# ----------------------------------------------------------------
# 3) Perspektif düzeltme (4-nokta) + otomik yön sınıflandırması
# ----------------------------------------------------------------
def deskew_and_unwarp(gray: np.ndarray) -> np.ndarray:
    """Sayfada eğiklik ve perspektif bozulması için 4-nokta perspektif düzeltme."""
    h, w = gray.shape[:2]
    # Adım A: OCR angle classification ile otomatik döndürme
    try:
        angle = PaddleOCR.get_angle(gray)  # type: ignore[attr-defined]
        if angle is not None and abs(float(angle)) > 0.1:
            center = (w // 2, h // 2)
            M = cv2.getRotationMatrix2D(center, float(angle), 1.0)
            rotated = cv2.warpAffine(
                gray, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
            )
            logger.info(f"Otomatik açı düzeltme: {angle:.2f}° uygulandı.")
    except Exception as e:
        logger.debug(f"Açı sınıflandırması sırasında hata (devam edilecek): {e}")
    # Adım B: 4-nokta perspektif düzeltme (contour-based)
    edges = cv2.Canny(gray, 50, 200, apertureSize=3)
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    best_contour = None
    best_area = 0
    for cnt in contours:
        epsilon = 0.02 * cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, epsilon, True)
        if len(approx) == 4 and cv2.contourArea(approx) > 0.15 * (w * h):
            area = cv2.contourArea(approx)
            if area > best_area:
                best_area = area
                best_contour = approx
    if best_contour is None:
        logger.info("Perspektif konturu bulunamadı; orijinal kareye fallback.")
        return gray
    pts = best_contour.reshape(4, 2).astype("float32")
    s = pts.sum(axis=1)
    diff = np.diff(pts, axis=1)
    rect = np.zeros((4, 2), dtype="float32")
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    (tl, tr, br, bl) = rect
    widthA = np.sqrt(((br[0] - bl[0]) ** 2) + ((br[1] - bl[1]) ** 2))
    widthB = np.sqrt(((tr[0] - tl[0]) ** 2) + ((tr[1] - tl[1]) ** 2))
    maxWidth = max(int(widthA), int(widthB))
    heightA = np.sqrt(((tr[0] - br[0]) ** 2) + ((tr[1] - br[1]) ** 2))
    heightB = np.sqrt(((tl[0] - bl[0]) ** 2) + ((tl[1] - bl[1]) ** 2))
    maxHeight = max(int(heightA), int(heightB))
    dst = np.array(
        [[0, 0], [maxWidth - 1, 0], [maxWidth - 1, maxHeight - 1], [0, maxHeight - 1]],
        dtype="float32",
    )
    M = cv2.getPerspectiveTransform(rect, dst)
    warped = cv2.warpPerspective(
        gray, M, (maxWidth, maxHeight),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(255, 255, 255),
    )
# ----------------------------------------------------------------
# 4) PaddleOCR Turkish inference + low-confidence filtresi
# ----------------------------------------------------------------
def run_paddle_ocr(
    img: np.ndarray,
    lang: str = "tr",
    min_confidence: float = 0.60,
    use_angle_cls: bool = True,
) -> tuple:
    """Verilen gri numpy dizesi üzerinde PaddleOCR çalıştırır."""
    if img is None or img.size == 0:
        raise ValueError("Bos goruntu OCR icin verilemedi.")
    worker = PaddleOCR(lang=lang, use_angle_cls=use_angle_cls, show_visual=False)
    if len(img.shape) == 2:
        img_color = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    else:
        img_color = img
    try:
        result = worker.ocr(img_color, cls=True)  # type: ignore[attr-defined]
    except Exception as e:
        worker.close()
        raise RuntimeError(f"PaddleOCR inference hatası: {e}")
    worker.close()
    if not result or not isinstance(result, list):
        return "", []
    all_texts = []
    details = []
    if len(result) > 0 and isinstance(result[0], list) and len(result[0]) > 0 and isinstance(result[0][0], list):
        pass
    else:
        result = [result]
    for page_result in result:
        if not page_result:
            continue
        for row in page_result:
            if len(row) < 2:
                continue
            text_info = row[1]  # (text, conf) tuple
            if not isinstance(text_info, tuple) or len(text_info) < 2:
                continue
            text, conf = text_info[0], float(text_info[1])
            if conf < min_confidence:
                continue
            all_texts.append(text)
            details.append({"text": text, "confidence": conf, "source": "paddle-orc"})
    full_text = "\n".join(all_texts).strip()
    if full_text:
        full_text = "\n".join([l for l in full_text.split("\n") if l.strip()])
    return full_text, details
# ----------------------------------------------------------------
# 5) Tek sayfa OCR işlemi (tüm pipeline birleştirici)
# ----------------------------------------------------------------
def process_single_page(
    pdf_path: str,
    page_no: int = 1,
    dpi: int = 300,
    min_confidence: float = 0.60,
    timeout_s: int = 300,
) -> dict:
    """Tek bir sayfa için tam pipeline: PDF -> görüntü -> ön işleme -> perspektif düzeltme -> PaddleOCR -> temiz metin."""
    start = time.time()
    page_text = ""
    page_hata = None
    try:
        images = pdf_to_images(pdf_path, dpi=dpi)
        if page_no < 1 or page_no > len(images):
            return {"sayfa": page_no, "metin": "", "hata": f"Sayfa {page_no} mevcut degil (toplam {len(images)} sayfa)."}
        img = images[page_no - 1]
        gray_np = np.array(img.convert("L"))
        processed = preprocess_image(gray_np)
        deskewed = deskew_and_unwarp(processed)
        ocr_result_text = ""
        with ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(
                run_paddle_ocr,
                deskewed,
                lang="tr",
                min_confidence=min_confidence,
                use_angle_cls=True,
            )
            try:
                ocr_result_text, details = future.result(timeout=timeout_s)
            except FutureTimeoutError:
                ocr_result_text = ""
                logger.error(f"Sayfa {page_no}: OCR zaman aşıldı ({timeout_s}s).")
                page_hata = f"OCR zaman aşıldı ({timeout_s}s)."
        page_text = ocr_result_text if ocr_result_text else ""
        if page_text and len(page_text.strip()) < 3:
            logger.warning(
                f"Sayfa {page_no}: Çok kısa metin ({len(page_text.strip())} karakter), olası OCR hatası veya boş tarama."
            )
    except Exception as e:
        logger.exception(f"Sayfa {page_no} islenirken kritik hata:")
        page_hata = str(e)
        page_text = ""
    elapsed = time.time() - start
    logger.info(f"Sayfa {page_no}: {len(page_text)} karakter, {elapsed:.1f}s.")
    return {"sayfa": page_no, "metin": page_text, "hata": page_hata}
# ----------------------------------------------------------------
# 6) Ana pipeline: PDF -> sayfa bazli JSON çıktısı
# ----------------------------------------------------------------
def ocr_pdf(
    pdf_path: str,
    max_sayfa: int = 4,
    dpi: int = 300,
    min_confidence: float = 0.60,
    timeout_s: int = 300,
    cikti_json: bool = True,
) -> dict:
    """Ana giriş fonksiyonu: PDF'den sayfa bazli OCR metni çıkarır."""
    baslat = time.time()
    result = {
        "basarili": False,
        "kaynak": "ocr-paddle",
        "sayfaSayisi": 0,
        "sayfalar": [],
        "metin": "",
        "hata": None,
    }
    if not os.path.isfile(pdf_path):
        result["hata"] = f"Dosya bulunamadı: {pdf_path}"
        logger.error(result["hata"])
        return result
    try:
        doc_check = fitz.open(pdf_path)
        total_pages = doc_check.page_count
        doc_check.close()
        result["sayfaSayisi"] = total_pages
        if total_pages == 0:
            result["hata"] = "PDF sayfa sayısı 0 (boş PDF)."
            logger.error(result["hata"])
            return result
        sayfalari_tar = min(max_sayfa, total_pages)
        sayfa_sonuclar = []
        tüm_metin = ""
        for sayfa_idx in range(1, sayfalari_tar + 1):
            pg = process_single_page(
                pdf_path,
                page_no=sayfa_idx,
                dpi=dpi,
                min_confidence=min_confidence,
                timeout_s=timeout_s,
            )
            sayfa_sonuclar.append(pg)
            metin = pg.get("metin", "")
            if metin:
                tüm_metin += metin + "\n"
            if pg.get("hata"):
                result["hata"] = result.get("hata", "") + f" | Sayfa {sayfa_idx}: {pg['hata']}"
        result["sayfalar"] = sayfa_sonuclar
        result["metin"] = tüm_metin.strip() or ""
        result["basarili"] = len(tüm_metin.strip()) > 0
    except ValueError as ve:
        result["hata"] = f"Değer hatası: {ve}"
        logger.error(result["hata"])
    except RuntimeError as re:
        result["hata"] = f"Çalışma hatası: {re}"
        logger.error(result["hata"])
    except Exception as e:
        result["hata"] = f"Beklenmedik hata: {e}"
        logger.exception(result["hata"])
    total_elapsed = time.time() - baslat
    logger.info(
        f"ocr_pdf tamamlandı: basarili={result['basarili']}, "
        f"toplam_süre={total_elapsed:.1f}s, output_len={len(result['metin'])}"
    )
    if cikti_json:
        return result
    else:
        return {"basarili": result["basarili"], "metin": result["metin"], "hata": result["hata"]}
# ----------------------------------------------------------------
# 7) CLI arayüzü
# ----------------------------------------------------------------
def main_cli() -> None:
    """Komut satırı arayüzü: python src/ocr/paddle_pipeline.py <pdf> [--max-sayfa N] [--cikti json] [--conf N] [--timeout N]"""
    parser = argparse.ArgumentParser(description="PDF'den PaddleOCR ile Türkçe metin çıkarma pipeline'ı.")
    parser.add_argument("pdf", help="OCR yapılacak PDF dosyası yolu")
    parser.add_argument(
        "--max-sayfa", type=int, default=4, help="Maksimum OCR sayfa sayısı (varsayılan: 4)"
    )
    parser.add_argument(
        "--dpi", type=int, default=300, help="PDF'den görüntü çözünürlüğü (varsayılan: 300)"
    )
    parser.add_argument(
        "--conf", type=float, default=0.60, help="Min OCR güven skoru (0-1, varsayılan: 0.60)"
    )
    parser.add_argument(
        "--timeout", type=int, default=300, help="Tek sayfa için maksimum süre (saniye, varsayılan: 300)"
    )
    parser.add_argument(
        "--kaydet", action="store_true", help="İşlenmiş görselleri / metni / sayfaları /tmp'a kaydet"
    )
    args = parser.parse_args()
    output = ocr_pdf(
        pdf_path=args.pdf,
        max_sayfa=args.max_sayfa,
        dpi=args.dpi,
        min_confidence=args.conf,
        timeout_s=args.timeout,
        cikti_json=True,
    )
    print(json.dumps(output, ensure_ascii=False, indent=2))
    if args.kaydet:
        try:
            metin_path = "/tmp/ocr-metin.txt"
            with open(metin_path, "w", encoding="utf-8") as f:
                f.write(output.get("metin", ""))
            print(f"-> Metin kaydedildi: {metin_path}")
        except Exception as e:
            logger.warning(f"Metin kaydedilemedi: {e}")
        try:
            import fitz as fitz2
            doc = fitz2.open(args.pdf)
            for i in range(min(args.max_sayfa, doc.page_count)):
                page = doc[i]
                mat = fitz2.Matrix(args.dpi / 72.0, args.dpi / 72.0)
                pix = page.get_pixmap(matrix=mat)
                pix.save(f"/tmp/ocr-sayfa-{i+1}.png")
            doc.close()
            print("-> Sayfa görselleri kaydedildi: /tmp/ocr-sayfa-<n>.png")
        except Exception as e:
            logger.warning(f"Görsel kaydedilemedi: {e}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        main_cli()
    else:
        print("Kullanım: python src/ocr/paddle_pipeline.py <pdf_yolu> [seçenekler]")
        print("Detay için --help")