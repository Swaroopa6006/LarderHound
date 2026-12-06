import { useState } from 'react';
import { ArrowRight, Utensils } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallPrompt.tsx';

interface HeroSectionProps {
  onBuildPlan: () => void;
  onBrowseRecipes: () => void;
}

const KITCHEN_STANDARDS = [
  {
    label: 'Human-Grade Kitchen',
    detail: '100% USDA-inspected cuts & whole produce',
  },
  {
    label: 'Gently Cooked at 82°C',
    detail: 'Slow-steamed to lock in amino acids & vitamins',
  },
  {
    label: 'Portioned to the Gram',
    detail: 'Calibrated by breed metabolism & daily activity',
  },
  {
    label: 'Chilled Delivery',
    detail: 'Pre-measured AM & PM pouches, ready to serve',
  },
];

export function HeroSection({ onBuildPlan, onBrowseRecipes }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-[#E2E6DF] bg-[#F9FAF8]">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wider uppercase text-[#1B4D3E]">
              Veterinary-Formulated Canine Kitchen
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-[#141A16] [text-wrap:balance]">
              Fresh human-grade meals, portioned for your dog&apos;s exact build.
            </h1>
            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#525C54]">
              Gently cooked whole meats, root vegetables, and leafy greens tailored to your dog&apos;s
              breed size, weight, and activity level. Delivered chilled in pre-measured daily pouches
              with zero fillers or guesswork.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5">
              <button
                type="button"
                onClick={onBuildPlan}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#1B4D3E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#153D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Calculate Daily Portion</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <PWAInstallButton variant="hero" />
              <button
                type="button"
                onClick={onBrowseRecipes}
                className="inline-flex h-12 items-center text-sm font-medium text-[#141A16] underline decoration-[#C5CEC2] underline-offset-4 transition-colors hover:text-[#1B4D3E] hover:decoration-[#1B4D3E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore 4 Kitchen Recipes
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-[#E2E6DF] bg-[#F1F3EF]">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/hero_fresh_pet_meal_1796122106542.jpg"
                  alt="Stoneware bowl of freshly cooked human-grade turkey, roasted sweet potato, spinach, and blueberries on a kitchen counter with a golden retriever nearby"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#F1F3EF] to-[#E2E6DF] p-8 text-center">
                  <Utensils className="h-10 w-10 text-[#1B4D3E]" aria-hidden="true" />
                  <p className="mt-3 font-display text-lg font-medium text-[#141A16]">
                    Freshly Cooked Human-Grade Kitchen
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Specification Strip */}
        <div className="mt-10 grid grid-cols-1 gap-4 border-t border-[#E2E6DF] pt-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {KITCHEN_STANDARDS.map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="text-sm font-semibold text-[#141A16]">{item.label}</p>
              <p className="text-sm leading-snug text-[#525C54]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
