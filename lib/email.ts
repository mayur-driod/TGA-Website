import nodemailer from "nodemailer"

const smtpPort = Number(process.env.AUTH_SMTP_PORT ?? "587")

export const emailFrom = process.env.AUTH_EMAIL_FROM ?? process.env.AUTH_SMTP_USER

export function requireEmailFrom() {
  if (!emailFrom || !process.env.AUTH_SMTP_HOST || !process.env.AUTH_SMTP_USER || !process.env.AUTH_SMTP_PASS) {
    throw new Error("SMTP email is not configured.")
  }
  return emailFrom
}

let transport: ReturnType<typeof nodemailer.createTransport> | undefined

export function getEmailTransport() {
  requireEmailFrom()
  transport ??= nodemailer.createTransport({
    host: process.env.AUTH_SMTP_HOST,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: process.env.AUTH_SMTP_USER,
      pass: process.env.AUTH_SMTP_PASS,
    },
  })
  return transport
}
