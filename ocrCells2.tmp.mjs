import { createWorker, PSM } from "tesseract.js";
import fs from "node:fs";

const worker = await createWorker("tur+eng", 1);
const cokSatir = new Set([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]);
for (let i = 0; i < 19; i++) {
  const psm = cokSatir.has(i) ? PSM.SINGLE_BLOCK : PSM.SINGLE_LINE;
  await worker.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: "1" });
  const { data } = await worker.recognize(`/tmp/eblok4/cells2/cell-${String(i).padStart(2, "0")}.png`);
  const t = (data.text || "").replace(/\s+/g, " ").trim();
  console.log(String(i).padStart(2, "0"), "|", t);
}
await worker.terminate();
