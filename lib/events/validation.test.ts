import { describe, expect, it } from "vitest"

import { renderConfirmationMessage } from "./email"
import { getRegistrationStatusForCapacity } from "./registration"
import { isRvuEmailAddress, isVerifiedRvuEmail, isVerifiedRvuGoogleProfile } from "../rvu-email"
import { eventInputSchema, parseIstDateTime, validateRegistrationAnswers } from "./validation"

describe("RVU email verification", () => {
  const domains = ["rvu.example", "campus.example"]

  it("requires a verified email with an exact allowed domain", () => {
    expect(isVerifiedRvuEmail("student@rvu.example", true, domains)).toBe(true)
    expect(isVerifiedRvuEmail("student@rvu.example", false, domains)).toBe(false)
    expect(isRvuEmailAddress("student@sub.rvu.example", domains)).toBe(false)
    expect(isRvuEmailAddress("student@notrvu.example", domains)).toBe(false)
  })

  it("requires matching verified Google hosted-domain and email claims", () => {
    expect(isVerifiedRvuGoogleProfile("student@rvu.example", true, "rvu.example", domains)).toBe(true)
    expect(isVerifiedRvuGoogleProfile("student@rvu.example", false, "rvu.example", domains)).toBe(false)
    expect(isVerifiedRvuGoogleProfile("student@rvu.example", true, "other.example", domains)).toBe(false)
    expect(isVerifiedRvuGoogleProfile("student@other.example", true, "rvu.example", domains)).toBe(false)
  })
})

describe("registration validation", () => {
  it("converts local IST event times to UTC", () => {
    expect(parseIstDateTime("2026-12-03T15:00")?.toISOString()).toBe("2026-12-03T09:30:00.000Z")
    expect(parseIstDateTime("2026-02-31T15:00")).toBeNull()
  })

  describe("event input validation", () => {
    const validEvent = {
      title: "Campus bird walk",
      slug: "campus-bird-walk",
      description: "A guided nature walk.",
      startAt: "2026-12-03T15:00",
      endAt: "",
      venue: "",
      onlineUrl: "https://meet.example.test/event",
      category: "BIRDWATCH",
      capacity: null,
      coverImageUrl: "",
      visibility: "PUBLIC",
      status: "PUBLISHED",
      registrationOpensAt: "",
      registrationClosesAt: "",
      confirmationMessage: "",
      waitlistEnabled: true,
      isFeatured: false,
      customQuestions: [],
      tags: [],
    }

    it("allows HTTPS event links but rejects insecure protocols", () => {
      expect(eventInputSchema.safeParse(validEvent).success).toBe(true)
      expect(eventInputSchema.safeParse({ ...validEvent, onlineUrl: "http://meet.example.test/event" }).success).toBe(false)
    })
  })

  it("rejects answers for unknown questions and missing required answers", () => {
    const questions = [{ id: "diet", label: "Dietary needs", type: "short_text", required: true }]
    expect(() => validateRegistrationAnswers(questions, {})).toThrow("Please answer: Dietary needs")
    expect(() => validateRegistrationAnswers(questions, { unknown: "value" })).toThrow("unknown question")
  })
})

describe("capacity and confirmation placeholders", () => {
  it("confirms up to capacity and sends overflow to the enabled waitlist", () => {
    expect(getRegistrationStatusForCapacity(3, 2, true)).toBe("CONFIRMED")
    expect(getRegistrationStatusForCapacity(3, 3, true)).toBe("WAITLISTED")
    expect(getRegistrationStatusForCapacity(null, 500, true)).toBe("CONFIRMED")
    expect(() => getRegistrationStatusForCapacity(3, 3, false)).toThrowError("event-full")
  })

  it("escapes placeholder values in organizer HTML messages", () => {
    const html = renderConfirmationMessage("Welcome {{name}} to {{eventTitle}}", {
      name: "<img src=x onerror=alert(1)>",
      eventTitle: "Bird walk & cleanup",
      date: "Dec 3",
      venue: "Campus",
    }, true)
    expect(html).toBe("Welcome &lt;img src=x onerror=alert(1)&gt; to Bird walk &amp; cleanup")
  })
})
