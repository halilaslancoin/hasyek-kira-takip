import { createWorker, PSM } from "tesseract.js";

const img = process.argv[2];
const psmler = (process.argv[3] || "4,6,11").split(",").map(Number);
const worker = await createWorker("tur+eng", 1);
for (const psm of psmler) {
  await worker.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: "1" });
  const { data } = await worker.recognize(img);
  console.log("\n========== PSM " + psm + " ==========");
  console.log(data.text);
}
await worker.terminate();
