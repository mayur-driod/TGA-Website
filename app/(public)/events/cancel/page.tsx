import { CancelRegistrationForm } from "@/components/events/CancelRegistrationForm"

type Props = {
  searchParams: Promise<{ token?: string }>
}

export default async function CancelEventRegistrationPage({ searchParams }: Props) {
  const { token } = await searchParams
  const isValidToken = Boolean(token && /^[a-f0-9]{48}$/.test(token))

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-16">
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-foreground">Cancel registration</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Confirm whether you want to release your place for this event.
        </p>
        <div className="mt-6">
          {isValidToken
            ? <CancelRegistrationForm token={token!} />
            : <p className="text-sm text-destructive" role="alert">This cancellation link is invalid or incomplete.</p>}
        </div>
      </div>
    </section>
  )
}
