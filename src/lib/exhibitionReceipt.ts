const exhibitionReceiptCodes = new Set(['5837', '2746', '6924', '4176', '8352']);

export function matchesExhibitionReceipt(text: string) {
  const upper = text.toUpperCase();
  if (!upper.replace(/[^A-Z0-9]/g, '').includes('BATHDEMO')) return false;
  const codes = upper.matchAll(/\bPPODEUK[\s:.-]*(\d{4})\b/g);
  return Array.from(codes).some(([, code]) => exhibitionReceiptCodes.has(code));
}

export function exhibitionReceiptOcrPage(base64: string) {
  if (!base64 || base64.length > 7_000_000 || /[^A-Za-z0-9+/=]/.test(base64)) {
    throw new Error('사진을 읽지 못했어요. 영수증을 다시 찍어 주세요.');
  }
  const cdn = 'https://cdn.jsdelivr.net';
  return `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' ${cdn}; worker-src blob:; connect-src ${cdn}; img-src data: blob:">
<script src="${cdn}/npm/tesseract.js@6.0.1/dist/tesseract.min.js" integrity="sha384-r1ru3tcf6FhnCFR4B7pIFG+BhFF9LlFtz/P1y4pblWn3AGs9y3lBx5SKLNf4+rED" crossorigin="anonymous"></script>
<script>
(async () => {
  const send = (result) => window.ReactNativeWebView.postMessage(JSON.stringify(result));
  let worker;
  try {
    worker = await Tesseract.createWorker('eng', 1, {
      workerPath: '${cdn}/npm/tesseract.js@6.0.1/dist/worker.min.js',
      corePath: '${cdn}/npm/tesseract.js-core@6.1.2',
      langPath: '${cdn}/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
    });
    await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SPARSE_TEXT });
    const { data } = await worker.recognize('data:image/jpeg;base64,${base64}');
    send({ text: data.text });
  } catch {
    send({ error: true });
  } finally {
    if (worker) await worker.terminate();
  }
})();
</script>`;
}
