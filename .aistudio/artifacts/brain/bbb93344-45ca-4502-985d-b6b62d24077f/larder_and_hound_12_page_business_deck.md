# Larder & Hound — 12-Page Business Deck

**Fresh human-grade pet meals: portion-controlled, gently cooked subscription meals tailored to a dog's weight and breed.**

---

## Page 1: Cover & Live Project Links

**Brand:** Larder & Hound  
**Category:** Direct-to-Consumer (D2C) Fresh Canine Nutrition Subscription  
**Mission:** Replace guesswork scoop feeding with veterinary-calibrated, gently cooked whole-food meals delivered chilled in exact AM & PM pouches.

### Live Deployed Links (Share with Team)
- **Live Web Storefront (Vercel):** https://larder-hound.vercel.app
- **Live Backend API (Render):** https://larder-and-hound-api-znhi.onrender.com
- **API Health Check:** https://larder-and-hound-api-znhi.onrender.com/api/health
- **GitHub Repository:** https://github.com/Swaroopa6006/LarderHound
- **Backup Hosted Preview:** https://ais-pre-jmfakvnnshzhpnmk6nx37p-1016192814102.asia-southeast1.run.app

> **Demo Member Account (Pre-seeded):** `maya@larderandhound.com` / `HoundKitchen2026!`  
> *(Note: Render's Free tier sleeps after inactivity; allow ~50 seconds on the very first request if the API was idle.)*

---

## Page 2: The Problem

Modern pet parents treat dogs as family members, yet daily feeding relies on outdated tools:

1. **Ultra-Processed Kibble:** Extruded at extreme temperatures, reducing natural nutrient bioavailability and relying on starchy fillers.
2. **Inaccurate Scoop & Cup Charts:** Back-of-bag feeding tables ignore breed metabolism, neuter status, activity intensity, and body condition—driving canine obesity or under-nutrition.
3. **Allergy & Digestion Friction:** Dogs with poultry, beef, grain, or legume sensitivities face trial-and-error ingredient labels with little clarity.
4. **Inflexible Subscriptions:** Rigid auto-ship plans penalize owners when traveling or transitioning a dog gradually, leading to freezer clutter and churn.

---

## Page 3: Our Solution

**Larder & Hound** delivers personalized, human-grade fresh canine nutrition with clinical portion precision:

- **Gently Cooked (78°C–84°C):** Whole USDA meats, wild Alaskan salmon, root vegetables, and leafy greens slow-steamed to preserve amino acids, moisture, and digestibility.
- **Exact AM & PM Pouching:** Every day's ration is split into ready-to-serve morning and evening pouches calibrated to the nearest **5 grams**.
- **Built-In Flexibility:** Customers choose between a **100% Full Meal Plan** or a **50% Fresh Topper Plan** on **7-, 14-, or 28-day** chilled delivery cadences.
- **Instant Self-Serve Control:** Pause, resume, skip a delivery, swap protein rotations, or manage multiple dogs in one member portal.

---

## Page 4: Veterinary Portion Engine (Core IP)

Every prescription is calculated server-side using the **National Research Council (NRC)** Resting Energy Requirement formula combined with multi-factor metabolic calibration:

$$\text{RER} = 70 \times (\text{Weight}_{\text{kg}})^{0.75}$$

### Metabolic Multipliers Applied
- **31-Breed Metabolic Catalog:** Breed-specific adjustments (e.g., *Border Collie* `1.10×`, *Golden Retriever* `0.96×`, *Pug* `0.90×`, *Great Dane* `0.92×`).
- **Life Stage:** Puppy (`2.0×`), Adult (`1.6×`), Senior (`1.35×`).
- **Activity Level:** Low (`0.85×`), Moderate (`1.0×`), Active (`1.18×`), Working (`1.38×`).
- **Body Condition Score:** Underweight (`1.15×`), Ideal (`1.0×`), Overweight (`0.85×`).
- **Neuter Status:** Spayed/Neutered (`0.95×`) vs. Intact (`1.05×`).
- **Kitchen Precision:** Daily kcal is converted using selected recipes' exact energy density (`kcal/100g`), rounded to **5g** increments, and split into AM/PM pouches.

---

## Page 5: Product Catalog & Culinary Standards

Four veterinary-formulated recipes engineered for single-protein rotation and allergen transparency:

| Recipe | Protein | Cook Temp | Energy Density | Price / 100g | Key Dietary Tags |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Pasture Turkey & Sweet Potato** | Turkey | 82°C | 138 kcal | $1.18 | Chicken-Free, Beef-Free, Grain-Free |
| **Grass-Fed Beef & Roasted Pumpkin** | Beef | 84°C | 152 kcal | $1.26 | Chicken-Free, Grain-Free, High-Energy |
| **Wild Alaskan Salmon & Quinoa** | Fish | 78°C | 144 kcal | $1.34 | Chicken-Free, Beef-Free, Skin & Coat |
| **Pasture Lamb, Lentil & Zucchini** | Lamb | 83°C | 149 kcal | $1.38 | Novel Protein, Chicken-Free, Grain-Free |

- **Allergen Filtering:** Automatic exclusion for *Chicken, Beef, Turkey, Fish, Grains,* and *Legumes*.
- **Guaranteed Analysis:** Full as-fed protein, fat, fiber, and moisture transparency on every recipe inspection card.

---

## Page 6: Customer Journey & Member Portal

1. **Interactive Portion Builder:** Prospects enter their dog's name, breed, weight (`lbs`/`kg`), age stage, activity, body condition, neuter status, and sensitivities to see an instant daily gram prescription before creating an account.
2. **Custom Rotation Selection:** Customers pair **1 to 3 recipes** per box with automatic percentage split (e.g., 50/50 or 34/33/33).
3. **Box Drawer & Checkout:** Multi-dog boxes can be assembled in one cart with transparent shipping, cadence selection, and address validation.
4. **Member Subscription Portal:** Authenticated owners manage saved dog profiles, pause/resume boxes, skip upcoming delivery dates, switch between Full & Topper plans, and track chilled order status (*Confirmed → Kitchen Prep → Chilled Transit → Delivered*).

---

## Page 7: Pricing Model & Unit Economics

Larder & Hound prices transparently by actual cooked weight rather than opaque flat-rate tiers:

- **Gram-Based Pricing:** **$1.18–$1.38 per 100g** depending on protein mix.
- **Full Plan Incentive:** **6% volume discount** (`0.94×` multiplier) on 100% fresh meal plans.
- **Chilled Shipping Policy:** **Free cold-chain shipping** on boxes **≥ $75** (`$8.50` flat fee on smaller boxes).
- **Flexible Cadence:** Weekly (7 days / 14 pouches), Biweekly (14 days / 28 pouches), Monthly (28 days / 56 pouches).

### Illustrative Unit Example (Golden Retriever, 62 lbs, Active Adult — Biweekly Full Plan)
- **Daily Prescription:** 1,472 kcal/day → **1,045g/day** (`523g AM` + `522g PM`)
- **Box Size:** 28 pouches (14.63 kg total cooked food)
- **Customer Price:** **$12.38/day** → **$173.32 per 14-day box** (Free shipping)

---

## Page 8: Target Market & Customer Segments

1. **Primary — Wellness-First Dog Parents:** Urban & suburban households willing to invest $8–$15/day in preventative nutrition, coat health, and longevity.
2. **Sensitive Stomach & Allergy Dogs:** Owners seeking chicken-free, grain-free, or novel-protein (lamb/salmon) diets without guesswork.
3. **Weight-Management & Senior Dogs:** Owners needing exact caloric deficits (`0.85×`) or gentle-digestibility senior formulas (`1.35×`).
4. **Budget-Conscious Upgraders (Topper Wedge):** Kibble feeders starting on the **50% Topper Plan** (half the daily cost) before graduating to 100% fresh.
5. **Multi-Dog Households:** Managed cleanly under one portal with separate breed/weight prescriptions per dog.

---

## Page 9: Go-To-Market & Growth Strategy

- **Interactive Calculator as Lead Magnet:** Placing the live portion & price calculator directly on the landing page converts curious visitors into custom-plan builders before asking for registration.
- **Topper-to-Full Land & Expand:** Lower initial price barrier via the 50% Topper Plan drives trial conversions; automated post-trial prompts highlight coat/digestion gains to upsell Full Plans.
- **Retention Through Control:** Self-serve skip/pause controls prevent hard cancellations during vacations or excess freezer stock.
- **Veterinary & Breeder Partnerships:** Breed-specific portion accuracy (`31-breed catalog`) supports co-marketing with holistic vets, trainers, and breed clubs.

---

## Page 10: Technical Architecture & Infrastructure

A production-ready, decoupled full-stack web architecture engineered for security, speed, and low-cost scalability:

- **Frontend (Vercel):** React 19, TypeScript, Tailwind CSS v4, Vite, responsive editorial storefront, client-side Bearer auth context, and automatic retry resilience.
- **Backend API (Render):** Node.js 22 + Express REST API (`/api/auth`, `/api/recipes`, `/api/plans`, `/api/dogs`, `/api/subscriptions`, `/api/orders`, `/api/health`) with strict origin-matched CORS.
- **Validation & Security:** Zod schema validation on all endpoints, `scrypt` salted password hashing, HMAC-SHA256 stateless Bearer tokens, and server-side recalculation of all portions and prices (preventing client price tampering).
- **Database Layer:** Mongoose ODM with MongoDB Atlas readiness plus automatic persistent JSON document store fallback (`local-document-store`) for zero-friction staging demos.

---

## Page 11: Competitive Differentiation

| Capability | Traditional Kibble | Retail Frozen Fresh | Larder & Hound |
| :--- | :---: | :---: | :---: |
| Human-grade gently cooked (78–84°C) | No | Partial | **Yes** |
| Breed-level metabolic factor (31 breeds) | No | No | **Yes** |
| Pre-portioned AM & PM pouches (to 5g) | No | Bulk tubs | **Yes** |
| Instant 50% Topper toggle | Manual | Manual | **Built-in** |
| Allergen-aware recipe filtering | Label reading | Limited | **Automated** |
| Self-serve skip / pause / swap portal | N/A | Often rigid | **Real-time** |

---

## Page 12: Teammate Onboarding & 90-Day Roadmap

### Immediate Team Testing Checklist
1. Open the live storefront: **https://larder-hound.vercel.app**
2. Test **Portion & Box Builder** across different breeds, weights, and sensitivities.
3. Click **Sign in** and test the demo account (`maya@larderandhound.com` / `HoundKitchen2026!`) or create a new member account.
4. Open **My Plan** to manage dog profiles, pause/skip subscriptions, and review order tracking.

### Next 90-Day Roadmap
- **Days 1–30:** Connect production **MongoDB Atlas** cluster on Render (`MONGODB_URI`) and integrate **Stripe** recurring billing webhooks.
- **Days 31–60:** Add automated cold-chain courier tracking updates (`kitchen_prep` → `chilled_transit` → `delivered`) and transactional email alerts.
- **Days 61–90:** Launch referral rewards, veterinary nutritionist review dashboard, and expanded seasonal proteins (venison & duck).
