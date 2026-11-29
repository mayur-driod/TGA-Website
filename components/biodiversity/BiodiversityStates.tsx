import { AlertCircle, Leaf, LoaderCircle } from "lucide-react"

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex min-h-28 items-center justify-center gap-3 rounded-2xl border border-border bg-card/80 px-5 py-8 text-sm text-muted-foreground"
    >
      <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden />
      <span>Loading {label}…</span>
    </div>
  )
}

export function ErrorState({
  title,
  message,
}: {
  title: string
  message: string
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
        <div>
          <h3 className="font-medium text-foreground">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-5 py-8 text-center">
      <Leaf className="size-5 text-primary/70" aria-hidden />
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
    </div>
  )
}
