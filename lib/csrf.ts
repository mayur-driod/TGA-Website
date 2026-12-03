export function isSameOriginRequest(request: Request) {
  const requestUrl = new URL(request.url)
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
  const host = forwardedHost || request.headers.get("host") || requestUrl.host
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim()
  const protocol = forwardedProtocol || requestUrl.protocol.slice(0, -1)
  if (protocol !== "http" && protocol !== "https") {
    return false
  }

  let expectedOrigin: string
  try {
    expectedOrigin = new URL(`${protocol}://${host}`).origin
  } catch (error) {
    if (error instanceof TypeError) {
      return false
    }
    throw error
  }

  const origin = request.headers.get("origin")

  if (origin) {
    try {
      return new URL(origin).origin === expectedOrigin
    } catch (error) {
      if (error instanceof TypeError) {
        return false
      }
      throw error
    }
  }

  const referer = request.headers.get("referer")
  if (!referer) {
    return false
  }

  try {
    return new URL(referer).origin === expectedOrigin
  } catch (error) {
    if (error instanceof TypeError) {
      return false
    }
    throw error
  }
}
