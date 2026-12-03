import { randomBytes, timingSafeEqual } from "node:crypto"
import type { Prisma } from "@prisma/client"
import { RegistrationStatus } from "@prisma/client"

import { db } from "@/lib/db"

export class EventRegistrationError extends Error {
  constructor(
    readonly code:
      | "event-not-found"
      | "registration-closed"
      | "registration-not-open"
      | "event-cancelled"
      | "event-full"
      | "already-registered"
      | "capacity-below-confirmed"
      | "registration-not-found"
      | "already-cancelled"
      | "already-checked-in"
      | "registration-not-confirmed"
  ) {
    super(code)
  }
}

const occupyingStatuses = [RegistrationStatus.CONFIRMED, RegistrationStatus.CHECKED_IN]

export function getRegistrationStatusForCapacity(
  capacity: number | null,
  occupiedCount: number,
  waitlistEnabled: boolean
) {
  const isFull = capacity !== null && occupiedCount >= capacity
  if (isFull && !waitlistEnabled) {
    throw new EventRegistrationError("event-full")
  }
  return isFull ? RegistrationStatus.WAITLISTED : RegistrationStatus.CONFIRMED
}

function createCancellationToken() {
  return randomBytes(24).toString("hex")
}

function isTimingSafeMatch(provided: string, stored: string) {
  const providedBuffer = Buffer.from(provided)
  const storedBuffer = Buffer.from(stored)
  return providedBuffer.length === storedBuffer.length && timingSafeEqual(providedBuffer, storedBuffer)
}

async function lockEvent(transaction: Prisma.TransactionClient, eventId: string) {
  const rows = await transaction.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "events" WHERE "id" = ${eventId} FOR UPDATE
  `
  if (rows.length === 0) {
    throw new EventRegistrationError("event-not-found")
  }
}

function getRegistrationClosedReason(
  event: {
    status: string
    startAt: Date
    registrationOpensAt: Date | null
    registrationClosesAt: Date | null
  },
  now: Date
) {
  if (event.status === "CANCELLED" || event.status === "COMPLETED" || event.status === "DRAFT") {
    return "registration-closed" as const
  }
  if (event.registrationOpensAt && event.registrationOpensAt > now) {
    return "registration-not-open" as const
  }
  if ((event.registrationClosesAt && event.registrationClosesAt <= now) || event.startAt <= now) {
    return "registration-closed" as const
  }
  return null
}

export async function registerForEvent(input: {
  eventId: string
  name: string
  email: string
  phone?: string
  organization?: string
  source?: string
  answers: Prisma.InputJsonValue
  userId?: string
  now?: Date
}, client: typeof db = db) {
  const email = input.email.trim().toLowerCase()
  const now = input.now ?? new Date()

  return client.$transaction(async (transaction) => {
    await lockEvent(transaction, input.eventId)
    const event = await transaction.event.findUnique({ where: { id: input.eventId } })
    if (!event) {
      throw new EventRegistrationError("event-not-found")
    }

    const closedReason = getRegistrationClosedReason(event, now)
    if (closedReason) {
      throw new EventRegistrationError(closedReason)
    }

    const existing = await transaction.eventRegistration.findUnique({
      where: { eventId_email: { eventId: event.id, email } },
      select: { id: true },
    })
    if (existing) {
      throw new EventRegistrationError("already-registered")
    }

    const confirmedCount = await transaction.eventRegistration.count({
      where: { eventId: event.id, status: { in: occupyingStatuses } },
    })
    const registration = await transaction.eventRegistration.create({
      data: {
        eventId: event.id,
        userId: input.userId,
        name: input.name.trim(),
        email,
        phone: input.phone?.trim() || null,
        organization: input.organization?.trim() || null,
        source: input.source?.trim() || null,
        answers: input.answers,
        status: getRegistrationStatusForCapacity(event.capacity, confirmedCount, event.waitlistEnabled),
        cancellationToken: createCancellationToken(),
      },
    })

    return { event, registration }
  })
}

export async function promoteWaitlistedRegistrations(
  transaction: Prisma.TransactionClient,
  eventId: string,
  now = new Date()
) {
  const event = await transaction.event.findUnique({ where: { id: eventId } })
  if (!event || event.status !== "PUBLISHED") {
    return []
  }

  const closedReason = getRegistrationClosedReason(event, now)
  if (closedReason) {
    return []
  }

  const confirmedCount = await transaction.eventRegistration.count({
    where: { eventId, status: { in: occupyingStatuses } },
  })
  const availableSlots = event.capacity === null ? Number.POSITIVE_INFINITY : event.capacity - confirmedCount
  const promoted: Awaited<ReturnType<typeof transaction.eventRegistration.update>>[] = []

  while (promoted.length < availableSlots) {
    const nextInLine = await transaction.eventRegistration.findFirst({
      where: { eventId, status: RegistrationStatus.WAITLISTED },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    })
    if (!nextInLine) {
      break
    }
    promoted.push(
      await transaction.eventRegistration.update({
        where: { id: nextInLine.id },
        data: { status: RegistrationStatus.CONFIRMED },
      })
    )
  }

  return promoted
}

async function cancelInTransaction(
  transaction: Prisma.TransactionClient,
  registrationId: string,
  eventId: string
) {
  const registration = await transaction.eventRegistration.findUnique({
    where: { id: registrationId },
  })
  if (!registration || registration.eventId !== eventId) {
    throw new EventRegistrationError("registration-not-found")
  }
  if (registration.status === RegistrationStatus.CANCELLED) {
    throw new EventRegistrationError("already-cancelled")
  }
  if (registration.status === RegistrationStatus.CHECKED_IN) {
    throw new EventRegistrationError("already-checked-in")
  }

  const cancelled = await transaction.eventRegistration.update({
    where: { id: registration.id },
    data: { status: RegistrationStatus.CANCELLED },
  })
  const promoted =
    registration.status === RegistrationStatus.CONFIRMED
      ? await promoteWaitlistedRegistrations(transaction, registration.eventId)
      : []
  return { cancelled, promoted }
}

export async function cancelRegistration(registrationId: string, eventId: string) {
  return db.$transaction(async (transaction) => {
    await lockEvent(transaction, eventId)
    return cancelInTransaction(transaction, registrationId, eventId)
  })
}

export async function cancelRegistrationByToken(token: string) {
  const registration = await db.eventRegistration.findUnique({
    where: { cancellationToken: token },
    select: { id: true, eventId: true, cancellationToken: true },
  })
  if (!registration || !isTimingSafeMatch(token, registration.cancellationToken)) {
    throw new EventRegistrationError("registration-not-found")
  }
  return cancelRegistration(registration.id, registration.eventId)
}

export async function updateEventCapacity(eventId: string, capacity: number | null) {
  return db.$transaction(async (transaction) => {
    await lockEvent(transaction, eventId)
    const event = await transaction.event.findUnique({ where: { id: eventId } })
    if (!event) {
      throw new EventRegistrationError("event-not-found")
    }

    const confirmedCount = await transaction.eventRegistration.count({
      where: { eventId, status: { in: occupyingStatuses } },
    })
    if (capacity !== null && capacity < confirmedCount) {
      throw new EventRegistrationError("capacity-below-confirmed")
    }

    await transaction.event.update({ where: { id: eventId }, data: { capacity } })
    const promoted = capacity === null || capacity > confirmedCount
      ? await promoteWaitlistedRegistrations(transaction, eventId)
      : []
    return promoted
  })
}

export async function updateEventDetails(
  eventId: string,
  data: Prisma.EventUpdateInput
) {
  return db.$transaction(async (transaction) => {
    await lockEvent(transaction, eventId)
    const current = await transaction.event.findUnique({ where: { id: eventId } })
    if (!current) {
      throw new EventRegistrationError("event-not-found")
    }

    const capacity = typeof data.capacity === "number" || data.capacity === null
      ? data.capacity
      : current.capacity
    const confirmedCount = await transaction.eventRegistration.count({
      where: { eventId, status: { in: occupyingStatuses } },
    })
    if (capacity !== null && capacity < confirmedCount) {
      throw new EventRegistrationError("capacity-below-confirmed")
    }

    const event = await transaction.event.update({ where: { id: eventId }, data })
    const promoted =
      event.status === "PUBLISHED" && (capacity === null || capacity > confirmedCount)
        ? await promoteWaitlistedRegistrations(transaction, eventId)
        : []
    return { event, promoted }
  })
}

export async function promoteRegistration(eventId: string, registrationId: string) {
  return db.$transaction(async (transaction) => {
    await lockEvent(transaction, eventId)
    const [event, registration] = await Promise.all([
      transaction.event.findUnique({ where: { id: eventId } }),
      transaction.eventRegistration.findUnique({ where: { id: registrationId } }),
    ])
    if (!event) throw new EventRegistrationError("event-not-found")
    if (event.status === "CANCELLED") {
      throw new EventRegistrationError("event-cancelled")
    }
    if (getRegistrationClosedReason(event, new Date())) {
      throw new EventRegistrationError("registration-closed")
    }
    if (!registration || registration.eventId !== eventId) {
      throw new EventRegistrationError("registration-not-found")
    }
    if (registration.status !== RegistrationStatus.WAITLISTED) {
      throw new EventRegistrationError("registration-not-confirmed")
    }
    const occupied = await transaction.eventRegistration.count({
      where: { eventId, status: { in: occupyingStatuses } },
    })
    if (event.capacity !== null && occupied >= event.capacity) {
      throw new EventRegistrationError("event-full")
    }
    return transaction.eventRegistration.update({
      where: { id: registration.id },
      data: { status: RegistrationStatus.CONFIRMED },
    })
  })
}

export async function checkInRegistration(eventId: string, registrationId: string) {
  return db.$transaction(async (transaction) => {
    await lockEvent(transaction, eventId)
    const event = await transaction.event.findUnique({ where: { id: eventId }, select: { status: true } })
    if (!event) {
      throw new EventRegistrationError("event-not-found")
    }
    if (event.status === "CANCELLED") {
      throw new EventRegistrationError("event-cancelled")
    }
    const registration = await transaction.eventRegistration.findUnique({ where: { id: registrationId } })
    if (!registration || registration.eventId !== eventId) {
      throw new EventRegistrationError("registration-not-found")
    }
    if (registration.status === RegistrationStatus.CHECKED_IN) {
      throw new EventRegistrationError("already-checked-in")
    }
    if (registration.status === RegistrationStatus.CANCELLED) {
      throw new EventRegistrationError("already-cancelled")
    }
    if (registration.status !== RegistrationStatus.CONFIRMED) {
      throw new EventRegistrationError("registration-not-confirmed")
    }
    return transaction.eventRegistration.update({
      where: { id: registration.id },
      data: { status: RegistrationStatus.CHECKED_IN, checkedInAt: new Date() },
    })
  })
}
