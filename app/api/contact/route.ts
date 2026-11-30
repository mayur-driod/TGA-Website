import { NextRequest, NextResponse } from "next/server"
import nodemailer from "nodemailer"
import { z } from "zod"

import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/constants"

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  organization: z.string().trim().max(120).optional(),
  subject: z.string().trim().max(140).optional(),
  message: z.string().trim().min(10).max(5000),

  // Honeypot field
  website: z.string().optional(),
})

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

function buildEmailLayout(input: {
  eyebrow: string
  title: string
  description: string
  content: string
}) {
  return `
  <!doctype html>
  <html lang="en">
    <body style="margin:0;padding:0;background:#f2f4ee;color:#26352a;font-family:Arial,Helvetica,sans-serif;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background:#f2f4ee;padding:28px 12px;">
        <tr>
          <td align="center">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width:680px;background:#ffffff;border:1px solid #e3e8de;border-radius:18px;overflow:hidden;">
              <tr>
                <td style="padding:18px 26px;background:#ffffff;">
                  <p style="margin:0;color:#315b36;font-size:13px;font-weight:700;letter-spacing:1.5px;">THE GREEN ALLIANCE</p>
                  <p style="margin:5px 0 0;color:#6b756b;font-size:12px;line-height:1.4;">Student-led nature and conservation at RV University</p>
                </td>
              </tr>
              <tr>
                <td style="padding:23px 26px;background:#edf3e8;">
                  <p style="margin:0 0 9px;color:#527b47;font-size:10px;font-weight:700;letter-spacing:1.6px;">${input.eyebrow}</p>
                  <h1 style="margin:0;color:#213e29;font-size:27px;line-height:1.2;font-weight:700;">${input.title}</h1>
                  <p style="margin:10px 0 0;color:#526250;font-size:14px;line-height:1.6;">${input.description}</p>
                </td>
              </tr>
              ${input.content}
              <tr>
                <td style="padding:20px 26px;background:#f8f9f6;border-top:1px solid #e8ece5;">
                  <p style="margin:0;color:#455548;font-size:12px;line-height:1.6;">
                    With care for nature,<br /><strong style="color:#315b36;">The Green Alliance</strong> · RV University, Bengaluru
                  </p>
                  <p style="margin:12px 0 0;color:#7a8279;font-size:10px;line-height:1.6;">
                    <a href="${SITE_URL}" style="color:#315b36;text-decoration:underline;">Visit our website</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `
}

function buildContactHtml(input: {
  name: string
  email: string
  organization?: string
  subject?: string
  message: string
  submittedAt: string
}) {
  const safeName = escapeHtml(input.name)
  const safeEmail = escapeHtml(input.email)
  const safeOrg = escapeHtml(input.organization || "-")
  const safeSubject = escapeHtml(input.subject || "Website contact message")
  const safeSubmittedAt = escapeHtml(input.submittedAt)
  const safeMessage = escapeHtml(input.message).replace(/\n/g, "<br />")
  const replySubject = encodeURIComponent(
    input.subject || "Your message to The Green Alliance"
  )

  return buildEmailLayout({
    eyebrow: "WEBSITE CONTACT",
    title: "A new message just landed",
    description: `${safeName} reached out to ${SITE_NAME}. Here are the details.`,
    content: `
      <tr>
        <td style="padding:26px;">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="padding:17px 18px;background:#f8faf6;border:1px solid #e8ece5;border-radius:12px;">
                <p style="margin:0 0 5px;color:#718071;font-size:10px;font-weight:700;letter-spacing:1.2px;">MESSAGE FROM</p>
                <p style="margin:0;color:#26352a;font-size:19px;font-weight:700;line-height:1.35;">${safeName}</p>
                <p style="margin:6px 0 0;color:#526250;font-size:13px;">
                  <a href="mailto:${safeEmail}" style="color:#315b36;text-decoration:underline;">${safeEmail}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 2px 16px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td width="50%" valign="top" style="padding:0 10px 14px 0;">
                      <p style="margin:0 0 4px;color:#7a8279;font-size:11px;">Organization</p>
                      <p style="margin:0;color:#26352a;font-size:13px;font-weight:600;">${safeOrg}</p>
                    </td>
                    <td width="50%" valign="top" style="padding:0 0 14px 10px;">
                      <p style="margin:0 0 4px;color:#7a8279;font-size:11px;">Subject</p>
                      <p style="margin:0;color:#26352a;font-size:13px;font-weight:600;">${safeSubject}</p>
                    </td>
                  </tr>
                  <tr>
                    <td colspan="2" style="padding-top:2px;">
                      <p style="margin:0 0 4px;color:#7a8279;font-size:11px;">Received</p>
                      <p style="margin:0;color:#26352a;font-size:13px;font-weight:600;">${safeSubmittedAt}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:17px 18px;background:#f5f7f2;border-left:3px solid #668b57;border-radius:4px 10px 10px 4px;">
                <p style="margin:0 0 9px;color:#527b47;font-size:10px;font-weight:700;letter-spacing:1.2px;">THE MESSAGE</p>
                <p style="margin:0;color:#354237;font-size:14px;line-height:1.75;">${safeMessage}</p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:21px;">
                <a href="mailto:${safeEmail}?subject=Re%3A%20${replySubject}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#315b36;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;">Reply to ${safeName}</a>
                <p style="margin:11px 0 0;color:#7a8279;font-size:11px;line-height:1.5;">Reply-To is set to the sender's email address.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `,
  })
}

function buildContactText(input: {
  name: string
  email: string
  organization?: string
  subject?: string
  message: string
  submittedAt: string
}) {
  return [
    `New contact message from ${SITE_NAME}`,
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Organization: ${input.organization || "-"}`,
    `Subject: ${input.subject || "Website contact message"}`,
    `Submitted: ${input.submittedAt}`,
    "",
    "Message:",
    input.message,
  ].join("\n")
}

function buildAcknowledgementHtml(name: string) {
  return buildEmailLayout({
    eyebrow: "YOUR NOTE IS WITH US",
    title: "Thanks for reaching out.",
    description: "A little note to let you know your message made it to our team.",
    content: `
      <tr>
        <td style="padding:28px 30px 30px;">
          <p style="margin:0;color:#354237;font-size:15px;line-height:1.75;">Hi ${escapeHtml(name)},</p>
          <p style="margin:12px 0 0;color:#354237;font-size:15px;line-height:1.75;">
            We've noted your message and our team will reach out to you soon.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top:22px;">
            <tr>
              <td style="padding:16px 18px;background:#f5f7f2;border:1px solid #e8ece5;border-radius:10px;">
                <p style="margin:0 0 5px;color:#315b36;font-size:13px;font-weight:700;">What happens next?</p>
                <p style="margin:0;color:#5e6b5d;font-size:13px;line-height:1.65;">
                  Someone from The Green Alliance will read your note and get back to you as soon as they can.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:23px 0 0;color:#354237;font-size:14px;line-height:1.7;">
            Until then, keep noticing the small things in nature around you.
          </p>
          <p style="margin:17px 0 0;color:#354237;font-size:14px;line-height:1.7;">
            Warmly,<br /><strong style="color:#315b36;">The Green Alliance team</strong>
          </p>
          <p style="margin:22px 0 0;color:#7a8279;font-size:11px;line-height:1.6;">
            Need to add something? Simply reply to this email and your note will reach us.
          </p>
        </td>
      </tr>
    `,
  })
}

export async function POST(request: NextRequest) {
  // Temporarily disabled so an inactive Upstash database cannot block contact submissions.
  const rateLimitHeaders = {}

  /* ----------------------------- */
  /* Parse + Validate             */
  /* ----------------------------- */

  const payload = await request.json().catch(() => null)
  const parsed = contactSchema.safeParse(payload)

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: "Please provide a valid name, email, and message.",
      },
      {
        status: 400,
        headers: rateLimitHeaders,
      }
    )
  }

  /* ----------------------------- */
  /* Honeypot Check               */
  /* ----------------------------- */

  if (parsed.data.website?.trim()) {
    return NextResponse.json(
      {
        ok: false,
        message: "Spam detected.",
      },
      {
        status: 400,
        headers: rateLimitHeaders,
      }
    )
  }

  const smtpHost = process.env.AUTH_SMTP_HOST
  const smtpPort = Number(process.env.AUTH_SMTP_PORT ?? "587")
  const smtpUser = process.env.AUTH_SMTP_USER
  const smtpPass = process.env.AUTH_SMTP_PASS
  const emailFrom = process.env.AUTH_EMAIL_FROM || smtpUser

  if (!smtpHost || !smtpUser || !smtpPass || !emailFrom) {
    return NextResponse.json(
      {
        ok: false,
        message: "Contact email is not configured yet. Please try again later.",
      },
      {
        status: 500,
        headers: rateLimitHeaders,
      }
    )
  }

  const submittedAt = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  })

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  })

  const subjectSuffix =
    parsed.data.subject?.trim() || "Website contact message"

  try {
    await transporter.sendMail({
      from: emailFrom,
      to: CONTACT_EMAIL,
      replyTo: {
        name: parsed.data.name,
        address: parsed.data.email,
      },
      subject: `[TGA Contact] ${subjectSuffix}`,
      text: buildContactText({
        ...parsed.data,
        submittedAt,
      }),
      html: buildContactHtml({
        ...parsed.data,
        submittedAt,
      }),
    })
  } catch (error) {
    console.error("Failed to send contact submission to the team.", error)
    return NextResponse.json(
      {
        ok: false,
        message:
          "Unable to send your message at the moment. Please try again shortly.",
      },
      {
        status: 500,
        headers: rateLimitHeaders,
      }
    )
  }

  try {
    await transporter.sendMail({
      from: emailFrom,
      to: parsed.data.email,
      replyTo: CONTACT_EMAIL,
      subject: `We've received your message - ${SITE_NAME}`,
      text: `Hi ${parsed.data.name},\n\nWe've noted your message and our team will reach out to you soon.\n\nThank you,\nThe Green Alliance`,
      html: buildAcknowledgementHtml(parsed.data.name),
    })
  } catch (error) {
    console.error(
      "The team received a contact submission, but the sender acknowledgement failed.",
      error
    )
    return NextResponse.json(
      {
        ok: true,
        message:
          "We received your message, but couldn't send a confirmation email. Our team will still reach out to you soon.",
      },
      { headers: rateLimitHeaders }
    )
  }

  return NextResponse.json(
    {
      ok: true,
      message: "We've noted your message. Our team will reach out to you soon.",
    },
    { headers: rateLimitHeaders }
  )
}
