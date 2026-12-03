"use client"

import Link from "next/link"
import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import type { EventQuestion } from "@/lib/events/validation"
import { registrationInputSchema } from "@/lib/events/validation"

type Values = z.input<typeof registrationInputSchema>
type SuccessResult = {
  id: string
  name: string
  status: "CONFIRMED" | "WAITLISTED"
}

type Props = {
  eventId: string
  eventSlug: string
  visibility: "PUBLIC" | "RVU_ONLY"
  questions: EventQuestion[]
  initialName: string
  initialEmail: string
  rvuEmailVerified: boolean
  sourceTag?: string
  registrationClosed: boolean
  isFull: boolean
  waitlistEnabled: boolean
}

export function RegistrationForm({
  eventId,
  eventSlug,
  visibility,
  questions,
  initialName,
  initialEmail,
  rvuEmailVerified,
  sourceTag,
  registrationClosed,
  isFull,
  waitlistEnabled,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({})
  const [result, setResult] = useState<SuccessResult | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(registrationInputSchema),
    defaultValues: {
      name: initialName,
      email: initialEmail,
      phone: "",
      organization: "",
      answers: {},
      website: "",
    },
  })

  if (visibility === "RVU_ONLY" && !initialEmail) {
    const callbackPath = `/events/${encodeURIComponent(eventSlug)}${sourceTag ? `?src=${encodeURIComponent(sourceTag)}` : ""}`
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Sign in with a verified RVU email to register.</p>
        <Button asChild className="w-full">
          <Link href={`/sign-in?callbackUrl=${encodeURIComponent(callbackPath)}`}>
            Log in with your RVU email
          </Link>
        </Button>
      </div>
    )
  }

  if (visibility === "RVU_ONLY" && !rvuEmailVerified) {
    return (
      <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground" role="status">
        This event requires a verified RVU email. Sign in with an eligible RVU account to register.
      </p>
    )
  }

  if (registrationClosed) {
    return <p className="text-sm text-muted-foreground" role="status">Registration is closed for this event.</p>
  }

  if (isFull && !waitlistEnabled) {
    return <p className="text-sm text-muted-foreground" role="status">This event is full and does not have a waitlist.</p>
  }

  if (result) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-secondary/40 p-4" role="status" aria-live="polite">
        <h3 className="font-semibold text-foreground">
          {result.status === "WAITLISTED" ? "You are on the waitlist" : "Registration confirmed"}
        </h3>
        <p className="text-sm text-muted-foreground">
          {result.status === "WAITLISTED"
            ? "We will email you if a place opens up."
            : "Your registration is confirmed. A confirmation email is on its way."}
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link href="/dashboard">View my registrations</Link>
        </Button>
      </div>
    )
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setRequestError(null)
    const body = {
      ...values,
      answers,
      source: sourceTag,
      website: values.website ?? "",
      ...(visibility === "RVU_ONLY" ? { email: undefined } : {}),
    }

    try {
      const response = await fetch(`/api/events/${eventId}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await response.json() as { error?: string; registration?: SuccessResult }
      if (!response.ok || !data.registration) {
        setRequestError(data.error ?? "Unable to complete registration. Please try again.")
        return
      }
      setResult(data.registration)
    } catch (error) {
      console.error("Event registration request failed.", error)
      setRequestError("We could not reach the registration service. Please try again.")
    }
  })

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {visibility === "PUBLIC" ? (
        <div>
          <label htmlFor="registration-name" className="mb-1 block text-sm font-medium text-foreground">Name</label>
          <input
            id="registration-name"
            autoComplete="name"
            aria-invalid={Boolean(form.formState.errors.name)}
            aria-describedby={form.formState.errors.name ? "registration-name-error" : undefined}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            {...form.register("name", { required: "Enter your name." })}
          />
          {form.formState.errors.name ? <p id="registration-name-error" className="mt-1 text-xs text-destructive">{form.formState.errors.name.message}</p> : null}
        </div>
      ) : (
        <div>
          <span className="mb-1 block text-sm font-medium text-foreground">Name</span>
          <p className="rounded-md border border-input bg-muted px-3 py-2 text-sm">{initialName || "Your account name"}</p>
          <p className="mt-1 text-xs text-muted-foreground">The verified account name will be used.</p>
        </div>
      )}

      {visibility === "PUBLIC" ? (
        <div>
          <label htmlFor="registration-email" className="mb-1 block text-sm font-medium text-foreground">Email</label>
          <input
            id="registration-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={form.formState.errors.email ? "registration-email-error" : undefined}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            {...form.register("email", { required: "Enter your email address." })}
          />
          {form.formState.errors.email ? <p id="registration-email-error" className="mt-1 text-xs text-destructive">{form.formState.errors.email.message}</p> : null}
        </div>
      ) : (
        <div>
          <span className="mb-1 block text-sm font-medium text-foreground">Verified email</span>
          <p className="rounded-md border border-input bg-muted px-3 py-2 text-sm">{initialEmail}</p>
          <p className="mt-1 text-xs text-muted-foreground">Your email is taken from your verified sign-in session.</p>
        </div>
      )}

      <div>
        <label htmlFor="registration-phone" className="mb-1 block text-sm font-medium text-foreground">Phone (optional)</label>
        <input id="registration-phone" type="tel" autoComplete="tel" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" {...form.register("phone")} />
      </div>
      <div>
        <label htmlFor="registration-organization" className="mb-1 block text-sm font-medium text-foreground">Department or organization (optional)</label>
        <input id="registration-organization" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" {...form.register("organization")} />
      </div>

      {questions.map((question) => (
        <div key={question.id}>
          <label htmlFor={`question-${question.id}`} className="mb-1 block text-sm font-medium text-foreground">
            {question.label}{question.required ? <span aria-hidden="true"> *</span> : null}
          </label>
          {question.type === "dropdown" ? (
            <select
              id={`question-${question.id}`}
              required={question.required}
              value={typeof answers[question.id] === "string" ? answers[question.id] as string : ""}
              onChange={(event) => setAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Select an option</option>
              {question.options.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          ) : question.type === "checkbox" ? (
            <label className="flex min-h-10 items-center gap-2 text-sm text-muted-foreground">
              <input
                id={`question-${question.id}`}
                type="checkbox"
                required={question.required}
                checked={answers[question.id] === true}
                onChange={(event) => setAnswers((previous) => ({ ...previous, [question.id]: event.target.checked }))}
                className="size-4 accent-primary"
              />
              Yes
            </label>
          ) : (
            <input
              id={`question-${question.id}`}
              required={question.required}
              maxLength={500}
              value={typeof answers[question.id] === "string" ? answers[question.id] as string : ""}
              onChange={(event) => setAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          )}
        </div>
      ))}

      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="registration-website">Leave this field empty</label>
        <input id="registration-website" tabIndex={-1} autoComplete="off" {...form.register("website")} />
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        We collect your name, email, and any optional details or answers above for event coordination. Event organizers and authorized TGA staff can view registration details.
      </p>
      {requestError ? <p className="text-sm text-destructive" role="alert">{requestError}</p> : null}
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Registering..." : isFull ? "Join the waitlist" : "Register"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">You can cancel your registration using the link in your confirmation email.</p>
    </form>
  )
}
