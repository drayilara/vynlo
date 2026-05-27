export const FAQ_ITEMS = [
  {
    q: 'Does Vynlo support any other language?',
    a: 'Yes — we support 32+ languages.',
  },
  {
    q: 'What can I create with Vynlo?',
    a: 'UGC-style videos, talking-head videos with AI actors, lip-synced voiceovers, product image ads, and image remixes. Choose from 50+ AI actors, upload your product shots, and generate scroll-stopping content in minutes — no camera, no creator, no waiting.',
  },
  {
    q: 'Will the content actually convert in paid ads?',
    a: 'Yes — and this is the question that matters most. Vynlo is built specifically for performance marketers running paid social. The AI actors, formats, and scripts are optimised for TikTok and Instagram feed behaviour. That said, creative performance always depends on your offer, hook, and targeting — Vynlo gives you the volume to test fast and find what works.',
  },
  {
    q: 'Will TikTok penalise or suppress AI-generated content?',
    a: 'This is the question we get asked most. TikTok\'s algorithm rewards content that gets engagement — not content that was made a specific way. Vynlo\'s outputs are designed to feel native to the platform. Thousands of brands and affiliates are running AI-generated content on TikTok right now with strong results. As with any content, quality and relevance are what drive distribution.',
  },
  {
    q: 'Do I need to own the product or have it physically?',
    a: 'No. You can generate content for any product using a URL, product images, or a description. This makes Vynlo particularly powerful for TikTok affiliates and dropshippers who don\'t hold inventory.',
  },
  {
    q: 'Can I use different AI actors for different products or campaigns?',
    a: 'Yes. You have access to 50+ AI actors across different ages, styles, and demographics. You can use a different actor for every product, every campaign, or every ad angle — giving you variety that a single human creator can never provide.',
  },
  {
    q: 'How fast can I get content?',
    a: 'Most videos generate in under five minutes. You can brief, generate, and have an ad ready to launch the same afternoon. No briefing calls, no revision rounds, no waiting a week for delivery.',
  },
  {
    q: 'Is the content commercially licensed?',
    a: 'Yes. Every asset generated on Vynlo is commercially licensed on all plans. Use it in paid ads, organic social, landing pages, email — anywhere you need, with no additional fees or usage restrictions.',
  },
  {
    q: 'How does the team work — can multiple people use one account?',
    a: 'Yes. Growth plan includes 2 seats, Scale plan includes up to 10 seats. Team members can generate, review, and download content from the same workspace. Useful for brands managing multiple products or markets, or teams with a small in-house squad.',
  },
  {
    q: 'How do credits work?',
    a: 'Every generation costs credits based on type and length. A typical video costs ~16 credits, an image ~2 credits. Your plan includes a monthly credit allowance and credits never expire — they stay in your wallet until you use them, even if you cancel.',
  },
  {
    q: 'Can I buy extra credits?',
    a: 'Yes. Purchase credit packs anytime from inside the studio. Packs range from 100 to 2,400 credits and are always cheaper per credit than the base rate. Pack credits never expire either.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Cancel from your billing settings at any time. Your access and remaining credits stay active until the end of the current billing period — no early cutoff, no penalties.',
  },
  {
    q: 'Can I switch or upgrade my plan?',
    a: 'Yes. Upgrade anytime and new credits are added immediately. Downgrades take effect at the start of your next billing period. You can also switch between monthly and yearly billing.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'All major credit and debit cards through our payment partner Polar. Manage your payment method and view invoices from billing settings at any time.',
  },
]

/** FAQ items for the activate page only (includes trial pack question). */
export const FAQ_ITEMS_WITH_TRIAL = [
  ...FAQ_ITEMS.slice(0, 10),
  {
    q: 'What\'s included in the $5 trial?',
    a: '50 credits to use however you want across videos, images, and AI actors. You get 48 hours of full platform access with no subscription required. If you subscribe within that window, any remaining trial credits transfer to your wallet.',
  },
  ...FAQ_ITEMS.slice(10),
]
