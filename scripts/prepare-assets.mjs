import { copyFile, cp, mkdir, readdir } from 'node:fs/promises';
const base=new URL('../',import.meta.url);
const into=file=>new URL('public/vendor/'+file,base);
const dep=file=>new URL('node_modules/'+file,base);
await mkdir(into('ocr/'),{recursive:true});
await mkdir(into('pdf/'),{recursive:true});
await Promise.all([
 ...['pdf.worker.min.mjs','pdf.renderer.min.mjs'].map(file=>copyFile(dep('pdfjs-dist/build/'+file),into('pdf/'+file))),
 ...['wasm','standard_fonts','cmaps'].map(dir=>cp(dep('pdfjs-dist/'+dir),into('pdf/'+dir),{recursive:true})),
 copyFile(dep('pdfjs-dist/LICENSE'),into('pdf/LICENSE')),
 copyFile(dep('tesseract.js/dist/worker.min.js'),into('ocr/worker.min.js')),
 copyFile(dep('tesseract.js/dist/worker.min.js.LICENSE.txt'),into('ocr/worker.min.js.LICENSE.txt')),
 copyFile(dep('tesseract.js-core/LICENSE'),into('ocr/LICENSE')),
 copyFile(dep('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'),into('ocr/eng.traineddata.gz')),
 ...((await readdir(dep('tesseract.js-core'))).filter(file=>file.endsWith('-lstm.wasm.js')).map(file=>copyFile(dep('tesseract.js-core/'+file),into('ocr/'+file)))),
]);
