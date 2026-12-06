import { ShoppingBag, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { PWAInstallButton } from './PWAInstallPrompt.tsx';

interface NavbarProps {
  activeView: 'storefront' | 'portal' | 'admin';
  boxCount: number;
  onNavigateSection: (sectionId: string) => void;
  onOpenPortal: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
  onOpenBox: () => void;
  onOpenOnboarding?: () => void;
}

export function Navbar({
  activeView,
  boxCount,
  onNavigateSection,
  onOpenPortal,
  onOpenAdmin,
  onOpenAuth,
  onOpenBox,
  onOpenOnboarding,
}: NavbarProps) {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { isInstalled } = usePWAInstall();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6DF] bg-[#F9FAF8]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 md:gap-8 px-3.5 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('top');
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#141A16] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] rounded"
        >
          Larder &amp; Hound
        </a>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525C54]"
        >
          <a
            href="#recipes"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('recipes');
            }}
            className="hover:text-[#141A16] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Recipes
          </a>
          <a
            href="#portion-builder"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('portion-builder');
            }}
            className="hover:text-[#141A16] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Portion Builder
          </a>
          <a
            href="#standards"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('standards');
            }}
            className="hover:text-[#141A16] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Standards
          </a>
          {isAuthenticated ? (
            isAdmin ? (
              <button
                type="button"
                onClick={onOpenAdmin}
                className={`cursor-pointer transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4 ${
                  activeView === 'admin' ? 'text-[#1B4D3E] font-semibold' : 'text-[#525C54] hover:text-[#141A16]'
                }`}
              >
                Admin Console
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenPortal}
                className={`cursor-pointer transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4 ${
                  activeView === 'portal' ? 'text-[#1B4D3E] font-semibold' : 'text-[#525C54] hover:text-[#141A16]'
                }`}
              >
                {user?.name.split(' ')[0]}&apos;s Box
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="cursor-pointer hover:text-[#141A16] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </nav>

        {/* Zone 3: Install + Primary Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <PWAInstallButton variant="navbar" />
          {isInstalled && onOpenOnboarding && (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E6DF] bg-white px-2.5 text-xs font-semibold text-[#1B4D3E] hover:bg-[#F1F3EF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>App Intro</span>
            </button>
          )}
          <button
            type="button"
            onClick={boxCount > 0 ? onOpenBox : () => onNavigateSection('portion-builder')}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3 sm:px-4 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#153D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {boxCount > 0 ? (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Box ({boxCount})</span>
              </>
            ) : (
              <span>Build Plan</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
