// Corre la comparación fuera del hilo principal para que la página no se trabe con dumps grandes.
import { compareSources } from '../engine/dump.js';

const readerFor = (file) => async (off, len) => new Uint8Array(await file.slice(off, off + len).arrayBuffer());

self.onmessage = async (e) => {
  const { fileA, fileB, opts } = e.data;
  try {
    let last = 0;
    const result = await compareSources({
      ...opts,
      sizeA: fileA.size, sizeB: fileB ? fileB.size : null,
      readA: readerFor(fileA), readB: fileB ? readerFor(fileB) : null,
      onProgress: (p) => { if (p - last >= 0.01 || p === 1) { last = p; self.postMessage({ type: 'progress', p }); } },
    });
    self.postMessage({ type: 'done', result });
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};
