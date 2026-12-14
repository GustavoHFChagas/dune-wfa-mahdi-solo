import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Eye,
  RefreshCw,
  ScanText,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import type { GameController } from '../../controllers/game_controller';
import type { GameSession, PrescienceId } from '../../models/game';
import type { CardScanFilter, CardVisionCandidate } from '../../models/vision';
import {
  captureVideoFrameToDataUrl,
  isCameraSupported,
  readImageFileToDataUrl,
  startCameraStream,
  stopCameraStream,
  type CameraFacingMode,
} from './camera_capture';
import {
  preprocessCardImageForOcr,
  runLazyCardOcr,
  type CardCropMode,
  type CardOcrProgress,
} from './card_ocr_engine';

export interface CardScannerPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onSessionUpdated: (next: GameSession) => void;
  readonly onClose: () => void;
}

export function CardScannerPanel({
  controller,
  session,
  onSessionUpdated,
  onClose,
}: CardScannerPanelProps) {
  const [filter, setFilter] = useState<CardScanFilter>('ALL');
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [cropMode, setCropMode] = useState<CardCropMode>('TITLE_BAND');
  const [bandTopPercent, setBandTopPercent] = useState<number>(8);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [preprocessedPreview, setPreprocessedPreview] = useState<string | null>(null);

  const [ocrRunning, setOcrRunning] = useState<boolean>(false);
  const [ocrProgress, setOcrProgress] = useState<CardOcrProgress | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [rawText, setRawText] = useState<string>('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  const analysis = useMemo(() => {
    if (!rawText.trim()) return null;
    return controller.matchVisionCardText({
      rawText,
      filter,
      maxResults: 3,
    });
  }, [controller, rawText, filter]);

  const activeCandidate: CardVisionCandidate | null = useMemo(() => {
    if (!analysis || analysis.candidates.length === 0) return null;
    if (selectedCandidateId) {
      const found = analysis.candidates.find((c) => c.id === selectedCandidateId);
      if (found) return found;
    }
    return analysis.candidates[0] ?? null;
  }, [analysis, selectedCandidateId]);

  const prescienceCatalog = useMemo(
    () => controller.getPrescienceCatalog(),
    [controller],
  );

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
          : 'Não foi possível acessar a câmera. Você pode enviar uma foto ou digitar parte do título abaixo.',
      );
    }
  }

  function handleStopCamera() {
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    setCameraActive(false);
  }

  async function runPreprocessAndOcr(
    sourceDataUrl: string,
    mode: CardCropMode = cropMode,
    topPct: number = bandTopPercent,
  ) {
    setOcrRunning(true);
    setOcrError(null);
    setActionFeedback(null);
    try {
      const prepared = await preprocessCardImageForOcr(
        sourceDataUrl,
        mode,
        topPct / 100,
        0.26,
      );
      setPreprocessedPreview(prepared.previewDataUrl);

      const ocr = await runLazyCardOcr(prepared.canvas, (prog) => {
        setOcrProgress(prog);
      });
      if (ocr.rawText) {
        setRawText(ocr.rawText);
        setSelectedCandidateId(null);
      } else {
        setOcrError(
          'OCR não detectou letras nítidas nessa faixa. Tente alternar para "Imagem Inteira", ajustar a posição ou corrigir o texto abaixo.',
        );
      }
    } catch (err) {
      setOcrError(
        err instanceof Error
          ? `OCR indisponível agora (${err.message}). Se estiver offline na 1ª vez, conecte-se uma vez para baixar o dicionário (4 MB) ou digite parte do título abaixo.`
          : 'Falha ao executar OCR. Você pode digitar parte do título da carta abaixo para matching instantâneo.',
      );
    } finally {
      setOcrRunning(false);
    }
  }

  function handleSnapAndScan() {
    if (!videoRef.current) return;
    const url = captureVideoFrameToDataUrl(videoRef.current);
    if (!url) {
      setCameraError('Aguarde a imagem da câmera estabilizar antes de capturar.');
      return;
    }
    handleStopCamera();
    setPhotoDataUrl(url);
    void runPreprocessAndOcr(url);
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setCameraError(null);
    setActionFeedback(null);
    try {
      const dataUrl = await readImageFileToDataUrl(file);
      handleStopCamera();
      setPhotoDataUrl(dataUrl);
      // Primeiro prepara o preview Otsu imediatamente; OCR roda em seguida
      const prepared = await preprocessCardImageForOcr(
        dataUrl,
        cropMode,
        bandTopPercent / 100,
        0.26,
      );
      setPreprocessedPreview(prepared.previewDataUrl);
      void runPreprocessAndOcr(dataUrl, cropMode, bandTopPercent);
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Falha ao ler arquivo de imagem.',
      );
    }
  }

  async function handleApplyBotCard(cardId: string) {
    const updated = await controller.applyBotCardExecution(cardId, session);
    onSessionUpdated(updated);
    setActionFeedback('Efeito da carta aplicado no Mapa e registrado no Histórico!');
  }

  async function handleRecordBotDiscard(deck: 'HARKONNEN' | 'CORRINO') {
    const updated = await controller.recordPlanningDiscard(session, deck);
    onSessionUpdated(updated);
    setActionFeedback(
      `Descarte registrado no deck ${deck === 'HARKONNEN' ? 'House Harkonnen' : 'Corrino Ally'}.`,
    );
  }

  async function handleRevealPrescience(cardId: PrescienceId) {
    const updated = await controller.addRevealedPrescience(session, cardId);
    onSessionUpdated(updated);
    setActionFeedback('Carta de Prescience adicionada à sua linha de reveladas!');
  }

  async function handleClaimPrescience(cardId: PrescienceId) {
    const updated = await controller.claimPrescience(session, cardId);
    onSessionUpdated(updated);
    setActionFeedback('Carta de Prescience reivindicada e marcadores avançados!');
  }

  const activeBotSpec =
    activeCandidate?.kind === 'BOT_PLANNING'
      ? controller.getBotPlanningCardById(activeCandidate.id)
      : undefined;
  const activeBotPreview = activeBotSpec
    ? controller.previewBotCardExecution(activeBotSpec.id, session)
    : null;
  const activeBotAlerts = activeBotSpec
    ? controller.getBotCardAlerts(activeBotSpec, session)
    : [];

  const activePrescienceSpec =
    activeCandidate?.kind === 'PRESCIENCE'
      ? prescienceCatalog.find((c) => c.id === activeCandidate.id)
      : undefined;
  const activePrescienceEval = activePrescienceSpec
    ? controller.evaluatePrescienceCard(activePrescienceSpec.id, session)
    : null;
  const isPrescienceRevealed = activePrescienceSpec
    ? session.atreides.revealedPrescience.includes(activePrescienceSpec.id)
    : false;
  const isPrescienceClaimed = activePrescienceSpec
    ? session.atreides.claimedPrescienceThisRound.includes(activePrescienceSpec.id)
    : false;

  return (
    <div className="space-y-4">
      {/* Filtro de Catálogo */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Todas (52)' },
              { id: 'BOT_PLANNING', label: 'Bot Planning (36)' },
              { id: 'PRESCIENCE', label: 'Prescience (16)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFilter(item.id);
                setSelectedCandidateId(null);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                filter === item.id
                  ? 'bg-amber-600 text-stone-950'
                  : 'border border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-700/60'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setCropMode('TITLE_BAND')}
            className={`rounded-lg px-2 py-1 font-semibold ${
              cropMode === 'TITLE_BAND'
                ? 'bg-stone-800 text-amber-200 border border-amber-700/60'
                : 'text-stone-400 border border-stone-800'
            }`}
          >
            Faixa do Título
          </button>
          <button
            type="button"
            onClick={() => setCropMode('FULL_IMAGE')}
            className={`rounded-lg px-2 py-1 font-semibold ${
              cropMode === 'FULL_IMAGE'
                ? 'bg-stone-800 text-amber-200 border border-amber-700/60'
                : 'text-stone-400 border border-stone-800'
            }`}
          >
            Imagem Inteira
          </button>
        </div>
      </div>

      {/* Área da Câmera / Foto da Carta */}
      <div className="rounded-xl border border-stone-800 bg-stone-950 overflow-hidden aspect-video relative flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
        />
        {!cameraActive && photoDataUrl && (
          <img
            src={photoDataUrl}
            alt="Foto da carta capturada"
            className="w-full h-full object-contain"
          />
        )}
        {!cameraActive && !photoDataUrl && (
          <div className="p-5 text-center space-y-2">
            <ScanText className="h-9 w-9 text-amber-500/70 mx-auto" />
            <p className="text-xs text-stone-300 max-w-md">
              Aponte a câmera para o título de qualquer <strong>Bot Planning Card</strong> (36) ou <strong>Prescience Card</strong> (16), envie uma foto ou digite parte do nome abaixo.
            </p>
            <p className="text-[11px] text-stone-500">
              Motor OCR lazy (<code>tesseract.js</code>) — na 1ª leitura baixa ~4 MB do pacote <code>eng</code> e guarda em cache offline.
            </p>
          </div>
        )}

        {/* Moldura guia da Faixa do Título */}
        {cropMode === 'TITLE_BAND' && (cameraActive || photoDataUrl) && (
          <div
            className="pointer-events-none absolute inset-x-[5%] rounded-lg border-2 border-dashed border-amber-400/90 bg-amber-500/10 flex items-end justify-end p-1"
            style={{
              top: `${bandTopPercent}%`,
              height: '26%',
            }}
          >
            <span className="rounded bg-stone-950/85 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
              Faixa do Título (OCR)
            </span>
          </div>
        )}
      </div>

      {cropMode === 'TITLE_BAND' && photoDataUrl && (
        <label className="flex items-center gap-3 rounded-xl border border-stone-800 bg-stone-950/70 px-3 py-2 text-[11px] text-stone-300">
          <span className="shrink-0 font-semibold text-amber-200">
            Altura da faixa ({bandTopPercent}%)
          </span>
          <input
            type="range"
            min={0}
            max={65}
            step={2}
            value={bandTopPercent}
            onChange={(e) => setBandTopPercent(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </label>
      )}

      {cameraError && (
        <p className="rounded-xl border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-200">
          {cameraError}
        </p>
      )}

      {/* Botões de Captura / Upload / Re-OCR */}
      <div className="flex flex-wrap items-center gap-2">
        {isCameraSupported() && !cameraActive && (
          <button
            type="button"
            onClick={() => void handleStartCamera(facingMode)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
          >
            <Camera className="h-4 w-4" />
            Ativar Câmera
          </button>
        )}
        {cameraActive && (
          <>
            <button
              type="button"
              onClick={handleSnapAndScan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-500"
            >
              <ScanText className="h-4 w-4" />
              Capturar & Ler Título
            </button>
            <button
              type="button"
              onClick={() => {
                const nextFacing: CameraFacingMode =
                  facingMode === 'environment' ? 'user' : 'environment';
                setFacingMode(nextFacing);
                void handleStartCamera(nextFacing);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200"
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
          aria-label="Enviar foto da carta"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleFileUpload(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/60 bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-900/40"
        >
          <Upload className="h-4 w-4" />
          Enviar Foto da Carta
        </button>

        {photoDataUrl && (
          <button
            type="button"
            disabled={ocrRunning}
            onClick={() => void runPreprocessAndOcr(photoDataUrl, cropMode, bandTopPercent)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${ocrRunning ? 'animate-spin' : ''}`} />
            Reprocessar OCR
          </button>
        )}
      </div>

      {/* Preview binarizado (Otsu) + Progresso OCR */}
      {(preprocessedPreview || ocrRunning) && (
        <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-amber-200">
              Recorte Pré-processado (Contraste Otsu)
            </span>
            {ocrRunning && ocrProgress && (
              <span className="text-amber-300 font-semibold">
                {ocrProgress.statusPt} ({Math.round(ocrProgress.progress * 100)}%)
              </span>
            )}
          </div>
          {ocrRunning && (
            <div className="h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-200"
                style={{
                  width: `${Math.max(8, Math.round((ocrProgress?.progress ?? 0.1) * 100))}%`,
                }}
              />
            </div>
          )}
          {preprocessedPreview && (
            <img
              src={preprocessedPreview}
              alt="Recorte binarizado da faixa do título"
              className="max-h-24 w-full object-contain rounded-lg border border-stone-800 bg-white"
            />
          )}
        </div>
      )}

      {ocrError && (
        <p className="rounded-xl border border-amber-700/60 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
          {ocrError}
        </p>
      )}

      {/* Campo de texto OCR editável (Human-in-the-Loop + Fallback 100% Offline) */}
      <div className="space-y-1.5">
        <label
          htmlFor="vision-card-ocr-input"
          className="block text-[11px] font-bold uppercase tracking-wider text-stone-400"
        >
          Texto OCR reconhecido (editável — matching fuzzy instantâneo)
        </label>
        <input
          id="vision-card-ocr-input"
          type="text"
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            setSelectedCandidateId(null);
            setActionFeedback(null);
          }}
          placeholder="Ex.: Sandmasters, Beloved Feyd-Rautha, Paul Drinks the Water of Life..."
          className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
        />
      </div>

      {/* Top-3 Candidatas */}
      {analysis && analysis.candidates.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-amber-200">
              Top-3 Cartas Correspondentes
            </span>
            <span className="text-stone-400">
              Normalizado: <code className="text-stone-300">{analysis.normalizedText}</code>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {analysis.candidates.map((cand) => {
              const isSelected = activeCandidate?.id === cand.id;
              const badgeClass =
                cand.confidence >= 80
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                  : cand.confidence >= 55
                    ? 'bg-amber-950/80 text-amber-300 border-amber-700/70'
                    : 'bg-stone-900 text-stone-400 border-stone-700';

              return (
                <button
                  key={`${cand.kind}-${cand.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedCandidateId(cand.id);
                    setActionFeedback(null);
                  }}
                  className={`rounded-xl border p-2.5 text-left transition space-y-1 ${
                    isSelected
                      ? 'border-amber-500 bg-amber-950/35 ring-1 ring-amber-500/40'
                      : 'border-stone-800 bg-stone-950/70 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 truncate">
                      {cand.kind === 'PRESCIENCE'
                        ? 'Prescience'
                        : cand.deck === 'CORRINO'
                          ? 'Corrino Ally'
                          : 'House Harkonnen'}
                    </span>
                    <span
                      className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold dune-tech ${badgeClass}`}
                    >
                      {cand.confidence}%
                    </span>
                  </div>
                  <p className="text-xs font-bold text-amber-100 leading-tight">
                    {cand.titleEn}
                  </p>
                  <p className="text-[11px] text-stone-400 line-clamp-2">
                    {cand.subtitlePt}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detalhes + Ação 1-Toque da Carta Selecionada */}
          {activeBotSpec && (
            <div className="rounded-xl border border-amber-800/60 bg-stone-950/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                    {activeBotSpec.deck === 'CORRINO'
                      ? 'Corrino Ally Planning Card'
                      : 'House Harkonnen Planning Card'}
                  </span>
                  <h3 className="text-sm font-bold text-amber-100 dune-title">
                    {activeBotSpec.nameEn}
                  </h3>
                </div>
                <span className="rounded-lg border border-amber-700/60 bg-amber-950/60 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                  Confiança {activeCandidate?.confidence}%
                </span>
              </div>

              <p className="text-[11px] italic text-stone-400 border-l-2 border-stone-700 pl-2">
                &ldquo;{activeBotSpec.printedTextEn}&rdquo;
              </p>

              {activeBotAlerts.length > 0 && (
                <div className="space-y-1">
                  {activeBotAlerts.map((alert) => (
                    <p
                      key={alert}
                      className="flex items-start gap-1.5 rounded-lg border border-amber-700/50 bg-amber-950/40 px-2.5 py-1.5 text-[11px] text-amber-200"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{alert}</span>
                    </p>
                  ))}
                </div>
              )}

              <ol className="list-decimal list-inside space-y-1 text-xs text-stone-200">
                {activeBotSpec.soloStepsPt.map((stepText) => (
                  <li key={stepText}>{stepText}</li>
                ))}
              </ol>

              {activeBotPreview && (
                <div className="rounded-lg border border-emerald-800/60 bg-emerald-950/30 px-3 py-2 text-[11px] text-emerald-200 space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Wand2 className="h-3.5 w-3.5" />
                    Prévia da Execução Automática no Mapa:
                  </p>
                  <p>{activeBotPreview.summaryPt}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeBotPreview?.canAutoApply && (
                  <button
                    type="button"
                    onClick={() => void handleApplyBotCard(activeBotSpec.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-500"
                  >
                    <Wand2 className="h-4 w-4" />
                    Aplicar Efeito no Mapa
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleRecordBotDiscard(activeBotSpec.deck)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:border-amber-700/60"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  Registrar Descarte ({activeBotSpec.deck === 'CORRINO' ? 'Corrino' : 'Harkonnen'})
                </button>
              </div>
            </div>
          )}

          {activePrescienceSpec && activePrescienceEval && (
            <div className="rounded-xl border border-emerald-800/60 bg-stone-950/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Atreides Prescience Card
                  </span>
                  <h3 className="text-sm font-bold text-amber-100 dune-title">
                    {activePrescienceSpec.titleEn}
                  </h3>
                </div>
                <span className="rounded-lg border border-emerald-700/60 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                  Confiança {activeCandidate?.confidence}%
                </span>
              </div>

              <p className="text-[11px] italic text-stone-400 border-l-2 border-emerald-800/70 pl-2">
                &ldquo;{activePrescienceSpec.textEn}&rdquo;
              </p>

              <p className="text-xs text-stone-200">{activePrescienceSpec.summaryPt}</p>

              <p
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                  activePrescienceEval.status === 'MET'
                    ? 'border-emerald-700/70 bg-emerald-950/50 text-emerald-200'
                    : 'border-stone-800 bg-stone-900/70 text-stone-300'
                }`}
              >
                Status no mapa: {activePrescienceEval.reasonPt}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!isPrescienceRevealed && !isPrescienceClaimed && (
                  <button
                    type="button"
                    onClick={() => void handleRevealPrescience(activePrescienceSpec.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-500"
                  >
                    <Eye className="h-4 w-4" />
                    Adicionar às Reveladas
                  </button>
                )}
                {isPrescienceRevealed && !isPrescienceClaimed && (
                  <button
                    type="button"
                    onClick={() => void handleClaimPrescience(activePrescienceSpec.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                  >
                    <Check className="h-4 w-4" />
                    Reivindicar Prescience
                  </button>
                )}
                {isPrescienceClaimed && (
                  <span className="rounded-lg border border-emerald-800/60 bg-emerald-950/40 px-3 py-1.5 text-xs font-bold text-emerald-300">
                    Carta já reivindicada nesta partida
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {actionFeedback && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-700/70 bg-emerald-950/60 px-3 py-2 text-xs font-semibold text-emerald-200">
          <span className="flex items-center gap-1.5">
            <Check className="h-4 w-4 shrink-0" />
            {actionFeedback}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-emerald-600/60 bg-emerald-900/60 px-2.5 py-1 text-[11px] font-bold text-emerald-100 hover:bg-emerald-800/60"
          >
            Concluir
          </button>
        </div>
      )}
    </div>
  );
}
