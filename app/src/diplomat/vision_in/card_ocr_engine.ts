export type CardCropMode = 'TITLE_BAND' | 'FULL_IMAGE';

export interface CardOcrProgress {
  readonly statusPt: string;
  readonly progress: number; // 0..1
}

export interface PreprocessedCardImage {
  readonly previewDataUrl: string;
  readonly canvas: HTMLCanvasElement;
}

export interface CardOcrResult {
  readonly rawText: string;
  readonly confidence: number;
}

type LazyTesseractWorker = {
  recognize(image: HTMLCanvasElement | string): Promise<{
    readonly data: {
      readonly text: string;
      readonly confidence: number;
    };
  }>;
  terminate(): Promise<unknown>;
};

let cachedWorkerPromise: Promise<LazyTesseractWorker> | null = null;
let activeProgressHandler: ((progress: CardOcrProgress) => void) | null = null;

function translateTesseractStatus(status: string): string {
  switch (status) {
    case 'loading tesseract core':
      return 'Carregando motor OCR (WASM)...';
    case 'initializing tesseract':
      return 'Inicializando Tesseract...';
    case 'loading language traineddata':
      return 'Baixando/carregando dicionário inglês (cache offline)...';
    case 'initializing api':
      return 'Preparando reconhecedor de texto...';
    case 'recognizing text':
      return 'Lendo título da carta...';
    default:
      return 'Processando imagem...';
  }
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Falha ao carregar imagem da carta para OCR.'));
    img.src = dataUrl;
  });
}

function computeOtsuThreshold(histogram: Uint32Array, totalPixels: number): number {
  let sumAll = 0;
  for (let i = 0; i < 256; i += 1) {
    sumAll += i * histogram[i]!;
  }

  let sumBg = 0;
  let weightBg = 0;
  let maxBetweenVar = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t += 1) {
    weightBg += histogram[t]!;
    if (weightBg === 0) continue;
    const weightFg = totalPixels - weightBg;
    if (weightFg === 0) break;

    sumBg += t * histogram[t]!;
    const meanBg = sumBg / weightBg;
    const meanFg = (sumAll - sumBg) / weightFg;
    const diff = meanBg - meanFg;
    const betweenVar = weightBg * weightFg * diff * diff;
    if (betweenVar > maxBetweenVar) {
      maxBetweenVar = betweenVar;
      threshold = t;
    }
  }

  return threshold;
}

/**
 * Recorta a faixa do título (ou imagem inteira), escala para boa nitidez de OCR,
 * converte para tons de cinza e aplica binarização de Otsu com auto-inversão
 * de polaridade (garante texto preto sobre fundo branco mesmo em cartas escuras).
 */
export async function preprocessCardImageForOcr(
  photoDataUrl: string,
  cropMode: CardCropMode = 'TITLE_BAND',
  bandTopRatio = 0.08,
  bandHeightRatio = 0.24,
): Promise<PreprocessedCardImage> {
  const img = await loadImageElement(photoDataUrl);
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);

  const sx = cropMode === 'TITLE_BAND' ? Math.round(srcW * 0.05) : 0;
  const sw = cropMode === 'TITLE_BAND' ? Math.max(1, Math.round(srcW * 0.9)) : srcW;
  const clampedTop = Math.max(0, Math.min(0.85, bandTopRatio));
  const clampedHeight = Math.max(0.1, Math.min(1 - clampedTop, bandHeightRatio));
  const sy = cropMode === 'TITLE_BAND' ? Math.round(srcH * clampedTop) : 0;
  const sh =
    cropMode === 'TITLE_BAND'
      ? Math.max(1, Math.round(srcH * clampedHeight))
      : srcH;

  // Escala alvo confortável para Tesseract (nem minúsculo nem gigante)
  const desiredWidth = Math.min(1100, Math.max(720, sw));
  const scale = desiredWidth / sw;
  const dstW = Math.max(64, Math.round(sw * scale));
  const dstH = Math.max(32, Math.min(900, Math.round(sh * scale)));

  const canvas = document.createElement('canvas');
  canvas.width = dstW;
  canvas.height = dstH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dstW, dstH);

  const imgData = ctx.getImageData(0, 0, dstW, dstH);
  const data = imgData.data;
  const totalPixels = dstW * dstH;
  const gray = new Uint8Array(totalPixels);
  const histogram = new Uint32Array(256);

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4;
    const lum = Math.round(
      0.299 * data[idx]! + 0.587 * data[idx + 1]! + 0.114 * data[idx + 2]!,
    );
    gray[i] = lum;
    histogram[lum] = histogram[lum]! + 1;
  }

  const threshold = computeOtsuThreshold(histogram, totalPixels);

  // Mede luminância média da borda para detectar banners escuros com texto claro/dourado
  let borderSum = 0;
  let borderCount = 0;
  for (let x = 0; x < dstW; x += 1) {
    borderSum += gray[x]! + gray[(dstH - 1) * dstW + x]!;
    borderCount += 2;
  }
  for (let y = 1; y < dstH - 1; y += 1) {
    borderSum += gray[y * dstW]! + gray[y * dstW + (dstW - 1)]!;
    borderCount += 2;
  }
  const avgBorderLum = borderCount > 0 ? borderSum / borderCount : 255;
  const darkBackground = avgBorderLum < threshold;

  for (let i = 0; i < totalPixels; i += 1) {
    const isBright = gray[i]! >= threshold;
    // Texto sempre escuro (0) sobre fundo branco (255)
    const out = darkBackground ? (isBright ? 0 : 255) : isBright ? 255 : 0;
    const idx = i * 4;
    data[idx] = out;
    data[idx + 1] = out;
    data[idx + 2] = out;
    data[idx + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);

  return {
    previewDataUrl: canvas.toDataURL('image/png'),
    canvas,
  };
}

async function getOrCreateOcrWorker(): Promise<LazyTesseractWorker> {
  if (!cachedWorkerPromise) {
    cachedWorkerPromise = (async () => {
      const tesseract = await import('tesseract.js');
      const worker = await tesseract.createWorker('eng', 1, {
        logger: (msg) => {
          if (activeProgressHandler) {
            activeProgressHandler({
              statusPt: translateTesseractStatus(msg.status),
              progress: Number.isFinite(msg.progress) ? msg.progress : 0,
            });
          }
        },
      });
      return worker as unknown as LazyTesseractWorker;
    })().catch((err) => {
      cachedWorkerPromise = null;
      throw err;
    });
  }
  return cachedWorkerPromise;
}

/**
 * Executa OCR sob demanda (chunk lazy do tesseract.js).
 * Na 1ª execução online, o navegador faz cache do pacote 'eng' (~4 MB)
 * para funcionar offline nas partidas seguintes.
 */
export async function runLazyCardOcr(
  canvas: HTMLCanvasElement,
  onProgress?: (progress: CardOcrProgress) => void,
): Promise<CardOcrResult> {
  activeProgressHandler = onProgress ?? null;
  try {
    onProgress?.({
      statusPt: 'Carregando motor OCR sob demanda...',
      progress: 0.05,
    });
    const worker = await getOrCreateOcrWorker();
    const result = await worker.recognize(canvas);
    onProgress?.({
      statusPt: 'Leitura concluída!',
      progress: 1,
    });
    return {
      rawText: result.data.text.trim(),
      confidence: Math.round(result.data.confidence),
    };
  } finally {
    activeProgressHandler = null;
  }
}

export async function terminateCardOcrWorker(): Promise<void> {
  if (!cachedWorkerPromise) return;
  const current = cachedWorkerPromise;
  cachedWorkerPromise = null;
  try {
    const worker = await current;
    await worker.terminate();
  } catch {
    // noop
  }
}
