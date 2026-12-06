import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { BoxDrawer } from './components/BoxDrawer.tsx';
import { CulinaryStandards } from './components/CulinaryStandards.tsx';
import { Footer } from './components/Footer.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PortionPlanner } from './components/PortionPlanner.tsx';
import { OfflineIndicator, PWAInstallBanner } from './components/PWAInstallPrompt.tsx';
import { PWAOnboarding } from './components/PWAOnboarding.tsx';
import { RecipeCatalog } from './components/RecipeCatalog.tsx';
import { SubscriptionPortal } from './components/SubscriptionPortal.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { api } from './lib/api.ts';
import type {
  BoxDraftItem,
  DogProfile,
  PortionCalculationResult,
  PortionConfigInput,
  Recipe,
} from './types/index.ts';

function AppShell() {
  const { isAuthenticated } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loadingRecipes, setLoadingRecipes] = useState(true);
  const [recipesError, setRecipesError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'storefront' | 'portal' | 'admin'>('storefront');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [boxDrawerOpen, setBoxDrawerOpen] = useState(false);
  const [pwaOnboardingOpen, setPwaOnboardingOpen] = useState(false);
  const [boxItems, setBoxItems] = useState<BoxDraftItem[]>([]);

  const [plannerConfig, setPlannerConfig] = useState<PortionConfigInput>({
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
  });

  const loadRecipes = useCallback(async () => {
    setLoadingRecipes(true);
    setRecipesError(null);
    try {
      const data = await api.listRecipes();
      setRecipes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load recipes:', err);
      setRecipesError(err instanceof Error ? err.message : 'Unable to load recipes.');
    } finally {
      setLoadingRecipes(false);
    }
  }, []);

  useEffect(() => {
    void loadRecipes();
  }, [loadRecipes]);

  const scrollToSection = useCallback((sectionId: string) => {
    setActiveView('storefront');
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }, []);

  const handleToggleRecipeInPlan = useCallback((slug: string) => {
    setPlannerConfig((prev) => {
      const currentSlugs = Array.isArray(prev.selectedRecipeSlugs)
        ? prev.selectedRecipeSlugs
        : [];
      const exists = currentSlugs.includes(slug);
      if (exists && currentSlugs.length === 1) {
        return prev;
      }
      const nextSlugs = exists
        ? currentSlugs.filter((s) => s !== slug)
        : currentSlugs.length >= 3
          ? [...currentSlugs.slice(1), slug]
          : [...currentSlugs, slug];
      return { ...prev, selectedRecipeSlugs: nextSlugs };
    });
  }, []);

  const handleAddBox = useCallback(
    (config: PortionConfigInput, calculation: PortionCalculationResult) => {
      const draft: BoxDraftItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        config: { ...config },
        calculation,
      };
      setBoxItems((prev) => [...prev, draft]);
      setBoxDrawerOpen(true);
    },
    []
  );

  const handleLoadDogIntoPlanner = useCallback((dog: DogProfile) => {
    setPlannerConfig((prev) => ({
      ...prev,
      dogName: dog.name,
      breed: dog.breed,
      weight: dog.weight,
      weightUnit: dog.weightUnit,
      ageStage: dog.ageStage,
      activityLevel: dog.activityLevel,
      bodyCondition: dog.bodyCondition,
      neutered: dog.neutered,
      sensitivities: Array.isArray(dog.sensitivities) ? dog.sensitivities : [],
    }));
    setActiveView('storefront');
    requestAnimationFrame(() => {
      document.getElementById('portion-builder')?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F9FAF8] text-[#141A16]">
      <Navbar
        activeView={activeView}
        boxCount={boxItems.length}
        onNavigateSection={scrollToSection}
        onOpenPortal={() => {
          if (isAuthenticated) {
            setActiveView('portal');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setAuthModalOpen(true);
          }
        }}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenBox={() => setBoxDrawerOpen(true)}
        onOpenOnboarding={() => setPwaOnboardingOpen(true)}
      />

      {activeView === 'admin' ? (
        <AdminPanel
          onBackToStorefront={() => setActiveView('storefront')}
          onRecipesUpdated={loadRecipes}
        />
      ) : activeView === 'portal' && isAuthenticated ? (
        <SubscriptionPortal
          recipes={recipes}
          onBackToStorefront={() => setActiveView('storefront')}
          onLoadDogIntoPlanner={handleLoadDogIntoPlanner}
        />
      ) : (
        <main>
          <HeroSection
            onBuildPlan={() => scrollToSection('portion-builder')}
            onBrowseRecipes={() => scrollToSection('recipes')}
          />
          <PortionPlanner
            recipes={recipes}
            config={plannerConfig}
            onChangeConfig={setPlannerConfig}
            onAddBox={handleAddBox}
          />
          <RecipeCatalog
            recipes={recipes}
            loading={loadingRecipes}
            error={recipesError}
            onRetry={loadRecipes}
            selectedSlugs={plannerConfig.selectedRecipeSlugs}
            onToggleRecipe={handleToggleRecipeInPlan}
          />
          <CulinaryStandards />
        </main>
      )}

      <Footer
        onNavigateSection={scrollToSection}
        onOpenPortal={() => {
          if (isAuthenticated) {
            setActiveView('portal');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setAuthModalOpen(true);
          }
        }}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          if (!boxDrawerOpen) {
            setActiveView('portal');
          }
        }}
      />

      <BoxDrawer
        open={boxDrawerOpen}
        items={boxItems}
        onClose={() => setBoxDrawerOpen(false)}
        onRemoveItem={(id) => setBoxItems((prev) => prev.filter((i) => i.id !== id))}
        onClearItems={() => setBoxItems([])}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOrderConfirmed={() => {
          // Order receipt is displayed directly in BoxDrawer and persisted in /api/orders
        }}
      />

      <PWAOnboarding
        forceOpen={pwaOnboardingOpen}
        onCloseForce={() => setPwaOnboardingOpen(false)}
        onStartBuilder={() => scrollToSection('portion-builder')}
        onOpenAuth={() => setAuthModalOpen(true)}
      />
      <PWAInstallBanner />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
