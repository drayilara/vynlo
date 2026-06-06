export const CDN_BASE = "/landing";

export const SHOWCASE_VIDEOS = {
  row1: [
    { slug: "vynlo-roller", label: "Roller Ad" },
    { slug: "supplement", label: "Supplement" },
    { slug: "omni-landing", label: "Omni" },
    { slug: "podcast-perfume-ad", label: "Podcast Perfume Ad" },
    { slug: "ialoset", label: "Ialoset" },
  ],
  row2: [
    { slug: "hold-your-product", label: "Hold your product", verb: "Hold" },
    { slug: "vynlo-podcast", label: "Vynlo Podcast", verb: "Talk" },
    { slug: "gym-bro", label: "Gym ad", verb: "Wear" },
  ],
} as const;

export function videoUrl(slug: string) {
  return `${CDN_BASE}/${slug}.mp4`;
}

export function posterUrl(slug: string) {
  return `${CDN_BASE}/${slug}-poster.jpg`;
}
