export const FAQ_ITEMS = [
  {
    q: 'What can I create with Vynlo?',
    a: 'UGC-style video ads, product images, talking-head videos with AI actors, lip-synced voiceovers, image remixes, and more. Choose from 50+ AI actors, upload your product shots, and generate scroll-stopping content in seconds.',
  },
  {
    q: 'How do credits work?',
    a: 'Every generation costs credits based on the type and length. A typical video costs ~16 credits, an image ~2 credits. Your plan includes a monthly credit allowance, and you can always top up with credit packs if you need more.',
  },
  {
    q: 'Do my credits roll over?',
    a: 'Yes. Credits never expire and are never zeroed — they stay in your wallet until you use them, even if you cancel your subscription.',
  },
  {
    q: 'Can I buy extra credits?',
    a: 'Yes. You can purchase credit packs anytime from inside the studio. Packs range from 100 to 2,400 credits and are always cheaper per credit than the base rate. Credits from packs never expire either.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Cancel from your billing settings at any time. Your access and remaining credits stay active until the end of the current billing period — no early cutoff, no penalties.',
  },
  {
    q: 'Can I use the content in paid ads?',
    a: 'Yes. Every asset you generate on Vynlo is commercially licensed on all plans. Use them in paid ads, organic social, landing pages, email campaigns — anywhere you need.',
  },
  {
    q: 'Can I switch or upgrade my plan later?',
    a: 'Yes. Upgrade at any time and your new credits are added immediately. Downgrades take effect at the start of your next billing period. You can also switch between monthly and yearly billing.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'All major credit and debit cards through our payment partner Polar. You can manage your payment method and view invoices from your billing settings at any time.',
  },
]

/** FAQ items for the activate page only (includes trial pack question). */
export const FAQ_ITEMS_WITH_TRIAL = [
  ...FAQ_ITEMS.slice(0, 5),
  {
    q: 'What\'s included in the $5 trial?',
    a: '50 credits to use however you want — generate videos, images, try different AI actors and styles. You get 48 hours of full platform access with no subscription required. If you subscribe within that window, any remaining trial credits transfer to your wallet.',
  },
  ...FAQ_ITEMS.slice(5),
]
