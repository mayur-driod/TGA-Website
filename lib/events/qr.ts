import { readFile } from "node:fs/promises"
import path from "node:path"
import QRCode from "qrcode"
import sharp from "sharp"

import { SITE_URL } from "@/lib/constants"

const logoPath = path.join(process.cwd(), "public/assets/logo/TGA_Main_Logo.png")

export function createEventSignupUrl(eventSlug: string, source?: string) {
  const url = new URL(`/events/${encodeURIComponent(eventSlug)}`, SITE_URL)
  if (source) url.searchParams.set("src", source)
  return url.toString()
}

async function buildBrandedSvg(value: string, dark = false, size = 2000) {
  const [qrSvg, logo] = await Promise.all([
    QRCode.toString(value, {
      type: "svg",
      errorCorrectionLevel: "H",
      margin: 4,
      width: size,
      color: {
        dark: dark ? "#f2f6ec" : "#173e28",
        light: dark ? "#17251d" : "#ffffff",
      },
    }),
    readFile(logoPath),
  ])
  const viewBox = qrSvg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/)
  if (!viewBox) {
    throw new Error("Unable to determine QR image dimensions.")
  }

  const width = Number(viewBox[1])
  const height = Number(viewBox[2])
  const logoBoxSize = Math.min(width, height) * 0.22
  const logoSize = logoBoxSize * 0.72
  const x = (width - logoBoxSize) / 2
  const y = (height - logoBoxSize) / 2
  const logoX = (width - logoSize) / 2
  const logoY = (height - logoSize) / 2
  const logoData = logo.toString("base64")
  const overlay = [
    `<rect x="${x}" y="${y}" width="${logoBoxSize}" height="${logoBoxSize}" rx="${logoBoxSize * 0.12}" fill="#ffffff"/>`,
    `<image href="data:image/png;base64,${logoData}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>`,
  ].join("")

  return qrSvg.replace("</svg>", `${overlay}</svg>`)
}

export async function createQrSvg(value: string, dark = false, size = 2000) {
  return buildBrandedSvg(value, dark, size)
}

export async function createQrPng(value: string, dark = false, size = 2000) {
  const svg = await buildBrandedSvg(value, dark, size)
  return sharp(Buffer.from(svg)).png().toBuffer()
}

