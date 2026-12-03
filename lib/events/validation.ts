import { z } from "zod"

const shortTextQuestion = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1).max(160),
  type: z.literal("short_text"),
  required: z.boolean(),
})

const dropdownQuestion = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1).max(160),
  type: z.literal("dropdown"),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(100)).min(1).max(30),
})

const checkboxQuestion = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1).max(160),
  type: z.literal("checkbox"),
  required: z.boolean(),
})

export const eventQuestionSchema = z.discriminatedUnion("type", [
  shortTextQuestion,
  dropdownQuestion,
  checkboxQuestion,
])

export const eventQuestionsSchema = z.array(eventQuestionSchema).max(20).superRefine((questions, context) => {
  const ids = new Set<string>()
  for (const question of questions) {
    if (ids.has(question.id)) {
      context.addIssue({
        code: "custom",
        message: "Question identifiers must be unique.",
      })
      return
    }
    ids.add(question.id)
  }
})

const httpsUrlSchema = z.string().url().refine(
  (value) => URL.canParse(value) && new URL(value).protocol === "https:",
  "Use a secure HTTPS URL."
)

export const eventInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(1).max(80_000),
  startAt: z.string().min(1),
  endAt: z.string().optional().or(z.literal("")),
  venue: z.string().trim().max(240).optional().or(z.literal("")),
  onlineUrl: httpsUrlSchema.optional().or(z.literal("")),
  category: z.enum(["BIRDWATCH", "CLEANUP", "TALK", "WORKSHOP", "COMPETITION", "OTHER"]),
  capacity: z.number().int().positive().nullable(),
  coverImageUrl: z.string().url().optional().or(z.literal("")),
  visibility: z.enum(["PUBLIC", "RVU_ONLY"]),
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED", "COMPLETED"]),
  registrationOpensAt: z.string().optional().or(z.literal("")),
  registrationClosesAt: z.string().optional().or(z.literal("")),
  confirmationMessage: z.string().max(5000),
  waitlistEnabled: z.boolean(),
  isFeatured: z.boolean(),
  customQuestions: eventQuestionsSchema,
  tags: z.array(z.string().trim().min(1).max(32)).max(12),
})

export const registrationInputSchema = z.object({
  name: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(254).optional(),
  phone: z.string().trim().max(40).optional(),
  organization: z.string().trim().max(120).optional(),
  source: z.string().trim().max(50).regex(/^[a-zA-Z0-9_-]*$/).optional(),
  answers: z.record(z.string(), z.union([z.string().max(500), z.boolean()])).default({}),
  website: z.string().optional(),
}).strict()

export type EventQuestion = z.infer<typeof eventQuestionSchema>
export type RegistrationAnswers = z.infer<typeof registrationInputSchema>["answers"]

export function parseIstDateTime(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value)
  if (!match) {
    return null
  }

  const [, yearValue, monthValue, dayValue, hourValue, minuteValue, secondValue = "00"] = match
  const [year, month, day, hour, minute, second] = [
    yearValue,
    monthValue,
    dayValue,
    hourValue,
    minuteValue,
    secondValue,
  ].map(Number)
  const localCalendar = new Date(0)
  localCalendar.setUTCFullYear(year, month - 1, day)
  localCalendar.setUTCHours(hour, minute, second, 0)
  if (
    localCalendar.getUTCFullYear() !== year ||
    localCalendar.getUTCMonth() !== month - 1 ||
    localCalendar.getUTCDate() !== day ||
    localCalendar.getUTCHours() !== hour ||
    localCalendar.getUTCMinutes() !== minute ||
    localCalendar.getUTCSeconds() !== second
  ) {
    return null
  }

  const parsed = new Date(`${value.length === 16 ? `${value}:00` : value}+05:30`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function toDateTimeInput(value: Date | null) {
  if (!value) {
    return ""
  }

  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(value).replace(" ", "T")
}

export function validateRegistrationAnswers(questionsValue: unknown, answersValue: unknown) {
  const questions = eventQuestionsSchema.parse(questionsValue)
  const answers = registrationInputSchema.shape.answers.parse(answersValue)
  const allowedIds = new Set(questions.map((question) => question.id))

  for (const answerId of Object.keys(answers)) {
    if (!allowedIds.has(answerId)) {
      throw new Error("The registration includes an unknown question.")
    }
  }

  for (const question of questions) {
    const answer = answers[question.id]
    if (question.required && (answer === undefined || answer === "" || answer === false)) {
      throw new Error(`Please answer: ${question.label}`)
    }

    if (answer === undefined || answer === "") {
      continue
    }

    if (question.type === "checkbox" && typeof answer !== "boolean") {
      throw new Error(`Invalid answer for: ${question.label}`)
    }
    if (question.type === "short_text" && typeof answer !== "string") {
      throw new Error(`Invalid answer for: ${question.label}`)
    }
    if (
      question.type === "dropdown" &&
      (typeof answer !== "string" || !question.options.includes(answer))
    ) {
      throw new Error(`Invalid answer for: ${question.label}`)
    }
  }

  return answers
}
