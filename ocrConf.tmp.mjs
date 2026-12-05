import { createWorker, PSM } from "tesseract.js";

const cell = "/tmp/eblok4/cells3/cell-11.png";
for (let deneme = 1; deneme <= 6; deneme++) {
  const w = await createWorker("tur+eng", 1);
  await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, preserve_interword_spaces: "1" });
  const { data } = await w.recognize(cell);
  console.log(
    `deneme ${deneme}: conf=${data.confidence} text="${(data.text || "").replace(/\s+/g, " ").trim()}"`
  );
  await w.terminate();
}
