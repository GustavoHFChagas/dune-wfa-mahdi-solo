import type { GameController } from '../../controllers/game_controller';
import type {
  QuadCorners,
  VisionCalibrationThresholds,
} from '../../models/vision';
import type { BoardVisionScanWire } from '../../wire/vision_wire';

const WARP_W = 500;
const WARP_H = 350;
const BOARD_W = 1000;
const BOARD_H = 700;

export interface BoardWarpScanResult {
  readonly warpedPreviewUrl: string;
  readonly wirePayload: BoardVisionScanWire;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível decodificar a foto.'));
    img.src = src;
  });
}

/**
 * Executa warp projetivo (homografia inversa 3x3) da foto capturada para a vista
 * superior 500x350 de Arrakis e amostra as cores HSV dentro de cada um dos 101 polígonos.
 */
export async function scanBoardFromPhoto(
  imageDataUrl: string,
  normalizedQuad: QuadCorners,
  controller: GameController,
  thresholds: VisionCalibrationThresholds,
): Promise<BoardWarpScanResult> {
  const img = await loadHtmlImage(imageDataUrl);

  // Limita a resolução fonte para manter o processamento instantâneo no mobile Android
  const maxSrcDim = 1280;
  const scale = Math.min(1, maxSrcDim / Math.max(img.naturalWidth, img.naturalHeight));
  const srcW = Math.max(1, Math.round(img.naturalWidth * scale));
  const srcH = Math.max(1, Math.round(img.naturalHeight * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) {
    throw new Error('Contexto Canvas 2D indisponível neste dispositivo.');
  }
  srcCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcImageData = srcCtx.getImageData(0, 0, srcW, srcH);
  const srcData = srcImageData.data;

  // Homografia inversa: coordenadas do mapa retificado (WARP_W x WARP_H) -> coordenadas da foto (srcW x srcH)
  const dstQuad: QuadCorners = [
    { x: 0, y: 0 },
    { x: WARP_W, y: 0 },
    { x: WARP_W, y: WARP_H },
    { x: 0, y: WARP_H },
  ];
  const srcQuadPx: QuadCorners = [
    { x: normalizedQuad[0].x * srcW, y: normalizedQuad[0].y * srcH },
    { x: normalizedQuad[1].x * srcW, y: normalizedQuad[1].y * srcH },
    { x: normalizedQuad[2].x * srcW, y: normalizedQuad[2].y * srcH },
    { x: normalizedQuad[3].x * srcW, y: normalizedQuad[3].y * srcH },
  ];

  const invH = controller.solveVisionHomography(dstQuad, srcQuadPx);
  if (!invH) {
    throw new Error(
      'Cantos inválidos ou colineares — reposicione os 4 cantos do tabuleiro.',
    );
  }

  const warpCanvas = document.createElement('canvas');
  warpCanvas.width = WARP_W;
  warpCanvas.height = WARP_H;
  const warpCtx = warpCanvas.getContext('2d', { willReadFrequently: true });
  if (!warpCtx) {
    throw new Error('Falha ao alocar canvas de retificação.');
  }
  const warpImage = warpCtx.createImageData(WARP_W, WARP_H);
  const dstData = warpImage.data;

  const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = invH;

  for (let y = 0; y < WARP_H; y += 1) {
    for (let x = 0; x < WARP_W; x += 1) {
      const w = h6 * x + h7 * y + h8;
      const sx = Math.round((h0 * x + h1 * y + h2) / w);
      const sy = Math.round((h3 * x + h4 * y + h5) / w);
      const dstIdx = (y * WARP_W + x) * 4;
      if (sx >= 0 && sx < srcW && sy >= 0 && sy < srcH) {
        const srcIdx = (sy * srcW + sx) * 4;
        dstData[dstIdx] = srcData[srcIdx]!;
        dstData[dstIdx + 1] = srcData[srcIdx + 1]!;
        dstData[dstIdx + 2] = srcData[srcIdx + 2]!;
        dstData[dstIdx + 3] = 255;
      } else {
        dstData[dstIdx] = 20;
        dstData[dstIdx + 1] = 14;
        dstData[dstIdx + 2] = 10;
        dstData[dstIdx + 3] = 255;
      }
    }
  }
  warpCtx.putImageData(warpImage, 0, 0);

  // Amostra cada um dos 101 polígonos de Arrakis sobre a imagem retificada
  const areas = controller.getMapAreas();
  const scaleX = WARP_W / BOARD_W;
  const scaleY = WARP_H / BOARD_H;
  const samples = areas.map((area) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [px, py] of area.polygon) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    const xStart = Math.max(0, Math.floor(minX * scaleX));
    const xEnd = Math.min(WARP_W - 1, Math.ceil(maxX * scaleX));
    const yStart = Math.max(0, Math.floor(minY * scaleY));
    const yEnd = Math.min(WARP_H - 1, Math.ceil(maxY * scaleY));

    let totalPixels = 0;
    let harkonnenPixels = 0;
    let atreidesPixels = 0;

    for (let wy = yStart; wy <= yEnd; wy += 2) {
      const boardY = (wy + 0.5) / scaleY;
      for (let wx = xStart; wx <= xEnd; wx += 2) {
        const boardX = (wx + 0.5) / scaleX;
        if (!controller.isPointInPolygon({ x: boardX, y: boardY }, area.polygon)) {
          continue;
        }
        const idx = (wy * WARP_W + wx) * 4;
        const cls = controller.classifyVisionPixelRgb(
          dstData[idx]!,
          dstData[idx + 1]!,
          dstData[idx + 2]!,
          thresholds,
        );
        totalPixels += 1;
        if (cls === 'HARKONNEN') harkonnenPixels += 1;
        else if (cls === 'ATREIDES') atreidesPixels += 1;
      }
    }

    return {
      areaId: area.id,
      totalPixels,
      harkonnenPixels,
      atreidesPixels,
    };
  });

  return {
    warpedPreviewUrl: warpCanvas.toDataURL('image/jpeg', 0.85),
    wirePayload: { samples },
  };
}
