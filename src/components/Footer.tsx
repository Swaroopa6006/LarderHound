import { PWAInstallButton } from './PWAInstallPrompt.tsx';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenPortal: () => void;
  onOpenAdmin: () => void;
}

export function Footer({ onNavigateSection, onOpenPortal, onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-[#F9FAF8] py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-display text-lg font-semibold text-[#141A16]">
            Larder &amp; Hound
          </p>
          <p className="mt-1 text-xs text-[#525C54]">
            Fresh human-grade dog meals cooked in small batches · USDA-inspected kitchens
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#525C54]">
          <a
            href="#recipes"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('recipes');
            }}
            className="hover:text-[#141A16] transition-colors"
          >
            Recipes
          </a>
          <a
            href="#portion-builder"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('portion-builder');
            }}
            className="hover:text-[#141A16] transition-colors"
          >
            Portion Builder
          </a>
          <a
            href="#standards"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('standards');
            }}
            className="hover:text-[#141A16] transition-colors"
          >
            Standards
          </a>
          <button
            type="button"
            onClick={onOpenPortal}
            className="hover:text-[#141A16] transition-colors cursor-pointer"
          >
            My Subscription
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#141A16] transition-colors cursor-pointer"
          >
            Kitchen Admin
          </button>
          <PWAInstallButton variant="footer" />
          <span className="text-[#8A948C]">© {new Date().getFullYear()} Larder &amp; Hound</span>
        </nav>
      </div>
    </footer>
  );
}
