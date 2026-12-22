# Website update (Dec 2026)

## Home page animation (new)
- The photo on Home is replaced by an animation drawn in code (`assets/js/hero.js`), cycling through five scenes, 8 seconds each:
  1. The lab's original picture, with a slow zoom.
  2. Bistable thin shell: a 3D composite shell, coloured by out-of-plane displacement (with a colour bar), is pushed and snaps from one curved shape to the other through an unstable saddle, with a ball moving across the double-well energy curve.
  3. Deployable rover mast: a rover drives in and a coiled composite boom extends a camera mast; the inset shows the cross-section opening.
  4. Solar sail deployment: four booms unfold and stretch a membrane sail around a small satellite.
  5. Reconfigurable lattice: hinged rotating squares that expand (up to about +41% width) and contract.
- Visitors can click the dots to switch. It pauses when scrolled off screen, shows a still frame for people who turn off animations, and falls back to the old photo if JavaScript is off.
- To change the captions, edit the SCENES list near the top of hero.js.

## News & Updates ticker (new)
- On Home, the news scrolls slowly from bottom to top inside a fixed-height box. Hovering pauses it, and a tap or click toggles pause.
- Items dated in the current month get a pulsing red NEW badge and a red side bar automatically. Each item needs `data-date="YYYY-MM"`; add new items at the top of the list in index.html. To keep NEW for longer, change `data-new-months="1"` to 2 or 3.

## Animated logo (new)
- `assets/js/logo-anim.js` redraws the AMSLab logo as vector graphics in the header of every page and moves it as a real mechanism: the "A" is a two-link linkage pinned at the apex, the left foot is a grounded pivot whose gear turns with the link, the right foot slides against the spring-damper, the wave travels through the "A", the "S" cable flexes and the actuator sensor nodes pulse.
- Visitors who turn off animations see the original logo image.

## Team page (compact)
- PI shown as one horizontal card; current members (with their email addresses) and alumni as smaller cards side by side (they stack on phones).
- Gallery is now a slideshow: one photo at a time with left/right arrows, dots, swipe on phones and auto-advance every 5 seconds (pauses on hover). Clicking a photo opens it enlarged in a viewer (arrows or keyboard to move, Esc or click outside to close).

## Research page (compact)
- Quick links at the top (Research Areas, Projects & Facilities, Publications).
- Research areas as four smaller image cards in one row (two per row on phones), with a hover zoom.
- Active projects as cards with a "Funded by" tag, shown beside the Facilities list.
- Publications as a tidy list with a year badge, the title in bold, and the PI's name highlighted in the author list.

- Clicking a research picture opens it enlarged in a viewer (arrows or keyboard to move between pictures, Esc or click outside to close).

## PI, Teaching and Join Us pages (compact)
- PI: profile card with photo, the full email address, buttons (Google Scholar, Download CV) and research-interest tags; then Biography on the left with Experience and Education as timelines on the right.
- Teaching: IIT Kharagpur and ETH Zurich courses as two side-by-side cards.
- Join Us: PhD/MS and Postdoc positions side by side, the no-GATE criteria in a highlighted box, and "How to Apply" as three steps.
- The footer now sits at the bottom of the window on short pages.

## Up / down buttons (new)
- Round buttons at the bottom right of every page jump to the previous or next section.

## Navigation
- Same header on every page: logo + "AMSLab / ME | IIT Kharagpur", linked to Home.
- Menu now: Home, Research, Team, PI, Teaching, Join Us, Contact. Collapses to a "Menu" button on phones.
- New `join.html` page with the open positions (moved from Home). Home has a short "We are hiring" box linking to it.
- Same footer on every page: address, email, Google Scholar, quick links.
- Teaching: empty "Resources: Coming Soon" section hidden (it is commented out in the file, ready to bring back).
- New `404.html` for broken links.

## Search and sharing (SEO)
- Descriptive page titles and meta descriptions on every page; one clear H1 per page.
- Alt text on every image.
- Open Graph tags for link previews (`assets/images/og-image.jpg`), favicon (`favicon.ico`, `assets/images/favicon-32.png`, `apple-touch-icon.png`).
- Structured data (schema.org) for the lab on Home and for the PI on pi.html.
- `sitemap.xml` and `robots.txt` added. Canonical URLs assume https://amslab-iitkgp.github.io/

## Speed
- Pages now use compressed copies in `assets/images/web/` (about 1 MB in total instead of about 22 MB). The original images are untouched.

## Code fixes
- Fixed broken `<p>` tags on Home and PI pages and the extra `</div>` near the carousel.
- `lang="en"` and `charset="utf-8"` on every page; Inter font loads on every page.
- PI page photo and layout now styled (there was no CSS for it before).
- Carousels loop smoothly and stop for visitors who turn off animations.
- External links open safely (`rel="noopener"`).

## Still needed from you (search the files for "TODO")
- ORCID and LinkedIn URLs (footer, in every page).
- 2 to 3 lines describing each research area (research.html).
- DOI links for the publications (research.html).

## After uploading
- Add the site to Google Search Console and submit https://amslab-iitkgp.github.io/sitemap.xml
- Link the site from the IIT KGP faculty page, ME department page, Google Scholar, ORCID and LinkedIn.
- Unused images you could delete: "ChatGPT Image Feb 16...png", head.jpg, lab-logo.png, lab-photo.jpg, p1.jpeg, phd1.png, team2.jpg.
