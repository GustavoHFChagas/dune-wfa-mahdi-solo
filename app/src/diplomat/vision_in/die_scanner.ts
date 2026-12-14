import { DIE_PATCH_SIZE } from '../../models/vision';

export interface ExtractedDiePatch {
  /** 256 valores de luminância [0..255] em grade 16x16 */
  readonly patch: readonly number[];
  /** Miniatura 64x64 em tons de cinza para visualização e confirmação humana */
  readonly previewDataUrl: string;
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Falha ao carregar imagem do dado físico.'));
    img.src = dataUrl;
  });
}

/**
 * Recorta o quadrado central onde o Action Die foi enquadrado, converte para tons de cinza
 * e reamostra para o descritor compacto 16x16 (256 floats) usado pela correlação NCC.
 *
 * Para imagens retangulares da câmera (16:9 / 4:3), recorta 56% do menor lado (alinhado com
 * o quadrado guia exibido na tela). Para imagens já quadradas (upload recortado), usa 88%
 * central para preservar todo o símbolo sem as bordas arredondadas do dado.
 */
export async function extractDiePatchFromPhoto(
  photoDataUrl: string,
  overrideSquareFraction?: number,
): Promise<ExtractedDiePatch> {
  const img = await loadImageElement(photoDataUrl);
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const minSide = Math.min(srcW, srcH);
  const isNearSquare =
    Math.abs(srcW - srcH) / Math.max(srcW, srcH) < 0.08;

  const fraction =
    overrideSquareFraction ?? (isNearSquare ? 0.88 : 0.56);
  const side = Math.max(8, Math.round(minSide * fraction));
  const sx = Math.round((srcW - side) / 2);
  const sy = Math.round((srcH - side) / 2);

  // 1) Gera preview 64x64 nítido em tons de cinza para o usuário ver o recorte exato
  const previewSize = 64;
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = previewSize;
  previewCanvas.height = previewSize;
  const previewCtx = previewCanvas.getContext('2d', {
    willReadFrequently: true,
  });
  if (!previewCtx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }
  previewCtx.imageSmoothingEnabled = true;
  previewCtx.drawImage(img, sx, sy, side, side, 0, 0, previewSize, previewSize);

  const previewData = previewCtx.getImageData(0, 0, previewSize, previewSize);
  const pBuf = previewData.data;
  for (let i = 0; i < pBuf.length; i += 4) {
    const lum = Math.round(
      0.299 * pBuf[i]! + 0.587 * pBuf[i + 1]! + 0.114 * pBuf[i + 2]!,
    );
    pBuf[i] = lum;
    pBuf[i + 1] = lum;
    pBuf[i + 2] = lum;
    pBuf[i + 3] = 255;
  }
  previewCtx.putImageData(previewData, 0, 0);
  const previewDataUrl = previewCanvas.toDataURL('image/png');

  // 2) Reamostra para 16x16 (256 valores) para o matching NCC invariante a rotação
  const patchCanvas = document.createElement('canvas');
  patchCanvas.width = DIE_PATCH_SIZE;
  patchCanvas.height = DIE_PATCH_SIZE;
  const patchCtx = patchCanvas.getContext('2d', { willReadFrequently: true });
  if (!patchCtx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }
  patchCtx.imageSmoothingEnabled = true;
  patchCtx.drawImage(
    previewCanvas,
    0,
    0,
    previewSize,
    previewSize,
    0,
    0,
    DIE_PATCH_SIZE,
    DIE_PATCH_SIZE,
  );

  const patchData = patchCtx.getImageData(
    0,
    0,
    DIE_PATCH_SIZE,
    DIE_PATCH_SIZE,
  ).data;
  const patch: number[] = new Array<number>(DIE_PATCH_SIZE * DIE_PATCH_SIZE);
  for (let i = 0; i < patch.length; i += 1) {
    patch[i] = patchData[i * 4]!;
  }

  return {
    patch,
    previewDataUrl,
  };
}
