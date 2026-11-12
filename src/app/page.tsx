import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Handshake, MoonStars, Ruler, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { landingFacts, listAreas, listSummaries } from "@/server/queries";
import { formatPeso } from "@/lib/pricing";
import { HeroChecker } from "@/components/landing/HeroChecker";
import { ButtonLink, Chip, Logo, Reveal } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

// TODO(photos): replace the picsum placeholders with real Metro Manila photography:
//   bento-tricycle 1200x900 (tricycle on a side street), bento-aircon 1200x900 (technician cleaning a split unit),
//   steps-market 1000x1250 (palengke stall, vendor and buyer at the scale).
const photo = (seed: string, w: number, h: number) => `https://picsum.photos/seed/${seed}/${w}/${h}?grayscale`;

export default async function Landing() {
  const [facts, summaries, areas] = await Promise.all([landingFacts(), listSummaries(), listAreas()]);
  const ticker = summaries.filter((s) => s.range.enough);
  const pctMore = (a: number, b: number) => Math.round((b / a - 1) * 100);

  return (
    <>
      {/* Nav */}
      <header className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between px-4 md:px-8">
        <Link href="/" className="text-lg">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2 md:gap-3" aria-label="Main">
          <Link href="#how" className="hidden rounded-full px-4 py-2 text-[15px] text-ink-2 hover:text-ink md:block">
            How it works
          </Link>
          <Link href="/app" className="hidden rounded-full px-4 py-2 text-[15px] text-ink-2 hover:text-ink sm:block">
            Browse prices
          </Link>
          <ThemeToggle />
          <ButtonLink href="/app/check" variant="ink" className="h-10 px-4 text-sm">
            Check a quote
          </ButtonLink>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-[1320px] items-center gap-12 px-4 pb-20 pt-10 md:px-8 lg:min-h-[calc(100dvh-72px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16 lg:pb-16 lg:pt-4">
          <div>
            <div className="rise">
              <h1 className="text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[56px] xl:text-[66px]">
                Know the going rate <span className="text-ink-3">before you pay.</span>
              </h1>
            </div>
            <div className="rise" style={{ animationDelay: "90ms" }}>
              <p className="mt-7 max-w-[40ch] text-lg leading-relaxed text-ink-2 md:text-xl">
                See what people in Metro Manila actually paid for fares, repairs and services. Check any quote in seconds.
              </p>
            </div>
            <div className="rise" style={{ animationDelay: "160ms" }}>
              <div className="mt-9 flex flex-wrap gap-3">
                <ButtonLink href="/app/check" size="lg">
                  Check a quote
                  <ArrowRight size={18} weight="bold" />
                </ButtonLink>
                <ButtonLink href="/app" size="lg" variant="ghost">
                  Browse prices
                </ButtonLink>
              </div>
            </div>
          </div>

          <div className="rise" style={{ animationDelay: "240ms" }}>
            {facts.hero ? (
              <HeroChecker range={facts.hero} />
            ) : (
              <div className="rounded-[20px] border border-dashed border-line p-10 text-ink-2">
                Run <code className="num">npm run db:seed</code> to load sample prices.
              </div>
            )}
          </div>
        </section>

        {/* Marquee: the breadth of what is covered */}
        {ticker.length > 0 && (
          <section aria-label="Typical prices" className="marquee overflow-hidden border-y border-line py-5">
            <div className="marquee-track flex w-max">
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
                  {ticker.map((t) => (
                    <li key={t.slug} className="flex items-baseline gap-3 px-7 text-lg md:text-xl">
                      <Link href={`/app/p/${t.slug}`} tabIndex={copy ? -1 : undefined} className="tracking-tight text-ink-2 hover:text-ink">
                        {t.name}
                      </Link>
                      <span className="num font-semibold text-ink">{formatPeso(t.range.median)}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </section>
        )}

        {/* Bento: prices depend on details */}
        <section className="mx-auto max-w-[1320px] px-4 py-24 md:px-8 md:py-32">
          <Reveal>
            <p className="text-sm font-medium uppercase tracking-[0.14em] text-ink-2">Why one number lies</p>
            <h2 className="mt-4 max-w-[16ch] text-4xl font-semibold leading-[1.02] tracking-[-0.04em] md:text-6xl">
              The same job has many prices.
            </h2>
            <p className="mt-5 max-w-[56ch] text-lg text-ink-2">
              Every report carries the details that move a price, so you compare like with like.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-4 md:grid-cols-6 md:grid-rows-[auto_auto]">
            {/* Tourist vs local, with photo */}
            <Reveal className="md:col-span-4">
              <article className="group h-full overflow-hidden rounded-[20px] bg-surface">
                <div className="relative aspect-[16/8] overflow-hidden">
                  <Image
                    src={photo("fairprice-tricycle-street", 1200, 600)}
                    alt="A tricycle waiting on a narrow city street"
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 66vw, 100vw"
                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-wrap items-end justify-between gap-6 p-6 md:p-8">
                  <div>
                    <UsersThree size={22} weight="bold" />
                    <h3 className="mt-3 text-2xl font-semibold tracking-tight">Local or tourist</h3>
                    <p className="mt-1 max-w-[36ch] text-ink-2">Same short tricycle ride, very different first offers.</p>
                  </div>
                  {facts.tricycle && (
                    <dl className="flex gap-8">
                      <div>
                        <dt className="text-sm text-ink-2">Locals paid</dt>
                        <dd className="num text-3xl font-semibold">{formatPeso(facts.tricycle.local)}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-ink-2">Tourists paid</dt>
                        <dd className="num text-3xl font-semibold">{formatPeso(facts.tricycle.tourist)}</dd>
                      </div>
                    </dl>
                  )}
                </div>
              </article>
            </Reveal>

            {/* Day or night, lime */}
            <Reveal className="md:col-span-2" delay={0.08}>
              <article className="flex h-full flex-col justify-between gap-10 rounded-[20px] bg-accent p-6 text-accent-ink md:p-8">
                <MoonStars size={26} weight="bold" />
                <div>
                  {facts.taxi && (
                    <p className="num text-6xl font-semibold tracking-[-0.05em]">
                      +{pctMore(facts.taxi.day, facts.taxi.night)}%
                    </p>
                  )}
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight">Day or night</h3>
                  <p className="mt-1 opacity-80">
                    Median taxi fare from NAIA to Makati after dark, compared with daytime.
                  </p>
                </div>
              </article>
            </Reveal>

            {/* Haggled share */}
            <Reveal className="md:col-span-2" delay={0.04}>
              <article className="flex h-full flex-col justify-between gap-10 rounded-[20px] border border-line p-6 md:p-8">
                <Handshake size={26} weight="bold" />
                <div>
                  <p className="num text-6xl font-semibold tracking-[-0.05em]">{Math.round(facts.haggledShare * 100)}%</p>
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight">Haggled or not</h3>
                  <p className="mt-1 text-ink-2">of reports were haggled down. We mark them, so first offers and final prices stay apart.</p>
                </div>
              </article>
            </Reveal>

            {/* Size, with photo */}
            <Reveal className="md:col-span-4" delay={0.1}>
              <article className="group grid h-full overflow-hidden rounded-[20px] bg-surface sm:grid-cols-2">
                <div className="flex flex-col justify-between gap-8 p-6 md:p-8">
                  <Ruler size={26} weight="bold" />
                  <div>
                    <h3 className="text-2xl font-semibold tracking-tight">Size and spec</h3>
                    <p className="mt-1 text-ink-2">A bigger aircon takes longer to clean. The range follows the unit you have.</p>
                    {facts.aircon && (
                      <dl className="mt-6 flex gap-8">
                        <div>
                          <dt className="text-sm text-ink-2">1HP</dt>
                          <dd className="num text-2xl font-semibold">{formatPeso(facts.aircon.small)}</dd>
                        </div>
                        <div>
                          <dt className="text-sm text-ink-2">2HP and up</dt>
                          <dd className="num text-2xl font-semibold">{formatPeso(facts.aircon.large)}</dd>
                        </div>
                      </dl>
                    )}
                  </div>
                </div>
                <div className="relative min-h-56 overflow-hidden">
                  <Image
                    src={photo("fairprice-aircon-service", 900, 900)}
                    alt="Technician working on a wall-mounted air conditioner"
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                  />
                </div>
              </article>
            </Reveal>
          </div>
        </section>

        {/* How it works: sticky photo, three verbs */}
        <section id="how" className="mx-auto grid max-w-[1320px] gap-12 px-4 pb-24 md:grid-cols-2 md:gap-20 md:px-8 md:pb-32">
          <div className="md:sticky md:top-8 md:h-[calc(100dvh-4rem)]">
            <Reveal className="h-full">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] md:aspect-auto md:h-full">
                <Image
                  src={photo("fairprice-palengke-stall", 1000, 1250)}
                  alt="A market stall with produce and a hanging scale"
                  fill
                  unoptimized
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </Reveal>
          </div>

          <div className="flex flex-col">
            <Reveal>
              <h2 className="text-4xl font-semibold leading-[1.02] tracking-[-0.04em] md:text-6xl">
                Add a price in about ten seconds.
              </h2>
              <p className="mt-5 max-w-[46ch] text-lg text-ink-2">
                Every person who checks a price can leave one. That is how the ranges get sharper.
              </p>
            </Reveal>

            <div className="mt-16 flex flex-col gap-24 md:mt-24 md:gap-40 md:pb-24">
              <Reveal>
                <div>
                  <p className="text-6xl font-semibold tracking-[-0.05em] md:text-8xl">Pick</p>
                  <p className="mt-4 max-w-[38ch] text-lg text-ink-2">Choose what you paid for. Search works in English and Tagalog, so &ldquo;gupit&rdquo; finds haircuts.</p>
                  <div className="mt-6 flex flex-wrap gap-2" aria-hidden>
                    {["Haircut, barbershop", "Laundry", "Tricycle"].map((c, i) => (
                      <Chip key={c} active={i === 0}>
                        {c}
                      </Chip>
                    ))}
                  </div>
                </div>
              </Reveal>
              <Reveal>
                <div>
                  <p className="text-6xl font-semibold tracking-[-0.05em] md:text-8xl">Pay</p>
                  <p className="mt-4 max-w-[38ch] text-lg text-ink-2">Type the final amount, and whether you haggled it down.</p>
                  <p className="num mt-6 border-b-2 border-ink pb-2 text-5xl font-semibold" aria-hidden>
                    {"₱"}150
                  </p>
                </div>
              </Reveal>
              <Reveal>
                <div>
                  <p className="text-6xl font-semibold tracking-[-0.05em] md:text-8xl">Place</p>
                  <p className="mt-4 max-w-[38ch] text-lg text-ink-2">Tap the area. No names, no shop reviews, no account.</p>
                  <div className="mt-6 flex flex-wrap gap-2" aria-hidden>
                    {areas.slice(0, 4).map((a, i) => (
                      <Chip key={a.slug} active={i === 2}>
                        {a.name}
                      </Chip>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Manifesto */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-[1320px] px-4 py-24 md:px-8 md:py-36">
            <Reveal>
              <h2 className="max-w-[18ch] text-5xl font-semibold leading-[0.98] tracking-[-0.045em] md:text-[96px]">
                A typical range, <span className="text-ink-3">not an accusation.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-10 max-w-[58ch] text-lg leading-relaxed text-ink-2 md:text-xl">
                Most sellers price honestly. Fair Price shows what people paid, so a fair seller is easy to recognise and
                a wild quote is easy to question.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <dl className="mt-16 grid gap-10 border-t border-line pt-10 sm:grid-cols-3">
                <div>
                  <dt className="num text-5xl font-semibold tracking-[-0.04em]">5</dt>
                  <dd className="mt-3 max-w-[30ch] text-ink-2">reports, at least, before any range is shown.</dd>
                </div>
                <div>
                  <dt className="num text-5xl font-semibold tracking-[-0.04em]">10 min</dt>
                  <dd className="mt-3 max-w-[30ch] text-ink-2">between two prices for the same thing from one phone.</dd>
                </div>
                <div>
                  <dt className="num text-5xl font-semibold tracking-[-0.04em]">0</dt>
                  <dd className="mt-3 max-w-[30ch] text-ink-2">paid placements inside the crowd data. Extreme reports wait for review.</dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-4 pb-6 md:px-8">
          <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-10 rounded-[20px] bg-accent px-6 py-14 text-accent-ink md:flex-row md:items-end md:px-12 md:py-20">
            <h2 className="max-w-[16ch] text-4xl font-semibold leading-[1.02] tracking-[-0.04em] md:text-6xl">
              Next time someone names a price, check it.
            </h2>
            <ButtonLink href="/app/check" size="lg" variant="ink">
              Check a quote
              <ArrowRight size={18} weight="bold" />
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-12 text-sm text-ink-2 md:flex-row md:items-center md:justify-between md:px-8">
        <Logo className="text-base text-ink" />
        <p className="max-w-[60ch]">
          Metro Manila. Prices are reports from people, not quotes from vendors. Includes sample data while the city fills in.
        </p>
        <nav className="flex gap-6" aria-label="Footer">
          <Link href="/app" className="hover:text-ink">
            Browse prices
          </Link>
          <Link href="/app/add" className="hover:text-ink">
            Add a price
          </Link>
        </nav>
      </footer>
    </>
  );
}
