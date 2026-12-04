import { useState } from 'react';
import { Check, Plus, Utensils, X } from 'lucide-react';
import type { Recipe } from '../types/index.ts';

interface RecipeCatalogProps {
  recipes: Recipe[];
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  selectedSlugs: string[];
  onToggleRecipe: (slug: string) => void;
}

const PROTEIN_FILTERS = ['All', 'Turkey', 'Beef', 'Fish', 'Lamb'] as const;

export function RecipeCatalog({
  recipes,
  loading,
  error,
  onRetry,
  selectedSlugs,
  onToggleRecipe,
}: RecipeCatalogProps) {
  const safeRecipes = Array.isArray(recipes) ? recipes : [];
  const safeSelectedSlugs = Array.isArray(selectedSlugs) ? selectedSlugs : [];
  const [activeProtein, setActiveProtein] = useState<(typeof PROTEIN_FILTERS)[number]>('All');
  const [inspectedRecipe, setInspectedRecipe] = useState<Recipe | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredRecipes =
    activeProtein === 'All'
      ? safeRecipes
      : safeRecipes.filter(
          (r) => (r.proteinSource || '').toLowerCase() === activeProtein.toLowerCase()
        );

  return (
    <section id="recipes" className="border-b border-[#E2E6DF] bg-white py-14 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#1B4D3E]">
              Small-Batch Menu
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141A16] [text-wrap:balance]">
              Four gently cooked recipes, balanced for every life stage
            </h2>
          </div>

          {/* Interactive Filter Segmented Control */}
          <div
            role="tablist"
            aria-label="Filter recipes by protein"
            className="inline-flex items-center gap-1 self-start rounded-lg bg-[#F1F3EF] p-1"
          >
            {PROTEIN_FILTERS.map((protein) => {
              const isActive = activeProtein === protein;
              return (
                <button
                  key={protein}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveProtein(protein)}
                  className={`h-9 rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#141A16] shadow-xs'
                      : 'text-[#525C54] hover:text-[#141A16]'
                  }`}
                >
                  {protein === 'All' ? 'All Recipes' : protein}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-[380px] animate-pulse rounded-xl border border-[#E2E6DF] bg-[#F9FAF8]"
              />
            ))}
          </div>
        ) : error && safeRecipes.length === 0 ? (
          <div
            role="alert"
            className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-red-900">Unable to load kitchen recipes</p>
              <p className="mt-1 text-sm text-red-800">{error}</p>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="h-10 shrink-0 rounded-lg bg-[#1B4D3E] px-4 text-sm font-semibold text-white hover:bg-[#153D31] transition-colors cursor-pointer"
              >
                Retry Loading Recipes
              </button>
            )}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredRecipes.map((recipe) => {
              const isSelected = safeSelectedSlugs.includes(recipe.slug);
              const imgError = Boolean(failedImages[recipe.slug]);

              return (
                <article
                  key={recipe._id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E6DF] bg-[#F9FAF8] transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setInspectedRecipe(recipe)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F3EF] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4D3E]"
                  >
                    {!imgError ? (
                      <img
                        src={recipe.imageUrl}
                        alt={recipe.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [recipe.slug]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F1F3EF] to-[#E2E6DF] p-6 text-center">
                        <Utensils className="h-8 w-8 text-[#1B4D3E]" aria-hidden="true" />
                        <span className="mt-2 text-sm font-medium text-[#141A16]">
                          {recipe.name}
                        </span>
                      </div>
                    )}
                  </button>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-1.5 text-xs text-[#525C54]">
                      <span className="uppercase tracking-wide font-medium">{recipe.proteinSource}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{recipe.kcalPer100g} kcal/100g</span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#141A16]">
                      <button
                        type="button"
                        onClick={() => setInspectedRecipe(recipe)}
                        className="text-left hover:text-[#1B4D3E] transition-colors cursor-pointer"
                      >
                        {recipe.name}
                      </button>
                    </h3>

                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#525C54]">
                      {recipe.tagline}
                    </p>

                    <p className="mt-3 text-xs text-[#525C54]">
                      {(Array.isArray(recipe.dietaryTags) ? recipe.dietaryTags : [])
                        .slice(0, 3)
                        .join(' · ')}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#E2E6DF] pt-4">
                      <div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#141A16]">
                          ${recipe.pricePer100g.toFixed(2)}
                        </span>
                        <span className="text-xs text-[#525C54]"> / 100g</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectedRecipe(recipe)}
                          className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#525C54] hover:bg-[#F1F3EF] hover:text-[#141A16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Nutrition
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleRecipe(recipe.slug)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-[#1B4D3E] text-white hover:bg-[#153D31]'
                              : 'border border-[#D5DBD1] bg-white text-[#141A16] hover:border-[#1B4D3E] hover:text-[#1B4D3E]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>In Plan</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Select</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Detail / Nutrition Inspection Modal */}
      {inspectedRecipe && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recipe-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/50 p-4 backdrop-blur-xs"
          onClick={() => setInspectedRecipe(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E2E6DF] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="aspect-[4/3] bg-[#F1F3EF] md:aspect-auto">
                {!failedImages[inspectedRecipe.slug] ? (
                  <img
                    src={inspectedRecipe.imageUrl}
                    alt={inspectedRecipe.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[240px] items-center justify-center bg-[#F1F3EF]">
                    <Utensils className="h-10 w-10 text-[#1B4D3E]" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#1B4D3E]">
                      {inspectedRecipe.proteinSource} · Cooked at {inspectedRecipe.cookingTempC}°C
                    </p>
                    <h3
                      id="recipe-modal-title"
                      className="mt-1 font-display text-2xl font-semibold text-[#141A16]"
                    >
                      {inspectedRecipe.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Close nutrition details"
                    onClick={() => setInspectedRecipe(null)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#525C54] hover:bg-[#F1F3EF] hover:text-[#141A16] cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#525C54]">
                  {inspectedRecipe.description}
                </p>

                <div className="mt-5 border-t border-[#E2E6DF] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#141A16]">
                    Whole Ingredients
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-[#525C54]">
                    {(Array.isArray(inspectedRecipe.ingredients)
                      ? inspectedRecipe.ingredients
                      : []
                    ).map((ing) => (
                      <li key={ing}>{ing}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-[#E2E6DF] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#141A16]">
                    Guaranteed Analysis (As-Fed)
                  </p>
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#525C54]">Crude Protein (min)</dt>
                      <dd className="font-mono font-medium tabular-nums text-[#141A16]">
                        {inspectedRecipe.guaranteedAnalysis.proteinMin}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#525C54]">Crude Fat (min)</dt>
                      <dd className="font-mono font-medium tabular-nums text-[#141A16]">
                        {inspectedRecipe.guaranteedAnalysis.fatMin}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#525C54]">Crude Fiber (max)</dt>
                      <dd className="font-mono font-medium tabular-nums text-[#141A16]">
                        {inspectedRecipe.guaranteedAnalysis.fiberMax}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#525C54]">Moisture (max)</dt>
                      <dd className="font-mono font-medium tabular-nums text-[#141A16]">
                        {inspectedRecipe.guaranteedAnalysis.moistureMax}%
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E2E6DF] pt-4">
                  <div>
                    <span className="font-mono text-base font-semibold tabular-nums text-[#141A16]">
                      ${inspectedRecipe.pricePer100g.toFixed(2)}
                    </span>
                    <span className="text-xs text-[#525C54]"> per 100g · {inspectedRecipe.kcalPer100g} kcal</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleRecipe(inspectedRecipe.slug);
                      setInspectedRecipe(null);
                    }}
                    className="h-10 rounded-lg bg-[#1B4D3E] px-4 text-sm font-semibold text-white hover:bg-[#153D31] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {selectedSlugs.includes(inspectedRecipe.slug)
                      ? 'Selected in Plan'
                      : 'Add to Plan'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
