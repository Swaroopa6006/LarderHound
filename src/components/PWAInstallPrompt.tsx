import { useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall.ts';

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

function InstallGuideModal({ open, isIOS, onClose }: InstallGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141A16]/55 p-4 backdrop-blur-xs sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#E2E6DF] bg-[#F9FAF8] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Larder & Hound app icon"
              className="h-12 w-12 rounded-xl border border-[#E2E6DF] object-cover"
            />
            <div>
              <h3
                id="pwa-install-guide-title"
                className="font-display text-lg font-semibold text-[#141A16]"
              >
                Install Larder &amp; Hound
              </h3>
              <p className="text-xs text-[#525C54]">
                {isIOS ? 'Add to your iPhone or iPad Home Screen' : 'Add to your Android Home Screen'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="rounded-lg p-1.5 text-[#525C54] hover:bg-[#EAEFEA] hover:text-[#141A16] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-5 space-y-3 rounded-xl border border-[#E2E6DF] bg-white p-4 text-sm text-[#141A16]">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EBF2EE] text-xs font-semibold text-[#1B4D3E]">
                1
              </span>
              <span className="leading-snug">
                Open this website in <strong>Safari</strong> and tap the{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[#1B4D3E]">
                  <Share className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                </span>{' '}
                button.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EBF2EE] text-xs font-semibold text-[#1B4D3E]">
                2
              </span>
              <span className="leading-snug">
                Scroll down and tap{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[#1B4D3E]">
                  <PlusSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Add to Home Screen
                </span>
                .
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EBF2EE] text-xs font-semibold text-[#1B4D3E]">
                3
              </span>
              <span className="leading-snug">
                Tap <strong>Add</strong> to launch Larder &amp; Hound full-screen without an app store.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 rounded-xl border border-[#E2E6DF] bg-white p-4 text-sm text-[#141A16]">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EBF2EE] text-xs font-semibold text-[#1B4D3E]">
                1
              </span>
              <span className="leading-snug">
                If you are viewing inside an in-app browser, choose <strong>Open in Chrome</strong> first.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EBF2EE] text-xs font-semibold text-[#1B4D3E]">
                2
              </span>
              <span className="leading-snug">
                Tap the browser{' '}
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#1B4D3E]">
                  <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                  menu
                </span>{' '}
                in the top corner.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EBF2EE] text-xs font-semibold text-[#1B4D3E]">
                3
              </span>
              <span className="leading-snug">
                Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to install directly.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-11 w-full rounded-lg bg-[#1B4D3E] text-sm font-semibold text-white transition-colors hover:bg-[#153D31] cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'hero' | 'footer';
}

export function PWAInstallButton({ variant = 'navbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, canOfferInstall, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || !canOfferInstall) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'hero') {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex h-12 items-center gap-2 rounded-lg border border-[#1B4D3E]/30 bg-[#EBF2EE] px-4 text-sm font-semibold text-[#1B4D3E] transition-colors hover:bg-[#DDEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install App</span>
        </button>
        <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
      </>
    );
  }

  if (variant === 'footer') {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center gap-1.5 font-medium text-[#1B4D3E] hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Install App</span>
        </button>
        <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1B4D3E]/25 bg-[#EBF2EE] px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-[#1B4D3E] transition-colors hover:bg-[#DDEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
      <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    </>
  );
}

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, canOfferInstall, bannerDismissed, dismissBanner, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || !canOfferInstall || bannerDismissed) {
    return <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />;
  }

  const handleInstall = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <aside
        aria-label="Install mobile app"
        className="fixed inset-x-3 bottom-3 z-40 md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#2D6A56]/60 bg-[#141A16] p-3 text-white shadow-xl">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Larder & Hound"
              className="h-11 w-11 shrink-0 rounded-xl border border-white/15 object-cover"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-white">
                Larder &amp; Hound
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-[#C7D1C9]">
                <Smartphone className="h-3 w-3 shrink-0 text-[#C86D51]" aria-hidden="true" />
                <span>Add home-screen app for 1-tap access</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#23624F] cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Install App</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss install prompt"
              className="flex h-9 w-8 items-center justify-center rounded-lg text-[#9AA69C] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
      <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#C86D51]/40 bg-[#141A16] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
      <span>Offline Mode — Cached menu is available</span>
    </div>
  );
}
