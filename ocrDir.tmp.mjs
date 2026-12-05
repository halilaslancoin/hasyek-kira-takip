import { createWorker, PSM } from "tesseract.js";
import fs from "node:fs";

const dir = process.argv[2];
const adet = Number(process.argv[3] || 19);
const cokSatir = new Set([8, 18]);
const worker = await createWorker("tur+eng", 1);
for (let i = 0; i < adet; i++) {
  const psm = cokSatir.has(i) ? 6 : 7;
  await worker.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: "0" });
  const dosya = `${dir}/cell-${String(i).padStart(2, "0")}.png`;
  if (!fs.existsSync(dosya)) { console.log(String(i).padStart(2, "0"), "| (yok)"); continue; }
  const { data } = await worker.recognize(dosya);
  const t = (data.text || "").replace(/\s+/g, " ").trim();
  console.log(String(i).padStart(2, "0"), "|", t);
}
await worker.terminate();
