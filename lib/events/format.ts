export function formatEventDate(startAt: Date, endAt?: Date | null) {
  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(startAt)
  const formatTime = (value: Date) => new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(value)

  return `${date} · ${formatTime(startAt)}${endAt ? ` – ${formatTime(endAt)}` : ""} IST`
}
