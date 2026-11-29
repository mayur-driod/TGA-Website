import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowUpRight,
  Bird,
  Code2,
  HeartHandshake,
  Leaf,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react"
import { SiGithub } from "react-icons/si"

import SectionLabel from "@/components/common/SectionLabel"
import { INATURALIST_PROJECT_URL } from "@/lib/constants"

const EBIRD_HOTSPOT_URL = "https://ebird.org/hotspot/L22401771"
const GITHUB_REPOSITORY_URL = "https://github.com/mayur-driod/TGA-Website"

export const metadata: Metadata = {
  title: "Contribute to Campus Biodiversity",
  description:
    "Join the RVU community in documenting campus wildlife or improving The Green Alliance biodiversity website.",
}

const fieldSteps = [
  "Create a free iNaturalist account and join the campus project.",
  "Photograph or record a wild organism you can observe clearly; add the date and location.",
  "Choose the best identification you can. It is fine to use a broad ID or leave it for the community to help.",
  "Add your observation to the project so it appears in the shared campus record.",
]

const birdSteps = [
  "Create a free eBird account and use the eBird mobile app or website.",
  "Start a checklist while you are on campus. Record the species you can confidently identify and the number seen.",
  "Submit the checklist to the RV University campus hotspot.",
  "If you are unsure of a bird, leave it unidentified or add a note rather than guessing.",
]

const codeSteps = [
  "Browse existing issues and open a new one describing the improvement or problem.",
  "Fork the repository, create a focused branch, and make your change.",
  "Run the checks below and include what you tested in your pull request.",
  "A maintainer will review it with you. Small fixes, design feedback, accessibility, and documentation are all welcome.",
]

export default function BiodiversityContributePage() {
  return (
    <main className="overflow-hidden">
      <section className="relative isolate overflow-hidden border-b border-border bg-linear-to-br from-primary/8 via-background to-secondary/60 px-4 py-12 md:px-8 md:py-16 lg:px-12">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full bg-accent/50 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <Link
            href="/biodiversity"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Biodiversity explorer
          </Link>

          <div className="mt-8 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/80 px-3 py-1.5 text-sm font-medium text-primary">
              <Users className="size-4" aria-hidden />
              Open to the entire RVU community
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              Be part of the campus field guide.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              A bird checklist, a careful photo, a helpful bug report: every
              contribution makes local nature easier to understand and protect.
              You do not need to be an expert or a developer to get started.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={INATURALIST_PROJECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                Add a nature observation
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
              <a
                href={GITHUB_REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-background/80 px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                <SiGithub className="size-4" aria-hidden />
                Explore the code
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 md:px-8 md:py-14 lg:px-12">
        <section aria-labelledby="sightings-heading">
          <div className="max-w-2xl">
            <SectionLabel>Contribute sightings</SectionLabel>
            <h2
              id="sightings-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              Notice something wild? Help us record it.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              RVU students, faculty, and staff can all take part. Free community
              science tools help experts review observations and build a record
              that grows over time.
            </p>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Leaf className="size-5" aria-hidden />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Plants, insects, and all other wildlife
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Share observations with iNaturalist. Community suggestions
                    can help refine an identification over time.
                  </p>
                </div>
              </div>
              <ol className="mt-5 space-y-3">
                {fieldSteps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-sm leading-relaxed">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                      {index + 1}
                    </span>
                    <span className="text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>
              <a
                href={INATURALIST_PROJECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                Open the iNaturalist project
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </article>

            <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Bird className="size-5" aria-hidden />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Birds and bird checklists
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    eBird checklists capture what you looked for as well as what
                    you found, giving sightings useful context.
                  </p>
                </div>
              </div>
              <ol className="mt-5 space-y-3">
                {birdSteps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-sm leading-relaxed">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                      {index + 1}
                    </span>
                    <span className="text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>
              <a
                href={EBIRD_HOTSPOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                Open the RVU eBird hotspot
                <MapPin className="size-4" aria-hidden />
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </article>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShieldCheck className="size-5" aria-hidden />
              </div>
              <div>
                <SectionLabel>Care for wildlife</SectionLabel>
                <h2 className="mt-2 text-xl font-semibold text-foreground">
                  Observe gently. Share responsibly.
                </h2>
              </div>
            </div>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              <li className="rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                Keep a respectful distance. Do not handle, feed, chase, or
                disturb wildlife, nests, or habitats to get a better record.
              </li>
              <li className="rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                Never trespass or put yourself or others at risk for a sighting.
                Follow campus rules and go with a group when appropriate.
              </li>
              <li className="rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                Be honest about uncertainty. A broad or unconfirmed
                identification is more useful than a confident guess.
              </li>
              <li className="rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                Consider privacy before sharing photos or precise locations,
                especially when people or vulnerable species are involved.
              </li>
            </ul>
          </article>

          <aside className="rounded-3xl border border-primary/15 bg-primary/5 p-5 sm:p-6">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-background text-primary">
              <HeartHandshake className="size-5" aria-hidden />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-foreground">
              Research Grade is earned together
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              On iNaturalist, Research Grade is a community quality status, not
              a setting to select or a badge of personal expertise. Clear media,
              an appropriate identification, and agreement from the community
              help an observation reach that status. Needs-ID and casual
              observations are welcome too.
            </p>
            <Link
              href="/biodiversity"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              Explore campus observations
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </aside>
        </section>

        <section id="tech" className="scroll-mt-24" aria-labelledby="tech-heading">
          <div className="grid gap-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel>Contribute to the website</SectionLabel>
              <h2
                id="tech-heading"
                className="mt-2 text-2xl font-semibold tracking-tight text-foreground"
              >
                Help the project grow online.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                You can help with code, visual design, accessibility, testing,
                documentation, and ideas. No contribution is too small, and
                first-time contributors are welcome.
              </p>
              <a
                href={GITHUB_REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                <SiGithub className="size-4" aria-hidden />
                Visit the GitHub repository
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>

            <div>
              <ol className="space-y-3">
                {codeSteps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-sm leading-relaxed">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <span className="text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-5 rounded-2xl border border-border bg-muted/50 p-4">
                <p className="text-sm font-medium text-foreground">
                  Run these checks before opening a pull request:
                </p>
                <pre className="mt-3 overflow-x-auto text-xs leading-6 text-muted-foreground">
                  <code>{`npm run dev\nnpm run lint\nnpm run typecheck`}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-linear-to-r from-secondary/70 via-background to-primary/5 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-background text-primary">
              <Code2 className="size-5" aria-hidden />
            </div>
            <div>
              <SectionLabel>Questions or ideas?</SectionLabel>
              <h2 className="mt-2 text-lg font-semibold text-foreground">
                There is room for you in this project.
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Reach out to The Green Alliance and we can help you find a first
                step.
              </p>
            </div>
          </div>
          <a
            href="mailto:club_thegreenalliance@rvu.edu.in"
            className="mt-5 inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted sm:mt-0"
          >
            Get in touch
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </section>
      </div>
    </main>
  )
}
