import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Dices,
  RefreshCw,
  RotateCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ACTION_DIE_LABELS } from '../../adapters/labels_adapter';
import type { GameController } from '../../controllers/game_controller';
import {
  ALL_ACTION_DIE_FACES,
  MAX_SPENT_DICE_PER_FACE,
  type ActionDieFace,
  type GameSession,
} from '../../models/game';
import type {
  DieFaceTemplate,
  DieVisionAnalysis,
} from '../../models/vision';
import {
  captureVideoFrameToDataUrl,
  isCameraSupported,
  readImageFileToDataUrl,
  startCameraStream,
  stopCameraStream,
  type CameraFacingMode,
} from './camera_capture';
import { extractDiePatchFromPhoto } from './die_scanner';
import {
  clearSavedDieTemplates,
  loadSavedDieTemplates,
  saveDieTemplates,
} from './vision_prefs';

export interface DieScannerPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onSessionUpdated: (next: GameSession) => void;
  readonly onClose: () => void;
}

export function DieScannerPanel({
  controller,
  session,
  onSessionUpdated,
  onClose,
}: DieScannerPanelProps) {
  const [templates, setTemplates] = useState<readonly DieFaceTemplate[]>(() =>
    loadSavedDieTemplates(),
  );
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [samplePreviewUrl, setSamplePreviewUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DieVisionAnalysis | null>(null);
  const [selectedFace, setSelectedFace] = useState<ActionDieFace | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [rejectedWarning, setRejectedWarning] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanFileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(
    () => controller.getDerivedStats(session),
    [controller, session],
  );

  const templateByFace = useMemo(() => {
    const map = new Map<ActionDieFace, DieFaceTemplate>();
    for (const tpl of templates) {
      map.set(tpl.face, tpl);
    }
    return map;
  }, [templates]);

  useEffect(() => {
    return () => {
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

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
          : 'Não foi possível acessar a câmera. Você pode enviar fotos do dado abaixo.',
      );
    }
  }

  function upsertTemplate(
    face: ActionDieFace,
    patch: readonly number[],
    previewDataUrl: string,
  ) {
    const next: DieFaceTemplate[] = [
      ...templates.filter((t) => t.face !== face),
      {
        face,
        patch,
        previewDataUrl,
        calibratedAtIso: new Date().toISOString(),
      },
    ];
    setTemplates(next);
    saveDieTemplates(next);
    setActionFeedback(`Face ${ACTION_DIE_LABELS[face].name} calibrada e salva offline!`);
  }

  async function handleCalibrateFaceFromDataUrl(
    face: ActionDieFace,
    dataUrl: string,
  ) {
    setScanError(null);
    setRejectedWarning(null);
    try {
      const extracted = await extractDiePatchFromPhoto(dataUrl);
      upsertTemplate(face, extracted.patch, extracted.previewDataUrl);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'Falha ao extrair amostra de calibração da face.',
      );
    }
  }

  async function handleCalibrateFaceFromFile(
    face: ActionDieFace,
    file: File | undefined,
  ) {
    if (!file) return;
    try {
      const dataUrl = await readImageFileToDataUrl(file);
      await handleCalibrateFaceFromDataUrl(face, dataUrl);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Falha ao ler arquivo de calibração.',
      );
    }
  }

  function handleCalibrateFaceFromCamera(face: ActionDieFace) {
    if (!videoRef.current) return;
    const dataUrl = captureVideoFrameToDataUrl(videoRef.current);
    if (!dataUrl) {
      setCameraError('Aguarde a imagem da câmera estabilizar antes de calibrar.');
      return;
    }
    void handleCalibrateFaceFromDataUrl(face, dataUrl);
  }

  async function recognizeDieFromDataUrl(dataUrl: string) {
    setScanError(null);
    setActionFeedback(null);
    setRejectedWarning(null);

    if (templates.length === 0) {
      setScanError(
        'Calibre pelo menos 1 face do dado na seção "Calibração Few-Shot" abaixo antes de escanear.',
      );
      return;
    }

    try {
      const extracted = await extractDiePatchFromPhoto(dataUrl);
      setSamplePreviewUrl(extracted.previewDataUrl);

      const result = controller.matchVisionDiePatch({
        samplePatch: extracted.patch,
        templates,
        maxResults: 2,
      });

      if (!result || result.candidates.length === 0) {
        setAnalysis(null);
        setSelectedFace(null);
        setScanError(
          'Não foi possível extrair contraste suficiente do símbolo. Aproxime o dado do quadrado guia.',
        );
        return;
      }

      setAnalysis(result);
      setSelectedFace(result.bestFace);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Falha ao reconhecer face do dado.',
      );
    }
  }

  function handleSnapAndRecognize() {
    if (!videoRef.current) return;
    const dataUrl = captureVideoFrameToDataUrl(videoRef.current);
    if (!dataUrl) {
      setCameraError('Aguarde a imagem da câmera estabilizar antes de escanear.');
      return;
    }
    void recognizeDieFromDataUrl(dataUrl);
  }

  async function handleUploadDiePhoto(file: File | undefined) {
    if (!file) return;
    try {
      const dataUrl = await readImageFileToDataUrl(file);
      await recognizeDieFromDataUrl(dataUrl);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Falha ao ler foto do dado.',
      );
    }
  }

  function handleClearCalibration() {
    clearSavedDieTemplates();
    setTemplates([]);
    setAnalysis(null);
    setSelectedFace(null);
    setSamplePreviewUrl(null);
    setActionFeedback(null);
  }

  async function handleRecordSelectedDie() {
    if (!selectedFace) return;
    setRejectedWarning(null);
    const result = await controller.recordManualDie(session, selectedFace);
    if (!result.accepted) {
      setRejectedWarning(
        `${ACTION_DIE_LABELS[selectedFace].name} já tem ${MAX_SPENT_DICE_PER_FACE} dados gastos neste round — role o dado novamente (Reroll obrigatório)!`,
      );
      return;
    }
    onSessionUpdated(result.session);
    setActionFeedback(
      `Dado ${ACTION_DIE_LABELS[selectedFace].name} registrado! Regeneration Tank avançado e log atualizado.`,
    );
  }

  const activeFace = selectedFace ?? analysis?.bestFace ?? null;
  const activeSpentCount = activeFace ? stats.spentByFace[activeFace] : 0;
  const activeReadyLeaders = activeFace
    ? controller.getReadyBotLeadersForDie(activeFace, session)
    : [];

  return (
    <div className="space-y-4">
      {/* Cabeçalho de Status da Calibração */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-950/80 px-3 py-2 text-xs">
        <div>
          <span className="font-bold text-amber-200">
            Calibração Few-Shot ({templates.length}/5 faces salvas offline)
          </span>
          <p className="text-[11px] text-stone-400">
            1 foto de cada face na sua mesa → reconhecimento em &lt;10 ms invariante a rotação (0°/90°/180°/270°).
          </p>
        </div>
        {templates.length > 0 && (
          <button
            type="button"
            onClick={handleClearCalibration}
            className="inline-flex items-center gap-1 rounded-lg border border-red-900/60 bg-red-950/40 px-2.5 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-900/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar
          </button>
        )}
      </div>

      {/* Câmera ao vivo + Quadrado Guia do Dado */}
      <div className="rounded-xl border border-stone-800 bg-stone-950 overflow-hidden aspect-video relative flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
        />
        {!cameraActive && (
          <div className="p-5 text-center space-y-2">
            <Dices className="h-9 w-9 text-amber-500/70 mx-auto" />
            <p className="text-xs text-stone-300 max-w-md">
              Ative a câmera para enquadrar o <strong>Action Die Harkonnen</strong> no quadrado central ou envie uma foto. Primeiro calibre as faces abaixo (1 vez por mesa), depois escaneie cada rolagem em 1 toque!
            </p>
          </div>
        )}

        {/* Quadrado Guia Central (56% da altura) */}
        {cameraActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-[56%] aspect-square rounded-xl border-2 border-amber-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-end justify-center pb-1">
              <span className="rounded bg-stone-950/85 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                Face do Dado
              </span>
            </div>
          </div>
        )}
      </div>

      {cameraError && (
        <p className="rounded-xl border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-200">
          {cameraError}
        </p>
      )}
      {scanError && (
        <p className="rounded-xl border border-amber-700/70 bg-amber-950/50 px-3 py-2 text-xs text-amber-200">
          {scanError}
        </p>
      )}

      {/* Ações Principais de Reconhecimento */}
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
              disabled={templates.length === 0}
              onClick={handleSnapAndRecognize}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-500 disabled:opacity-40"
            >
              <Dices className="h-4 w-4" />
              Capturar & Reconhecer Dado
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
          ref={scanFileInputRef}
          type="file"
          accept="image/*"
          aria-label="Enviar foto do dado rolado"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleUploadDiePhoto(file);
          }}
        />
        <button
          type="button"
          disabled={templates.length === 0}
          onClick={() => scanFileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/70 bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-900/50 disabled:opacity-40"
        >
          <Upload className="h-4 w-4" />
          Escanear Foto do Dado
        </button>
      </div>

      {/* Resultado Top-2 do Reconhecimento NCC */}
      {analysis && analysis.candidates.length > 0 && (
        <div className="rounded-xl border border-amber-700/60 bg-stone-950/90 p-3.5 space-y-3">
          <div className="flex items-center gap-3">
            {samplePreviewUrl && (
              <img
                src={samplePreviewUrl}
                alt="Recorte 64x64 da face do dado capturado"
                className="h-14 w-14 rounded-lg border border-amber-700/70 bg-stone-900 object-cover shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Top-{analysis.candidates.length} Faces Detectadas (NCC Rotacionado)
              </p>
              <p className="text-xs text-stone-300">
                Confirme a face abaixo para registrar no Turno Bot e avançar o Regeneration Tank.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {analysis.candidates.map((cand) => {
              const isSelected = activeFace === cand.face;
              const spent = stats.spentByFace[cand.face];
              return (
                <button
                  key={cand.face}
                  type="button"
                  onClick={() => {
                    setSelectedFace(cand.face);
                    setRejectedWarning(null);
                  }}
                  className={`rounded-xl border p-2.5 text-left transition space-y-1 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-950/35 ring-1 ring-emerald-500/40'
                      : 'border-stone-800 bg-stone-900/70 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-100">
                      {ACTION_DIE_LABELS[cand.face].name}
                    </span>
                    <span className="rounded-md border border-emerald-700/70 bg-emerald-950/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 dune-tech">
                      {cand.confidence}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span className="inline-flex items-center gap-1">
                      <RotateCw className="h-3 w-3" />
                      Rotação {cand.bestRotationDeg}°
                    </span>
                    <span className={spent >= MAX_SPENT_DICE_PER_FACE ? 'text-red-300 font-bold' : ''}>
                      Gastos: {spent}/{MAX_SPENT_DICE_PER_FACE}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {activeFace && activeSpentCount >= MAX_SPENT_DICE_PER_FACE && (
            <p className="flex items-center gap-1.5 rounded-lg border border-red-700/70 bg-red-950/50 px-2.5 py-1.5 text-xs font-semibold text-red-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Regra Mahdi Solo: {ACTION_DIE_LABELS[activeFace].name} já atingiu 3 dados iguais neste round — Reroll obrigatório!
            </p>
          )}

          {activeReadyLeaders.length > 0 && (
            <p className="rounded-lg border border-amber-700/60 bg-amber-950/40 px-2.5 py-1.5 text-[11px] text-amber-200">
              <strong>Named Leader pronto para esta face:</strong>{' '}
              {activeReadyLeaders.map((l) => l.name).join(', ')}.
            </p>
          )}

          {rejectedWarning && (
            <p className="rounded-lg border border-red-700/70 bg-red-950/60 px-2.5 py-1.5 text-xs text-red-200">
              {rejectedWarning}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-stone-400">
              Restantes no round: <strong className="text-amber-200">{stats.remainingDice}d</strong>
            </span>
            <button
              type="button"
              disabled={!activeFace || stats.remainingDice <= 0}
              onClick={() => void handleRecordSelectedDie()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-500 disabled:opacity-40"
            >
              <Check className="h-4 w-4" />
              Registrar {activeFace ? ACTION_DIE_LABELS[activeFace].name : 'Dado'} no Turno Bot
            </button>
          </div>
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

      {/* Grade de Calibração Few-Shot das 5 Faces */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
          Calibração Rápida das 5 Faces do Dado (Few-Shot na Mesa)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {ALL_ACTION_DIE_FACES.map((face) => {
            const tpl = templateByFace.get(face);
            const label = ACTION_DIE_LABELS[face];
            return (
              <div
                key={face}
                className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                  tpl
                    ? 'border-emerald-800/60 bg-emerald-950/20'
                    : 'border-stone-800 bg-stone-950/70'
                }`}
              >
                {tpl?.previewDataUrl ? (
                  <img
                    src={tpl.previewDataUrl}
                    alt={`Amostra calibrada ${label.name}`}
                    className="h-11 w-11 rounded-lg border border-emerald-700/60 bg-stone-900 object-cover shrink-0"
                  />
                ) : (
                  <div className="h-11 w-11 rounded-lg border border-dashed border-stone-700 bg-stone-900/60 flex items-center justify-center text-[10px] text-stone-500 shrink-0">
                    16×16
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-bold text-amber-100 truncate">
                      {label.name}
                    </p>
                    <span className="text-[10px] text-stone-400 shrink-0">
                      {stats.spentByFace[face]}/3
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {cameraActive && (
                      <button
                        type="button"
                        onClick={() => handleCalibrateFaceFromCamera(face)}
                        className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-stone-950 hover:bg-amber-500"
                      >
                        Capturar
                      </button>
                    )}
                    <label className="cursor-pointer rounded-md border border-stone-700 bg-stone-900 px-2 py-0.5 text-[10px] font-semibold text-stone-200 hover:border-amber-700/60">
                      {tpl ? 'Recalibrar Foto' : 'Foto'}
                      <input
                        type="file"
                        accept="image/*"
                        aria-label={`Calibrar face ${label.name}`}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          void handleCalibrateFaceFromFile(face, file);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
