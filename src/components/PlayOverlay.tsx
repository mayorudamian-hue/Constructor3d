import {
  ArrowDownToLine,
  ArrowUp,
  Backpack,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Coins,
  Eye,
  Flag,
  Flame,
  Footprints,
  Gem,
  Hand,
  Hammer,
  Heart,
  KeyRound,
  Layers,
  ListChecks,
  Lock,
  MessageSquare,
  Package,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  SkipForward,
  Sparkles,
  Square,
  Star,
  Target,
  Timer,
  Trophy,
  Upload,
  User,
  Users,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type {
  CollectibleKind,
  PlayAvatarConfig,
  PlayCameraPerspective,
  PlayInventoryItemView,
  PlayModeView,
  PlaySoundSettings,
  PlayTelemetryView,
  RtsBuildingId,
  RtsUnitKind,
  RtsUnitOrder,
  SoundAmbiencePreset,
} from '../types/scene';
import { formatPlayClock } from '../utils/gameLogic';
import { fmt } from '../utils/math';
import { PLAY_AVATAR_PRESETS } from '../utils/playPhysics';
import {
  canAffordRtsCost,
  formatRtsCostText,
  getRtsBuildingDef,
  getRtsUnitDef,
  RTS_BUILDINGS,
  RTS_ORDER_META,
  RTS_RESOURCE_META,
} from '../utils/rts';
import { SOUND_AMBIENCE_OPTIONS } from '../utils/soundEngine';

interface PlayOverlayProps {
  playMode: PlayModeView;
  playAvatar: PlayAvatarConfig;
  telemetry: PlayTelemetryView;
  soundSettings: PlaySoundSettings;
  inventoryOpen: boolean;
  onToggleInventory: () => void;
  onSelectInventoryItem: (itemId: string | null) => void;
  onDropInventoryItem: (itemId?: string | null) => void;
  onStop: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onSetPerspective: (perspective: PlayCameraPerspective) => void;
  onSetPlayAvatar: (patch: Partial<PlayAvatarConfig>) => void;
  onImportCustomPlayAvatar: (files: FileList) => void;
  onSetSoundSettings: (patch: Partial<PlaySoundSettings>) => void;
  onToggleSoundMute: () => void;
  onJump: () => void;
  onPush: () => void;
  onInteract: () => void;
  onAdvanceDialogue: () => void;
  onChooseDialogueOption: (choiceId: string) => void;
  onExecuteNpcTrade: (triggerId: string) => void;
  onBuyNpcShopItem: (triggerId: string, itemId: string) => void;
  onCloseDialogue: () => void;
  onMoveKey: (key: string, pressed: boolean) => void;
  onSkipIntro?: () => void;
  onAdvanceIntro?: () => void;
  onToggleIntroPause?: () => void;
  onToggleBuildMode?: () => void;
  onSelectBuilding?: (id: RtsBuildingId) => void;
  onRotateBuilding?: () => void;
  onOpenOrderMenu?: (scope?: 'single' | 'all', unitId?: string | null) => void;
  onCloseOrderMenu?: () => void;
  onIssueOrder?: (order: Exclude<RtsUnitOrder, 'idle'>) => void;
  onCloseTraining?: () => void;
  onQueueTraining?: (buildingIndex: number, unitKind: RtsUnitKind) => void;
  onCancelTraining?: (buildingIndex: number, queueId: string) => void;
}

function getInventoryKindMeta(kind: CollectibleKind): {
  label: string;
  accentText: string;
  slotBg: string;
} {
  if (kind === 'key') {
    return {
      label: 'Llave',
      accentText: 'text-amber-300',
      slotBg: 'bg-amber-500/10 border-amber-400/35',
    };
  }
  if (kind === 'gem') {
    return {
      label: 'Gema',
      accentText: 'text-cyan-300',
      slotBg: 'bg-cyan-500/10 border-cyan-400/35',
    };
  }
  if (kind === 'coin') {
    return {
      label: 'Moneda',
      accentText: 'text-yellow-300',
      slotBg: 'bg-yellow-500/10 border-yellow-400/35',
    };
  }
  return {
    label: 'Objeto',
    accentText: 'text-violet-300',
    slotBg: 'bg-violet-500/10 border-violet-400/35',
  };
}

function InventoryItemIcon({
  kind,
  className = 'w-4 h-4',
}: {
  kind: CollectibleKind;
  className?: string;
}) {
  if (kind === 'key') return <KeyRound className={`${className} text-amber-400`} />;
  if (kind === 'gem') return <Gem className={`${className} text-cyan-400`} />;
  if (kind === 'coin') return <Coins className={`${className} text-yellow-400`} />;
  return <Sparkles className={`${className} text-violet-400`} />;
}

export const PlayOverlay: React.FC<PlayOverlayProps> = ({
  playMode,
  playAvatar,
  telemetry,
  soundSettings,
  inventoryOpen,
  onToggleInventory,
  onSelectInventoryItem,
  onDropInventoryItem,
  onStop,
  onTogglePause,
  onRestart,
  onSetPerspective,
  onSetPlayAvatar,
  onImportCustomPlayAvatar,
  onSetSoundSettings,
  onToggleSoundMute,
  onJump,
  onPush,
  onInteract,
  onAdvanceDialogue,
  onChooseDialogueOption,
  onExecuteNpcTrade,
  onBuyNpcShopItem,
  onCloseDialogue,
  onMoveKey,
  onSkipIntro,
  onAdvanceIntro,
  onToggleIntroPause,
  onToggleBuildMode,
  onSelectBuilding,
  onRotateBuilding,
  onOpenOrderMenu,
  onCloseOrderMenu,
  onIssueOrder,
  onCloseTraining,
  onQueueTraining,
  onCancelTraining,
}) => {
  const inventory: PlayInventoryItemView[] =
    telemetry.inventory ?? playMode.inventory ?? [];
  const selectedInventoryId =
    telemetry.selectedInventoryId !== undefined
      ? telemetry.selectedInventoryId
      : playMode.selectedInventoryId ?? null;
  const totalInventoryCount = inventory.reduce((sum, it) => sum + it.count, 0);
  const selectedInventoryItem =
    inventory.find((it) => it.id === selectedInventoryId) ?? null;
  const rts = telemetry.rts ?? playMode.rts;
  const rtsEnabled = !!rts?.enabled;
  const rtsBuildActive = !!rts?.buildMode.active;
  const rtsAim = rts?.aimTarget ?? null;
  const rtsAimUnit = rts?.aimUnit ?? null;
  const rtsAimBuilding = rts?.aimBuilding ?? null;
  const rtsOrderMenu = rts?.orderMenu ?? null;
  const rtsTrainingPanel = rts?.trainingPanel ?? null;
  const rtsUnitCount = rts?.unitCount ?? 0;
  const rtsActiveTraining = rts?.activeTraining ?? null;
  const rtsPanelOpen = !!rtsOrderMenu?.open || !!rtsTrainingPanel?.open;
  const rtsSelectedDef = rts?.buildMode.buildingId
    ? getRtsBuildingDef(rts.buildMode.buildingId)
    : RTS_BUILDINGS[0];

  const [recentGainPulse, setRecentGainPulse] = useState(false);
  const [controlsExpanded, setControlsExpanded] = useState(true);
  const [controlsHovered, setControlsHovered] = useState(false);
  const [questsExpanded, setQuestsExpanded] = useState(true);
  const [bestScoreInfo, setBestScoreInfo] = useState<{
    best: number;
    isNew: boolean;
  } | null>(null);
  const recordedVictoryRef = useRef(false);
  const prevInvTotalRef = useRef(0);
  const controlsOpenedAtRef = useRef<number>(Date.now());
  const wasPlayActiveRef = useRef(false);

  useEffect(() => {
    if (!playMode.active) {
      prevInvTotalRef.current = 0;
      setRecentGainPulse(false);
      wasPlayActiveRef.current = false;
      setControlsExpanded(true);
      setControlsHovered(false);
      return;
    }
    if (!wasPlayActiveRef.current) {
      wasPlayActiveRef.current = true;
      controlsOpenedAtRef.current = Date.now();
      setControlsExpanded(true);
    }
    if (totalInventoryCount > prevInvTotalRef.current) {
      setRecentGainPulse(true);
      const t = setTimeout(() => setRecentGainPulse(false), 1100);
      prevInvTotalRef.current = totalInventoryCount;
      return () => clearTimeout(t);
    }
    prevInvTotalRef.current = totalInventoryCount;
  }, [playMode.active, totalInventoryCount]);

  const activeInteractPrompt = playMode.interactPrompt ?? telemetry.interactPrompt ?? null;

  useEffect(() => {
    if (!playMode.active || !controlsExpanded || controlsHovered || playMode.paused) {
      return;
    }
    const elapsedSinceOpen = Date.now() - controlsOpenedAtRef.current;
    // Minimize quickly when an action prompt appears or the player is actively moving,
    // otherwise auto-minimize after a short idle window so the bottom stays clear.
    const delayMs = activeInteractPrompt
      ? elapsedSinceOpen > 900
        ? 120
        : Math.max(120, 1200 - elapsedSinceOpen)
      : telemetry.speed > 0.35
      ? Math.max(600, 2200 - elapsedSinceOpen)
      : Math.max(1200, 4800 - elapsedSinceOpen);

    const timer = window.setTimeout(() => {
      setControlsExpanded(false);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    playMode.active,
    playMode.paused,
    controlsExpanded,
    controlsHovered,
    activeInteractPrompt,
    telemetry.speed,
  ]);

  useEffect(() => {
    if (!playMode.victory) {
      recordedVictoryRef.current = false;
      setBestScoreInfo(null);
      return;
    }
    if (recordedVictoryRef.current) return;
    recordedVictoryRef.current = true;
    const key = `c3d_best_scores_v1`;
    const levelKey = `${playMode.currentLevelName || 'nivel'}:${playMode.totalLevels}`;
    const finalScore = Math.max(0, playMode.score ?? telemetry.score ?? 0);
    try {
      const raw = window.localStorage.getItem(key);
      const map: Record<string, number> = raw ? JSON.parse(raw) : {};
      const prev = typeof map[levelKey] === 'number' ? map[levelKey] : -1;
      const isNew = finalScore > 0 && finalScore > prev;
      const best = Math.max(prev >= 0 ? prev : 0, finalScore);
      if (isNew || prev < 0) {
        map[levelKey] = best;
        window.localStorage.setItem(key, JSON.stringify(map));
      }
      setBestScoreInfo({ best, isNew });
    } catch {
      setBestScoreInfo({ best: finalScore, isNew: false });
    }
  }, [playMode.victory, playMode.currentLevelName, playMode.totalLevels, playMode.score, telemetry.score]);

  if (!playMode.active) return null;

  const lives = Math.max(0, playMode.lives ?? telemetry.lives ?? 3);
  const maxLives = Math.max(1, playMode.maxLives ?? telemetry.maxLives ?? 3);
  const score = playMode.score ?? telemetry.score ?? 0;
  const hudConfig = playMode.hudConfig;
  const timerMode =
    telemetry.timerMode ?? playMode.timerMode ?? hudConfig?.timerMode ?? 'countup';
  const elapsedTimeSec = telemetry.elapsedTimeSec ?? playMode.elapsedTimeSec ?? 0;
  const timerRemainingSec =
    telemetry.timerRemainingSec ?? playMode.timerRemainingSec ?? 0;
  const coinsCollected = telemetry.coinsCollected ?? playMode.coinsCollected ?? 0;
  const coinsTotal = telemetry.coinsTotal ?? playMode.coinsTotal ?? 0;
  const keysCollected = telemetry.keysCollected ?? playMode.keysCollected ?? 0;
  const keysTotal = telemetry.keysTotal ?? playMode.keysTotal ?? 0;
  const collectedKeys = telemetry.collectedKeys ?? playMode.collectedKeys ?? [];
  const variables = telemetry.variables ?? playMode.variables ?? [];
  const visibleVariables = variables.filter((v) => v.visible);
  const quests = telemetry.quests ?? playMode.quests ?? [];
  const showQuestsHud = (hudConfig?.showQuests !== false) && quests.length > 0;
  const completedQuestsCount = quests.filter((q) => q.completed).length;
  const allQuestsDone = quests.length > 0 && completedQuestsCount === quests.length;
  const goalLockedByQuests =
    !!hudConfig?.requireQuestsForGoal && quests.length > 0 && !allQuestsDone;
  const goalDistance =
    typeof telemetry.goalDistance === 'number' ? telemetry.goalDistance : null;
  const goalBearingDeg =
    typeof telemetry.goalBearingDeg === 'number' ? telemetry.goalBearingDeg : 0;
  const showGoalCompass =
    playMode.hasGoalInLevel && goalDistance !== null && !playMode.gameOver && !playMode.victory;

  const showScoreHud =
    (hudConfig?.showScore ?? true) || !!playMode.hasScoreTriggers || score !== 0;
  const showTimerHud = (hudConfig?.showTimer ?? true) && timerMode !== 'off';
  const showCoinsHud =
    hudConfig?.coinsMode === 'always' ||
    (hudConfig?.coinsMode !== 'off' && (coinsTotal > 0 || coinsCollected > 0));
  const showKeysHud =
    hudConfig?.keysMode === 'always' ||
    (hudConfig?.keysMode !== 'off' &&
      (keysTotal > 0 || keysCollected > 0 || collectedKeys.length > 0));
  const showHeightHud = hudConfig?.showHeight !== false;
  const timerUrgent = timerMode === 'countdown' && timerRemainingSec <= 10;

  const activeMessage = playMode.activeMessage ?? telemetry.activeMessage ?? null;
  const interactPrompt = playMode.interactPrompt ?? telemetry.interactPrompt ?? null;
  const activeCheckpointName =
    playMode.activeCheckpointName ?? telemetry.activeCheckpointName ?? null;
  const slotCount = Math.max(8, Math.ceil(inventory.length / 4) * 4);

  const bindMoveBtn = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onMoveKey(key, true);
    },
    onPointerUp: () => onMoveKey(key, false),
    onPointerLeave: () => onMoveKey(key, false),
    onPointerCancel: () => onMoveKey(key, false),
  });

  const activeIntro = telemetry.intro ?? playMode.intro ?? null;
  if (activeIntro?.active) {
    const isLastSlide = activeIntro.slideIndex >= activeIntro.slideCount - 1;
    const pct = Math.max(0, Math.min(100, Math.round(activeIntro.progress * 100)));
    const hasSubtitle = activeIntro.subtitle.trim().length > 0;
    const displayTitle = activeIntro.title.trim();
    return (
      <div
        data-testid="play-intro-overlay"
        className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between"
      >
        {/* Top letterbox bar */}
        <div className="pointer-events-auto h-12 sm:h-14 w-full bg-zinc-950 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2.5">
            {displayTitle ? (
              <span className="text-xs sm:text-sm font-semibold tracking-wide text-zinc-100 truncate">
                {displayTitle}
              </span>
            ) : (
              <span className="text-xs font-medium tracking-wider uppercase text-zinc-300">
                {activeIntro.isMidGame ? 'Cinemática' : 'Introducción'}
              </span>
            )}
            <span className="text-[11px] font-mono text-zinc-400 tabular-nums shrink-0">
              {activeIntro.slideIndex + 1}/{activeIntro.slideCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleIntroPause && (
              <button
                type="button"
                data-testid="intro-pause-btn"
                onClick={onToggleIntroPause}
                className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-zinc-100 text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
                title="Pausar / reanudar intro (P)"
              >
                {activeIntro.paused ? (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reanudar</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Pausa</span>
                  </>
                )}
              </button>
            )}
            {onAdvanceIntro && (
              <button
                type="button"
                data-testid="intro-next-btn"
                onClick={onAdvanceIntro}
                className="px-2.5 py-1 rounded-lg border border-sky-400/40 bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
                title="Ir a la siguiente vista (Espacio / Enter)"
              >
                <span>
                  {isLastSlide
                    ? activeIntro.isMidGame
                      ? 'Continuar'
                      : 'Empezar'
                    : 'Siguiente'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
            {onSkipIntro && (
              <button
                type="button"
                data-testid="intro-skip-btn"
                onClick={onSkipIntro}
                className="px-2.5 py-1 rounded-lg border border-white/20 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
                title="Saltar intro (Esc)"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Saltar</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom letterbox + story subtitle card */}
        <div className="w-full flex flex-col items-center gap-3 px-4 pb-3 sm:pb-4 bg-gradient-to-t from-zinc-950/95 via-zinc-950/65 to-transparent pt-8">
          <div className="pointer-events-auto w-full max-w-2xl rounded-xl border border-white/15 bg-zinc-950/85 backdrop-blur-md shadow-2xl px-5 py-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-sky-300/90 truncate">
                {activeIntro.label}
              </span>
              {activeIntro.paused && (
                <span className="text-[10.5px] font-medium text-amber-300">
                  En pausa
                </span>
              )}
            </div>
            {hasSubtitle ? (
              <p
                data-testid="intro-subtitle-text"
                className="text-sm sm:text-base text-zinc-50 leading-relaxed font-normal"
              >
                {activeIntro.subtitle}
              </p>
            ) : (
              <p
                data-testid="intro-subtitle-text"
                className="text-sm sm:text-base text-zinc-200/90 leading-relaxed"
              >
                {displayTitle || activeIntro.label}
              </p>
            )}
            <svg
              viewBox="0 0 100 1.6"
              preserveAspectRatio="none"
              className="w-full h-1 rounded-full overflow-hidden bg-white/10"
              aria-hidden="true"
            >
              <rect x="0" y="0" width={pct} height="1.6" rx="0.8" fill="#38bdf8" />
            </svg>
            <div className="flex items-center justify-between text-[10.5px] text-zinc-400">
              <span>
                Espacio / Enter:{' '}
                {isLastSlide
                  ? activeIntro.isMidGame
                    ? 'continuar'
                    : 'empezar a jugar'
                  : 'siguiente vista'}
              </span>
              <span>Esc: saltar</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Liquid / Damage screen vignettes */}
      {telemetry.liquidState === 'water' && telemetry.submerged && !playMode.paused && (
        <div
          className="pointer-events-none absolute inset-0 z-10 bg-sky-500/20 ring-2 ring-inset ring-sky-400/45"
          aria-hidden="true"
        />
      )}
      {telemetry.liquidState === 'lava' &&
        !playMode.paused &&
        !playMode.gameOver &&
        !playMode.victory && (
          <div
            className="pointer-events-none absolute inset-0 z-10 bg-orange-600/35 ring-4 ring-inset ring-red-500/80 animate-pulse"
            aria-hidden="true"
          />
        )}
      {telemetry.damageFlash &&
        !playMode.paused &&
        !playMode.gameOver &&
        !playMode.victory && (
          <div
            className="pointer-events-none absolute inset-0 z-10 bg-rose-600/30 ring-4 ring-inset ring-rose-500/85"
            aria-hidden="true"
          />
        )}

      {/* First-person smart reticle */}
      {playMode.perspective === 'first' &&
        !playMode.paused &&
        !playMode.gameOver &&
        !playMode.victory &&
        !rtsPanelOpen && (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center gap-2"
            aria-hidden="true"
          >
            <div className="relative flex items-center justify-center w-6 h-6">
              <div
                className={`w-2 h-2 rounded-full transition-colors ${
                  rtsBuildActive
                    ? rts?.buildMode.valid
                      ? 'bg-emerald-400 ring-2 ring-zinc-950/80'
                      : 'bg-rose-400 ring-2 ring-zinc-950/80'
                    : rtsAimBuilding
                    ? 'bg-sky-400 ring-2 ring-zinc-950/80'
                    : rtsAimUnit
                    ? 'bg-emerald-400 ring-2 ring-zinc-950/80'
                    : rtsAim
                    ? 'bg-amber-300 ring-2 ring-zinc-950/80'
                    : 'bg-white/85 ring-2 ring-zinc-950/70'
                }`}
              />
              {(rtsAim || rtsAimUnit || rtsAimBuilding || rtsBuildActive) && (
                <>
                  <span
                    className={`absolute -top-1 w-0.5 h-1.5 rounded-full ${
                      rtsBuildActive
                        ? rts?.buildMode.valid
                          ? 'bg-emerald-400/90'
                          : 'bg-rose-400/90'
                        : rtsAimBuilding
                        ? 'bg-sky-400/90'
                        : rtsAimUnit
                        ? 'bg-emerald-400/90'
                        : 'bg-amber-300/90'
                    }`}
                  />
                  <span
                    className={`absolute -bottom-1 w-0.5 h-1.5 rounded-full ${
                      rtsBuildActive
                        ? rts?.buildMode.valid
                          ? 'bg-emerald-400/90'
                          : 'bg-rose-400/90'
                        : rtsAimBuilding
                        ? 'bg-sky-400/90'
                        : rtsAimUnit
                        ? 'bg-emerald-400/90'
                        : 'bg-amber-300/90'
                    }`}
                  />
                  <span
                    className={`absolute -left-1 h-0.5 w-1.5 rounded-full ${
                      rtsBuildActive
                        ? rts?.buildMode.valid
                          ? 'bg-emerald-400/90'
                          : 'bg-rose-400/90'
                        : rtsAimBuilding
                        ? 'bg-sky-400/90'
                        : rtsAimUnit
                        ? 'bg-emerald-400/90'
                        : 'bg-amber-300/90'
                    }`}
                  />
                  <span
                    className={`absolute -right-1 h-0.5 w-1.5 rounded-full ${
                      rtsBuildActive
                        ? rts?.buildMode.valid
                          ? 'bg-emerald-400/90'
                          : 'bg-rose-400/90'
                        : rtsAimBuilding
                        ? 'bg-sky-400/90'
                        : rtsAimUnit
                        ? 'bg-emerald-400/90'
                        : 'bg-amber-300/90'
                    }`}
                  />
                </>
              )}
            </div>
            {rtsBuildActive ? (
              <div
                data-testid="rts-reticle-hint"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium shadow-lg whitespace-nowrap ${
                  rts?.buildMode.valid
                    ? 'bg-zinc-950/90 border-emerald-400/60 text-emerald-200'
                    : 'bg-zinc-950/90 border-rose-400/60 text-rose-200'
                }`}
              >
                {rtsSelectedDef.label}:{' '}
                {rts?.buildMode.valid
                  ? 'Clic / E construir · R girar'
                  : rts?.buildMode.reason === 'resources'
                  ? `Faltan recursos (${formatRtsCostText(rtsSelectedDef.cost)})`
                  : rts?.buildMode.reason === 'bounds'
                  ? 'Fuera del mapa'
                  : 'Espacio bloqueado'}
              </div>
            ) : rtsAimBuilding ? (
              <div
                data-testid="rts-reticle-hint"
                className="px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-sky-400/60 text-sky-100 text-[11px] font-medium shadow-lg whitespace-nowrap"
              >
                {rtsAimBuilding.label} ·{' '}
                {rtsAimBuilding.buildingId === 'centro'
                  ? 'Entrenar aldeanos'
                  : 'Entrenar tropas'}
                {rtsAimBuilding.queueCount > 0 ? ` (${rtsAimBuilding.queueCount} en cola)` : ''}{' '}
                <span className="text-sky-300">[Clic / E]</span>
              </div>
            ) : rtsAimUnit ? (
              <div
                data-testid="rts-reticle-hint"
                className="px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-emerald-400/60 text-emerald-100 text-[11px] font-medium shadow-lg whitespace-nowrap"
              >
                {rtsAimUnit.name} · {rtsAimUnit.statusLabel}{' '}
                <span className="text-emerald-300">[Clic / E órdenes]</span>
              </div>
            ) : rtsAim ? (
              <div
                data-testid="rts-reticle-hint"
                className="px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-amber-400/50 text-amber-100 text-[11px] font-medium shadow-lg whitespace-nowrap"
              >
                {RTS_RESOURCE_META[rtsAim.resourceType].actionVerb}{' '}
                {RTS_RESOURCE_META[rtsAim.resourceType].label} ·{' '}
                <span className="font-mono-num tabular-nums">
                  {rtsAim.amount}/{rtsAim.maxAmount}
                </span>{' '}
                <span className="text-amber-300">[Clic / E]</span>
              </div>
            ) : null}
          </div>
        )}

      {/* Top-Right RTS Resource Pool Bar (avoids overlapping top-center toasts) */}
      {(rtsEnabled || rtsUnitCount > 0) &&
        !playMode.paused &&
        !playMode.gameOver &&
        !playMode.victory && (
          <div
            data-testid="rts-resource-bar"
            className="pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-3 px-3.5 py-1.5 rounded-xl bg-zinc-950/90 border border-white/10 text-zinc-100 shadow-lg text-xs"
          >
            <span className="inline-flex items-center gap-1.5" title="Madera">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-zinc-400 hidden sm:inline">Madera</span>
              <span className="font-mono-num font-bold tabular-nums text-emerald-300">
                {rts?.resources.wood ?? 0}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5" title="Piedra">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-400" />
              <span className="text-zinc-400 hidden sm:inline">Piedra</span>
              <span className="font-mono-num font-bold tabular-nums text-stone-200">
                {rts?.resources.stone ?? 0}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5" title="Oro">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-zinc-400 hidden sm:inline">Oro</span>
              <span className="font-mono-num font-bold tabular-nums text-amber-300">
                {rts?.resources.gold ?? 0}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5" title="Frutos">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="text-zinc-400 hidden sm:inline">Frutos</span>
              <span className="font-mono-num font-bold tabular-nums text-rose-300">
                {rts?.resources.food ?? 0}
              </span>
            </span>
            {rtsUnitCount > 0 && (
              <span
                data-testid="rts-unit-count"
                className="inline-flex items-center gap-1 pl-2 ml-0.5 border-l border-white/15 text-sky-300"
                title="Unidades comandables"
              >
                <Users className="w-3.5 h-3.5" />
                <span className="font-mono-num font-bold tabular-nums">
                  {rtsUnitCount}
                </span>
              </span>
            )}
            {rtsActiveTraining && (
              <span
                data-testid="rts-active-training"
                className="inline-flex items-center gap-1.5 pl-2 ml-0.5 border-l border-white/15 text-[11px] text-amber-200 whitespace-nowrap"
                title={`Entrenando en ${rtsActiveTraining.buildingLabel}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                <span>{rtsActiveTraining.unitLabel}</span>
                <span className="font-mono-num tabular-nums text-sky-300">
                  {Math.round(rtsActiveTraining.progress * 100)}%
                </span>
              </span>
            )}
          </div>
        )}

      {/* Radial Quick Orders Menu (E on unit or O for all units) */}
      {rtsOrderMenu?.open && !playMode.paused && !playMode.gameOver && !playMode.victory && (
        <div
          data-testid="rts-order-menu"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-zinc-950/30"
          onClick={() => onCloseOrderMenu?.()}
        >
          <div
            className="relative w-72 h-72 rounded-full bg-zinc-950/88 border border-white/15 shadow-2xl flex items-center justify-center select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-zinc-950/92 border border-white/15 text-[11px] font-semibold text-zinc-100 whitespace-nowrap shadow-lg">
              Órdenes ·{' '}
              <span className="text-sky-300">
                {rtsOrderMenu.scope === 'all'
                  ? `Todas (${rtsOrderMenu.unitCount})`
                  : rtsOrderMenu.targetName}
              </span>
            </div>

            {RTS_ORDER_META.map((ord) => {
              const isCurrent = rtsOrderMenu.currentOrder === ord.id;
              const posClass =
                ord.id === 'gather'
                  ? 'top-3 left-1/2 -translate-x-1/2'
                  : ord.id === 'build'
                  ? 'right-3 top-1/2 -translate-y-1/2'
                  : ord.id === 'follow'
                  ? 'bottom-3 left-1/2 -translate-x-1/2'
                  : 'left-3 top-1/2 -translate-y-1/2';
              const accentClass =
                ord.id === 'gather'
                  ? 'border-emerald-400/70 hover:bg-emerald-500/25 text-emerald-200'
                  : ord.id === 'build'
                  ? 'border-amber-400/70 hover:bg-amber-500/25 text-amber-200'
                  : ord.id === 'follow'
                  ? 'border-sky-400/70 hover:bg-sky-500/25 text-sky-200'
                  : 'border-rose-400/70 hover:bg-rose-500/25 text-rose-200';
              const Icon =
                ord.id === 'gather'
                  ? Package
                  : ord.id === 'build'
                  ? Hammer
                  : ord.id === 'follow'
                  ? Footprints
                  : Shield;
              return (
                <button
                  key={ord.id}
                  type="button"
                  data-testid={`rts-order-${ord.id}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onIssueOrder?.(ord.id);
                  }}
                  className={`absolute ${posClass} w-[88px] h-[74px] rounded-2xl border bg-zinc-900/95 transition-all hover:scale-105 flex flex-col items-center justify-center gap-1 px-1.5 shadow-lg ${accentClass} ${
                    isCurrent ? 'ring-2 ring-white/80' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] font-semibold leading-tight text-white">
                    {ord.label}
                  </span>
                  <span className="font-mono-num text-[9px] text-zinc-400">
                    [{ord.keyNum}]
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              data-testid="rts-order-cancel"
              onClick={(e) => {
                e.currentTarget.blur();
                onCloseOrderMenu?.();
              }}
              className="w-12 h-12 rounded-full border border-white/20 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center shadow-inner transition-colors"
              title="Cancelar (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Building Unit Training Panel (E/click on Centro Urbano or Cuartel) */}
      {rtsTrainingPanel?.open && !playMode.paused && !playMode.gameOver && !playMode.victory && (
        <div
          data-testid="rts-training-panel"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-zinc-950/35"
          onClick={() => onCloseTraining?.()}
        >
          <div
            className="w-[340px] max-w-[92vw] rounded-2xl bg-zinc-950/94 border border-sky-400/40 shadow-2xl p-3.5 text-zinc-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-white/10">
              <div>
                <div className="text-sm font-semibold text-white">
                  {rtsTrainingPanel.buildingLabel}
                </div>
                <div className="text-[11px] text-sky-300/90">
                  Entrenamiento de unidades
                </div>
              </div>
              <button
                type="button"
                data-testid="rts-training-close"
                onClick={() => onCloseTraining?.()}
                className="p-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white"
                title="Cerrar (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {rtsTrainingPanel.trainable.map((kind) => {
                const def = getRtsUnitDef(kind);
                const affordable = rts ? canAffordRtsCost(rts.resources, def.cost) : false;
                const queueFull = rtsTrainingPanel.queue.length >= 5;
                const disabled = !affordable || queueFull;
                return (
                  <button
                    key={kind}
                    type="button"
                    data-testid={`rts-train-${kind}`}
                    disabled={disabled}
                    onClick={() => onQueueTraining?.(rtsTrainingPanel.buildingIndex, kind)}
                    className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      !disabled
                        ? 'border-sky-400/40 bg-zinc-900 hover:bg-sky-950/50 text-white'
                        : 'border-zinc-800 bg-zinc-950/70 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: def.primaryColor }}
                        />
                        <span>Entrenar {def.label}</span>
                      </div>
                      <div className="text-[10px] text-zinc-400 truncate">
                        {def.shortDesc}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-[10px] font-mono-num font-semibold ${
                          affordable ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {formatRtsCostText(def.cost)}
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-400">
                        {def.trainTimeSec}s
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {rtsTrainingPanel.queue.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-white/10">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-400 mb-1.5">
                  <span>En entrenamiento</span>
                  <span className="font-mono-num">{rtsTrainingPanel.queue.length}/5</span>
                </div>
                <div className="space-y-1.5">
                  {rtsTrainingPanel.queue.map((item, idx) => {
                    const pct = Math.max(
                      0,
                      Math.min(100, ((item.totalSec - item.remainingSec) / Math.max(0.01, item.totalSec)) * 100)
                    );
                    return (
                      <div
                        key={item.id}
                        data-testid={`rts-queue-item-${idx}`}
                        className="rounded-lg bg-zinc-900 border border-white/10 px-2.5 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-zinc-100 truncate">
                            {idx === 0 ? `${item.label} · ${Math.ceil(item.remainingSec)}s` : item.label}
                          </span>
                          <button
                            type="button"
                            data-testid={`rts-queue-cancel-${item.id}`}
                            onClick={() =>
                              onCancelTraining?.(rtsTrainingPanel.buildingIndex, item.id)
                            }
                            className="p-0.5 rounded hover:bg-rose-500/25 text-zinc-400 hover:text-rose-300"
                            title="Cancelar y reembolsar recursos"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {idx === 0 && (
                          <div className="mt-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full bg-sky-400 transition-all duration-100"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real-time Building Selector Bar (shown when Build Mode is open) */}
      {rtsBuildActive && !playMode.paused && !playMode.gameOver && !playMode.victory && (
        <div
          data-testid="rts-build-bar"
          className="pointer-events-auto absolute bottom-16 left-1/2 -translate-x-1/2 z-30 flex flex-nowrap items-center gap-1 px-2 py-1.5 rounded-xl bg-zinc-950/92 border border-emerald-500/40 shadow-2xl max-w-[97vw] overflow-x-auto"
        >
          {RTS_BUILDINGS.map((b, idx) => {
            const active = rts?.buildMode.buildingId === b.id;
            const affordable = rts ? canAffordRtsCost(rts.resources, b.cost) : false;
            return (
              <button
                key={b.id}
                type="button"
                data-testid={`rts-build-${b.id}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectBuilding?.(b.id);
                }}
                className={`px-2 py-1 rounded-lg border text-left transition-colors shrink-0 whitespace-nowrap ${
                  active
                    ? 'border-emerald-400 bg-emerald-600/30 text-white'
                    : affordable
                    ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="truncate">{b.label}</span>
                  <span className="font-mono-num text-[10px] opacity-70">{idx + 1}</span>
                </div>
                <div
                  className={`text-[9.5px] font-mono-num truncate ${
                    affordable ? 'text-emerald-300' : 'text-rose-400/90'
                  }`}
                >
                  {formatRtsCostText(b.cost)}
                </div>
              </button>
            );
          })}
          <div className="flex items-center gap-1 pl-1 border-l border-zinc-800 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRotateBuilding?.();
              }}
              className="px-2 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-[10.5px] font-medium whitespace-nowrap"
              title="Girar edificio (R)"
            >
              Girar (R)
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleBuildMode?.();
              }}
              className="px-2 py-1.5 rounded-lg border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 text-[10.5px] font-medium whitespace-nowrap"
              title="Salir de construcción (Esc / B)"
            >
              Salir
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Hearts, Checkpoints, Telemetry & Pointer-Lock Tip */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col items-start gap-1.5">
        <div
          data-testid="play-hearts-hud"
          className="inline-flex items-center gap-3 px-3 py-1.5 rounded-xl bg-zinc-950/90 border border-white/10 text-zinc-100 shadow-lg text-xs"
        >
          <div className="inline-flex items-center gap-1" aria-label={`Vidas: ${lives} de ${maxLives}`}>
            {Array.from({ length: maxLives }, (_, idx) => {
              const alive = idx < lives;
              return (
                <Heart
                  key={idx}
                  className={`w-4 h-4 transition-transform ${
                    alive
                      ? 'text-rose-500 fill-rose-500 drop-shadow-xs'
                      : 'text-zinc-600/80 fill-zinc-800/70 scale-90'
                  }`}
                />
              );
            })}
            <span className="ml-1 font-mono-num font-semibold text-zinc-200 tabular-nums">
              {lives}/{maxLives}
            </span>
          </div>

          {showScoreHud && (
            <>
              <span className="text-zinc-600" aria-hidden="true">
                |
              </span>
              <span
                data-testid="play-score-hud"
                className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-300 tabular-nums"
              >
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                <span>{score} pts</span>
              </span>
            </>
          )}

          {showCoinsHud && (
            <>
              <span className="text-zinc-600" aria-hidden="true">
                |
              </span>
              <span
                data-testid="play-coins-hud"
                className="inline-flex items-center gap-1 font-mono-num font-semibold text-yellow-300 tabular-nums"
              >
                <Coins className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                <span>
                  {coinsTotal > 0
                    ? `${coinsCollected}/${coinsTotal}`
                    : coinsCollected}
                </span>
              </span>
            </>
          )}

          {showKeysHud && (
            <>
              <span className="text-zinc-600" aria-hidden="true">
                |
              </span>
              <span
                data-testid="play-keys-hud"
                className="inline-flex items-center gap-1 font-mono-num font-semibold text-amber-200 tabular-nums"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {keysTotal > 0 ? `${keysCollected}/${keysTotal}` : keysCollected}
                </span>
                {collectedKeys.length > 0 && (
                  <span className="hidden sm:inline font-sans font-normal text-[10.5px] text-amber-300/90">
                    ({Array.from(new Set(collectedKeys)).slice(0, 2).join(', ')})
                  </span>
                )}
              </span>
            </>
          )}

          {showTimerHud && (
            <>
              <span className="text-zinc-600" aria-hidden="true">
                |
              </span>
              <span
                data-testid="play-timer-hud"
                className={`inline-flex items-center gap-1 font-mono-num font-semibold tabular-nums ${
                  timerUrgent
                    ? 'text-rose-400 animate-pulse'
                    : timerMode === 'countdown'
                    ? 'text-cyan-300'
                    : 'text-zinc-200'
                }`}
              >
                <Timer className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {formatPlayClock(
                    timerMode === 'countdown' ? timerRemainingSec : elapsedTimeSec
                  )}
                </span>
              </span>
            </>
          )}

          {playMode.totalLevels > 0 && (
            <>
              <span className="text-zinc-600" aria-hidden="true">
                |
              </span>
              <span
                data-testid="play-level-hud"
                className="inline-flex items-center gap-1.5 font-medium text-amber-300"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono-num tabular-nums">
                  Nivel {playMode.currentLevelIndex + 1}/{playMode.totalLevels}
                </span>
                {playMode.currentLevelName && (
                  <span className="hidden sm:inline text-zinc-300 truncate max-w-[140px]">
                    · {playMode.currentLevelName}
                  </span>
                )}
              </span>
            </>
          )}

          {playMode.hasGoalInLevel && (
            <>
              <span className="text-zinc-600 hidden md:inline" aria-hidden="true">
                |
              </span>
              <span className="hidden md:inline-flex items-center gap-1 text-amber-200/90 font-medium">
                <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Meta activa</span>
              </span>
            </>
          )}

          {(playMode.checkpointsTotal > 0 || activeCheckpointName) && (
            <>
              <span className="text-zinc-600" aria-hidden="true">
                |
              </span>
              <span
                data-testid="play-checkpoint-hud"
                className={`inline-flex items-center gap-1.5 font-medium ${
                  activeCheckpointName ? 'text-emerald-300' : 'text-sky-300'
                }`}
              >
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeCheckpointName ? activeCheckpointName : 'Sin punto guardado'}
                </span>
                {playMode.checkpointsTotal > 0 && (
                  <span className="font-mono-num text-[11px] text-zinc-400 tabular-nums">
                    ({playMode.checkpointsReached}/{playMode.checkpointsTotal})
                  </span>
                )}
              </span>
            </>
          )}
        </div>

        {visibleVariables.length > 0 && (
          <div
            data-testid="play-variables-hud"
            className="flex flex-wrap items-center gap-1.5"
          >
            {visibleVariables.map((v) => (
              <div
                key={v.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-sky-500/35 text-xs text-zinc-100 shadow"
              >
                {v.icon === 'gem' ? (
                  <Gem className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                ) : v.icon === 'key' ? (
                  <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : v.icon === 'zap' ? (
                  <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                ) : v.icon === 'flag' ? (
                  <Flag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                )}
                <span className="text-zinc-300 font-medium">{v.name}:</span>
                <span className="font-mono-num font-bold text-white tabular-nums">
                  {Number.isInteger(v.value) ? v.value : fmt(v.value, 1)}
                </span>
              </div>
            ))}
          </div>
        )}

        {(() => {
          const vehicleState = telemetry.vehicleState ?? playMode.vehicleState ?? null;
          const isRidingVehicle =
            vehicleState?.phase === 'riding' || vehicleState?.phase === 'mounting';
          const vehicleLabel =
            vehicleState?.kind === 'bici'
              ? 'En bici'
              : vehicleState?.kind === 'moto'
              ? 'En moto'
              : vehicleState?.kind === 'camion'
              ? 'En camión'
              : vehicleState?.kind === 'tractor'
              ? 'En tractor'
              : 'En auto';
          return (
            <div
              className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-zinc-950/90 border text-zinc-100 shadow-lg text-xs ${
                telemetry.liquidState === 'lava'
                  ? 'border-orange-500/70'
                  : telemetry.liquidState === 'water'
                  ? 'border-sky-500/60'
                  : isRidingVehicle
                  ? 'border-sky-400/70'
                  : 'border-emerald-500/40'
              }`}
            >
              {telemetry.liquidState === 'lava' ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-orange-400">
                  <Flame className="w-3.5 h-3.5" />
                  <span>¡En lava!</span>
                </span>
              ) : telemetry.liquidState === 'water' ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-400">
                  <Waves className="w-3.5 h-3.5" />
                  <span>Nadando</span>
                </span>
              ) : isRidingVehicle ? (
                <span
                  data-testid="play-vehicle-status"
                  className="inline-flex items-center gap-1.5 font-semibold text-sky-300"
                >
                  <CarFront className="w-3.5 h-3.5" />
                  <span>{vehicleLabel}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                  <Footprints className="w-3.5 h-3.5" />
                  <span>
                    {telemetry.climbing
                      ? 'Trepando'
                      : telemetry.grounded
                      ? 'En piso'
                      : 'En el aire'}
                  </span>
                </span>
              )}
              {showHeightHud && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">
                    |
                  </span>
                  <span
                    data-testid="play-height-hud"
                    className="font-mono-num text-zinc-300 tabular-nums"
                  >
                    Altura {fmt(telemetry.pos.z, 2)} m
                  </span>
                </>
              )}
              <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span
                data-testid="play-speed-hud"
                className="font-mono-num text-zinc-300 hidden sm:inline tabular-nums"
              >
                {fmt(telemetry.speed, 1)} m/s
              </span>
              {!playMode.gravityEnabled && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10.5px] font-medium">
                  Sin gravedad
                </span>
              )}
            </div>
          );
        })()}

        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-zinc-950/85 border border-zinc-700/80 text-[11px] text-zinc-300 shadow">
          {playMode.pointerLocked ? (
            <span>Mouse capturado · Presioná Esc para liberar el cursor</span>
          ) : (
            <span>Hacé clic o arrastrá en el visor para girar la cámara</span>
          )}
        </div>
      </div>

      {/* Top-Right Visible Quests / Objectives Tracker + Goal Compass */}
      {(showQuestsHud || showGoalCompass) &&
        !playMode.gameOver &&
        !playMode.victory && (
          <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-1.5 w-60 max-w-[calc(100vw-24px)]">
            {showGoalCompass && goalDistance !== null && (
              <div
                data-testid="play-goal-compass"
                className={`px-2.5 py-1 rounded-full border shadow-lg flex items-center gap-1.5 text-[11px] font-semibold backdrop-blur-xs ${
                  goalLockedByQuests
                    ? 'bg-zinc-950/88 border-amber-500/45 text-amber-200'
                    : 'bg-zinc-950/88 border-emerald-400/55 text-emerald-200'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <g transform={`rotate(${goalBearingDeg} 12 12)`}>
                    <path
                      d="M12 3l6 14-6-3.5L6 17l6-14z"
                      fill="currentColor"
                    />
                  </g>
                </svg>
                {goalLockedByQuests ? (
                  <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                ) : (
                  <Flag className="w-3 h-3 text-emerald-400 shrink-0" />
                )}
                <span className="truncate">
                  {goalLockedByQuests ? 'Meta cerrada' : 'Meta'}
                </span>
                <span className="font-mono-num tabular-nums opacity-90">
                  {fmt(goalDistance, 1)} m
                </span>
              </div>
            )}

            {showQuestsHud && (
              <div
                data-testid="play-quests-hud"
                className={`w-full rounded-xl bg-zinc-950/88 border text-zinc-100 shadow-lg overflow-hidden ${
                  allQuestsDone
                    ? 'border-amber-400/70'
                    : 'border-emerald-500/35'
                }`}
              >
                <button
                  type="button"
                  data-testid="play-quests-toggle-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setQuestsExpanded((v) => !v);
                  }}
                  className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    {allQuestsDone ? (
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <ListChecks className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {allQuestsDone ? '¡Objetivos listos!' : 'Objetivos'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0 font-mono-num text-[10.5px] tabular-nums text-emerald-300">
                    <span>
                      {completedQuestsCount}/{quests.length}
                    </span>
                    {questsExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                  </span>
                </button>
                {questsExpanded && (
                  <ul className="px-2.5 pb-2 pt-1 space-y-1.5 border-t border-white/10">
                    {quests.map((q, idx) => {
                      const pct =
                        q.goalKind === 'manual'
                          ? q.completed
                            ? 100
                            : 0
                          : Math.max(
                              0,
                              Math.min(
                                100,
                                Math.round(
                                  (Math.max(0, q.current) / Math.max(1, q.target)) *
                                    100
                                )
                              )
                            );
                      return (
                        <li
                          key={q.id}
                          data-testid={`play-quest-item-${idx}`}
                          className={`space-y-1 text-[11px] leading-snug ${
                            q.completed ? 'text-emerald-300/85' : 'text-zinc-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-start gap-1.5 min-w-0">
                              {q.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                              )}
                              <span className="min-w-0">
                                <span
                                  className={
                                    q.completed ? 'line-through opacity-80' : ''
                                  }
                                >
                                  {q.title}
                                </span>
                                {q.rewardLabel && !q.completed && (
                                  <span className="block text-[9.5px] text-amber-300/90 font-medium">
                                    Premio: {q.rewardLabel}
                                  </span>
                                )}
                              </span>
                            </span>
                            {q.progressLabel && (
                              <span
                                className={`font-mono-num text-[10px] shrink-0 mt-0.5 px-1 rounded tabular-nums ${
                                  q.completed
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-zinc-800 text-zinc-300'
                                }`}
                              >
                                {q.progressLabel}
                              </span>
                            )}
                          </div>
                          {q.goalKind !== 'manual' && q.target > 1 && (
                            <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                              <svg
                                viewBox="0 0 100 4"
                                preserveAspectRatio="none"
                                className="w-full h-full block"
                                aria-hidden="true"
                              >
                                <rect
                                  x="0"
                                  y="0"
                                  width={pct}
                                  height="4"
                                  fill={q.completed ? '#34d399' : '#38bdf8'}
                                />
                              </svg>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

      {/* Trigger Message Banner */}
      {activeMessage &&
        !playMode.paused &&
        !playMode.gameOver &&
        !playMode.victory && (
          <div
            data-testid="play-message-banner"
            className={`pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 max-w-md px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-semibold text-center ${
              activeMessage.tone === 'success'
                ? 'bg-emerald-950/92 border-emerald-400/75 text-emerald-100'
                : activeMessage.tone === 'warning'
                ? 'bg-amber-950/92 border-amber-400/75 text-amber-100'
                : activeMessage.tone === 'error'
                ? 'bg-rose-950/92 border-rose-400/75 text-rose-100'
                : 'bg-zinc-950/92 border-cyan-400/75 text-cyan-100'
            }`}
          >
            {activeMessage.text}
          </div>
        )}

      {/* Bottom-center action prompt + controls stack (guarantees prompt is never covered) */}

      {/* Victory Modal Overlay */}
      {playMode.victory && (
        <div
          data-testid="play-victory-modal"
          className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/75 p-4"
        >
          <div className="w-full max-w-xs rounded-2xl bg-zinc-900 border border-amber-400/70 p-5 text-zinc-100 shadow-2xl space-y-4 text-center">
            <div className="flex flex-col items-center gap-2">
              <div className="w-11 h-11 rounded-full bg-amber-500/20 border border-amber-400/60 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-amber-400" />
              </div>
              <h2 className="text-base font-bold text-amber-300">
                {playMode.totalLevels > 1
                  ? `¡Completaste los ${playMode.totalLevels} niveles!`
                  : '¡Llegaste a la meta!'}
              </h2>
              <p className="text-xs text-zinc-300">
                {playMode.totalLevels > 1
                  ? `Superaste todas las pantallas con ${lives} ${
                      lives === 1 ? 'corazón' : 'corazones'
                    }.`
                  : `Completaste ${playMode.currentLevelName || 'el nivel'} con ${lives} ${
                      lives === 1 ? 'corazón' : 'corazones'
                    }.`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-300">
                <span className="px-2 py-0.5 rounded bg-zinc-800 font-mono-num">
                  ⭐ {score} pts
                </span>
                <span className="px-2 py-0.5 rounded bg-zinc-800 font-mono-num">
                  ⏱ {formatPlayClock(elapsedTimeSec)}
                </span>
                {coinsTotal > 0 && (
                  <span className="px-2 py-0.5 rounded bg-zinc-800 font-mono-num">
                    🪙 {coinsCollected}/{coinsTotal}
                  </span>
                )}
                {totalInventoryCount > 0 && (
                  <span className="px-2 py-0.5 rounded bg-zinc-800 font-mono-num">
                    🎒 {totalInventoryCount} en mochila
                  </span>
                )}
                {quests.length > 0 && (
                  <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-mono-num">
                    ✓ {completedQuestsCount}/{quests.length} misiones
                  </span>
                )}
                {bestScoreInfo && bestScoreInfo.best > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded font-mono-num ${
                      bestScoreInfo.isNew
                        ? 'bg-amber-500/25 border border-amber-400/60 text-amber-200 font-semibold'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {bestScoreInfo.isNew
                      ? `🏆 ¡Nuevo récord! ${bestScoreInfo.best} pts`
                      : `Récord: ${bestScoreInfo.best} pts`}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="w-full px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Jugar de nuevo (R)</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                className="w-full px-3 py-2 rounded-lg border border-red-500/50 bg-red-950/60 hover:bg-red-900/70 text-red-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop — Volver al Editor</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal Overlay */}
      {playMode.gameOver && !playMode.victory && (
        <div
          data-testid="play-gameover-modal"
          className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/75 p-4"
        >
          <div className="w-full max-w-xs rounded-2xl bg-zinc-900 border border-rose-500/60 p-5 text-zinc-100 shadow-2xl space-y-4 text-center">
            <div className="flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-1">
                {Array.from({ length: maxLives }, (_, idx) => (
                  <Heart
                    key={idx}
                    className="w-5 h-5 text-zinc-700 fill-zinc-800"
                  />
                ))}
              </div>
              <h2 className="text-base font-bold text-rose-400">
                {timerMode === 'countdown' && timerRemainingSec <= 0
                  ? '¡Se acabó el tiempo!'
                  : '¡Te quedaste sin corazones!'}
              </h2>
              <p className="text-xs text-zinc-400">
                {timerMode === 'countdown' && timerRemainingSec <= 0
                  ? 'El reloj llegó a 00:00. Podés reintentar desde el inicio o volver al Editor.'
                  : activeMessage?.text
                  ? `${activeMessage.text}. Perdiste todas las vidas. Podés reintentar desde el inicio o volver al Editor.`
                  : 'Perdiste todas las vidas. Podés reintentar desde el inicio o volver al Editor.'}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="w-full px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reintentar desde el inicio (R)</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                className="w-full px-3 py-2 rounded-lg border border-red-500/50 bg-red-950/60 hover:bg-red-900/70 text-red-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop — Volver al Editor</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal Overlay */}
      {playMode.paused && !playMode.gameOver && !playMode.victory && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/65 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-zinc-900 border border-zinc-700 p-5 text-zinc-100 shadow-2xl space-y-4 text-center">
            <div>
              <h2 className="text-base font-bold text-white">Simulación en pausa</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Podés continuar jugando, cambiar el personaje o volver al Editor.
              </p>
            </div>

            <div className="text-left space-y-1.5 pt-1 border-t border-zinc-800">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Personaje (3ª persona)</span>
                {playMode.perspective !== 'third' && (
                  <button
                    type="button"
                    onClick={() => onSetPerspective('third')}
                    className="text-amber-300 hover:text-amber-200 underline"
                  >
                    Ver en 3ª
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {PLAY_AVATAR_PRESETS.map((p) => {
                  const active = playAvatar.preset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        onSetPlayAvatar({
                          preset: p.id,
                          primaryColor: p.defaultPrimary,
                          secondaryColor: p.defaultSecondary,
                        })
                      }
                      className={`px-1.5 py-1 rounded text-[10.5px] border truncate transition-colors ${
                        active
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200 font-semibold'
                          : 'border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
                {playAvatar.customMeshId && (
                  <button
                    type="button"
                    onClick={() => onSetPlayAvatar({ preset: 'custom' })}
                    className={`px-1.5 py-1 rounded text-[10.5px] border truncate transition-colors ${
                      playAvatar.preset === 'custom'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold'
                        : 'border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300'
                    }`}
                  >
                    {playAvatar.customName || 'Propio'}
                  </button>
                )}
              </div>
              <label className="w-full px-2 py-1 rounded border border-dashed border-zinc-700 bg-zinc-800/60 hover:bg-zinc-800 text-[11px] text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload className="w-3 h-3 text-sky-400 shrink-0" />
                <span>Subir .obj propio</span>
                <input
                  type="file"
                  accept=".obj,.mtl,.jpg,.jpeg,.png,.bmp,.webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      onImportCustomPlayAvatar(e.target.files);
                    }
                    e.currentTarget.value = '';
                  }}
                />
              </label>
              {playAvatar.customMeshId && (
                <div className="flex items-center justify-between gap-1 pt-0.5 text-[10.5px] text-zinc-400">
                  <span>Animación:</span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onSetPlayAvatar({ preset: 'custom', customAnim: 'walk' })
                      }
                      className={`px-2 py-0.5 rounded border ${
                        (playAvatar.customAnim ?? 'walk') === 'walk'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold'
                          : 'border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                      }`}
                    >
                      Caminar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetPlayAvatar({ preset: 'custom', customAnim: 'bob' })
                      }
                      className={`px-2 py-0.5 rounded border ${
                        playAvatar.customAnim === 'bob'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold'
                          : 'border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                      }`}
                    >
                      Rebote
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mb-3 p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/70 text-left space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-200">
                <span className="flex items-center gap-1.5">
                  {soundSettings.enabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                  )}
                  Sonido y ambiente
                </span>
                <button
                  type="button"
                  onClick={onToggleSoundMute}
                  className={`px-2 py-0.5 rounded border text-[10.5px] font-medium transition-colors ${
                    soundSettings.enabled
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-700 bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {soundSettings.enabled ? 'Activo (M)' : 'Silenciado (M)'}
                </button>
              </div>
              <select
                value={soundSettings.ambiencePreset}
                disabled={!soundSettings.enabled}
                onChange={(e) =>
                  onSetSoundSettings({
                    ambiencePreset: e.target.value as SoundAmbiencePreset,
                  })
                }
                className="w-full px-2 py-1 rounded text-[11px] border border-zinc-700 bg-zinc-800 text-zinc-200 disabled:opacity-50"
              >
                {SOUND_AMBIENCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between text-[10.5px] text-zinc-400">
                    <span>Efectos</span>
                    <span className="font-mono-num">
                      {Math.round(soundSettings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    disabled={!soundSettings.enabled}
                    value={soundSettings.sfxVolume}
                    onChange={(e) =>
                      onSetSoundSettings({ sfxVolume: parseFloat(e.target.value) })
                    }
                    className="w-full h-1.5 accent-sky-400 disabled:opacity-50"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10.5px] text-zinc-400">
                    <span>Ambiente</span>
                    <span className="font-mono-num">
                      {Math.round(soundSettings.ambienceVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    disabled={
                      !soundSettings.enabled ||
                      soundSettings.ambiencePreset === 'off'
                    }
                    value={soundSettings.ambienceVolume}
                    onChange={(e) =>
                      onSetSoundSettings({
                        ambienceVolume: parseFloat(e.target.value),
                      })
                    }
                    className="w-full h-1.5 accent-amber-400 disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Reanudar (P)</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full px-3 py-2 rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar desde el inicio</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                className="w-full px-3 py-2 rounded-lg border border-red-500/50 bg-red-950/60 hover:bg-red-900/70 text-red-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop — Volver al Editor</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Left Player Inventory Dock */}
      {(inventory.length > 0 || inventoryOpen) &&
        !playMode.paused &&
        !playMode.gameOver &&
        !playMode.victory && (
          <div
            data-testid="play-inventory-hud"
            className="pointer-events-auto absolute left-3 bottom-16 sm:bottom-3 z-20 flex flex-col items-start gap-1.5 max-w-[calc(100vw-1.5rem)]"
          >
            {inventoryOpen && (
              <div
                data-testid="play-inventory-panel"
                className="w-72 rounded-xl bg-zinc-950/92 backdrop-blur-sm border border-white/15 text-zinc-100 shadow-2xl p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
                    <Backpack className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Inventario</span>
                    <span className="font-mono-num tabular-nums text-[10.5px] text-zinc-400">
                      ({totalInventoryCount}{' '}
                      {totalInventoryCount === 1 ? 'objeto' : 'objetos'})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleInventory();
                    }}
                    className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                    title="Cerrar inventario (Atajo I)"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {inventory.length === 0 ? (
                  <div
                    data-testid="play-inventory-empty"
                    className="py-5 px-3 rounded-lg border border-dashed border-white/10 bg-white/[0.02] text-center space-y-1"
                  >
                    <Package className="w-5 h-5 text-zinc-500 mx-auto" />
                    <p className="text-[11px] text-zinc-400 leading-snug">
                      Tu inventario está vacío. Recogé llaves, gemas u objetos
                      especiales del mapa.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5">
                    {Array.from({ length: slotCount }, (_, idx) => {
                      const item = inventory[idx];
                      if (!item) {
                        return (
                          <div
                            key={`empty-${idx}`}
                            className="h-14 rounded-lg border border-white/10 bg-white/[0.02]"
                          />
                        );
                      }
                      const meta = getInventoryKindMeta(item.kind);
                      const isSelected = selectedInventoryId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid="play-inventory-slot"
                          title={item.name}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onSelectInventoryItem(isSelected ? null : item.id);
                          }}
                          className={`relative h-14 px-1 pt-1 pb-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-colors ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400/70'
                              : `${meta.slotBg} hover:border-white/30`
                          }`}
                        >
                          {idx < 9 && (
                            <span className="absolute top-0.5 left-1 font-mono-num text-[9px] text-zinc-400 tabular-nums">
                              {idx + 1}
                            </span>
                          )}
                          <InventoryItemIcon kind={item.kind} className="w-4 h-4" />
                          <span className="w-full truncate text-[9.5px] font-medium text-zinc-200 leading-tight px-0.5">
                            {item.name}
                          </span>
                          {item.count > 1 && (
                            <span className="absolute top-0.5 right-1 font-mono-num text-[9.5px] font-bold text-white tabular-nums">
                              ×{item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedInventoryItem && (
                  <div
                    data-testid="play-inventory-detail"
                    className="p-2 rounded-lg border border-white/10 bg-zinc-900/90 flex items-start gap-2 text-[11px]"
                  >
                    <div className="mt-0.5 shrink-0">
                      <InventoryItemIcon
                        kind={selectedInventoryItem.kind}
                        className="w-4 h-4"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-zinc-100 truncate">
                          {selectedInventoryItem.name}
                        </span>
                        <span
                          className={`text-[10px] font-medium shrink-0 ${
                            getInventoryKindMeta(selectedInventoryItem.kind).accentText
                          }`}
                        >
                          {getInventoryKindMeta(selectedInventoryItem.kind).label}
                          {selectedInventoryItem.count > 1
                            ? ` ×${selectedInventoryItem.count}`
                            : ''}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-0.5">
                        {selectedInventoryItem.kind === 'key'
                          ? 'Abre puertas o disparadores que pidan esta llave.'
                          : selectedInventoryItem.pointsEach > 0
                          ? `Sumó +${selectedInventoryItem.pointsEach} pts al recoger.`
                          : 'Objeto guardado en tu inventario.'}
                      </p>
                      <div className="mt-2 flex items-center justify-end">
                        <button
                          type="button"
                          data-testid="play-inventory-drop-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onDropInventoryItem(selectedInventoryItem.id);
                          }}
                          className="px-2 py-1 rounded-md border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 text-[10.5px] font-semibold flex items-center gap-1 transition-colors"
                          title="Sacar objeto del inventario y dejarlo frente a vos (Atajo Q)"
                        >
                          <ArrowDownToLine className="w-3 h-3 shrink-0" />
                          <span>Sacar al mapa (Q)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!inventoryOpen && inventory.length > 0 && (
              <div
                data-testid="play-inventory-hotbar"
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-zinc-950/90 backdrop-blur-sm border shadow-xl transition-colors ${
                  recentGainPulse
                    ? 'border-amber-400/80 ring-1 ring-amber-400/50'
                    : 'border-white/10'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleInventory();
                  }}
                  className="px-1.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 flex items-center gap-1 text-[11px] font-medium shrink-0"
                  title="Abrir inventario completo (Atajo I)"
                >
                  <Backpack className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-mono-num tabular-nums">{totalInventoryCount}</span>
                </button>

                {inventory.slice(0, 4).map((item, idx) => {
                  const isSelected = selectedInventoryId === item.id;
                  const meta = getInventoryKindMeta(item.kind);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid="play-inventory-slot"
                      title={`${item.name}${item.count > 1 ? ` (×${item.count})` : ''}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectInventoryItem(isSelected ? null : item.id);
                      }}
                      className={`px-2 py-1 rounded-lg border flex items-center gap-1.5 text-[11px] max-w-[110px] transition-colors ${
                        isSelected
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : `${meta.slotBg} text-zinc-200 hover:border-white/30`
                      }`}
                    >
                      <span className="font-mono-num text-[9.5px] text-zinc-400 tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <InventoryItemIcon
                        kind={item.kind}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                      <span className="truncate font-medium">{item.name}</span>
                      {item.count > 1 && (
                        <span className="font-mono-num text-[10px] font-bold text-zinc-100 tabular-nums shrink-0">
                          ×{item.count}
                        </span>
                      )}
                    </button>
                  );
                })}

                {inventory.length > 4 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleInventory();
                    }}
                    className="px-1.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[10.5px] font-mono-num text-zinc-300 tabular-nums"
                    title="Ver todos los objetos del inventario (Atajo I)"
                  >
                    +{inventory.length - 4}
                  </button>
                )}

                {selectedInventoryItem && (
                  <button
                    type="button"
                    data-testid="play-inventory-hotbar-drop"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onDropInventoryItem(selectedInventoryItem.id);
                    }}
                    className="px-2 py-1 rounded-lg border border-amber-400/60 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 text-[10.5px] font-semibold flex items-center gap-1 shrink-0 transition-colors"
                    title={`Sacar "${selectedInventoryItem.name}" al mapa (Atajo Q)`}
                  >
                    <ArrowDownToLine className="w-3 h-3 shrink-0" />
                    <span>Sacar (Q)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

      {/* Bottom-Center Action Prompt + Dialogue Modal + Collapsible Controls Bar */}
      {(() => {
        const vehiclePhase =
          telemetry.vehicleState?.phase ?? playMode.vehicleState?.phase ?? 'none';
        const isRidingVehicle =
          vehiclePhase === 'riding' || vehiclePhase === 'mounting';
        const activeDialogue =
          telemetry.activeDialogue ?? playMode.activeDialogue ?? null;
        return (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-[25] flex flex-col items-center gap-2 max-w-[95vw] md:max-w-[min(760px,calc(100vw-22rem))]">
            {/* Interactive NPC Dialogue Card */}
            {activeDialogue &&
              !playMode.paused &&
              !playMode.gameOver &&
              !playMode.victory && (
                <div
                  data-testid="play-dialogue-modal"
                  className={`pointer-events-auto rounded-xl bg-zinc-950/95 border border-emerald-400/75 text-zinc-100 shadow-2xl p-3.5 space-y-2.5 ${
                    activeDialogue.trades?.length || activeDialogue.shops?.length
                      ? 'w-[min(580px,94vw)] max-h-[78vh] overflow-y-auto'
                      : 'w-[min(540px,92vw)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="p-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
                        {activeDialogue.shops?.length ? (
                          <ShoppingBag className="w-3.5 h-3.5" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-emerald-200 truncate">
                          {activeDialogue.npcName}
                        </div>
                        {activeDialogue.role ? (
                          <div className="text-[10.5px] text-zinc-400 truncate">
                            {activeDialogue.role}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {activeDialogue.wallet && (
                        <div className="hidden sm:flex items-center gap-2 text-[10.5px] font-mono-num text-zinc-200 pr-2 border-r border-zinc-800">
                          <span className="text-yellow-300">
                            🪙 {activeDialogue.wallet.coins}
                          </span>
                          <span className="text-amber-300">
                            ⭐ {activeDialogue.wallet.score}
                          </span>
                          <span className="text-rose-300">
                            ❤️ {activeDialogue.wallet.lives}/{activeDialogue.wallet.maxLives}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        data-testid="play-dialogue-close"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onCloseDialogue();
                        }}
                        className="px-2 py-0.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-[11px] text-zinc-300 flex items-center gap-1 shrink-0"
                        title="Cerrar diálogo (Esc)"
                      >
                        <X className="w-3 h-3" />
                        <span>Cerrar [Esc]</span>
                      </button>
                    </div>
                  </div>

                  {activeDialogue.lastActionNote && (
                    <div
                      data-testid="play-npc-action-note"
                      className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium ${
                        activeDialogue.lastActionNote.tone === 'success'
                          ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-100'
                          : activeDialogue.lastActionNote.tone === 'warning'
                          ? 'border-amber-400/60 bg-amber-950/60 text-amber-100'
                          : 'border-sky-400/60 bg-sky-950/60 text-sky-100'
                      }`}
                    >
                      {activeDialogue.lastActionNote.text}
                    </div>
                  )}

                  {activeDialogue.text && (
                    <p
                      data-testid="play-dialogue-text"
                      className="text-xs sm:text-[13px] leading-relaxed text-zinc-100 whitespace-pre-wrap"
                    >
                      {activeDialogue.text}
                    </p>
                  )}

                  {/* Info Trades (Objeto o dinero -> Información) */}
                  {activeDialogue.trades && activeDialogue.trades.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {activeDialogue.trades.map((trade, idx) => (
                        <div
                          key={trade.triggerId}
                          data-testid={`play-npc-trade-${idx}`}
                          className="p-2.5 rounded-lg border border-amber-400/45 bg-amber-950/25 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                                <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                <span>{trade.label}</span>
                              </div>
                              {!trade.unlocked && trade.offerText && (
                                <p className="text-[11px] text-zinc-300 mt-0.5 leading-snug">
                                  {trade.offerText}
                                </p>
                              )}
                            </div>
                            <span className="text-[10.5px] font-mono-num text-amber-300 shrink-0">
                              {trade.unlocked ? 'Desbloqueado' : trade.paymentLabel}
                            </span>
                          </div>

                          {trade.unlocked ? (
                            <div
                              data-testid={`play-npc-trade-info-${idx}`}
                              className="p-2 rounded-md border border-emerald-400/50 bg-emerald-950/45 text-xs text-emerald-100 leading-relaxed whitespace-pre-wrap"
                            >
                              {trade.infoText}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-[10.5px] text-zinc-400">
                                <strong className="text-zinc-200 font-mono-num">{trade.haveLabel}</strong>
                              </span>
                              <button
                                type="button"
                                data-testid={`play-npc-trade-btn-${idx}`}
                                disabled={!trade.canAfford}
                                onClick={(e) => {
                                  e.currentTarget.blur();
                                  onExecuteNpcTrade(trade.triggerId);
                                }}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                  trade.canAfford
                                    ? 'border-amber-400 bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 cursor-pointer'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-500 cursor-not-allowed'
                                }`}
                              >
                                Intercambiar ({trade.paymentLabel})
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Shops (Vender artículos) */}
                  {activeDialogue.shops && activeDialogue.shops.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {activeDialogue.shops.map((shop, sIdx) => (
                        <div
                          key={shop.triggerId}
                          data-testid={`play-npc-shop-${sIdx}`}
                          className="p-2.5 rounded-lg border border-sky-400/45 bg-sky-950/25 space-y-2"
                        >
                          <div>
                            <div className="text-xs font-semibold text-sky-200 flex items-center gap-1.5">
                              <ShoppingBag className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              <span>{shop.title}</span>
                            </div>
                            {shop.greeting && (
                              <p className="text-[11px] text-zinc-300 mt-0.5 leading-snug">
                                {shop.greeting}
                              </p>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            {shop.items.map((item, iIdx) => (
                              <div
                                key={item.itemId}
                                data-testid={`play-npc-shop-item-${sIdx}-${iIdx}`}
                                className="px-2.5 py-2 rounded-lg border border-white/10 bg-zinc-900/85 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
                                    {item.kind === 'key' ? (
                                      <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                    ) : item.kind === 'heal' ? (
                                      <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                    ) : item.kind === 'points' ? (
                                      <Star className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                    ) : item.kind === 'var' ? (
                                      <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                    ) : (
                                      <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                                    )}
                                    <span className="truncate">{item.name}</span>
                                    {item.remainingStock !== null && (
                                      <span className="text-[10px] font-mono-num text-zinc-400 shrink-0">
                                        {item.soldOut
                                          ? '(Agotado)'
                                          : `(Stock: ${item.remainingStock})`}
                                      </span>
                                    )}
                                  </div>
                                  {item.description && (
                                    <p className="text-[10.5px] text-zinc-400 mt-0.5 leading-snug">
                                      {item.description}
                                    </p>
                                  )}
                                  <div className="text-[10px] text-zinc-400 mt-0.5 font-mono-num">
                                    {item.haveLabel}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid={`play-npc-buy-btn-${sIdx}-${iIdx}`}
                                  disabled={item.soldOut || !item.canAfford}
                                  onClick={(e) => {
                                    e.currentTarget.blur();
                                    onBuyNpcShopItem(item.triggerId, item.itemId);
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shrink-0 transition-colors ${
                                    item.soldOut
                                      ? 'border-zinc-700 bg-zinc-900 text-zinc-500 cursor-not-allowed'
                                      : item.canAfford
                                      ? 'border-sky-400 bg-sky-500/25 hover:bg-sky-500/35 text-sky-100 cursor-pointer'
                                      : 'border-zinc-700 bg-zinc-900 text-zinc-500 cursor-not-allowed'
                                  }`}
                                >
                                  {item.soldOut ? 'Agotado' : `Comprar · ${item.priceLabel}`}
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeDialogue.choices.length > 0 ? (
                    <div className="space-y-1.5 pt-1">
                      {activeDialogue.choices.map((choice, idx) => {
                        const canChoose = !choice.locked;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            data-testid={`play-dialogue-choice-${idx}`}
                            disabled={!canChoose}
                            onClick={(e) => {
                              e.currentTarget.blur();
                              onChooseDialogueOption(choice.id);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                              canChoose
                                ? 'border-emerald-400/55 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 cursor-pointer'
                                : 'border-zinc-700/80 bg-zinc-900/80 text-zinc-500 cursor-not-allowed'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-mono-num px-1.5 py-0.5 rounded text-[10.5px] font-bold shrink-0 ${
                                  canChoose
                                    ? 'bg-emerald-400 text-zinc-950'
                                    : 'bg-zinc-700 text-zinc-300'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="truncate">{choice.label}</span>
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              {choice.badges && choice.badges.length > 0 && canChoose && (
                                <span className="flex items-center gap-1">
                                  {choice.badges.slice(0, 3).map((badge, bIdx) => (
                                    <span
                                      key={bIdx}
                                      className="px-1.5 py-0.5 rounded bg-emerald-400/15 border border-emerald-400/35 text-[9.5px] font-mono-num text-emerald-200 whitespace-nowrap"
                                    >
                                      {badge}
                                    </span>
                                  ))}
                                </span>
                              )}
                              {!canChoose && choice.lockReason && (
                                <span className="inline-flex items-center gap-1 text-[10.5px] text-amber-400 shrink-0">
                                  <Lock className="w-3 h-3" />
                                  <span>{choice.lockReason}</span>
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="button"
                        data-testid="play-dialogue-next"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onAdvanceDialogue();
                        }}
                        className="px-3 py-1 rounded-lg border border-emerald-400/70 bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-100 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <span className="font-mono-num px-1 py-0.5 rounded bg-emerald-400 text-zinc-950 text-[10px] font-bold">
                          E
                        </span>
                        <span>
                          {activeDialogue.hasNext ? 'Continuar' : 'Finalizar'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}

            {/* [E] Interactive Prompt always sits cleanly above the controls bar */}
            {!activeDialogue &&
              interactPrompt &&
              !rtsPanelOpen &&
              !rtsAimUnit &&
              !rtsAimBuilding &&
              !playMode.paused &&
              !playMode.gameOver &&
              !playMode.victory && (
                <div
                  data-testid="play-interact-prompt"
                  className="pointer-events-auto"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onInteract();
                    }}
                    className={`px-3.5 py-1.5 rounded-xl bg-zinc-950/95 border text-xs font-semibold shadow-xl flex items-center gap-2 hover:bg-zinc-900 transition-colors ${
                      interactPrompt.startsWith('Comprar ')
                        ? 'border-amber-400/85 text-amber-100'
                        : interactPrompt.startsWith('🔒 ')
                        ? 'border-rose-400/85 text-rose-100'
                        : interactPrompt.startsWith('Subir a ') ||
                          interactPrompt.startsWith('Hablar con ')
                        ? 'border-emerald-400/85 text-emerald-100'
                        : interactPrompt.startsWith('Bajar de ')
                        ? 'border-sky-400/85 text-sky-100'
                        : 'border-cyan-400/80 text-cyan-100'
                    }`}
                  >
                    <span
                      className={`font-mono-num px-1.5 py-0.5 rounded text-zinc-950 font-bold ${
                        interactPrompt.startsWith('Comprar ')
                          ? 'bg-amber-400'
                          : interactPrompt.startsWith('🔒 ')
                          ? 'bg-rose-400'
                          : interactPrompt.startsWith('Subir a ') ||
                            interactPrompt.startsWith('Hablar con ')
                          ? 'bg-emerald-400'
                          : interactPrompt.startsWith('Bajar de ')
                          ? 'bg-sky-400'
                          : 'bg-cyan-500'
                      }`}
                    >
                      E
                    </span>
                    <span>
                      {interactPrompt.startsWith('Comprar ') ||
                      interactPrompt.startsWith('🔒 ') ||
                      interactPrompt.startsWith('Subir a ') ||
                      interactPrompt.startsWith('Bajar de ') ||
                      interactPrompt.startsWith('Hablar con ')
                        ? interactPrompt
                        : `Interactuar con ${interactPrompt}`}
                    </span>
                  </button>
                </div>
              )}

            <div
              data-testid="play-controls-bar"
              onMouseEnter={() => setControlsHovered(true)}
              onMouseLeave={() => setControlsHovered(false)}
              className={`pointer-events-auto flex flex-wrap items-center justify-center rounded-xl bg-zinc-950/90 border border-zinc-700/85 text-zinc-200 shadow-xl text-[11px] transition-all ${
                controlsExpanded ? 'gap-2 px-3 py-1.5' : 'gap-1.5 px-2 py-1'
              }`}
            >
              {controlsExpanded ? (
                <>
                  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pr-2 border-r border-zinc-800">
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded">
                      WASD
                    </span>
                    <span className="text-zinc-400">
                      {isRidingVehicle ? 'Conducir' : 'Mover'}
                    </span>
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded">
                      Espacio
                    </span>
                    <span className="text-zinc-400">
                      {isRidingVehicle
                        ? 'Freno'
                        : telemetry.liquidState === 'water'
                        ? 'Nadar'
                        : 'Saltar'}
                    </span>
                    {!isRidingVehicle && (
                      <>
                        <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded">
                          F
                        </span>
                        <span className="text-zinc-400">Empujar</span>
                      </>
                    )}
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded hidden sm:inline">
                      E
                    </span>
                    <span className="text-zinc-400 hidden sm:inline">
                      {isRidingVehicle ? 'Bajar' : 'Activar'}
                    </span>
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded hidden sm:inline">
                      Shift
                    </span>
                    <span className="text-zinc-400 hidden sm:inline">
                      {isRidingVehicle ? 'Turbo' : 'Correr'}
                    </span>
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded hidden md:inline">
                      C
                    </span>
                    <span className="text-zinc-400 hidden md:inline">Cámara</span>
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded hidden md:inline">
                      I
                    </span>
                    <span className="text-zinc-400 hidden md:inline">Mochila</span>
                    <span className="font-mono-num text-zinc-100 bg-zinc-800 px-1.5 py-0.5 rounded hidden md:inline">
                      Q
                    </span>
                    <span className="text-zinc-400 hidden md:inline">Sacar</span>
                  </div>

                  <button
                    type="button"
                    data-testid="play-inventory-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleInventory();
                    }}
                    className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                      inventoryOpen
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                    }`}
                    title="Abrir o cerrar inventario (Atajo I)"
                  >
                    <Backpack className="w-3 h-3 text-amber-400" />
                    <span>Inventario</span>
                    <span className="font-mono-num tabular-nums text-[10px] text-zinc-300">
                      ({totalInventoryCount})
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="play-build-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleBuildMode?.();
                    }}
                    className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                      rtsBuildActive
                        ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-200'
                        : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                    }`}
                    title="Abrir o cerrar construcción en tiempo real (Atajo B)"
                  >
                    <Hammer className="w-3 h-3 text-emerald-400" />
                    <span>Construir (B)</span>
                  </button>

                  {(rtsEnabled || rtsUnitCount > 0) && (
                    <button
                      type="button"
                      data-testid="play-orders-toggle"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        if (rtsOrderMenu?.open) {
                          onCloseOrderMenu?.();
                        } else {
                          onOpenOrderMenu?.('all');
                        }
                      }}
                      className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                        rtsOrderMenu?.open
                          ? 'border-sky-400/80 bg-sky-500/25 text-sky-200'
                          : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                      }`}
                      title="Dar órdenes rápidas a todas tus unidades (Atajo O)"
                    >
                      <Users className="w-3 h-3 text-sky-400" />
                      <span>Órdenes (O)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSetPerspective(
                        playMode.perspective === 'first' ? 'third' : 'first'
                      );
                    }}
                    className="px-2 py-0.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 flex items-center gap-1 font-medium"
                    title="Alternar entre 1ª y 3ª persona (Atajo C)"
                  >
                    {playMode.perspective === 'first' ? (
                      <>
                        <Eye className="w-3 h-3 text-sky-400" />
                        <span>1ª Persona</span>
                      </>
                    ) : (
                      <>
                        <User className="w-3 h-3 text-amber-400" />
                        <span>3ª Persona</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    data-testid="play-sound-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleSoundMute();
                    }}
                    className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                      soundSettings.enabled
                        ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                        : 'border-red-500/40 bg-red-950/60 hover:bg-red-900/60 text-red-200'
                    }`}
                    title="Activar o silenciar audio (Atajo M)"
                  >
                    {soundSettings.enabled ? (
                      <>
                        <Volume2 className="w-3 h-3 text-emerald-400" />
                        <span>Audio</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-3 h-3 text-red-400" />
                        <span>Silencio</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePause();
                    }}
                    className="px-2 py-0.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 flex items-center gap-1 font-medium"
                    title="Pausar simulación (Atajo P)"
                  >
                    {playMode.paused ? (
                      <>
                        <Play className="w-3 h-3 text-emerald-400" />
                        <span>Reanudar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3 text-amber-400" />
                        <span>Pausa</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onStop();
                    }}
                    className="px-2.5 py-0.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-1"
                    title="Detener simulación y restaurar la escena en el Editor"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>

                  <button
                    type="button"
                    data-testid="play-controls-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setControlsExpanded(false);
                    }}
                    className="px-1.5 py-0.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 flex items-center gap-0.5"
                    title="Minimizar barra de controles"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-testid="play-controls-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      controlsOpenedAtRef.current = Date.now();
                      setControlsExpanded(true);
                    }}
                    className="px-2 py-0.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 flex items-center gap-1 font-medium"
                    title="Expandir barra de controles y atajos"
                  >
                    <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
                    <span>Controles</span>
                  </button>

                  <button
                    type="button"
                    data-testid="play-inventory-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleInventory();
                    }}
                    className={`px-1.5 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                      inventoryOpen
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                    }`}
                    title="Abrir o cerrar inventario (Atajo I)"
                  >
                    <Backpack className="w-3 h-3 text-amber-400" />
                    <span className="font-mono-num tabular-nums text-[10px] text-zinc-300">
                      {totalInventoryCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="play-build-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleBuildMode?.();
                    }}
                    className={`px-1.5 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                      rtsBuildActive
                        ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-200'
                        : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                    }`}
                    title="Abrir o cerrar modo construcción (Atajo B)"
                  >
                    <Hammer className="w-3 h-3 text-emerald-400" />
                    <span className="font-mono-num text-[10px]">B</span>
                  </button>

                  {(rtsEnabled || rtsUnitCount > 0) && (
                    <button
                      type="button"
                      data-testid="play-orders-toggle"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        if (rtsOrderMenu?.open) {
                          onCloseOrderMenu?.();
                        } else {
                          onOpenOrderMenu?.('all');
                        }
                      }}
                      className={`px-1.5 py-0.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                        rtsOrderMenu?.open
                          ? 'border-sky-400/80 bg-sky-500/25 text-sky-200'
                          : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                      }`}
                      title="Dar órdenes rápidas a tus unidades (Atajo O)"
                    >
                      <Users className="w-3 h-3 text-sky-400" />
                      <span className="font-mono-num text-[10px]">O</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="play-sound-toggle"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleSoundMute();
                    }}
                    className={`p-1 rounded-lg border flex items-center justify-center transition-colors ${
                      soundSettings.enabled
                        ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                        : 'border-red-500/40 bg-red-950/60 hover:bg-red-900/60 text-red-200'
                    }`}
                    title={
                      soundSettings.enabled
                        ? 'Silenciar audio (Atajo M)'
                        : 'Activar audio (Atajo M)'
                    }
                  >
                    {soundSettings.enabled ? (
                      <Volume2 className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <VolumeX className="w-3 h-3 text-red-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePause();
                    }}
                    className="p-1 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 flex items-center justify-center"
                    title={
                      playMode.paused ? 'Reanudar (P)' : 'Pausar simulación (P)'
                    }
                  >
                    {playMode.paused ? (
                      <Play className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Pause className="w-3 h-3 text-amber-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onStop();
                    }}
                    className="px-2 py-0.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-1"
                    title="Detener simulación y restaurar la escena en el Editor"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Bottom-Right On-Screen Pad + Jump (for touch/mouse) */}
      <div className="absolute right-4 bottom-4 z-20 select-none flex flex-col gap-1.5 items-center bg-zinc-950/85 p-2.5 rounded-xl border border-zinc-700/80 shadow-xl">
        <div className="grid grid-cols-3 gap-1 w-[132px]">
          <div />
          <button
            type="button"
            {...bindMoveBtn('w')}
            className="h-9 rounded-lg border border-zinc-600 bg-zinc-800 active:bg-emerald-600 text-zinc-100 font-bold text-sm"
          >
            ↑
          </button>
          <div />
          <button
            type="button"
            {...bindMoveBtn('a')}
            className="h-9 rounded-lg border border-zinc-600 bg-zinc-800 active:bg-emerald-600 text-zinc-100 font-bold text-sm"
          >
            ←
          </button>
          <button
            type="button"
            {...bindMoveBtn('s')}
            className="h-9 rounded-lg border border-zinc-600 bg-zinc-800 active:bg-emerald-600 text-zinc-100 font-bold text-sm"
          >
            ↓
          </button>
          <button
            type="button"
            {...bindMoveBtn('d')}
            className="h-9 rounded-lg border border-zinc-600 bg-zinc-800 active:bg-emerald-600 text-zinc-100 font-bold text-sm"
          >
            →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1 w-full">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onMoveKey('sp', true);
              onJump();
            }}
            onPointerUp={() => onMoveKey('sp', false)}
            onPointerLeave={() => onMoveKey('sp', false)}
            onPointerCancel={() => onMoveKey('sp', false)}
            className="h-8 rounded-lg border border-emerald-500/60 bg-emerald-600/25 active:bg-emerald-500 active:text-zinc-950 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-1"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>
              {(telemetry.vehicleState?.phase ?? playMode.vehicleState?.phase) ===
                'riding' ||
              (telemetry.vehicleState?.phase ?? playMode.vehicleState?.phase) ===
                'mounting'
                ? 'Frenar'
                : telemetry.liquidState === 'water'
                ? 'Nadar'
                : 'Saltar'}
            </span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onPush();
            }}
            className="h-8 rounded-lg border border-amber-500/60 bg-amber-600/25 active:bg-amber-500 active:text-zinc-950 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1"
            title="Empujar objeto frente al jugador (Atajo F)"
          >
            <Hand className="w-3.5 h-3.5" />
            <span>Empujar</span>
          </button>
        </div>
        {interactPrompt && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onInteract();
            }}
            className="w-full h-8 rounded-lg border border-cyan-500/70 bg-cyan-600/25 active:bg-cyan-500 active:text-zinc-950 text-cyan-200 text-xs font-semibold flex items-center justify-center gap-1"
            title={
              interactPrompt.startsWith('Comprar ')
                ? 'Comprar objeto cercano (Atajo E)'
                : interactPrompt.startsWith('Hablar con ')
                ? 'Hablar con persona cercana (Atajo E)'
                : interactPrompt.startsWith('Subir a ')
                ? 'Subir al vehículo cercano (Atajo E)'
                : interactPrompt.startsWith('Bajar de ')
                ? 'Bajar del vehículo (Atajo E)'
                : 'Activar disparador cercano (Atajo E)'
            }
          >
            {interactPrompt.startsWith('Comprar ') ? (
              <ShoppingBag className="w-3.5 h-3.5" />
            ) : interactPrompt.startsWith('Hablar con ') ? (
              <MessageSquare className="w-3.5 h-3.5" />
            ) : interactPrompt.startsWith('Subir a ') ||
              interactPrompt.startsWith('Bajar de ') ? (
              <CarFront className="w-3.5 h-3.5" />
            ) : (
              <Zap className="w-3.5 h-3.5" />
            )}
            <span>
              {interactPrompt.startsWith('Comprar ')
                ? 'Comprar [E]'
                : interactPrompt.startsWith('Hablar con ')
                ? 'Hablar [E]'
                : interactPrompt.startsWith('Subir a ')
                ? 'Subir [E]'
                : interactPrompt.startsWith('Bajar de ')
                ? 'Bajar [E]'
                : 'Activar [E]'}
            </span>
          </button>
        )}
      </div>
    </>
  );
};
