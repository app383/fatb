// Build-time only: copy pinned dependency assets, never execute OCR on the server.
import { mkdir, copyFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

async function copy(source, destination) {
  await mkdir(resolve(destination, ".."), { recursive: true });
  await copyFile(source, destination);
}
await copy("node_modules/tesseract.js/dist/worker.min.js", "public/ocr/worker.min.js");
for (const filename of await readdir("node_modules/tesseract.js-core")) {
  if (/^tesseract-core(?:-simd|-relaxedsimd)?-lstm\.(?:wasm|wasm\.js)$/.test(filename)) {
    await copy(`node_modules/tesseract.js-core/${filename}`, `public/ocr/core/${filename}`);
  }
}
for (const language of ["eng", "fra"]) {
  await copy(
    `node_modules/@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`,
    `public/ocr/lang/${language}.traineddata.gz`,
  );
}
await copy("node_modules/tesseract.js-core/LICENSE", "public/ocr/core/LICENSE.txt");
await copy("node_modules/tesseract.js/LICENSE.md", "public/ocr/LICENSE.txt");
await copy("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/pdfjs/pdf.worker.min.mjs");
for (const folder of ["wasm", "cmaps", "standard_fonts"]) {
  for (const filename of await readdir(`node_modules/pdfjs-dist/${folder}`)) {
    await copy(
      `node_modules/pdfjs-dist/${folder}/${filename}`,
      `public/pdfjs/${folder}/${filename}`,
    );
  }
}
await copy("node_modules/pdfjs-dist/LICENSE", "public/pdfjs/LICENSE.txt");
console.log("Prepared same-origin French/English OCR and PDF assets.");
