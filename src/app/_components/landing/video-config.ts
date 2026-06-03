export const CDN_BASE = "/landing";

export const SHOWCASE_VIDEOS = {
  row1: [
    { slug: "vynlo-roller", label: "Roller Ad" },
    { slug: "eyeliner", label: "Eyeliner" },
    { slug: "omni-landing", label: "Omni" },
    { slug: "podcast-perfume-ad", label: "Podcast Perfume Ad" },
    { slug: "seedance-skin-ointment", label: "Skin Ointment" },
  ],
  row2: [
    { slug: "hold-your-product", label: "Hold your product", verb: "Hold" },
    { slug: "vynlo-podcast", label: "Vynlo Podcast", verb: "Talk" },
    { slug: "vynlo-gym", label: "Gym ad", verb: "Wear" },
  ],
} as const;

export function videoUrl(slug: string) {
  return `${CDN_BASE}/${slug}.mp4`;
}

export function posterUrl(slug: string) {
  return `${CDN_BASE}/${slug}-poster.jpg`;
}
