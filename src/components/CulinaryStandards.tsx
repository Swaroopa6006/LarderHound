export function CulinaryStandards() {
  const pillars = [
    {
      index: '01.',
      title: 'Gently Steamed Below 84°C',
      body: 'High-heat extrusion destroys natural B vitamins and denatures amino acids. We gently steam each small batch in vacuum kettles and chill immediately to lock in whole-food digestibility.',
    },
    {
      index: '02.',
      title: 'NRC & AAFCO Complete',
      body: 'Formulated alongside board-certified veterinary nutritionists with chelated trace minerals, taurine, and wild fish omegas so every pouch delivers complete daily nutrition.',
    },
    {
      index: '03.',
      title: 'Zero Fillers or By-Products',
      body: 'Every ingredient in our larder is sourced from USDA-inspected human food suppliers—no meat meals, rendered fats, corn syrup, or synthetic preservatives.',
    },
  ];

  const reviews = [
    {
      quote:
        'Switching our 62 lb Golden Retriever from dry kibble to pre-measured Turkey & Salmon pouches cleared his seasonal paw licking within 6 weeks, and his coat weight stabilized at an ideal 60 lbs.',
      author: 'Maya Chen',
      context: 'Barnaby · Golden Retriever, 62 lbs · Portland, OR',
    },
    {
      quote:
        'The 50% Fresh Topper plan let us stay within budget for two senior Beagles while cutting their picky mealtime hesitation to zero. Knowing exact gram weights removed all portion guesswork.',
      author: 'David Alverez',
      context: 'Clover & Gus · Beagles, 24 lbs & 27 lbs · Austin, TX',
    },
  ];

  return (
    <section id="standards" className="border-b border-[#E2E6DF] bg-white py-14 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wider uppercase text-[#1B4D3E]">
              Kitchen &amp; Nutrition Standards
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141A16] [text-wrap:balance]">
              Cooked like food, calibrated like clinical nutrition
            </h2>

            <div className="mt-8 divide-y divide-[#E2E6DF] border-t border-b border-[#E2E6DF]">
              {pillars.map((pillar) => (
                <div key={pillar.index} className="py-5">
                  <h3 className="font-display text-lg font-semibold text-[#141A16]">
                    <span className="mr-2 font-mono text-sm font-medium text-[#1B4D3E]">
                      {pillar.index}
                    </span>
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#525C54]">{pillar.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <p className="text-xs font-medium tracking-wider uppercase text-[#525C54]">
              Member Outcomes
            </p>
            {reviews.map((rev) => (
              <blockquote
                key={rev.author}
                className="rounded-xl border border-[#E2E6DF] bg-[#F9FAF8] p-6"
              >
                <p className="text-sm leading-relaxed text-[#141A16]">
                  &ldquo;{rev.quote}&rdquo;
                </p>
                <footer className="mt-4 border-t border-[#E2E6DF] pt-3">
                  <p className="text-sm font-semibold text-[#141A16]">{rev.author}</p>
                  <p className="text-xs text-[#525C54]">{rev.context}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
