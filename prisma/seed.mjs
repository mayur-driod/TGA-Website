import { PrismaClient } from "@prisma/client"
import { readFile } from "node:fs/promises"
import { seedMissingEvents } from "./seed-events.mjs"

const db = new PrismaClient()

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL

  if (!email) {
    return
  }

  await db.user.upsert({
    where: { email: email.toLowerCase() },
    update: {
      role: "ADMIN",
      name: process.env.ADMIN_NAME ?? "TGA Admin",
    },
    create: {
      email: email.toLowerCase(),
      name: process.env.ADMIN_NAME ?? "TGA Admin",
      role: "ADMIN",
    },
  })
}

async function seedTeamContent() {
  const raw = await readFile(new URL("../data/team.json", import.meta.url), "utf-8")
  const teamData = JSON.parse(raw)

  await db.teamContent.upsert({
    where: { id: "main" },
    update: {
      data: teamData,
    },
    create: {
      id: "main",
      data: teamData,
    },
  })
}

async function main() {
  await seedAdmin()
  await seedMissingEvents(db)
  await seedTeamContent()
  console.log("Seeding completed.")
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
