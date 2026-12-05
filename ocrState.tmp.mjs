import { createWorker, PSM } from "tesseract.js";

const cell = "/tmp/eblok4/cells3/cell-11.png";
const temiz = (t) => (t || "").replace(/\s+/g, " ").trim();

// 1) Tek başına, taze worker
let w1 = await createWorker("tur+eng", 1);
await w1.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
let r1 = await w1.recognize(cell);
console.log("1) TEK BAŞINA :", temiz(r1.data.text));
await w1.terminate();

// 2) Döngü içinde (0..18)
let w2 = await createWorker("tur+eng", 1);
let donguSonuc = "";
for (let i = 0; i < 19; i++) {
  await w2.setParameters({ tessedit_pageseg_mode: i === 8 || i === 18 ? PSM.SINGLE_BLOCK : PSM.SINGLE_LINE });
  const { data } = await w2.recognize(`/tmp/eblok4/cells3/cell-${String(i).padStart(2, "0")}.png`);
  if (i === 11) console.log("2) DÖNGÜ İÇİ  :", temiz(data.text));
}
// 3) Aynı worker'da tekrar tek başına
await w2.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
let r3 = await w2.recognize(cell);
console.log("3) DÖNGÜ SONU :", temiz(r3.data.text));
await w2.terminate();
