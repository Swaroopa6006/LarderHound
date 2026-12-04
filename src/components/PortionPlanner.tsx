import { useEffect, useState } from 'react';
import { Check, Scale, ShoppingBag } from 'lucide-react';
import { api } from '../lib/api.ts';
import { BREED_LIST } from '../lib/breeds.ts';
import type {
  ActivityLevel,
  AgeStage,
  BodyCondition,
  Cadence,
  PlanType,
  PortionCalculationResult,
  PortionConfigInput,
  Recipe,
} from '../types/index.ts';

interface PortionPlannerProps {
  recipes: Recipe[];
  config: PortionConfigInput;
  onChangeConfig: (updater: (prev: PortionConfigInput) => PortionConfigInput) => void;
  onAddBox: (config: PortionConfigInput, calculation: PortionCalculationResult) => void;
}

const SENSITIVITY_OPTIONS = [
  { id: 'chicken', label: 'Chicken-Free' },
  { id: 'beef', label: 'Beef-Free' },
  { id: 'turkey', label: 'Turkey-Free' },
  { id: 'fish', label: 'Fish-Free' },
  { id: 'grains', label: 'Grain-Free' },
  { id: 'legumes', label: 'Legume-Free' },
];

export function PortionPlanner({
  recipes,
  config,
  onChangeConfig,
  onAddBox,
}: PortionPlannerProps) {
  const safeRecipes = Array.isArray(recipes) ? recipes : [];
  const safeSensitivities = Array.isArray(config.sensitivities) ? config.sensitivities : [];
  const safeSelectedSlugs = Array.isArray(config.selectedRecipeSlugs)
    ? config.selectedRecipeSlugs
    : [];

  const [calculation, setCalculation] = useState<PortionCalculationResult | null>(null);
  const [loadingCalc, setLoadingCalc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const [breedQuery, setBreedQuery] = useState(config.breed);
  const [showBreedList, setShowBreedList] = useState(false);

  useEffect(() => {
    setBreedQuery(config.breed);
  }, [config.breed]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!config.dogName.trim() || !config.breed.trim() || config.weight < 2) {
        return;
      }
      setLoadingCalc(true);
      setError(null);
      try {
        const result = await api.calculatePortion(config);
        if (active) {
          setCalculation(result);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to calculate portion.');
        }
      } finally {
        if (active) {
          setLoadingCalc(false);
        }
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [config, retryCounter]);

  const matchingBreeds = BREED_LIST.filter((b) =>
    b.name.toLowerCase().includes(breedQuery.trim().toLowerCase())
  ).slice(0, 8);

  const toggleSensitivity = (id: string) => {
    onChangeConfig((prev) => {
      const prevSens = Array.isArray(prev.sensitivities) ? prev.sensitivities : [];
      const exists = prevSens.includes(id);
      const nextSens = exists
        ? prevSens.filter((s) => s !== id)
        : [...prevSens, id];
      return { ...prev, sensitivities: nextSens };
    });
  };

  const toggleRecipeSlug = (slug: string) => {
    onChangeConfig((prev) => {
      const prevSlugs = Array.isArray(prev.selectedRecipeSlugs) ? prev.selectedRecipeSlugs : [];
      const exists = prevSlugs.includes(slug);
      if (exists && prevSlugs.length === 1) {
        return prev; // keep at least 1 recipe selected
      }
      const nextSlugs = exists
        ? prevSlugs.filter((s) => s !== slug)
        : prevSlugs.length >= 3
          ? [...prevSlugs.slice(1), slug]
          : [...prevSlugs, slug];
      return { ...prev, selectedRecipeSlugs: nextSlugs };
    });
  };

  return (
    <section id="portion-builder" className="border-b border-[#E2E6DF] bg-[#F9FAF8] py-14 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wider uppercase text-[#1B4D3E]">
            Portion &amp; Box Builder
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141A16] [text-wrap:balance]">
            Tailor daily pouches to your dog&apos;s breed, weight, and metabolism
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Dog Profile & Recipe Controls */}
          <div className="space-y-6 rounded-xl border border-[#E2E6DF] bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dog-name-input"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]"
                >
                  Dog&apos;s Name
                </label>
                <input
                  id="dog-name-input"
                  type="text"
                  maxLength={40}
                  value={config.dogName}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({ ...prev, dogName: e.target.value }))
                  }
                  placeholder="e.g. Barnaby"
                  className="mt-2 h-11 w-full rounded-lg border border-[#D5DBD1] bg-white px-3.5 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                />
              </div>

              <div className="relative">
                <label
                  htmlFor="dog-breed-input"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]"
                >
                  Breed
                </label>
                <input
                  id="dog-breed-input"
                  type="text"
                  value={breedQuery}
                  onFocus={() => setShowBreedList(true)}
                  onBlur={() => setTimeout(() => setShowBreedList(false), 180)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBreedQuery(val);
                    setShowBreedList(true);
                    onChangeConfig((prev) => ({ ...prev, breed: val || 'Mixed Breed' }));
                  }}
                  placeholder="Search breed..."
                  className="mt-2 h-11 w-full rounded-lg border border-[#D5DBD1] bg-white px-3.5 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                />
                {showBreedList && matchingBreeds.length > 0 && (
                  <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-[#E2E6DF] bg-white py-1 shadow-lg">
                    {matchingBreeds.map((b) => (
                      <li key={b.name}>
                        <button
                          type="button"
                          onMouseDown={() => {
                            setBreedQuery(b.name);
                            setShowBreedList(false);
                            onChangeConfig((prev) => ({
                              ...prev,
                              breed: b.name,
                              weight:
                                prev.weightUnit === 'lbs'
                                  ? b.typicalWeightLbs
                                  : Math.round(b.typicalWeightLbs * 0.453592),
                            }));
                          }}
                          className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm text-[#141A16] hover:bg-[#F1F3EF] cursor-pointer"
                        >
                          <span>{b.name}</span>
                          <span className="text-xs capitalize text-[#525C54]">
                            {b.sizeClass}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Weight + Unit + Neuter Status */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="dog-weight-input"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]"
                  >
                    Current Weight
                  </label>
                  <div className="inline-flex rounded-md bg-[#F1F3EF] p-0.5 text-xs">
                    {(['lbs', 'kg'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => {
                            if (prev.weightUnit === unit) return prev;
                            const converted =
                              unit === 'kg'
                                ? Math.max(1, Math.round(prev.weight * 0.453592))
                                : Math.max(2, Math.round(prev.weight / 0.453592));
                            return { ...prev, weightUnit: unit, weight: converted };
                          })
                        }
                        className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                          config.weightUnit === unit
                            ? 'bg-white text-[#141A16] shadow-xs'
                            : 'text-[#525C54]'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id="dog-weight-input"
                    type="number"
                    min={2}
                    max={250}
                    value={config.weight}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        weight: Math.max(2, Math.min(250, Number(e.target.value) || 2)),
                      }))
                    }
                    className="h-11 w-28 rounded-lg border border-[#D5DBD1] bg-white px-3.5 font-mono text-sm tabular-nums text-[#141A16] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                  />
                  <input
                    aria-label="Adjust dog weight"
                    type="range"
                    min={config.weightUnit === 'lbs' ? 4 : 2}
                    max={config.weightUnit === 'lbs' ? 160 : 75}
                    value={config.weight}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        weight: Number(e.target.value),
                      }))
                    }
                    className="h-2 flex-1 accent-[#1B4D3E] cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  Spayed / Neutered
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    { value: true, label: 'Yes, Spayed / Neutered' },
                    { value: false, label: 'No, Intact' },
                  ].map((opt) => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({ ...prev, neutered: opt.value }))
                      }
                      className={`h-11 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                        config.neutered === opt.value
                          ? 'border-[#1B4D3E] bg-[#1B4D3E]/5 text-[#1B4D3E]'
                          : 'border-[#E2E6DF] bg-white text-[#525C54] hover:border-[#C5CEC2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Life Stage & Body Condition */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  Life Stage
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'puppy', label: 'Puppy' },
                      { id: 'adult', label: 'Adult' },
                      { id: 'senior', label: 'Senior' },
                    ] as Array<{ id: AgeStage; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({ ...prev, ageStage: item.id }))
                      }
                      className={`h-10 rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        config.ageStage === item.id
                          ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                          : 'border-[#E2E6DF] bg-white text-[#525C54] hover:text-[#141A16]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  Body Condition
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'underweight', label: 'Lean' },
                      { id: 'ideal', label: 'Ideal' },
                      { id: 'overweight', label: 'Needs Trim' },
                    ] as Array<{ id: BodyCondition; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({ ...prev, bodyCondition: item.id }))
                      }
                      className={`h-10 rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        config.bodyCondition === item.id
                          ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                          : 'border-[#E2E6DF] bg-white text-[#525C54] hover:text-[#141A16]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Activity Level */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                Daily Activity
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    { id: 'low', label: 'Couch Lounger' },
                    { id: 'moderate', label: 'Daily Walker' },
                    { id: 'active', label: 'Trail Runner' },
                    { id: 'working', label: 'Working Dog' },
                  ] as Array<{ id: ActivityLevel; label: string }>
                ).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, activityLevel: act.id }))
                    }
                    className={`h-10 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                      config.activityLevel === act.id
                        ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                        : 'border-[#E2E6DF] bg-white text-[#525C54] hover:text-[#141A16]'
                    }`}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dietary Exclusions */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                Dietary Exclusions (Optional)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {SENSITIVITY_OPTIONS.map((sens) => {
                  const active = safeSensitivities.includes(sens.id);
                  return (
                    <button
                      key={sens.id}
                      type="button"
                      onClick={() => toggleSensitivity(sens.id)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#1B4D3E] bg-[#1B4D3E]/10 text-[#1B4D3E]'
                          : 'border-[#E2E6DF] bg-white text-[#525C54] hover:text-[#141A16]'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{sens.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recipe Rotation Selector */}
            <div className="border-t border-[#E2E6DF] pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  Recipe Rotation (Choose 1–3)
                </span>
                <span className="text-xs text-[#525C54]">
                  {safeSelectedSlugs.length} of 3 selected
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {safeRecipes.map((recipe) => {
                  const selected = safeSelectedSlugs.includes(recipe.slug);
                  const recipeAllergens = Array.isArray(recipe.allergens) ? recipe.allergens : [];
                  const incompatible = safeSensitivities.some((s) =>
                    recipeAllergens.includes(s.toLowerCase())
                  );
                  return (
                    <button
                      key={recipe.slug}
                      type="button"
                      onClick={() => toggleRecipeSlug(recipe.slug)}
                      className={`flex items-center justify-between rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1B4D3E] bg-[#1B4D3E]/5'
                          : 'border-[#E2E6DF] bg-white hover:border-[#C5CEC2]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-semibold text-[#141A16]">
                          {recipe.name}
                        </p>
                        <p className="text-xs text-[#525C54]">
                          {recipe.proteinSource} · {recipe.kcalPer100g} kcal/100g
                          {incompatible ? ' · Contains excluded ingredient' : ''}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                            : 'border-[#C5CEC2] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Portion Coverage & Cadence */}
            <div className="grid grid-cols-1 gap-5 border-t border-[#E2E6DF] pt-5 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  Meal Plan Coverage
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'full', label: '100% Fresh Plan' },
                      { id: 'topper', label: '50% Fresh Topper' },
                    ] as Array<{ id: PlanType; label: string }>
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({ ...prev, planType: mode.id }))
                      }
                      className={`h-10 rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        config.planType === mode.id
                          ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                          : 'border-[#E2E6DF] bg-white text-[#525C54] hover:text-[#141A16]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  Delivery Cadence
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'weekly', label: 'Weekly' },
                      { id: 'biweekly', label: '2 Weeks' },
                      { id: 'monthly', label: '4 Weeks' },
                    ] as Array<{ id: Cadence; label: string }>
                  ).map((cad) => (
                    <button
                      key={cad.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({ ...prev, cadence: cad.id }))
                      }
                      className={`h-10 rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        config.cadence === cad.id
                          ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                          : 'border-[#E2E6DF] bg-white text-[#525C54] hover:text-[#141A16]'
                      }`}
                    >
                      {cad.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contiguous Live Portion & Box Summary */}
          <aside className="rounded-xl border border-[#E2E6DF] bg-white p-6 sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6DF] pb-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#1B4D3E]">
                  Custom Daily Prescription
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#141A16]">
                  {config.dogName.trim() || 'Your Dog'}&apos;s Meal Plan
                </h3>
                <p className="mt-1 text-xs text-[#525C54]">
                  {config.breed} · {config.weight} {config.weightUnit} ·{' '}
                  <span className="capitalize">{config.ageStage}</span>
                </p>
              </div>
              <Scale className="h-5 w-5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setRetryCounter((n) => n + 1)}
                  className="shrink-0 self-start rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 transition-colors cursor-pointer sm:self-auto"
                >
                  Retry
                </button>
              </div>
            )}

            {calculation ? (
              <div className={`mt-5 space-y-5 transition-opacity ${loadingCalc ? 'opacity-65' : 'opacity-100'}`}>
                {/* Daily Portion Highlight */}
                <div className="grid grid-cols-2 gap-4 rounded-lg bg-[#F1F3EF] p-4">
                  <div>
                    <p className="text-xs text-[#525C54]">Daily Fresh Portion</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141A16]">
                      {calculation.dailyGrams}g
                      <span className="text-xs font-normal text-[#525C54]"> / day</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#525C54]">Daily Energy Target</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141A16]">
                      {calculation.planDailyCalories}
                      <span className="text-xs font-normal text-[#525C54]"> kcal</span>
                    </p>
                  </div>
                </div>

                {/* Pouch Split */}
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#525C54]">Morning Pouch (AM)</span>
                    <span className="font-mono font-medium tabular-nums text-[#141A16]">
                      {calculation.amPouchGrams}g
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#525C54]">Evening Pouch (PM)</span>
                    <span className="font-mono font-medium tabular-nums text-[#141A16]">
                      {calculation.pmPouchGrams}g
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#525C54]">Box Contents ({calculation.cadenceLabel})</span>
                    <span className="font-mono font-medium tabular-nums text-[#141A16]">
                      {calculation.pouchesPerBox} pouches ({(calculation.totalBoxGrams / 1000).toFixed(1)} kg)
                    </span>
                  </div>
                </div>

                {/* Selected Rotation Breakdown */}
                <div className="border-t border-[#E2E6DF] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                    Box Rotation
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {(Array.isArray(calculation.selectedRecipes)
                      ? calculation.selectedRecipes
                      : []
                    ).map((rec) => (
                      <li key={rec.slug} className="flex items-center justify-between">
                        <span className="truncate pr-3 text-[#141A16]">{rec.name}</span>
                        <span className="font-mono text-xs tabular-nums text-[#525C54]">
                          {rec.sharePercent}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Guidance Note */}
                <p className="rounded-lg bg-[#F9FAF8] p-3.5 text-xs leading-relaxed text-[#525C54]">
                  {calculation.feedingGuidance}
                </p>

                {/* Pricing Breakdown */}
                <div className="space-y-2 border-t border-[#E2E6DF] pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#525C54]">Daily Cost</span>
                    <span className="font-mono font-medium tabular-nums text-[#141A16]">
                      ${calculation.dailyPrice.toFixed(2)} / day
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#525C54]">Insulated Cold-Chain Delivery</span>
                    <span className="font-mono font-medium tabular-nums text-[#141A16]">
                      {calculation.shippingPrice === 0
                        ? 'Free ($75+)'
                        : `$${calculation.shippingPrice.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#E2E6DF] pt-3">
                    <span className="font-semibold text-[#141A16]">
                      Box Total ({calculation.daysPerBox} days)
                    </span>
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#1B4D3E]">
                      ${calculation.totalPrice.toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAddBox(config, calculation)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1B4D3E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#153D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Add Custom Box to Order</span>
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                <div className="h-20 animate-pulse rounded-lg bg-[#F1F3EF]" />
                <div className="h-24 animate-pulse rounded-lg bg-[#F1F3EF]" />
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
