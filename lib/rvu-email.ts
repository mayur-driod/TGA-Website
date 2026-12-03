export function getRvuEmailDomains() {
  return (process.env.RVU_EMAIL_DOMAINS ?? "")
    .split(",")
    .map((domain) => domain.trim().toLowerCase().replace(/^@/, "").replace(/\.$/, ""))
    .filter(Boolean)
}

export function isRvuEmailAddress(email: string, domains = getRvuEmailDomains()) {
  const normalizedEmail = email.trim().toLowerCase()

  return domains.some((domain) => normalizedEmail.endsWith(`@${domain}`))
}

export function isVerifiedRvuEmail(email: string, verified: boolean, domains = getRvuEmailDomains()) {
  return verified && isRvuEmailAddress(email, domains)
}

export function isVerifiedRvuGoogleProfile(
  email: string,
  emailVerified: unknown,
  hostedDomain: unknown,
  domains = getRvuEmailDomains()
) {
  if (emailVerified !== true || typeof hostedDomain !== "string") {
    return false
  }

  const normalizedHostedDomain = hostedDomain.trim().toLowerCase().replace(/^@/, "").replace(/\.$/, "")

  return (
    domains.includes(normalizedHostedDomain) &&
    isVerifiedRvuEmail(email, true, domains)
  )
}
