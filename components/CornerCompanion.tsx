import React, {useEffect, useId, useRef, useState} from 'react';
import {THEME} from '../constants';

/** Expressive animation moods for the animated corner companion mascot. */
export type CompanionMood =
  | 'idle'
  | 'wave'
  | 'watch'
  | 'think'
  | 'correct'
  | 'celebrate'
  | 'wrong';

export interface CornerCompanionProps {
  /** Desired active mood driven by game state & events. */
  mood: CompanionMood;
  /** Incrementing trigger key so repeated identical reactions replay cleanly. */
  reactionKey?: number;
  /** Optional short kid-friendly speech bubble text (fades cleanly). */
  bubbleText?: string | null;
  /** Where to anchor the micro-speech bubble relative to the character. */
  bubblePlacement?: 'right' | 'below';
  /** Compact size variant for tight viewports or card headers. */
  size?: 'sm' | 'md' | 'lg';
  /** Pauses animations while pause menus are open. */
  paused?: boolean;
  /**
   * Optional auto-return-to-idle timeout in ms for one-shot reactions
   * (`correct`, `celebrate`, `wrong`, `wave`). Pass 0 to stay in mood.
   */
  autoIdleMs?: number;
  /** Direction the character glances while in `watch` mood (-1 left, 1 right). */
  watchDirection?: 1 | -1;
}

const STYLE_ELEMENT_ID = 'color-zoom-companion-keyframes';

const COMPANION_CSS = `
@keyframes cz-breathe {
  0%, 100% { transform: translateY(0px) scaleY(1); }
  50% { transform: translateY(-2.2px) scaleY(1.02); }
}
@keyframes cz-wave-arm {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-28deg); }
  50% { transform: rotate(12deg); }
  75% { transform: rotate(-24deg); }
}
@keyframes cz-watch-lean {
  0%, 100% { transform: translate(1.5px, -1px) rotate(3deg); }
  50% { transform: translate(3px, -2.5px) rotate(5deg); }
}
@keyframes cz-watch-scan {
  0%, 100% { transform: translateX(-2.2px); }
  50% { transform: translateX(3.2px); }
}
@keyframes cz-think-tilt {
  0%, 100% { transform: rotate(-5deg) translateY(0px); }
  50% { transform: rotate(-8deg) translateY(-1.8px); }
}
@keyframes cz-jump-wow {
  0%, 100% { transform: translateY(0px) scale(1, 1); }
  20% { transform: translateY(2px) scale(1.06, 0.94); }
  45% { transform: translateY(-9px) scale(0.96, 1.06); }
  70% { transform: translateY(-2px) scale(1.03, 0.98); }
}
@keyframes cz-celebrate-bounce {
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  25% { transform: translateY(-6px) rotate(-4deg); }
  50% { transform: translateY(0px) rotate(0deg); }
  75% { transform: translateY(-6px) rotate(4deg); }
}
@keyframes cz-clap-left {
  0%, 100% { transform: translateX(0px) rotate(0deg); }
  50% { transform: translateX(7px) rotate(14deg); }
}
@keyframes cz-clap-right {
  0%, 100% { transform: translateX(0px) rotate(0deg); }
  50% { transform: translateX(-7px) rotate(-14deg); }
}
@keyframes cz-wrong-shake {
  0%, 100% { transform: translateX(0px) rotate(0deg); }
  20% { transform: translateX(-3.5px) rotate(-5deg); }
  40% { transform: translateX(3.5px) rotate(5deg); }
  60% { transform: translateX(-2.5px) rotate(-3.5deg); }
  80% { transform: translateX(2px) rotate(2.5deg); }
}
@keyframes cz-sparkle-float {
  0% { transform: translateY(4px) scale(0.4) rotate(0deg); opacity: 0; }
  30% { opacity: 1; }
  75% { opacity: 1; }
  100% { transform: translateY(-14px) scale(1.1) rotate(35deg); opacity: 0; }
}
@keyframes cz-qmark-bob {
  0%, 100% { transform: translateY(0px) rotate(-8deg); opacity: 0.95; }
  50% { transform: translateY(-4px) rotate(8deg); opacity: 1; }
}
@keyframes cz-bubble-pop {
  0% { transform: scale(0.84) translateY(3px); opacity: 0; }
  100% { transform: scale(1) translateY(0px); opacity: 1; }
}
`;

function ensureCompanionStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = COMPANION_CSS;
  document.head.appendChild(style);
}

/**
 * Expressive, kid-friendly animated corner explorer companion ("Sunny")
 * with smooth facial reactions, natural eye blinks, bouncy idle breathing,
 * expressive gestures, celebratory sparkles, and fading micro-speech bubbles.
 */
export function CornerCompanion({
  mood,
  reactionKey = 0,
  bubbleText = null,
  bubblePlacement = 'right',
  size = 'md',
  paused = false,
  autoIdleMs = 0,
  watchDirection = 1,
}: CornerCompanionProps) {
  const clipId = useId();
  const [activeMood, setActiveMood] = useState<CompanionMood>(mood);
  const [isBlinking, setIsBlinking] = useState(false);
  const [visibleBubble, setVisibleBubble] = useState<string | null>(bubbleText);
  const [bubbleFading, setBubbleFading] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const bubbleClearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    ensureCompanionStyles();
  }, []);

  // Sync incoming mood & schedule smooth return-to-idle for transient reactions
  useEffect(() => {
    setActiveMood(mood);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }

    if (autoIdleMs > 0 && mood !== 'idle' && !paused) {
      idleTimerRef.current = window.setTimeout(() => {
        setActiveMood('idle');
        idleTimerRef.current = null;
      }, autoIdleMs);
    }

    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [mood, reactionKey, autoIdleMs, paused]);

  // Manage smooth fade-in / fade-out micro-speech bubble lifecycle
  useEffect(() => {
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
    if (bubbleClearTimerRef.current !== null) {
      window.clearTimeout(bubbleClearTimerRef.current);
      bubbleClearTimerRef.current = null;
    }

    if (!bubbleText) {
      setVisibleBubble(null);
      setBubbleFading(false);
      return;
    }

    setVisibleBubble(bubbleText);
    setBubbleFading(false);

    // Keep persistent prompt on Start/Victory or fade gently after 2.4s during gameplay
    const stayDuration =
      mood === 'celebrate' || mood === 'correct'
        ? 2500
        : mood === 'wrong'
          ? 2300
          : mood === 'watch'
            ? 2100
            : mood === 'think'
              ? 2400
              : 2800;

    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleFading(true);
      bubbleClearTimerRef.current = window.setTimeout(() => {
        setVisibleBubble(null);
        setBubbleFading(false);
      }, 320);
    }, stayDuration);

    return () => {
      if (bubbleTimerRef.current !== null) {
        window.clearTimeout(bubbleTimerRef.current);
      }
      if (bubbleClearTimerRef.current !== null) {
        window.clearTimeout(bubbleClearTimerRef.current);
      }
    };
  }, [bubbleText, mood, reactionKey]);

  // Natural periodic eye blinks during open-eyed moods
  useEffect(() => {
    if (paused) return;
    let blinkTimeout: number | null = null;
    let unblinkTimeout: number | null = null;

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2200;
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        unblinkTimeout = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout !== null) window.clearTimeout(blinkTimeout);
      if (unblinkTimeout !== null) window.clearTimeout(unblinkTimeout);
    };
  }, [paused]);

  const sizeClass =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'lg'
        ? 'w-[78px] h-[78px]'
        : 'w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] [@media(max-height:450px)]:w-12 [@media(max-height:450px)]:h-12';

  // Per-mood ring accent color for joyful visual readability over any 3D backdrop
  const ringClass =
    activeMood === 'correct'
      ? 'border-emerald-400 bg-gradient-to-b from-emerald-50 to-sky-100'
      : activeMood === 'celebrate'
        ? 'border-amber-400 bg-gradient-to-b from-amber-50 to-yellow-100'
        : activeMood === 'wrong'
          ? 'border-rose-300 bg-gradient-to-b from-rose-50 to-orange-50'
          : activeMood === 'think'
            ? 'border-violet-300 bg-gradient-to-b from-violet-50 to-sky-100'
            : activeMood === 'watch'
              ? 'border-sky-400 bg-gradient-to-b from-sky-50 to-cyan-100'
              : 'border-white bg-gradient-to-b from-sky-100 to-amber-50';

  const bodyAnimationStyle: React.CSSProperties = paused
    ? {}
    : activeMood === 'correct'
      ? {animation: 'cz-jump-wow 0.72s ease-in-out infinite'}
      : activeMood === 'celebrate'
        ? {animation: 'cz-celebrate-bounce 0.65s ease-in-out infinite'}
        : activeMood === 'wrong'
          ? {animation: 'cz-wrong-shake 0.75s ease-in-out 2'}
          : activeMood === 'watch'
            ? {animation: 'cz-watch-lean 1.4s ease-in-out infinite'}
            : activeMood === 'think'
              ? {animation: 'cz-think-tilt 2.1s ease-in-out infinite'}
              : {animation: 'cz-breathe 2.4s ease-in-out infinite'};

  // Pupil offset for attentive focus / thinking look
  const pupilOffsetX =
    activeMood === 'watch'
      ? watchDirection * 2.2
      : activeMood === 'think'
        ? 2.0
        : 0;
  const pupilOffsetY =
    activeMood === 'think' ? -2.0 : activeMood === 'watch' ? 0.8 : 0;

  return (
    <div
      className={`relative inline-flex pointer-events-none select-none ${
        bubblePlacement === 'below'
          ? 'flex-col items-start gap-1'
          : 'flex-row items-center gap-1.5'
      }`}>
      {/* Circular Medallion Companion Frame */}
      <div
        className={`relative ${sizeClass} rounded-full border-[3px] shadow-lg transition-colors duration-300 overflow-visible shrink-0 ${ringClass}`}>
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full overflow-visible"
          aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <circle cx="50" cy="50" r="47" />
            </clipPath>
          </defs>

          {/* Soft Grounded Inner Backdrop Circle */}
          <circle cx="50" cy="50" r="46" fill="rgba(255,255,255,0.45)" />

          {/* Main Articulated Explorer Mascot Group */}
          <g
            clipPath={`url(#${clipId})`}
            style={{
              transformOrigin: '50px 80px',
              ...bodyAnimationStyle,
            }}>
            {/* Explorer Shirt & Vest Shoulders */}
            <path
              d="M22 96 C23 76 34 70 50 70 C66 70 77 76 78 96 Z"
              fill="#0ea5e9"
            />
            {/* Warm Amber Explorer Vest Straps */}
            <path
              d="M29 74 L39 72 L37 96 L24 96 Z"
              fill="#f59e0b"
            />
            <path
              d="M71 74 L61 72 L63 96 L76 96 Z"
              fill="#f59e0b"
            />
            {/* Collar */}
            <path
              d="M42 71 Q50 78 58 71"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Neck */}
            <rect x="44" y="62" width="12" height="11" rx="5" fill="#f7c8a0" />

            {/* Ears */}
            <circle cx="25" cy="49" r="6" fill="#f5bd92" />
            <circle cx="75" cy="49" r="6" fill="#f5bd92" />
            <circle cx="25.5" cy="49" r="3" fill="#eea87d" />
            <circle cx="74.5" cy="49" r="3" fill="#eea87d" />

            {/* Round Warm Cartoon Head */}
            <ellipse cx="50" cy="47" rx="25" ry="23" fill="#ffd4b0" />

            {/* Cute Hair Tufts Peeking Out */}
            <path
              d="M26 42 C24 30 35 22 50 22 C65 22 76 30 74 42 C70 35 63 32 54 33 C47 29 36 30 26 42 Z"
              fill="#7c4a2d"
            />
            <path
              d="M32 33 Q40 39 46 31 Q54 38 62 32"
              fill="none"
              stroke="#7c4a2d"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Bright Sky-Blue & Amber Explorer Cap */}
            <path
              d="M24 36 C25 18 37 12 50 12 C63 12 75 18 76 36 Z"
              fill="#0284c7"
            />
            {/* Cap Crown Highlight */}
            <path
              d="M36 17 C42 14 55 14 62 19"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Sunny Cap Visor Brim */}
            <path
              d="M22 36 Q50 28 80 37 Q51 39 22 36 Z"
              fill="#f59e0b"
            />
            {/* Golden Explorer Star Emblem on Cap */}
            <polygon
              points="50,17 51.8,21 56,21.3 52.8,24 53.8,28 50,25.8 46.2,28 47.2,24 44,21.3 48.2,21"
              fill="#fde047"
            />

            {/* Rosy Cheeks */}
            <ellipse
              cx="33.5"
              cy="54"
              rx="4.8"
              ry="2.8"
              fill="#fb7185"
              opacity={
                activeMood === 'correct' || activeMood === 'celebrate'
                  ? 0.52
                  : 0.32
              }
            />
            <ellipse
              cx="66.5"
              cy="54"
              rx="4.8"
              ry="2.8"
              fill="#fb7185"
              opacity={
                activeMood === 'correct' || activeMood === 'celebrate'
                  ? 0.52
                  : 0.32
              }
            />

            {/* Expressive Eyebrows */}
            {activeMood === 'wrong' ? (
              <>
                <path
                  d="M34 40 Q39 36 44 39"
                  fill="none"
                  stroke="#6b3e26"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M66 40 Q61 36 56 39"
                  fill="none"
                  stroke="#6b3e26"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </>
            ) : activeMood === 'think' ? (
              <>
                <path
                  d="M34 39 Q39 37 44 39"
                  fill="none"
                  stroke="#6b3e26"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M56 37 Q61 33 66 36"
                  fill="none"
                  stroke="#6b3e26"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                <path
                  d="M34 38.5 Q39 35.5 44 38"
                  fill="none"
                  stroke="#6b3e26"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
                <path
                  d="M56 38 Q61 35.5 66 38.5"
                  fill="none"
                  stroke="#6b3e26"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </>
            )}

            {/* Eyes (Joyful curved arcs for celebrate, blinking lines, or glossy tracked eyes) */}
            {activeMood === 'celebrate' ? (
              <>
                <path
                  d="M34 48 Q39.5 41.5 45 48"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M55 48 Q60.5 41.5 66 48"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </>
            ) : isBlinking ? (
              <>
                <path
                  d="M34.5 47.5 Q39.5 49.5 44.5 47.5"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M55.5 47.5 Q60.5 49.5 65.5 47.5"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <g
                style={
                  activeMood === 'watch' && !paused
                    ? {animation: 'cz-watch-scan 1.6s ease-in-out infinite'}
                    : undefined
                }>
                {/* Eye whites */}
                <ellipse
                  cx="39.5"
                  cy="47"
                  rx={activeMood === 'watch' || activeMood === 'correct' ? 5.6 : 4.9}
                  ry={activeMood === 'watch' || activeMood === 'correct' ? 6.1 : 5.3}
                  fill="#ffffff"
                />
                <ellipse
                  cx="60.5"
                  cy="47"
                  rx={activeMood === 'watch' || activeMood === 'correct' ? 5.6 : 4.9}
                  ry={activeMood === 'watch' || activeMood === 'correct' ? 6.1 : 5.3}
                  fill="#ffffff"
                />
                {/* Pupils */}
                <circle
                  cx={39.5 + pupilOffsetX}
                  cy={47.3 + pupilOffsetY}
                  r={activeMood === 'correct' ? 3.7 : 3.2}
                  fill="#0f172a"
                />
                <circle
                  cx={60.5 + pupilOffsetX}
                  cy={47.3 + pupilOffsetY}
                  r={activeMood === 'correct' ? 3.7 : 3.2}
                  fill="#0f172a"
                />
                {/* Glossy Eye Catchlights */}
                <circle
                  cx={38.2 + pupilOffsetX}
                  cy={45.5 + pupilOffsetY}
                  r="1.35"
                  fill="#ffffff"
                />
                <circle
                  cx={59.2 + pupilOffsetX}
                  cy={45.5 + pupilOffsetY}
                  r="1.35"
                  fill="#ffffff"
                />
                {activeMood === 'correct' && (
                  <>
                    <circle cx="41.4" cy="49.2" r="0.9" fill="#fde047" />
                    <circle cx="62.4" cy="49.2" r="0.9" fill="#fde047" />
                  </>
                )}
              </g>
            )}

            {/* Expressive Mouth */}
            {activeMood === 'correct' ? (
              /* Excited Wide "Wow!" Smile */
              <g>
                <ellipse cx="50" cy="59" rx="6.2" ry="5.5" fill="#9f1239" />
                <ellipse cx="50" cy="61.5" rx="3.8" ry="2.2" fill="#fb7185" />
              </g>
            ) : activeMood === 'celebrate' ? (
              /* Big Joyful Open Laughing Smile */
              <g>
                <path
                  d="M40 56 Q50 69 60 56 Z"
                  fill="#9f1239"
                />
                <path
                  d="M42.5 56.5 Q50 59 57.5 56.5"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <ellipse cx="50" cy="61.5" rx="4.2" ry="2" fill="#fb7185" />
              </g>
            ) : activeMood === 'wrong' ? (
              /* Gentle Cute "Ohh!" Surprised/Pouty Face */
              <ellipse
                cx="50"
                cy="59.5"
                rx="4.2"
                ry="4.8"
                fill="#be123c"
                stroke="#881337"
                strokeWidth="1.2"
              />
            ) : activeMood === 'think' ? (
              /* Cute Pondering Mouth */
              <path
                d="M45 58.5 Q50 56.5 55 59"
                fill="none"
                stroke="#7c2d12"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ) : activeMood === 'watch' ? (
              /* Attentive Curious Smile */
              <ellipse cx="50" cy="58.5" rx="3.4" ry="3.2" fill="#be123c" />
            ) : activeMood === 'wave' ? (
              /* Warm Welcoming Grin */
              <path
                d="M41 56 Q50 65.5 59 56 Z"
                fill="#be123c"
              />
            ) : (
              /* Gentle Happy Idle Smile */
              <path
                d="M42.5 56.5 Q50 62.5 57.5 56.5"
                fill="none"
                stroke="#7c2d12"
                strokeWidth="2.7"
                strokeLinecap="round"
              />
            )}

            {/* === Expressive Hands & Gestures === */}

            {/* 1. THINK: Hand-on-chin pondering pose */}
            {activeMood === 'think' && (
              <g>
                <path
                  d="M66 86 Q63 72 56 66"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <circle cx="55" cy="65" r="5.8" fill="#ffd4b0" stroke="#e5a97e" strokeWidth="1.2" />
                <ellipse cx="50.5" cy="63.5" rx="3.5" ry="2" fill="#ffd4b0" />
              </g>
            )}

            {/* 2. CELEBRATE: Joyful Clapping Hands */}
            {activeMood === 'celebrate' && (
              <g>
                <g
                  style={
                    paused
                      ? undefined
                      : {
                          transformOrigin: '34px 82px',
                          animation: 'cz-clap-left 0.36s ease-in-out infinite',
                        }
                  }>
                  <circle cx="38" cy="76" r="6.2" fill="#ffd4b0" stroke="#e5a97e" strokeWidth="1.4" />
                </g>
                <g
                  style={
                    paused
                      ? undefined
                      : {
                          transformOrigin: '66px 82px',
                          animation: 'cz-clap-right 0.36s ease-in-out infinite',
                        }
                  }>
                  <circle cx="62" cy="76" r="6.2" fill="#ffd4b0" stroke="#e5a97e" strokeWidth="1.4" />
                </g>
              </g>
            )}

            {/* 3. WRONG: Cute Hands Raised Slightly Near Cheeks */}
            {activeMood === 'wrong' && (
              <g>
                <circle cx="29" cy="66" r="5.4" fill="#ffd4b0" stroke="#e5a97e" strokeWidth="1.2" />
                <circle cx="71" cy="66" r="5.4" fill="#ffd4b0" stroke="#e5a97e" strokeWidth="1.2" />
              </g>
            )}
          </g>

          {/* === Gestures & Sparkles Outside Circular Clip So They Pop! === */}

          {/* HI / WAVE: Animated Waving Hand Peeking Past Frame */}
          {activeMood === 'wave' && (
            <g
              style={
                paused
                  ? undefined
                  : {
                      transformOrigin: '80px 76px',
                      animation: 'cz-wave-arm 0.65s ease-in-out infinite',
                    }
              }>
              <path
                d="M74 79 Q84 68 86 55"
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="8.5"
                strokeLinecap="round"
              />
              <circle
                cx="86"
                cy="52"
                r="7.2"
                fill="#ffd4b0"
                stroke="#e5a97e"
                strokeWidth="1.5"
              />
              {/* Little wave motion lines */}
              <path
                d="M95 45 Q98 50 95 55"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* CORRECT / WOW: Cheerful Thumbs-Up Hand */}
          {activeMood === 'correct' && (
            <g
              style={
                paused
                  ? undefined
                  : {
                      transformOrigin: '82px 74px',
                      animation: 'cz-jump-wow 0.72s ease-in-out infinite',
                    }
              }>
              <rect
                x="78"
                y="57"
                width="13"
                height="12"
                rx="5"
                fill="#ffd4b0"
                stroke="#e5a97e"
                strokeWidth="1.5"
              />
              <path
                d="M83 57 L83 47 C83 44.5 87.5 44.5 87.5 47 L87.5 57 Z"
                fill="#ffd4b0"
                stroke="#e5a97e"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* THINK: Floating Playful Question Mark Sparkle */}
          {activeMood === 'think' && (
            <g
              style={
                paused
                  ? undefined
                  : {
                      transformOrigin: '84px 20px',
                      animation: 'cz-qmark-bob 1.5s ease-in-out infinite',
                    }
              }>
              <circle cx="84" cy="20" r="10.5" fill="#8b5cf6" stroke="#ffffff" strokeWidth="2" />
              <text
                x="84"
                y="24.5"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="13.5"
                fontWeight="900"
                fontFamily={THEME.fontDisplay}>
                ?
              </text>
            </g>
          )}

          {/* CORRECT & CELEBRATE: Floating Golden Stars & Sparkles */}
          {(activeMood === 'celebrate' || activeMood === 'correct') && (
            <g>
              {[
                {x: 12, y: 20, delay: '0s', col: '#facc15', sc: 1.05},
                {x: 88, y: 18, delay: '0.25s', col: '#fb923c', sc: 0.95},
                {
                  x: 50,
                  y: 6,
                  delay: '0.45s',
                  col: activeMood === 'celebrate' ? '#38bdf8' : '#34d399',
                  sc: 0.9,
                },
              ].map((st, idx) => (
                <g
                  key={idx}
                  transform={`translate(${st.x}, ${st.y}) scale(${st.sc})`}
                  style={
                    paused
                      ? undefined
                      : {
                          animation: `cz-sparkle-float 1.15s ease-out ${st.delay} infinite`,
                        }
                  }>
                  <polygon
                    points="0,-7 2,-2 7,0 2,2 0,7 -2,2 -7,0 -2,-2"
                    fill={st.col}
                    stroke="#ffffff"
                    strokeWidth="0.9"
                  />
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* Optional Clean Fading Micro-Speech Bubble */}
      {visibleBubble && (
        <div
          className={`relative px-2.5 py-1 rounded-2xl bg-white/95 border-2 border-sky-300 shadow-md text-slate-800 text-[11px] sm:text-xs font-extrabold whitespace-nowrap transition-opacity duration-300 ${
            bubbleFading ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            fontFamily: THEME.fontDisplay,
            animation: 'cz-bubble-pop 0.22s ease-out',
          }}>
          {/* Tiny speech pointer arrow */}
          {bubblePlacement === 'right' ? (
            <span
              aria-hidden="true"
              className="absolute -left-[6px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white border-l-2 border-b-2 border-sky-300 rotate-45"
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute left-5 -top-[6px] w-2.5 h-2.5 bg-white border-l-2 border-t-2 border-sky-300 rotate-45"
            />
          )}
          <span className="relative z-10">{visibleBubble}</span>
        </div>
      )}
    </div>
  );
}
