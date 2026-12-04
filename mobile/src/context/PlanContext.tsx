import React, { createContext, useCallback, useContext, useState } from 'react';
import type {
  BoxDraftItem,
  PortionCalculationResult,
  PortionConfigInput,
} from '../types';

interface PlanContextValue {
  plannerConfig: PortionConfigInput;
  setPlannerConfig: React.Dispatch<React.SetStateAction<PortionConfigInput>>;
  toggleRecipeSlug: (slug: string) => void;
  boxItems: BoxDraftItem[];
  addBoxItem: (config: PortionConfigInput, calculation: PortionCalculationResult) => void;
  removeBoxItem: (id: string) => void;
  clearBoxItems: () => void;
}

const DEFAULT_CONFIG: PortionConfigInput = {
  dogName: 'Barnaby',
  breed: 'Golden Retriever',
  weight: 62,
  weightUnit: 'lbs',
  ageStage: 'adult',
  activityLevel: 'active',
  bodyCondition: 'ideal',
  neutered: true,
  planType: 'full',
  cadence: 'biweekly',
  sensitivities: [],
  selectedRecipeSlugs: ['pasture-turkey-sweet-potato', 'wild-salmon-quinoa'],
};

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [plannerConfig, setPlannerConfig] = useState<PortionConfigInput>(DEFAULT_CONFIG);
  const [boxItems, setBoxItems] = useState<BoxDraftItem[]>([]);

  const toggleRecipeSlug = useCallback((slug: string) => {
    setPlannerConfig((prev) => {
      const current = Array.isArray(prev.selectedRecipeSlugs) ? prev.selectedRecipeSlugs : [];
      const exists = current.includes(slug);
      if (exists && current.length === 1) {
        return prev;
      }
      const next = exists
        ? current.filter((s) => s !== slug)
        : current.length >= 3
          ? [...current.slice(1), slug]
          : [...current, slug];
      return { ...prev, selectedRecipeSlugs: next };
    });
  }, []);

  const addBoxItem = useCallback(
    (config: PortionConfigInput, calculation: PortionCalculationResult) => {
      const draft: BoxDraftItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        config: { ...config },
        calculation,
      };
      setBoxItems((prev) => [...prev, draft]);
    },
    []
  );

  const removeBoxItem = useCallback((id: string) => {
    setBoxItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearBoxItems = useCallback(() => {
    setBoxItems([]);
  }, []);

  return (
    <PlanContext.Provider
      value={{
        plannerConfig,
        setPlannerConfig,
        toggleRecipeSlug,
        boxItems,
        addBoxItem,
        removeBoxItem,
        clearBoxItems,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) {
    throw new Error('usePlan must be used inside PlanProvider');
  }
  return ctx;
}
