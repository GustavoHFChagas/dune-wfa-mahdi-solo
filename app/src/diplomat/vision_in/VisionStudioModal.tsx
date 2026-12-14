import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Dices,
  Map as MapIcon,
  RefreshCw,
  RotateCcw,
  ScanLine,
  ScanText,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import type { GameController } from '../../controllers/game_controller';
import type { GameSession } from '../../models/game';
import {
  DEFAULT_BOARD_QUAD,
  DEFAULT_VISION_THRESHOLDS,
  type BoardVisionAnalysis,
  type Point2D,
  type QuadCorners,
  type VisionCalibrationThresholds,
} from '../../models/vision';
import { scanBoardFromPhoto } from './board_scanner';
import {
  captureVideoFrameToDataUrl,
  isCameraSupported,
  readImageFileToDataUrl,
  startCameraStream,
  stopCameraStream,
  type CameraFacingMode,
} from './camera_capture';
import { CardScannerPanel } from './CardScannerPanel';
import { DieScannerPanel } from './DieScannerPanel';
import { loadSavedBoardQuad, saveBoardQuad } from './vision_prefs';

export type VisionStudioMode = 'BOARD' | 'CARD' | 'DIE';

export interface VisionStudioModalProps {
  readonly open: boolean;
  readonly initialMode?: VisionStudioMode | undefined;
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onClose: () => void;
  readonly onSessionUpdated: (next: GameSession) => void;
}

type StudioStep = 'CAPTURE' | 'ALIGN' | 'REVIEW';

const CORNER_LABELS = ['SE (Topo-Esq)', 'SD (Topo-Dir)', 'ID (Base-Dir)', 'IE (Base-Esq)'] as const;

export function VisionStudioModal({
  open,
  initialMode = 'BOARD',
  controller,
  session,
  onClose,
  onSessionUpdated,
}: VisionStudioModalProps) {
  const [studioMode, setStudioMode] = useState<VisionStudioMode>(initialMode);
  const [step, setStep] = useState<StudioStep>('CAPTURE');
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [quad, setQuad] = useState<QuadCorners>(() => loadSavedBoardQuad());
  const [draggingCorner, setDraggingCorner] = useState<number | null>(null);
  const [thresholds, setThresholds] = useState<VisionCalibrationThresholds>(
    DEFAULT_VISION_THRESHOLDS,
  );
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [warpedPreviewUrl, setWarpedPreviewUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<BoardVisionAnalysis | null>(null);
  const [approvedIds, setApprovedIds] = useState<readonly string[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const alignContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const areas = useMemo(() => controller.getMapAreas(), [controller]);

  useEffect(() => {
    if (open) {
      setStudioMode(initialMode);
    } else {
      stopCameraStream(streamRef.current);
      streamRef.current = null;
      setCameraActive(false);
    }
    return () => {
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, [open, initialMode]);

  if (!open) return null;

  async function handleStartCamera(targetFacing: CameraFacingMode = facingMode) {
    setCameraError(null);
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    try {
      const stream = await startCameraStream(targetFacing);
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Não foi possível acessar a câmera. Você pode enviar uma foto da galeria abaixo.',
      );
    }
  }

  function handleStopCamera() {
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    setCameraActive(false);
  }

  function handleSnapPhoto() {
    if (!videoRef.current) return;
    const url = captureVideoFrameToDataUrl(videoRef.current);
    if (!url) {
      setCameraError('A câmera ainda está inicializando — tente novamente.');
      return;
    }
    handleStopCamera();
    setPhotoDataUrl(url);
    setScanError(null);
    setStep('ALIGN');
  }

  async function handleUploadFile(file: File | undefined) {
    if (!file) return;
    handleStopCamera();
    setCameraError(null);
    setScanError(null);
    try {
      const url = await readImageFileToDataUrl(file);
      setPhotoDataUrl(url);
      setStep('ALIGN');
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Erro ao carregar arquivo de imagem.',
      );
    }
  }

  function updateCornerFromPointer(clientX: number, clientY: number, index: number) {
    const box = alignContainerRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return;
    const nx = Math.max(0.01, Math.min(0.99, (clientX - box.left) / box.width));
    const ny = Math.max(0.01, Math.min(0.99, (clientY - box.top) / box.height));
    setQuad((prev) => {
      const mutable: [Point2D, Point2D, Point2D, Point2D] = [
        prev[0],
        prev[1],
        prev[2],
        prev[3],
      ];
      mutable[index] = { x: nx, y: ny };
      saveBoardQuad(mutable);
      return mutable;
    });
  }

  async function runBoardScan(activeThresholds: VisionCalibrationThresholds = thresholds) {
    if (!photoDataUrl) return;
    setScanning(true);
    setScanError(null);
    try {
      saveBoardQuad(quad);
      const res = await scanBoardFromPhoto(
        photoDataUrl,
        quad,
        controller,
        activeThresholds,
      );
      const boardAnalysis = controller.analyzeVisionBoardScan(
        res.wirePayload,
        session,
        activeThresholds,
      );
      if (!boardAnalysis) {
        setScanError('Falha ao validar amostra de visão (schema Zod).');
        return;
      }
      setWarpedPreviewUrl(res.warpedPreviewUrl);
      setAnalysis(boardAnalysis);
      // Pré-seleciona adições por padrão (remoções ficam desmarcadas para evitar apagar peças ocultas sem querer!)
      setApprovedIds(
        boardAnalysis.proposals
          .filter((p) => p.action === 'ADD_HARKONNEN' || p.action === 'ADD_ATREIDES')
          .map((p) => p.id),
      );
      setStep('REVIEW');
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Erro ao processar foto do tabuleiro.',
      );
    } finally {
      setScanning(false);
    }
  }

  function toggleProposal(id: string) {
    setApprovedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleApplyApproved() {
    if (!analysis || approvedIds.length === 0) return;
    const updated = await controller.applyVisionBoardProposals(
      session,
      analysis,
      approvedIds,
    );
    onSessionUpdated(updated);
    onClose();
  }

  const detectedHarkSet = new Set(analysis?.detectedHarkonnenAreaIds ?? []);
  const detectedAtrSet = new Set(analysis?.detectedAtreidesAreaIds ?? []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Scanner de Tabuleiro por Câmera (V2)"
    >
      <div className="dune-card w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-800/50 bg-stone-950/90 px-4 py-3">
          <div className="flex items-center gap-2 text-amber-300">
            <Camera className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-bold dune-title text-amber-100">
                {studioMode === 'BOARD'
                  ? 'V2 · Scanner de Tabuleiro (101 Áreas Offline)'
                  : studioMode === 'CARD'
                    ? 'V2 · Scanner de Cartas Físicas (OCR + Fuzzy Match)'
                    : 'V2 · Scanner de Action Die Harkonnen (Few-Shot NCC)'}
              </h2>
              <p className="text-[11px] text-stone-400">
                {studioMode === 'BOARD'
                  ? 'Homografia 3×3 + detecção HSV das peças vermelhas (Harkonnen) e verdes (Atreides).'
                  : studioMode === 'CARD'
                    ? 'Lê o título das 36 Bot Planning Cards e 16 Prescience Cards com aplicação em 1 toque.'
                    : 'Calibração Few-Shot 16×16 na mesa com correlação NCC invariante a rotação (0°/90°/180°/270°).'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Scanner de Câmera"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Seletor de Modo do Vision Studio */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-stone-800 bg-stone-950/90 px-4 py-2 text-[11px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setStudioMode('BOARD');
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 px-2 transition ${
              studioMode === 'BOARD'
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-700/60'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Tabuleiro</span>
          </button>
          <button
            type="button"
            onClick={() => {
              handleStopCamera();
              setStudioMode('CARD');
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 px-2 transition ${
              studioMode === 'CARD'
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-700/60'
            }`}
          >
            <ScanText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Carta (OCR)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              handleStopCamera();
              setStudioMode('DIE');
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 px-2 transition ${
              studioMode === 'DIE'
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-700/60'
            }`}
          >
            <Dices className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Dado (NCC)</span>
          </button>
        </div>

        {/* Stepper do Tabuleiro */}
        {studioMode === 'BOARD' && (
          <div className="grid grid-cols-3 gap-1.5 border-b border-stone-800 bg-stone-950/70 px-4 py-2 text-[11px] font-bold">
            {(
              [
                { id: 'CAPTURE', label: '1. Capturar Foto' },
                { id: 'ALIGN', label: '2. Alinhar 4 Cantos' },
                { id: 'REVIEW', label: '3. Revisar & Aplicar' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={
                  (s.id === 'ALIGN' && !photoDataUrl) ||
                  (s.id === 'REVIEW' && !analysis)
                }
                onClick={() => setStep(s.id)}
                className={`rounded-lg py-1.5 px-2 text-center transition disabled:opacity-40 ${
                  step === s.id
                    ? 'bg-amber-600 text-stone-950'
                    : 'border border-stone-800 bg-stone-900 text-stone-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto p-4 space-y-4">
          {studioMode === 'CARD' && (
            <CardScannerPanel
              controller={controller}
              session={session}
              onSessionUpdated={onSessionUpdated}
              onClose={onClose}
            />
          )}

          {studioMode === 'DIE' && (
            <DieScannerPanel
              controller={controller}
              session={session}
              onSessionUpdated={onSessionUpdated}
              onClose={onClose}
            />
          )}

          {studioMode === 'BOARD' && step === 'CAPTURE' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-stone-800 bg-stone-950 overflow-hidden aspect-video relative flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && (
                  <div className="p-6 text-center space-y-2">
                    <Camera className="h-10 w-10 text-amber-500/70 mx-auto" />
                    <p className="text-xs text-stone-300 max-w-sm">
                      Ative a câmera traseira para fotografar o tabuleiro de Arrakis de cima, ou envie uma foto da galeria / arquivo (funciona 100% offline).
                    </p>
                  </div>
                )}
              </div>

              {cameraError && (
                <p className="rounded-xl border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                  {cameraError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {isCameraSupported() && !cameraActive && (
                  <button
                    type="button"
                    onClick={() => void handleStartCamera(facingMode)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-stone-950 hover:bg-amber-500"
                  >
                    <Camera className="h-4 w-4" />
                    Ativar Câmera
                  </button>
                )}

                {cameraActive && (
                  <>
                    <button
                      type="button"
                      onClick={handleSnapPhoto}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-stone-950 hover:bg-emerald-500"
                    >
                      <ScanLine className="h-4 w-4" />
                      Capturar Foto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next =
                          facingMode === 'environment' ? 'user' : 'environment';
                        setFacingMode(next);
                        void handleStartCamera(next);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2.5 text-xs font-semibold text-stone-200 hover:bg-stone-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Trocar Câmera
                    </button>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Enviar foto do tabuleiro"
                  onChange={(e) => void handleUploadFile(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/70 bg-amber-950/50 px-4 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-900/60"
                >
                  <Upload className="h-4 w-4" />
                  Enviar Foto / Galeria
                </button>
              </div>
            </div>
          )}

          {studioMode === 'BOARD' && step === 'ALIGN' && photoDataUrl && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-stone-300">
                  Arraste os <strong>4 círculos dourados</strong> para os 4 cantos externos do tabuleiro físico (salvos automaticamente neste aparelho).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuad(DEFAULT_BOARD_QUAD);
                    saveBoardQuad(DEFAULT_BOARD_QUAD);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  Resetar Cantos
                </button>
              </div>

              <div
                ref={alignContainerRef}
                onPointerMove={(e) => {
                  if (draggingCorner !== null) {
                    updateCornerFromPointer(e.clientX, e.clientY, draggingCorner);
                  }
                }}
                onPointerUp={() => setDraggingCorner(null)}
                onPointerLeave={() => setDraggingCorner(null)}
                className="relative rounded-xl border border-amber-800/60 bg-stone-950 overflow-hidden touch-none select-none"
              >
                <img
                  src={photoDataUrl}
                  alt="Foto do tabuleiro para alinhamento"
                  className="block w-full h-auto max-h-[52dvh] object-contain mx-auto pointer-events-none"
                />
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <polygon
                    points={quad
                      .map((p) => `${(p.x * 100).toFixed(2)},${(p.y * 100).toFixed(2)}`)
                      .join(' ')}
                    fill="rgba(245, 158, 11, 0.1)"
                    stroke="#fbbf24"
                    strokeWidth="0.6"
                    strokeDasharray="1.5 1"
                  />
                </svg>

                {quad.map((pt, idx) => (
                  <button
                    key={CORNER_LABELS[idx]}
                    type="button"
                    aria-label={`Canto ${CORNER_LABELS[idx]}`}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDraggingCorner(idx);
                    }}
                    style={{
                      left: `${pt.x * 100}%`,
                      top: `${pt.y * 100}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full border-2 border-amber-200 bg-amber-600/90 text-[10px] font-black text-stone-950 shadow-lg cursor-grab active:cursor-grabbing flex items-center justify-center"
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              {scanError && (
                <p className="rounded-xl border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                  {scanError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep('CAPTURE')}
                  className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200"
                >
                  Trocar Foto
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => void runBoardScan()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500 disabled:opacity-50"
                >
                  <ScanLine className="h-4 w-4" />
                  {scanning
                    ? 'Analisando 101 áreas...'
                    : 'Analisar Tabuleiro (101 Áreas)'}
                </button>
              </div>
            </div>
          )}

          {studioMode === 'BOARD' && step === 'REVIEW' && analysis && warpedPreviewUrl && (
            <div className="space-y-3">
              {/* Preview retificado com overlay dos polígonos detectados */}
              <div className="relative rounded-xl border border-amber-800/60 bg-stone-950 overflow-hidden">
                <img
                  src={warpedPreviewUrl}
                  alt="Tabuleiro retificado"
                  className="block w-full h-auto"
                />
                <svg
                  viewBox="0 0 1000 700"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {areas.map((area) => {
                    const isHark = detectedHarkSet.has(area.id);
                    const isAtr = detectedAtrSet.has(area.id);
                    if (!isHark && !isAtr) return null;
                    const points = area.polygon
                      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
                      .join(' ');
                    return (
                      <polygon
                        key={area.id}
                        points={points}
                        fill={
                          isHark && isAtr
                            ? 'rgba(245, 158, 11, 0.45)'
                            : isHark
                              ? 'rgba(220, 38, 38, 0.42)'
                              : 'rgba(16, 185, 129, 0.42)'
                        }
                        stroke={isHark ? '#fca5a5' : '#6ee7b7'}
                        strokeWidth="2.5"
                      />
                    );
                  })}
                </svg>
              </div>

              {/* Calibração rápida de luz/saturação */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Calibração de Iluminação ({analysis.detectedHarkonnenAreaIds.length} Hark ·{' '}
                    {analysis.detectedAtreidesAreaIds.length} Atr detectadas)
                  </span>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => void runBoardScan(thresholds)}
                    className="rounded-lg border border-amber-700/70 bg-amber-950/60 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-900/60"
                  >
                    Reanalisar Foto
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-stone-300">
                  <label className="space-y-1">
                    <div className="flex justify-between">
                      <span>Saturação mín. do plástico</span>
                      <strong className="text-amber-300 dune-tech">
                        {Math.round(thresholds.minSaturation * 100)}%
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={65}
                      value={Math.round(thresholds.minSaturation * 100)}
                      onChange={(e) =>
                        setThresholds((prev) => ({
                          ...prev,
                          minSaturation: Number(e.target.value) / 100,
                        }))
                      }
                      className="w-full accent-amber-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between">
                      <span>Cobertura mín. por área</span>
                      <strong className="text-amber-300 dune-tech">
                        {(thresholds.minCoverageRatio * 100).toFixed(1)}%
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={120}
                      value={Math.round(thresholds.minCoverageRatio * 1000)}
                      onChange={(e) =>
                        setThresholds((prev) => ({
                          ...prev,
                          minCoverageRatio: Number(e.target.value) / 1000,
                        }))
                      }
                      className="w-full accent-amber-500"
                    />
                  </label>
                </div>
              </div>

              {/* Lista Human-in-the-Loop de alterações sugeridas */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-amber-100">
                  Alterações sugeridas ({analysis.proposals.length}) — revise antes de aplicar:
                </p>
                {analysis.proposals.length === 0 ? (
                  <p className="rounded-xl border border-stone-800 bg-stone-950/70 p-3 text-xs text-stone-400">
                    Nenhuma diferença encontrada entre a foto e o estado atual do mapa! Ajuste os sliders acima se a iluminação da sala estiver muito quente ou fraca.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {analysis.proposals.map((prop) => {
                      const checked = approvedIds.includes(prop.id);
                      const isHark = prop.action.includes('HARKONNEN');
                      return (
                        <label
                          key={prop.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer ${
                            checked
                              ? isHark
                                ? 'border-red-700/70 bg-red-950/35 text-red-100'
                                : 'border-emerald-700/70 bg-emerald-950/35 text-emerald-100'
                              : 'border-stone-800 bg-stone-950/60 text-stone-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProposal(prop.id)}
                              className="h-4 w-4 accent-amber-500 shrink-0"
                            />
                            <span className="truncate">{prop.summaryPt}</span>
                          </div>
                          <span className="text-[10px] font-bold dune-tech shrink-0 text-amber-300">
                            {Math.round(prop.confidence * 100)}%
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('ALIGN')}
                  className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200"
                >
                  Ajustar Cantos
                </button>
                <button
                  type="button"
                  disabled={approvedIds.length === 0}
                  onClick={() => void handleApplyApproved()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-500 disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  Aplicar {approvedIds.length} alteração(ões) no Mapa
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
