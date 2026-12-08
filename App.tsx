// tslint:disable
/* eslint-disable */
import {
  Home,
  Info,
  Pause,
  Play,
  RotateCw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  type CompanionMood,
  CornerCompanion,
} from './components/CornerCompanion';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {getConfig, THEME} from './constants';
import {Game} from './Game';
import {createInitialInputSnapshot, type InputSnapshot} from './input';
import {
  buildRoundSpec,
  DEFAULT_MIND_SETTINGS,
  SCENE_REGISTRY,
} from './scenes/registry';
import {
  createTouchState,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import type {
  AnswerFeedback,
  ColorChallengeMode,
  ColorOption,
  MindSharpnessSettings,
  ObservationPace,
  RoundPhase,
  RoundSpec,
} from './types';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  gameAudio,
  GameState,
  MenuOverlay,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

const TOTAL_ROUNDS = Math.max(1, getConfig('roundsPerGame'));
const SETTINGS_STORAGE_KEY = 'color-zoom-mind-settings-v1';

/** Safely loads persisted Mind-Sharpness settings (explicitly requested by user). */
function loadSavedMindSettings(): MindSharpnessSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_MIND_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MindSharpnessSettings>;
    const pace: ObservationPace =
      parsed.pace === 'easy' ||
      parsed.pace === 'medium' ||
      parsed.pace === 'sharp'
        ? parsed.pace
        : DEFAULT_MIND_SETTINGS.pace;
    const colorChallenge: ColorChallengeMode =
      parsed.colorChallenge === 'standard' ||
      parsed.colorChallenge === 'sharp-eye'
        ? parsed.colorChallenge
        : DEFAULT_MIND_SETTINGS.colorChallenge;
    const distractorsEnabled =
      typeof parsed.distractorsEnabled === 'boolean'
        ? parsed.distractorsEnabled
        : DEFAULT_MIND_SETTINGS.distractorsEnabled;
    return {pace, colorChallenge, distractorsEnabled};
  } catch {
    return DEFAULT_MIND_SETTINGS;
  }
}

/** Cheerful encouraging phrases for right/wrong kid-friendly feedback. */
const PRAISE_PHRASES = [
  'Awesome!',
  'Super Spotter!',
  'Great Memory!',
  'Brilliant!',
  'Spot On!',
];

export default function App() {
  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const sharedInputRef = useRef<InputSnapshot>(createInitialInputSnapshot());
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.min(initialLevel, TOTAL_ROUNDS);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
    lives: getConfig('startingLives'),
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Overlay & settings states (independent of primary gameState.status)
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isDifficultyOpen, setIsDifficultyOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [assistOn, setAssistOn] = useState(false);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  // Mind-Sharpness & Difficulty settings (auto-persisted)
  const [mindSettings, setMindSettings] = useState<MindSharpnessSettings>(
    loadSavedMindSettings,
  );
  const mindSettingsRef = useRef(mindSettings);
  mindSettingsRef.current = mindSettings;

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(mindSettings),
      );
    } catch {
      // Ignore storage quota or sandbox errors safely
    }
  }, [mindSettings]);

  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  // Round & visual memory state
  const roundCounterRef = useRef(1);
  const [gameKey, setGameKey] = useState(0);
  const [currentRound, setCurrentRound] = useState<RoundSpec>(() =>
    buildRoundSpec({
      roundId: 1,
      roundNumber: startLevel,
      assistOn: false,
      mindSettings: loadSavedMindSettings(),
    }),
  );
  const [roundPhase, setRoundPhase] = useState<RoundPhase>('OBSERVE');
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [sessionIntroWave, setSessionIntroWave] = useState(false);
  const [companionKey, setCompanionKey] = useState(0);
  const introWaveTimerRef = useRef<number | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (introWaveTimerRef.current !== null) {
        window.clearTimeout(introWaveTimerRef.current);
      }
    };
  }, []);

  // Sync SFX volume from CONFIG on mount
  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
  }, []);

  // Load playful kid-friendly Google Fonts (Fredoka & Nunito)
  useEffect(() => {
    const linkId = 'color-zoom-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800;900&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey =
      ['PLAYING', 'PAUSED'].includes(gameState.status) ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isDifficultyOpen;
    (window as unknown as Record<string, unknown>).canHandleBackKey =
      canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status, isGameMenuOpen, isHowToPlayOpen, isDifficultyOpen]);

  // --- Game Init / Run Control ---
  const startRun = useCallback(
    (level: number, score: number) => {
      const clampedLevel = Math.max(1, Math.min(level, TOTAL_ROUNDS));
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());

      roundCounterRef.current += 1;
      const firstRound = buildRoundSpec({
        roundId: roundCounterRef.current,
        roundNumber: clampedLevel,
        assistOn: assistOnRef.current,
        mindSettings: mindSettingsRef.current,
      });

      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsDifficultyOpen(false);
      setCurrentRound(firstRound);
      setRoundPhase('OBSERVE');
      setFeedback(null);
      setStreak(0);
      setBestStreak(0);
      setCorrectCount(0);
      setCelebrationKey(0);
      setSessionIntroWave(true);
      setCompanionKey((prev) => prev + 1);
      if (introWaveTimerRef.current !== null) {
        window.clearTimeout(introWaveTimerRef.current);
      }
      const waveMs = mindSettingsRef.current.pace === 'sharp' ? 850 : 1200;
      introWaveTimerRef.current = window.setTimeout(() => {
        setSessionIntroWave(false);
        setCompanionKey((prev) => prev + 1);
        introWaveTimerRef.current = null;
      }, waveMs);
      setGameState({
        status: 'PLAYING',
        level: clampedLevel,
        score,
        lives: getConfig('startingLives'),
      });
      setGameKey((prev) => prev + 1);
      gameAudio.playConfirmSelect();

      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk],
  );

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in the URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  // Called once when the 3-5 second 3D movement sequence finishes
  const handleObservationComplete = useCallback((roundId: number) => {
    setCurrentRound((curr) => {
      if (curr.roundId === roundId) {
        setSessionIntroWave(false);
        setRoundPhase('QUESTION');
        setCompanionKey((prev) => prev + 1);
        gameAudio.playCrispClick();
      }
      return curr;
    });
  }, []);

  // Immediate right/wrong evaluation when a child selects one of the 3 color choices
  const handleSelectColor = useCallback(
    (choice: ColorOption) => {
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        roundPhase !== 'QUESTION' ||
        isGameMenuOpen ||
        isHowToPlayOpen ||
        isDifficultyOpen
      ) {
        return;
      }

      const target = currentRound.targetColor;
      const isCorrect = choice.id === target.id;

      if (isCorrect) {
        const nextStreak = streak + 1;
        const basePts = getConfig('pointsPerCorrect');
        const bonusPts =
          nextStreak > 1 ? (nextStreak - 1) * getConfig('streakBonusPoints') : 0;
        const pointsEarned = basePts + bonusPts;

        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));
        setCorrectCount((prev) => prev + 1);
        setCelebrationKey((prev) => prev + 1);

        if (nextStreak >= 3) {
          gameAudio.playPowerupChime();
        } else {
          gameAudio.playCoinPickup();
        }

        setGameState((prev) => ({
          ...prev,
          score: prev.score + pointsEarned,
        }));

        const praise =
          PRAISE_PHRASES[(currentRound.roundNumber - 1) % PRAISE_PHRASES.length];
        setFeedback({
          selectedColorId: choice.id,
          correctColorId: target.id,
          isCorrect: true,
          pointsEarned,
          headline: `${praise} +${pointsEarned}`,
          subtext: `Yes! The ${currentRound.subjectLabel} was ${target.name}!`,
        });
      } else {
        setStreak(0);
        gameAudio.playErrorBuzz();

        setGameState((prev) => ({
          ...prev,
          lives: Math.max(0, (prev.lives ?? 1) - 1),
        }));

        setFeedback({
          selectedColorId: choice.id,
          correctColorId: target.id,
          isCorrect: false,
          pointsEarned: 0,
          headline: 'Good Try!',
          subtext: `The ${currentRound.subjectLabel} was ${target.name}.`,
        });
      }

      setRoundPhase('FEEDBACK');
      setCompanionKey((prev) => prev + 1);
    },
    [
      currentRound,
      isDifficultyOpen,
      isGameMenuOpen,
      isHowToPlayOpen,
      roundPhase,
      streak,
    ],
  );

  // Advances to next round, Victory, or Game Over
  const handleNextRound = useCallback(() => {
    if (
      gameStateRef.current.status !== 'PLAYING' ||
      roundPhase !== 'FEEDBACK' ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isDifficultyOpen
    ) {
      return;
    }

    const livesLeft = gameStateRef.current.lives ?? 0;
    if (livesLeft <= 0) {
      setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
      return;
    }

    if (currentRound.roundNumber >= TOTAL_ROUNDS) {
      // End final round by setting VICTORY directly without incrementing level past TOTAL_ROUNDS
      setGameState((prev) => ({...prev, status: 'VICTORY'}));
      return;
    }

    const nextRoundNumber = currentRound.roundNumber + 1;
    roundCounterRef.current += 1;
    const nextSpec = buildRoundSpec({
      roundId: roundCounterRef.current,
      roundNumber: nextRoundNumber,
      previousSceneId: currentRound.sceneId,
      previousColorId: currentRound.targetColor.id,
      previousSubjectId: currentRound.subjectId,
      assistOn: assistOnRef.current,
      mindSettings: mindSettingsRef.current,
    });

    setCurrentRound(nextSpec);
    setFeedback(null);
    setSessionIntroWave(false);
    setRoundPhase('OBSERVE');
    setCompanionKey((prev) => prev + 1);
    setGameState((prev) => ({
      ...prev,
      level: nextRoundNumber,
    }));
    gameAudio.playConfirmSelect();
  }, [
    currentRound,
    isDifficultyOpen,
    isGameMenuOpen,
    isHowToPlayOpen,
    roundPhase,
  ]);

  // Unified keyboard accessibility (Escape for menu, 1/2/3 for choices, Space/Enter for Next Round)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (isDifficultyOpen) {
          e.preventDefault();
          setIsDifficultyOpen(false);
          gameAudio.playCrispClick();
          return;
        }
        if (isHowToPlayOpen) {
          e.preventDefault();
          setIsHowToPlayOpen(false);
          gameAudio.playCrispClick();
          return;
        }
        if (gameStateRef.current.status === 'PLAYING') {
          e.preventDefault();
          setIsGameMenuOpen((prev) => !prev);
          gameAudio.playCrispClick();
          return;
        }
        if (gameStateRef.current.status === 'START') {
          exitChat({}).catch(() => {});
          return;
        }
        if (
          ['GAME_OVER', 'VICTORY'].includes(gameStateRef.current.status)
        ) {
          e.preventDefault();
          setGameState((prev) => ({...prev, status: 'START'}));
          return;
        }
      }

      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpen ||
        isHowToPlayOpen ||
        isDifficultyOpen
      ) {
        return;
      }

      if (roundPhase === 'QUESTION') {
        if (e.key === '1' && currentRound.options[0]) {
          e.preventDefault();
          handleSelectColor(currentRound.options[0]);
        } else if (e.key === '2' && currentRound.options[1]) {
          e.preventDefault();
          handleSelectColor(currentRound.options[1]);
        } else if (e.key === '3' && currentRound.options[2]) {
          e.preventDefault();
          handleSelectColor(currentRound.options[2]);
        }
      } else if (
        roundPhase === 'FEEDBACK' &&
        (e.key === ' ' || e.key === 'Enter')
      ) {
        e.preventDefault();
        handleNextRound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentRound.options,
    exitChat,
    handleNextRound,
    handleSelectColor,
    isDifficultyOpen,
    isGameMenuOpen,
    isHowToPlayOpen,
    roundPhase,
  ]);

  const isPaused = isGameMenuOpen || isHowToPlayOpen || isDifficultyOpen;
  const paceLabel =
    mindSettings.pace === 'easy'
      ? 'Easy'
      : mindSettings.pace === 'sharp'
        ? 'Sharp'
        : 'Medium';
  const colorModeLabel =
    mindSettings.colorChallenge === 'sharp-eye' ? 'Sharp Eye' : 'Standard';
  const isMusicPlaying = gameState.status === 'PLAYING' && !isPaused;
  const livesCount = gameState.lives ?? getConfig('startingLives');
  const maxLives = getConfig('startingLives');
  const earnedStars =
    correctCount >= Math.ceil(TOTAL_ROUNDS * 0.85)
      ? 3
      : correctCount >= Math.ceil(TOTAL_ROUNDS * 0.5)
        ? 2
        : 1;

  const isFinalStep =
    livesCount <= 0 || currentRound.roundNumber >= TOTAL_ROUNDS;

  // Derive active corner companion mood & micro-speech bubble for gameplay
  let companionMood: CompanionMood = 'idle';
  let companionBubble: string | null = null;
  let companionAutoIdleMs = 0;

  if (gameState.status === 'PLAYING') {
    if (roundPhase === 'OBSERVE') {
      if (sessionIntroWave) {
        companionMood = 'wave';
        companionBubble = 'Hi! Ready?';
      } else {
        companionMood = 'watch';
        companionBubble = 'Watch closely!';
      }
    } else if (roundPhase === 'QUESTION') {
      companionMood = 'think';
      companionBubble = 'Which color?';
    } else if (roundPhase === 'FEEDBACK' && feedback) {
      if (feedback.isCorrect) {
        if (streak >= 3) {
          companionMood = 'celebrate';
          companionBubble =
            streak >= 5 ? `${streak} Streak! Wow!` : `${streak} in a row!`;
          companionAutoIdleMs = 2800;
        } else {
          companionMood = 'correct';
          companionBubble = 'Wow! Nice!';
          companionAutoIdleMs = 2400;
        }
      } else {
        companionMood = 'wrong';
        companionBubble = 'Ohh, try again!';
        companionAutoIdleMs = 2200;
      }
    }
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden touch-none flex items-center justify-center bg-gradient-to-b from-sky-300 via-sky-200 to-emerald-100 text-slate-800 select-none"
      style={{fontFamily: THEME.fontBody}}>
      <BackgroundMusic
        url={getConfig('backgroundMusicUrl')}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={getConfig('defaultMusicVolume')}
      />

      {/* Strictly Portrait-Mode Stage Shell */}
      <div className="relative w-full h-full max-w-[460px] [@media(min-height:680px)]:max-w-[min(460px,calc(100dvh*0.58))] flex flex-col overflow-hidden bg-sky-200 shadow-2xl sm:border-x-4 sm:border-white/90">
        {/* Compact Kid-Friendly Top HUD (Top-Right Exclusively Reserved for Menu) */}
        {gameState.status === 'PLAYING' && (
          <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 bg-white/95 border-b-2 border-sky-200 shadow-sm z-20 shrink-0">
            <div className="flex flex-wrap items-center gap-1 min-w-0">
              {/* Round Counter */}
              <div className="px-2 py-0.5 rounded-full bg-sky-100 border border-sky-300 text-sky-900 font-extrabold text-[11px] sm:text-xs whitespace-nowrap">
                Rd {currentRound.roundNumber}/{TOTAL_ROUNDS}
              </div>

              {/* Score Pill */}
              <div className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-extrabold text-[11px] sm:text-xs whitespace-nowrap flex items-center gap-1">
                <Trophy size={12} className="text-amber-600 shrink-0" />
                <span>{gameState.score}</span>
              </div>

              {/* Streak Pill */}
              <div className="px-2 py-0.5 rounded-full bg-orange-100 border border-orange-300 text-orange-900 font-extrabold text-[11px] sm:text-xs whitespace-nowrap flex items-center gap-0.5">
                <Zap size={12} className="text-orange-500 shrink-0" />
                <span>{streak}</span>
              </div>

              {/* Lives Hearts */}
              <div
                className="px-1.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 flex items-center gap-0.5 whitespace-nowrap"
                aria-label={`Lives: ${livesCount} of ${maxLives}`}>
                {Array.from({length: maxLives}, (_, i) => (
                  <span
                    key={i}
                    className={`text-xs leading-none ${
                      i < livesCount ? 'text-rose-500' : 'text-slate-300'
                    }`}>
                    ♥
                  </span>
                ))}
              </div>
            </div>

            {/* Persistent Top-Right Menu Button */}
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(true);
              }}
              aria-label="Open Game Menu"
              className="shrink-0 min-h-[34px] px-2.5 py-1 rounded-full bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-bold text-xs shadow-sm transition-transform flex items-center gap-1 cursor-pointer">
              <Pause size={13} />
              <span>Menu</span>
            </button>
          </header>
        )}

        {/* Main 3D Portrait Viewport */}
        <div className="flex-1 w-full min-h-0 relative overflow-hidden">
          <Game
            key={gameKey}
            gameState={gameState}
            currentRound={currentRound}
            roundPhase={roundPhase}
            feedback={feedback}
            celebrationKey={celebrationKey}
            paused={isPaused}
            progressBarRef={progressBarRef}
            onObservationComplete={handleObservationComplete}
            externalInputRef={sharedInputRef}
            touchRef={touchRef}
          />

          {/* Animated Corner Companion Character (Upper-Left Safe Corner, Never Blocks Target or Buttons) */}
          {gameState.status === 'PLAYING' && (
            <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
              <CornerCompanion
                mood={companionMood}
                reactionKey={companionKey}
                bubbleText={companionBubble}
                bubblePlacement={roundPhase === 'OBSERVE' ? 'below' : 'right'}
                size="md"
                paused={isPaused}
                autoIdleMs={companionAutoIdleMs}
                watchDirection={currentRound.direction}
              />
            </div>
          )}

          {/* Non-Blocking Observation Prompt & Smooth Progress Pill (Cleanly Clear of Corner Companion) */}
          {gameState.status === 'PLAYING' && roundPhase === 'OBSERVE' && (
            <div className="absolute top-2.5 left-[78px] sm:left-[90px] [@media(max-height:450px)]:left-[64px] right-2.5 flex justify-end pointer-events-none z-10">
              <div className="bg-white/90 backdrop-blur-sm border-2 border-sky-300 rounded-2xl px-3 py-1.5 shadow-md flex flex-col items-center gap-1.5 max-w-[265px] w-full">
                <div className="flex items-center justify-between w-full gap-1.5">
                  <span
                    className="text-xs sm:text-sm font-bold text-sky-900 truncate"
                    style={{fontFamily: THEME.fontDisplay}}>
                    Watch the {currentRound.subjectLabel}!
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 whitespace-nowrap shrink-0">
                    {currentRound.sceneName}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-sky-100 overflow-hidden">
                  <div
                    ref={progressBarRef}
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-emerald-400"
                    style={{width: '0%'}}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 3-Option Color Recall Question & Immediate Feedback Tray */}
          {gameState.status === 'PLAYING' &&
            (roundPhase === 'QUESTION' || roundPhase === 'FEEDBACK') && (
              <div className="absolute inset-x-0 bottom-0 z-20 p-2.5 sm:p-3 pointer-events-none">
                <div className="pointer-events-auto w-full rounded-3xl bg-white/95 backdrop-blur-md border-4 border-sky-300 shadow-2xl p-3 sm:p-4 [@media(max-height:450px)]:p-2 flex flex-col gap-2.5 [@media(max-height:450px)]:gap-1.5">
                  {/* Question or Feedback Banner */}
                  {roundPhase === 'QUESTION' ? (
                    <div className="text-center">
                      <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold tracking-wide uppercase mb-1 [@media(max-height:450px)]:hidden">
                        Memory Check
                      </div>
                      <h2
                        className="text-lg sm:text-xl [@media(max-height:450px)]:text-base font-bold text-slate-800 leading-tight"
                        style={{fontFamily: THEME.fontDisplay}}>
                        {currentRound.questionPrompt}
                      </h2>
                    </div>
                  ) : (
                    feedback && (
                      <div
                        className={`rounded-2xl px-3 py-2 text-center border-2 ${
                          feedback.isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                        }`}>
                        <div
                          className="text-base sm:text-lg [@media(max-height:450px)]:text-sm font-bold leading-tight"
                          style={{fontFamily: THEME.fontDisplay}}>
                          {feedback.headline}
                        </div>
                        <div className="text-xs sm:text-sm font-bold opacity-90">
                          {feedback.subtext}
                        </div>
                      </div>
                    )
                  )}

                  {/* 3 Rounded Kid-Friendly Color Swatch Cards */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                    {currentRound.options.map((opt, idx) => {
                      const isSelected = feedback?.selectedColorId === opt.id;
                      const isCorrectOpt = feedback?.correctColorId === opt.id;

                      let cardStyle =
                        'bg-slate-50 border-slate-200 hover:border-sky-400 hover:-translate-y-0.5 active:scale-95';
                      if (roundPhase === 'FEEDBACK') {
                        if (isCorrectOpt) {
                          cardStyle =
                            'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400 scale-[1.02]';
                        } else if (isSelected && !feedback?.isCorrect) {
                          cardStyle =
                            'bg-rose-50 border-rose-400 opacity-85';
                        } else {
                          cardStyle = 'bg-slate-50 border-slate-200 opacity-50';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={roundPhase !== 'QUESTION'}
                          onClick={() => handleSelectColor(opt)}
                          className={`relative min-h-[88px] [@media(max-height:450px)]:min-h-[58px] rounded-2xl border-[3px] p-2 [@media(max-height:450px)]:p-1.5 flex flex-col items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:cursor-default ${cardStyle}`}>
                          {/* Keyboard Hint (Hidden on Touch Mode) */}
                          {!showTouchControls && roundPhase === 'QUESTION' && (
                            <span className="absolute top-1.5 left-1.5 w-4 h-4 rounded-full bg-slate-200/90 text-slate-600 text-[10px] font-extrabold flex items-center justify-center">
                              {idx + 1}
                            </span>
                          )}

                          {/* Feedback Check / X Badge */}
                          {roundPhase === 'FEEDBACK' && isCorrectOpt && (
                            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center shadow">
                              ✓
                            </span>
                          )}
                          {roundPhase === 'FEEDBACK' &&
                            isSelected &&
                            !isCorrectOpt && (
                              <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center shadow">
                                ✕
                              </span>
                            )}

                          {/* Glossy Rounded Color Swatch */}
                          <div
                            className="w-11 h-11 [@media(max-height:450px)]:w-7 [@media(max-height:450px)]:h-7 rounded-full border-[3px] border-white shadow-md relative overflow-hidden shrink-0"
                            style={{
                              backgroundColor: opt.hex,
                              boxShadow: `0 4px 10px -2px ${opt.hex}88`,
                            }}>
                            <div className="absolute top-1 left-2 w-3.5 h-2 rounded-full bg-white/45 -rotate-12" />
                          </div>

                          {/* Clear Color Name Label */}
                          <span
                            className="text-xs sm:text-sm font-extrabold text-slate-800 leading-none"
                            style={{fontFamily: THEME.fontDisplay}}>
                            {opt.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Next Round Button after Immediate Feedback */}
                  {roundPhase === 'FEEDBACK' && (
                    <button
                      type="button"
                      autoFocus
                      onClick={handleNextRound}
                      className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:scale-[0.98] text-white font-extrabold text-base shadow-lg border-b-4 border-blue-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      style={{fontFamily: THEME.fontDisplay}}>
                      <span>
                        {isFinalStep ? 'See Results' : 'Next Round'}
                      </span>
                      <span aria-hidden="true">{'->'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* ================= ROOT-MOUNTED OVERLAYS (0px CTA Shift) ================= */}

      {/* START SCREEN OVERLAY */}
      {gameState.status === 'START' && !autoStartPending && (
          <MenuOverlay tone="neutral" zIndex={40}>
            <div className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-white border-4 border-sky-300 rounded-3xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-slate-800">
              {/* Friendly Waving Companion Mascot Greeting on Start Screen */}
              <div className="flex items-center justify-center [@media(max-height:450px)]:hidden">
                <CornerCompanion
                  mood="wave"
                  bubbleText="Hi! Let's play!"
                  bubblePlacement="right"
                  size="md"
                  paused={isDifficultyOpen || isHowToPlayOpen}
                  autoIdleMs={0}
                />
              </div>

              <h1
                className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-sky-600 text-center leading-tight"
                style={{fontFamily: THEME.fontDisplay}}>
                {getConfig('title')}
              </h1>

              <p className="text-sm font-bold text-slate-600 text-center line-clamp-2 [@media(max-height:450px)]:hidden">
                Spot colors across {SCENE_REGISTRY.length} bright 3D worlds—from
                roads &amp; jungles to juice stalls &amp; party stages!
              </p>

              {/* Primary CTA */}
              <button
                type="button"
                onClick={initGame}
                autoFocus
                data-testid="start-button"
                className="w-full min-h-[52px] px-5 py-2.5 [@media(max-height:450px)]:py-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 active:scale-[0.98] text-slate-950 font-extrabold text-lg [@media(max-height:450px)]:text-sm shadow-lg border-b-4 border-orange-600 transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{fontFamily: THEME.fontDisplay}}>
                <Play size={22} />
                <span>PLAY NOW</span>
              </button>

              {/* Secondary Controls: Difficulty & How to Play in 2-col row */}
              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsDifficultyOpen(true);
                  }}
                  className="w-full min-h-[46px] px-3 py-2 rounded-2xl bg-violet-100 hover:bg-violet-200 text-violet-950 font-bold text-sm border-2 border-violet-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{fontFamily: THEME.fontDisplay}}>
                  <Settings size={17} />
                  <span>Difficulty</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHowToPlayOpen(true);
                  }}
                  className="w-full min-h-[46px] px-3 py-2 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-sm border-2 border-sky-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{fontFamily: THEME.fontDisplay}}>
                  <Info size={17} />
                  <span>How to Play</span>
                </button>
              </div>

              {/* In-App PWA Install Prompt (auto-hidden when standalone) */}
              <PWAInstallButton />

              {/* Active Difficulty & 10-World Summary Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 [@media(max-height:450px)]:hidden">
                <span className="text-[11px] font-bold text-violet-800 bg-violet-50 border border-violet-200 rounded-full px-2.5 py-0.5">
                  {paceLabel} · {colorModeLabel}
                  {mindSettings.distractorsEnabled ? ' · Focus+' : ''}
                </span>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                  {SCENE_REGISTRY.length} 3D Worlds · {TOTAL_ROUNDS} Rounds
                </span>
              </div>
            </div>
          </MenuOverlay>
        )}

      {/* GAME MENU / PAUSE OVERLAY (Does NOT alter primary gameState.status) */}
      {isGameMenuOpen && (
        <MenuOverlay tone="neutral" zIndex={40}>
          <div className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-white border-4 border-sky-300 rounded-3xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-slate-800">
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-sky-600 text-center leading-tight"
              style={{fontFamily: THEME.fontDisplay}}>
              Game Menu
            </h2>

            {/* ONLY Resume is full-width */}
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-extrabold text-base sm:text-lg [@media(max-height:450px)]:text-sm shadow-md border-b-4 border-green-700 flex items-center justify-center gap-2 cursor-pointer"
              style={{fontFamily: THEME.fontDisplay}}>
              <Play size={20} />
              <span>Resume</span>
            </button>

            {/* ALL Secondary Controls in a 2-Column Grid (3 rows + Resume = 4 rows total) */}
            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsGameMenuOpen(false);
                  startRun(
                    gameStateRef.current.level,
                    levelStartScoreRef.current,
                  );
                }}
                className="min-h-[48px] px-3 py-2 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-sm border-2 border-amber-300 flex items-center justify-center gap-1.5 cursor-pointer">
                <RotateCw size={16} />
                <span>Try Level Again</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-950 font-bold text-sm border-2 border-sky-300 flex items-center justify-center gap-1.5 cursor-pointer">
                <Info size={16} />
                <span>How to Play</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextMuted = gameAudio.toggleMute();
                  setSfxMuted(nextMuted);
                  if (!nextMuted) gameAudio.playCrispClick();
                }}
                className="min-h-[48px] px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm border-2 border-slate-300 flex items-center justify-center gap-1.5 cursor-pointer">
                {sfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>SFX: {sfxMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setMusicMuted((prev) => !prev);
                }}
                className="min-h-[48px] px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm border-2 border-slate-300 flex items-center justify-center gap-1.5 cursor-pointer">
                {musicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>Music: {musicMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((prev) => !prev);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-2xl font-bold text-sm border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                  assistOn
                    ? 'bg-violet-100 hover:bg-violet-200 text-violet-950 border-violet-300'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                }`}>
                <Settings size={16} />
                <span>Assist: {assistOn ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  setIsHowToPlayOpen(false);
                  setGameState((prev) => ({...prev, status: 'START'}));
                }}
                className="min-h-[48px] px-3 py-2 rounded-2xl bg-rose-100 hover:bg-rose-200 text-rose-950 font-bold text-sm border-2 border-rose-300 flex items-center justify-center gap-1.5 cursor-pointer">
                <Home size={16} />
                <span>Quit to Menu</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY OVERLAY (Stacked Higher Than Game Menu, Returns Directly to Caller) */}
      {isHowToPlayOpen && (
        <div className="fixed inset-0 z-[50] bg-black/90">
        <MenuOverlay tone="neutral" zIndex={55}>
          <div className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-white border-4 border-sky-400 rounded-3xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-slate-800">
            <h2
              className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-sky-600 text-center leading-tight"
              style={{fontFamily: THEME.fontDisplay}}>
              How to Play
            </h2>

            <div className="w-full flex flex-col gap-2 text-left text-xs sm:text-sm font-semibold text-slate-700">
              <div className="p-2.5 rounded-2xl bg-sky-50 border border-sky-200">
                <span className="font-extrabold text-sky-800">1. Watch:</span>{' '}
                Spot the main moving 3D object across {SCENE_REGISTRY.length}{' '}
                worlds—roads, gardens, trains, skies, ocean, bakery, space,
                jungle, juice stall, and party stage!
              </div>
              <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200">
                <span className="font-extrabold text-amber-800">
                  2. Remember:
                </span>{' '}
                Tap the matching color from the 3 choices (or press keys 1, 2,
                3).
              </div>
              <div className="p-2.5 rounded-2xl bg-violet-50 border border-violet-200">
                <span className="font-extrabold text-violet-800">
                  3. Train Your Focus:
                </span>{' '}
                Use Difficulty on the Start Screen to pick pace (Easy, Medium,
                Sharp), Sharp Eye close shades, or extra focus distractors!
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-base border-b-4 border-sky-700 cursor-pointer"
              style={{fontFamily: THEME.fontDisplay}}>
              Close
            </button>
          </div>
        </MenuOverlay>
        </div>
      )}

      {/* MIND-SHARPNESS & DIFFICULTY SETTINGS OVERLAY (Stacked Above Start Screen) */}
      {isDifficultyOpen && (
        <div className="fixed inset-0 z-[50] bg-black/85">
          <MenuOverlay tone="neutral" zIndex={55}>
            <div className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-white border-4 border-violet-300 rounded-3xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl text-slate-800">
              <h2
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-violet-700 text-center leading-tight"
                style={{fontFamily: THEME.fontDisplay}}>
                Mind-Sharpness
              </h2>

              {/* 1. Observation Pace Selector */}
              <div className="w-full flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                  <span>Observation Pace</span>
                  <span className="text-violet-600">
                    {mindSettings.pace === 'easy'
                      ? '4.5–5.0s'
                      : mindSettings.pace === 'sharp'
                        ? '2.5–3.0s'
                        : '3.5–4.0s'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {id: 'easy', label: 'Easy', sub: 'Slow'},
                      {id: 'medium', label: 'Medium', sub: 'Classic'},
                      {id: 'sharp', label: 'Sharp', sub: 'Fast'},
                    ] as const
                  ).map((opt) => {
                    const active = mindSettings.pace === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setMindSettings((prev) => ({...prev, pace: opt.id}));
                        }}
                        className={`min-h-[46px] px-2 py-1.5 rounded-2xl border-2 font-bold transition-all flex flex-col items-center justify-center cursor-pointer ${
                          active
                            ? 'bg-violet-600 border-violet-700 text-white shadow-md'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-violet-300'
                        }`}>
                        <span
                          className="text-sm leading-tight"
                          style={{fontFamily: THEME.fontDisplay}}>
                          {opt.label}
                        </span>
                        <span
                          className={`text-[10px] font-bold ${
                            active ? 'text-violet-100' : 'text-slate-500'
                          }`}>
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Color Option Challenge Selector */}
              <div className="w-full flex flex-col gap-1.5">
                <div className="text-xs font-extrabold text-slate-700">
                  Color Challenge
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'standard',
                        label: 'Standard',
                        sub: '3 Distinct Colors',
                      },
                      {
                        id: 'sharp-eye',
                        label: 'Sharp Eye',
                        sub: 'Closer Shades',
                      },
                    ] as const
                  ).map((opt) => {
                    const active = mindSettings.colorChallenge === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setMindSettings((prev) => ({
                            ...prev,
                            colorChallenge: opt.id,
                          }));
                        }}
                        className={`min-h-[48px] px-2.5 py-1.5 rounded-2xl border-2 font-bold transition-all flex flex-col items-center justify-center cursor-pointer ${
                          active
                            ? 'bg-sky-500 border-sky-600 text-white shadow-md'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300'
                        }`}>
                        <span
                          className="text-sm leading-tight"
                          style={{fontFamily: THEME.fontDisplay}}>
                          {opt.label}
                        </span>
                        <span
                          className={`text-[10px] font-bold ${
                            active ? 'text-sky-100' : 'text-slate-500'
                          }`}>
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Distractor Objects Toggle */}
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setMindSettings((prev) => ({
                    ...prev,
                    distractorsEnabled: !prev.distractorsEnabled,
                  }));
                }}
                className={`w-full min-h-[50px] px-3.5 py-2 rounded-2xl border-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  mindSettings.distractorsEnabled
                    ? 'bg-amber-50 border-amber-400 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-amber-300'
                }`}>
                <div className="text-left">
                  <div
                    className="text-sm font-bold leading-tight"
                    style={{fontFamily: THEME.fontDisplay}}>
                    Extra Focus Distractors
                  </div>
                  <div className="text-[11px] font-semibold opacity-80">
                    1–2 small passing objects in other colors
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-extrabold ${
                    mindSettings.distractorsEnabled
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}>
                  {mindSettings.distractorsEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              {/* Done CTA */}
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setIsDifficultyOpen(false);
                }}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-400 hover:to-indigo-500 text-white font-extrabold text-base border-b-4 border-indigo-700 cursor-pointer"
                style={{fontFamily: THEME.fontDisplay}}>
                Save &amp; Done
              </button>
            </div>
          </MenuOverlay>
        </div>
      )}

      {/* VICTORY OVERLAY */}
      {gameState.status === 'VICTORY' && (
        <MenuOverlay tone="victory" zIndex={40}>
          <div className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-white border-4 border-emerald-400 rounded-3xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-slate-800">
            <div className="flex flex-col items-center gap-1 [@media(max-height:450px)]:hidden">
              <CornerCompanion
                mood="celebrate"
                bubbleText="Awesome!"
                bubblePlacement="right"
                size="md"
                autoIdleMs={4200}
              />
              <div className="flex items-center gap-1 text-2xl text-amber-400">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={
                      i < earnedStars ? 'text-amber-400' : 'text-slate-200'
                    }>
                    ★
                  </span>
                ))}
              </div>
            </div>

            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-emerald-600 text-center leading-tight"
              style={{fontFamily: THEME.fontDisplay}}>
              Amazing Job!
            </h2>

            <div className="w-full grid grid-cols-3 gap-2 text-center [@media(max-height:450px)]:hidden">
              <div className="p-2 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-bold text-amber-700">Score</div>
                <div className="text-lg font-black text-amber-900">
                  {gameState.score}
                </div>
              </div>
              <div className="p-2 rounded-2xl bg-sky-50 border border-sky-200">
                <div className="text-[11px] font-bold text-sky-700">Right</div>
                <div className="text-lg font-black text-sky-900">
                  {correctCount}/{TOTAL_ROUNDS}
                </div>
              </div>
              <div className="p-2 rounded-2xl bg-orange-50 border border-orange-200">
                <div className="text-[11px] font-bold text-orange-700">
                  Best Streak
                </div>
                <div className="text-lg font-black text-orange-900">
                  {bestStreak}
                </div>
              </div>
            </div>

            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={resetGame}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-extrabold text-base border-b-4 border-green-700 flex items-center justify-center gap-2 cursor-pointer"
                style={{fontFamily: THEME.fontDisplay}}>
                <RotateCw size={18} />
                <span>PLAY AGAIN</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setGameState((prev) => ({...prev, status: 'START'}));
                }}
                className="w-full min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm border-2 border-slate-300 flex items-center justify-center gap-2 cursor-pointer">
                <Home size={16} />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GAME OVER OVERLAY */}
      {gameState.status === 'GAME_OVER' && (
        <MenuOverlay tone="danger" zIndex={40}>
          <div className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-white border-4 border-rose-300 rounded-3xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-slate-800">
            <div className="flex items-center justify-center [@media(max-height:450px)]:hidden">
              <CornerCompanion
                mood="wrong"
                bubbleText="Ohh, good try!"
                bubblePlacement="right"
                size="md"
                autoIdleMs={2400}
              />
            </div>

            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-rose-600 text-center leading-tight"
              style={{fontFamily: THEME.fontDisplay}}>
              Nice Effort!
            </h2>

            <div className="w-full grid grid-cols-3 gap-2 text-center [@media(max-height:450px)]:hidden">
              <div className="p-2 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-bold text-amber-700">Score</div>
                <div className="text-lg font-black text-amber-900">
                  {gameState.score}
                </div>
              </div>
              <div className="p-2 rounded-2xl bg-sky-50 border border-sky-200">
                <div className="text-[11px] font-bold text-sky-700">Right</div>
                <div className="text-lg font-black text-sky-900">
                  {correctCount}
                </div>
              </div>
              <div className="p-2 rounded-2xl bg-orange-50 border border-orange-200">
                <div className="text-[11px] font-bold text-orange-700">
                  Best Streak
                </div>
                <div className="text-lg font-black text-orange-900">
                  {bestStreak}
                </div>
              </div>
            </div>

            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={initGame}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-extrabold text-base border-b-4 border-orange-600 flex items-center justify-center gap-2 cursor-pointer"
                style={{fontFamily: THEME.fontDisplay}}>
                <RotateCw size={18} />
                <span>TRY AGAIN</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setGameState((prev) => ({...prev, status: 'START'}));
                }}
                className="w-full min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm border-2 border-slate-300 flex items-center justify-center gap-2 cursor-pointer">
                <Home size={16} />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      <OfflineIndicator />
    </div>
  );
}
