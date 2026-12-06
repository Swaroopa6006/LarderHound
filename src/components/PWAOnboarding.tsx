import { useEffect, useState } from 'react';
import { ArrowRight, ChefHat, Scale, Sparkles, Truck, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

const PWA_ONBOARDING_KEY = 'larder_hound_pwa_onboarding_v1';

interface OnboardingSlide {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  leftCard: {
    image: string;
    label: string;
    value: string;
  };
  rightCard: {
    image: string;
    label: string;
    value: string;
  };
  chip: string;
  icon: 'chef' | 'scale' | 'truck';
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'kitchen',
    tag: 'FRESH KITCHEN',
    title: 'Real cooked bowls, made for your dog.',
    subtitle:
      'Small-batch human-grade turkey, wild salmon, beef, and lamb gently steamed at 82°C.',
    leftCard: {
      image: '/src/assets/images/hero_fresh_pet_meal_1796122106542.jpg',
      label: 'GENTLY STEAMED',
      value: '82°C Fresh',
    },
    rightCard: {
      image: '/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg',
      label: 'WHOLE CUTS',
      value: 'Zero Fillers',
    },
    chip: 'USDA-Inspected Kitchens',
    icon: 'chef',
  },
  {
    id: 'portions',
    tag: 'SMART PORTIONS',
    title: 'Calibrated to breed, weight & energy.',
    subtitle:
      'Every daily ration is measured to the gram and split cleanly into ready-to-serve AM & PM pouches.',
    leftCard: {
      image: '/src/assets/images/recipe_salmon_quinoa_1796122106844.jpg',
      label: 'AM / PM SPLIT',
      value: '465g × 2',
    },
    rightCard: {
      image: '/src/assets/images/recipe_beef_pumpkin_1796122107042.jpg',
      label: 'DAILY TARGET',
      value: '1,345 kcal',
    },
    chip: '30+ Breed Factors Built In',
    icon: 'scale',
  },
  {
    id: 'delivery',
    tag: 'CHILLED BOX',
    title: 'Delivered cold, managed in one tap.',
    subtitle:
      'Pause weeks, swap recipes anytime, and track every insulated delivery right from your home screen.',
    leftCard: {
      image: '/src/assets/images/recipe_lamb_zucchini_1796122107934.jpg',
      label: 'COLD-CHAIN',
      value: '0–4°C Pack',
    },
    rightCard: {
      image: '/src/assets/images/hero_fresh_pet_meal_1796122106542.jpg',
      label: 'SUBSCRIPTION',
      value: 'Skip Anytime',
    },
    chip: 'Free Shipping on $75+ Boxes',
    icon: 'truck',
  },
];

interface PWAOnboardingProps {
  forceOpen?: boolean;
  onCloseForce?: () => void;
  onStartBuilder: () => void;
  onOpenAuth: () => void;
}

export function PWAOnboarding({
  forceOpen = false,
  onCloseForce,
  onStartBuilder,
  onOpenAuth,
}: PWAOnboardingProps) {
  const { isInstalled } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (forceOpen) {
      setStep(0);
      setOpen(true);
      return;
    }
    if (!isInstalled) return;

    try {
      const seen = window.localStorage.getItem(PWA_ONBOARDING_KEY) === '1';
      if (!seen) {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, [forceOpen, isInstalled]);

  if (!open) return null;

  const slide = SLIDES[step];

  const markSeenAndClose = () => {
    try {
      window.localStorage.setItem(PWA_ONBOARDING_KEY, '1');
    } catch {
      // Non-fatal storage fallback
    }
    setOpen(false);
    onCloseForce?.();
  };

  const handleContinue = () => {
    if (step < SLIDES.length - 1) {
      setStep((s) => s + 1);
    } else {
      markSeenAndClose();
      onStartBuilder();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#0C1310] text-white"
      style={{
        paddingTop: 'max(16px, env(safe-area-inset-top, 16px))',
        paddingBottom: 'max(20px, env(safe-area-inset-bottom, 20px))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Larder and Hound app onboarding"
    >
      {/* Ambient botanical radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-[#1B4D3E]/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-32 -right-20 h-60 w-60 rounded-full bg-emerald-400/10 blur-3xl"
      />

      {/* Top Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-5 pt-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#A7F3D0] text-xs font-bold text-[#0C1310]">
            L&amp;H
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-[#F9FAF8]">
            Larder &amp; Hound
          </span>
        </div>
        <button
          type="button"
          onClick={markSeenAndClose}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-gray-200 hover:bg-white/15 cursor-pointer"
        >
          <span>Skip</span>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Tilted Layered Photo Card Collage + Editorial Copy */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-7 px-6 py-6">
        <div className="relative mx-auto flex h-72 w-full items-center justify-center">
          <div className="absolute h-60 w-60 rounded-full border border-emerald-200/15 bg-[#1B4D3E]/25" />

          <div className="absolute top-4 left-2 w-40 -rotate-6 overflow-hidden rounded-2xl border border-white/15 bg-[#16221D] shadow-2xl">
            <img
              src={slide.leftCard.image}
              alt={slide.leftCard.label}
              className="h-28 w-full object-cover"
            />
            <div className="px-3 py-2.5">
              <p className="text-[10px] font-bold tracking-wider text-emerald-300">
                {slide.leftCard.label}
              </p>
              <p className="text-sm font-bold text-white">{slide.leftCard.value}</p>
            </div>
          </div>

          <div className="absolute top-11 right-2 w-40 rotate-6 overflow-hidden rounded-2xl border border-white/15 bg-[#F9FAF8] shadow-2xl">
            <img
              src={slide.rightCard.image}
              alt={slide.rightCard.label}
              className="h-28 w-full object-cover"
            />
            <div className="px-3 py-2.5">
              <p className="text-[10px] font-bold tracking-wider text-[#1B4D3E]">
                {slide.rightCard.label}
              </p>
              <p className="text-sm font-bold text-[#141A16]">{slide.rightCard.value}</p>
            </div>
          </div>

          <div className="absolute bottom-1 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-[#0C1310]/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-50 shadow-lg">
            {slide.icon === 'chef' ? (
              <ChefHat className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : slide.icon === 'scale' ? (
              <Scale className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Truck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            )}
            <span>{slide.chip}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{slide.tag}</span>
          </p>
          <h2 className="font-display text-3xl leading-tight font-semibold text-white">
            {slide.title}
          </h2>
          <p className="text-sm leading-relaxed text-[#B6C2BA]">{slide.subtitle}</p>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 mx-auto w-full max-w-md space-y-3.5 px-6">
        <div className="flex items-center justify-center gap-2">
          {SLIDES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Onboarding slide ${idx + 1}`}
              onClick={() => setStep(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === step ? 'w-7 bg-emerald-400' : 'w-2 bg-white/25'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-bold text-[#0C1310] transition-colors hover:bg-gray-100 cursor-pointer"
        >
          <span>{step === SLIDES.length - 1 ? 'Build Your Dog’s Plan' : 'Continue'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            markSeenAndClose();
            onOpenAuth();
          }}
          className="w-full py-1 text-center text-xs font-medium text-gray-400 hover:text-white cursor-pointer"
        >
          Already have an account? <span className="font-semibold text-emerald-400">Sign In</span>
        </button>
      </div>
    </div>
  );
}
