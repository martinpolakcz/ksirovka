import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { Button } from "@/components/ui/button";

const TESTFLIGHT_URL = "https://testflight.apple.com/join/BAZVu4FH";

export function ScorecardAppPage() {
  useDocumentMeta({
    title: "Scorecard",
    description: "Stáhni scorecard appku Kšírovka a výsledek se objeví na televizi.",
  });

  return (
    <section className="bg-mist px-4 py-16 text-ink lg:py-24">
      <div className="mx-auto max-w-xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-teal uppercase">Kšírovka</p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight lg:text-6xl">
          Zahraj a jsi na televizi
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-ink/70">
          Scorecard si zapíše jamky. Po uložení kola se jméno a skóre objeví na tabuli v areálu.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Button asChild size="lg">
            <a href={TESTFLIGHT_URL}>iPhone přes TestFlight</a>
          </Button>
          <p className="text-sm leading-relaxed text-ink/55">
            Android se do Obchodu Play teprve dostává. Když ho máš, appku ti pošle obsluha.
          </p>
        </div>
      </div>
    </section>
  );
}
