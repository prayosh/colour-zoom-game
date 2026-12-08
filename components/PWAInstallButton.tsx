import {Download, Share} from 'lucide-react';
import React, {useState} from 'react';
import {THEME} from '../constants';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {gameAudio} from '../utils/helper';

export const PWAInstallButton: React.FC<{className?: string}> = ({
  className = '',
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          gameAudio.playCrispClick();
          void install();
        }}
        className={`w-full min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-sm border-2 border-emerald-300 transition-colors flex items-center justify-center gap-2 cursor-pointer ${className}`}
        style={{fontFamily: THEME.fontDisplay}}>
        <Download size={17} />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            gameAudio.playCrispClick();
            setShowIOSGuide(true);
          }}
          className={`w-full min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-sm border-2 border-emerald-300 transition-colors flex items-center justify-center gap-2 cursor-pointer ${className}`}
          style={{fontFamily: THEME.fontDisplay}}>
          <Share size={17} />
          <span>Install on iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white border-4 border-sky-300 p-5 shadow-2xl text-slate-800 flex flex-col gap-3">
              <h3
                className="text-xl font-bold text-sky-600 text-center"
                style={{fontFamily: THEME.fontDisplay}}>
                Install Color Zoom
              </h3>
              <div className="flex flex-col gap-2 text-xs sm:text-sm font-semibold text-slate-700">
                <div className="p-2.5 rounded-2xl bg-sky-50 border border-sky-200">
                  1. Tap the <strong>Share</strong> button in the Safari toolbar.
                </div>
                <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                  2. Scroll down and tap{' '}
                  <strong>Add to Home Screen</strong>.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setShowIOSGuide(false);
                }}
                className="w-full min-h-[44px] rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm border-b-4 border-sky-700 cursor-pointer"
                style={{fontFamily: THEME.fontDisplay}}>
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
