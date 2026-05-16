---
name: refactoring-ui
description: >
  Apply Refactoring UI design principles (by Adam Wathan & Steve Schoger) when designing or critiquing UI. Use this skill whenever the user asks to improve a design, review a UI, build a component, choose colors/fonts/spacing, create a landing page, design a dashboard, or any task involving visual interface work. Also trigger when the user mentions: hierarchy, whitespace, shadows, typography, color palette, spacing system, layout, depth, or asks why something "looks off". This skill encodes actionable, opinionated UI heuristics — use it proactively, not just when explicitly asked.
---

# Refactoring UI — Design Principles Reference

A complete reference of all principles from *Refactoring UI* by Adam Wathan & Steve Schoger. Apply these when designing, reviewing, or critiquing any user interface.

---

## 1. Starting from Scratch

### Start with a feature, not a layout
- Don't start with the shell (nav, sidebar, logo placement). You don't have enough information yet.
- Start with a real piece of functionality — e.g. a search form, not "the app".
- Design the specific feature first; navigation structure emerges naturally after.

### Detail comes later
- In early stages, ignore typefaces, shadows, icons, and micro-decisions.
- Design on paper with a thick marker to avoid obsessing over detail.
- **Design in greyscale first** — forces spacing, contrast, and size to do the hierarchy work. Color comes later.
- Sketches and wireframes are disposable. Don't over-invest in them.

### Don't design too much
- Don't design every edge case before building. Work in short cycles.
- Design a simple version → build it → discover real edge cases → iterate.
- **Be a pessimist**: don't include features you aren't ready to build. Design the smallest useful version that can ship.
- A working simple thing > a perfect unshippable thing.

### Choose a personality
Personality is determined by concrete decisions:

| Element | Elegant/Classic | Playful | Neutral |
|---|---|---|---|
| Font | Serif | Rounded sans-serif | Neutral sans-serif |
| Color | Gold, muted tones | Pink, bright hues | Blues, greys |
| Border radius | Small | Large | None |
| Language | Formal | Casual, friendly | — |

- Stay consistent — don't mix square corners with rounded in the same UI.
- Look at what your target users already use to inform personality decisions.

### Limit your choices
- Decision fatigue is real. Define systems in advance instead of picking from unlimited options.
- **Pre-define**: font size scale, color palette (8–10 shades), spacing scale, weights, shadows, border radii.
- Use process of elimination: pick a guess → try adjacent values → one will obviously be wrong → you're done.
- Systematise: font size, weight, line height, color, margin, padding, width, height, box shadows, border radius, border width, opacity.

---

## 2. Hierarchy is Everything

### Not all elements are equal
- Visual hierarchy = how important elements appear relative to each other.
- When everything competes for attention, the UI feels noisy. Deliberately de-emphasise secondary/tertiary content.

### Size isn't everything
- Don't rely only on font size for hierarchy — it leads to text that's too large or too small.
- Use **font weight** and **color** to signal importance instead.
- Recommended palette: dark color (primary) → grey (secondary) → lighter grey (tertiary).
- Two font weights are usually enough: 400–500 (normal) + 600–700 (emphasis). Avoid weights under 400 in UI.

### Don't use grey text on colored backgrounds
- Grey works on white because it reduces contrast. On colored backgrounds, it looks washed out.
- Don't use `opacity: 0.7` on white text — it dulls the color and bleeds through images.
- Instead: hand-pick a color with the **same hue** as the background, adjusted saturation/lightness.

### Emphasize by de-emphasizing
- If the main element isn't standing out, don't add more emphasis to it — **de-emphasize everything competing with it**.
- E.g. make inactive nav items softer so the active one naturally pops.
- Apply to larger sections too: if a sidebar competes with main content, remove its background color.

### Labels are a last resort
- Avoid naive `Label: Value` patterns — they make everything feel equal.
- Often you don't need a label: `janedoe@example.com` is obviously an email. Context provides meaning.
- Combine label + value into one unit: `"In stock: 12"` → `"12 left in stock"`.
- When labels are needed, treat them as supporting content: smaller, lower contrast, lighter weight.
- Exception: label-first interfaces (e.g. technical specs) where users scan for the label, not the value.

### Separate visual hierarchy from document hierarchy
- Don't let HTML element choice (h1, h2) dictate visual size.
- Section titles often act as labels — they should be small and unobtrusive, not dominant.
- Pick elements for semantic reasons; style them however the hierarchy demands.

### Balance weight and contrast
- Bold text and solid icons feel "heavy" (more pixels used). Icons next to text will feel over-emphasized.
- **To de-emphasize heavy elements**: lower contrast (softer color).
- **To emphasize low-contrast elements**: increase weight (thicker border, heavier font).
- These two levers — weight and contrast — can counterbalance each other.

### Semantics are secondary
- Don't design buttons purely based on semantic role (primary/destructive). Design based on their place in the hierarchy.
- Primary actions: solid, high-contrast background.
- Secondary actions: outline or lower-contrast background.
- Tertiary actions: link-style.
- Destructive ≠ automatically big red button. If it's not the primary action, give it a secondary treatment. Use the bold red at the confirmation step.

---

## 3. Layout and Spacing

### Start with too much white space
- Default approach of "add margin until it doesn't look bad" gives minimum viable spacing, not great spacing.
- Instead: **start with way too much space, then remove** until it feels right.
- "A little too much" in isolation feels like "just enough" in a complete UI.
- Dense UIs are fine when intentional (dashboards), but make that a deliberate choice.

### Establish a spacing and sizing system
- Never nitpick between 120px and 125px. Define a scale in advance.
- **A linear scale (multiples of 4px) won't work** — small differences matter more at small sizes.
- Each step in the scale should be ~25% larger than the previous one.
- Recommended base: **16px** (browser default). Build scale using factors and multiples.
- Example scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 640, 768.
- Apply the same scale to both spacing and sizing.

### You don't have to fill the whole screen
- If you only need 600px, use 600px. Spreading things out makes UI harder to interpret.
- Don't make everything full-width just because one element (e.g. nav) is full-width.
- **Shrink the canvas** if designing something small — real constraints help.
- Try **mobile-first** (~400px canvas): design mobile → expand → adjust for larger screens.
- Use columns to fill space without making elements unnecessarily wide.

### Grids are overrated
- Not all elements should be fluid/percentage-based.
- Sidebars with fixed widths + flexible main content beats a pure 12-column grid sidebar.
- Don't force elements to grow just to fill grid columns.
- Use `max-width` instead of percentage widths where elements have an optimal size. Only shrink when necessary.

### Relative sizing doesn't scale
- `2.5em` headlines don't stay proportional across screen sizes.
- Large elements need to shrink **faster** than small elements at smaller screens.
- The relationship between headline and body copy at desktop ≠ the right relationship at mobile.
- **Within components too**: padding shouldn't simply scale with font size. Larger buttons benefit from more generous padding; smaller buttons benefit from tighter padding — not just proportional scaling.

### Avoid ambiguous spacing
- Spacing should clarify which elements belong together.
- The space **between groups** should always be greater than the space **within a group**.
- Applies to: form labels/inputs, article headings, bulleted lists, horizontal component groups.

---

## 4. Designing Text

### Establish a type scale
- Don't pick font sizes ad hoc — define a scale in advance.
- Linear scales don't work. Use a hand-crafted scale or modular scale.
- **Modular scales** (using ratios like 4:5 or 1:1.618): mathematically pure but produces fractional values and often insufficient sizes for UI.
- **Hand-crafted scale** (recommended): e.g. 12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72.
- **Use `px` or `rem` — not `em`**. `em` is relative to parent and breaks your scale in nested elements.

### Use good fonts
- For UI: default to neutral sans-serif. System font stack is a safe fallback.
- **Filter by number of weights**: typefaces with 5+ weights tend to be higher quality. On Google Fonts, filter by 10+ styles.
- **Optimize for legibility**: avoid condensed typefaces with short x-heights for body text.
- **Trust the crowd**: popular fonts are popular for a reason. Sort by popularity to narrow choices.
- Inspect fonts from sites you admire.

### Keep your line length in check
- Optimal reading: **45–75 characters per line**.
- Achieve with `width: 20–35em` (em is relative to font size here, so this is appropriate).
- Even in wide layouts, constrain paragraph width independently of the container.

### Baseline, not center
- When mixing font sizes on the same line, align by **baseline** (the invisible line letters sit on), not by vertical center.
- Vertical center alignment with mixed sizes creates awkward, unbalanced results.

### Line-height is proportional
- Line-height of ~1.5 is a starting point, but it's context-dependent.
- **Wide content needs more line-height** (up to 2): more horizontal travel → harder to find next line.
- **Large text needs less line-height** (as low as 1): eyes don't need as much help at large sizes.
- Rule: line-height and font size are inversely proportional.

### Not every link needs a color
- In link-heavy UIs, blue underlined links everywhere feels overbearing.
- De-emphasize most links with heavier weight or darker color instead.
- Truly ancillary links: no emphasis by default; show underline/color on hover only.

### Align with readability in mind
- Default: **left-align** for the language's reading direction.
- Center-align works for short, independent headlines — not for multi-line text.
- **Right-align numbers** in tables so decimal points are always in the same column.
- Justified text: always enable hyphenation (`hyphens: auto`) to avoid awkward gaps.
- Right-to-left text in heading combos: rewrite content to shorten rather than force alignment.

### Use letter-spacing effectively
- Default: trust the typeface designer and leave it alone.
- **Tighten headlines**: wide-spaced fonts (e.g. Open Sans) used as headlines benefit from reduced letter-spacing to mimic purpose-built headline fonts.
- **Increase for all-caps**: uppercase text loses distinctiveness; wider spacing improves legibility. Don't do the reverse (tight spacing for headlines → all-caps).

---

## 5. Working with Color

### Ditch hex for HSL
- HSL = **Hue** (0–360°, position on color wheel) + **Saturation** (0–100%, colorfulness) + **Lightness** (0–100%, black to white).
- HSL makes visually related colors look related in code. Hex/RGB does not.
- **HSL ≠ HSB**: in HSL, 50% lightness = pure color. In HSB, 100% brightness = pure color only when saturation is 100%.
- Browsers understand HSL natively. Use it as your working color format.

### You need more colors than you think
Five hex codes are not a color palette. You need:
- **Greys**: 8–10 shades. Used for text, backgrounds, panels, inputs. True black looks unnatural — start with very dark grey.
- **Primary color(s)**: 5–10 shades. Determines the "feel" of the site. Ultra-light shades for tinted backgrounds; dark shades for text.
- **Accent colors**: for semantic states (red = destructive, yellow = warning, green = positive, teal/pink = feature highlight). Multiple shades per accent.
- Complex UIs may need 10 colors × 5–10 shades each.

### Define your shades up front
- Don't use CSS preprocessor functions (`lighten`, `darken`) on the fly — you'll end up with 35 barely-different blues.
- **Define a fixed palette before designing.**
- Process:
  1. Pick a **base color** (the one that works as a button background).
  2. Pick the **darkest shade** (text use case) and **lightest shade** (tinted background use case).
  3. Label darkest = 900, base ≈ 500, lightest = 100.
  4. Fill in 700 and 300, then 800, 600, 400, 200.
- For greys: pick darkest (body text color) and lightest (off-white background), then fill in.
- Trust your eyes over math. Tweak saturation as needed. Avoid adding new shades ad hoc.

### Don't let lightness kill your saturation
- In HSL, saturation has less visual impact at very light or very dark values.
- **Increase saturation as lightness moves away from 50%** to keep lighter/darker shades feeling vivid.
- Alternative: **rotate the hue** to change perceived brightness without losing saturation.
  - To make lighter → rotate hue toward nearest bright hue (60°, 180°, or 300°).
  - To make darker → rotate hue toward nearest dark hue (0°, 120°, or 240°).
  - Don't rotate more than 20–30° or it looks like a different color.

### Greys don't have to be grey
- True grey = 0% saturation. But most "greys" in good UIs are lightly saturated.
- **Cool greys**: add a bit of blue saturation.
- **Warm greys**: add a bit of yellow or orange saturation.
- Keep saturation consistent across light and dark grey shades to maintain temperature.

### Accessible doesn't have to mean ugly
- WCAG recommends: normal text (< ~18px) → 4.5:1 contrast. Large text → 3:1.
- On dark colored backgrounds needing white text: the background often needs to be very dark. This can dominate. Solution: **flip the contrast** — use dark colored text on a light colored background.
- For colored text on colored backgrounds: **rotate the hue toward a brighter color** (cyan, magenta, yellow) to increase contrast without going to pure white.

### Don't rely on color alone
- Color-blind users can't distinguish red/green. Always pair color with a secondary signal: icons, labels, patterns, or contrast differences.
- On graphs: use contrast (light/dark) instead of completely different hues.
- Color should support what the design already communicates, never be the sole communication channel.

---

## 6. Creating Depth

### Emulate a light source
- Light comes from above. Elements with top-facing surfaces are lighter; bottom-facing surfaces are darker.
- **Raised elements**: show a lighter top edge (top border or inset box-shadow with slight positive Y offset) + a small dark drop shadow below. Choose lighter color by hand — don't use semi-transparent white (it desaturates).
- **Inset elements** (wells, inputs): lighter bottom edge + small dark inset box-shadow with slight positive Y offset at top.
- Don't go overboard chasing photo-realism — a little depth signal is enough.

### Use shadows to convey elevation
- Small, tight blur radius → slightly raised (buttons).
- Medium blur radius → further above UI (dropdowns).
- Large blur radius → captures attention (modals).
- **Define a 5-level shadow system** (like a design token scale). Start with smallest and largest; fill in linearly.
- **Interactive use**: increase shadow when user picks up a draggable item (feels like it lifts). Decrease/remove shadow when button is pressed (feels like it sinks).

### Shadows can have two parts
- Professional shadows often combine two layers:
  1. **Large, soft, offset shadow**: simulates direct light source (considerable vertical offset, large blur, low opacity).
  2. **Small, tight, darker shadow**: simulates the area directly under the element where ambient light can't reach (less offset, small blur, higher opacity).
- At higher elevations, the tight under-shadow should fade out (ambient light reaches more easily).

### Even flat designs can have depth
- **Color**: lighter elements feel closer; darker elements feel further away. Use this to fake raised/inset elements without shadows.
- **Solid shadows**: short vertical offset, zero blur radius — flat but gives a card or button a pop off the page.

### Overlap elements to create layers
- Cards that cross the boundary between two background sections feel layered.
- Elements taller than their parent (overflowing both sides) create depth.
- **Overlapping images**: give them an "invisible border" matching the background color so they don't visually clash.

---

## 7. Working with Images

### Use good photos
- Bad photography ruins a design regardless of everything else.
- Use a professional photographer for specific needs; use quality stock photography (Unsplash, paid stock) for generic needs.
- Never design with placeholder images and plan to swap in phone photos later. It doesn't work.

### Text needs consistent contrast
- Photos have dynamic light/dark areas. White text gets lost in light areas; dark text in dark areas.
- Solutions:
  1. **Overlay**: semi-transparent black (helps light text) or white (helps dark text).
  2. **Lower image contrast** (then adjust brightness to compensate).
  3. **Colorize the image**: lower contrast → desaturate → add solid fill in "multiply" blend mode.
  4. **Text shadow**: large blur radius, no offset. Looks like a glow. Increases contrast locally without flattening the whole image.

### Everything has an intended size
- **Don't scale icons up**: SVG icons drawn at 16–24px look chunky and lack detail at 3–4× size. If you need large icons, enclose them in a shaped container with a background color.
- **Don't scale screenshots down**: a full-page screenshot at 30% size makes text illegible. Instead: use a smaller breakpoint layout, use a partial screenshot, or draw a simplified version of the UI.
- **Don't scale icons down**: logos or large icons shrunk to favicon size become mush. Redraw a simplified version at the target size.

### Beware user-uploaded content
- You can't control user images. Protect your layout:
  - **Control shape/size**: use fixed containers, crop to fit with CSS (`background-size: cover` or `object-fit: cover`).
  - **Prevent background bleed**: when image background color matches UI background, use a **subtle inner box shadow** (not a border — borders clash with image colors). Or a semi-transparent inner border.

---

## 8. Finishing Touches

### Supercharge the defaults
- Replace standard bulleted list bullets with icons (checkmarks, arrows, or thematically relevant icons).
- Make blockquote marks large, colored visual elements.
- Style links with colored, thick custom underlines that partially overlap the text.
- Use custom styled checkboxes/radio buttons using brand colors instead of browser defaults.

### Add color with accent borders
- No illustration talent needed. A colored rectangle adds designed polish:
  - Top of a card.
  - Left side of an alert/callout.
  - Active nav item indicator.
  - Short underline beneath a headline.
  - Top of the entire page layout.

### Decorate your backgrounds
- **Change background color**: solid color for section emphasis; slight gradient for energy (use hues no more than ~30° apart for best results).
- **Repeating pattern**: low-contrast pattern (e.g. Hero Patterns). Can also repeat along a single edge only.
- **Simple shape or illustration**: geometric shapes, partial patterns, simplified maps. Keep contrast low.

### Don't overlook empty states
- Empty states are a user's first impression of a feature.
- Include illustration or image, clear call-to-action, and encouraging copy.
- Hide tabs, filters, and other supporting UI that only makes sense with content.
- Treat empty states as a design priority, not an afterthought.

### Use fewer borders
- Borders are one tool for separation, but not the only one. Overuse makes UIs feel cluttered.
- Alternatives:
  - **Box shadow**: outlines without visual weight (best when element differs from background).
  - **Different background colors**: slightly different background on adjacent elements.
  - **Extra spacing**: more separation between groups without any new UI elements.

### Think outside the box
- Challenge default assumptions about how components "should" look.
- **Dropdowns**: don't have to be plain link lists. Use sections, columns, supporting text, icons.
- **Tables**: columns can be merged to introduce hierarchy. Cells can contain images or color-coded values.
- **Radio buttons**: can be styled as selectable cards for important choices.
- Study designs you admire and ask: "What did they do that I never would have thought to do?"

---

## 9. How to Keep Leveling Up

- When you see a design you like, ask: *"What did the designer do here that I wouldn't have thought to do?"*
- **Rebuild interfaces from scratch** without peeking at dev tools. The process of figuring out why your version looks different will teach you more than any tutorial.
- Continually study polished work with a careful eye.

---

## Quick Reference Checklist

When reviewing any UI design, run through these checks:

**Hierarchy**
- [ ] Is the most important element clearly the most prominent?
- [ ] Am I using weight + color — not just size — to signal importance?
- [ ] Can I de-emphasize competing elements instead of adding more emphasis to the hero?

**Spacing**
- [ ] Did I start with too much whitespace and remove, rather than adding from zero?
- [ ] Am I using a defined spacing scale (no arbitrary px values)?
- [ ] Is spacing within groups tighter than spacing between groups?

**Typography**
- [ ] Am I using a defined type scale (px or rem — not em)?
- [ ] Is line length 45–75 characters for paragraphs?
- [ ] Is line-height proportional (shorter for large text, taller for small text)?
- [ ] Are mixed-size texts aligned by baseline, not center?

**Color**
- [ ] Do I have a full pre-defined palette (greys, primary shades, accent shades)?
- [ ] Am I working in HSL?
- [ ] Does color-coded information also use a non-color signal (icon, label, contrast)?
- [ ] Does secondary text on colored backgrounds use a hand-picked color, not white opacity?

**Depth**
- [ ] Do shadows have the right blur radius for their intended elevation?
- [ ] Are inset elements (inputs, wells) styled with light bottom edge + dark top inset shadow?
- [ ] Do I have a 5-level shadow system defined?

**Images**
- [ ] Is text on images readable across all areas of the image?
- [ ] Are user-uploaded images cropped to fixed containers?
- [ ] Are icons used at their intended size (not scaled up/down)?

**Finishing**
- [ ] Are empty states designed and not just ignored?
- [ ] Have I used accent borders to add color without needing illustration?
- [ ] Have I replaced any plain defaults (bullets, blockquotes, checkboxes) with styled versions?
- [ ] Have I questioned my assumptions about how components "should" look?