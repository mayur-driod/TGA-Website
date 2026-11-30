export const BIRD_STICKER_REVISION =
  "c9ff4b013a5cccad4869cc5770e7f7d6baf04500"

export const BIRD_STICKER_REPOSITORY_URL =
  `https://github.com/alchaincyf/huashu-bird-sticker/tree/${BIRD_STICKER_REVISION}`

const BIRD_STICKER_BASE_URL =
  `https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/${BIRD_STICKER_REVISION}/stickers`

type StickerTaxonomy = {
  order?: string
  familySciName?: string
  sciName?: string
}

export function getBirdIllustrationUrl(taxon: StickerTaxonomy) {
  const { order, familySciName, sciName } = taxon
  if (!order || !familySciName || !sciName) return null

  const filename = sciName.trim().replace(/\s+/g, "_")
  const segments = [order, familySciName, filename]
  if (segments.some((segment) => segment.includes("/") || segment.includes("\\"))) {
    return null
  }

  return `${BIRD_STICKER_BASE_URL}/${encodeURIComponent(order)}/${encodeURIComponent(familySciName)}/${encodeURIComponent(filename)}.webp`
}
