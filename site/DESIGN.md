# CuttingEdge — editorial architecture-studio design

## Direction

Reference selected by nano: https://infinitedesigners.com/.
The reference's actual home page uses full-viewport project photography, a transparent header, light-weight sans-serif type and very little copy over the image. CuttingEdge takes that hierarchy, not the other studio's identity, images or claims.

The shared component foundation is `src/styles/global.css`; the current visual layer and tokens are in `src/styles/editorial.css`, imported after it by `Base.astro`.

## Visual system

- Warm paper `#f6f5f1`, charcoal text `#22261f`, secondary text `#686c63`, subtle olive `#424b3b` and muted bronze `#70654f`. No bright-gold panels.
- Inverse surfaces: charcoal `#171b17`, warm-white headings `#f8f7f1`, secondary text `#b7bbb0`. Used for photo covers, expertise, closing invitation and footer.
- Self-hosted variable **Inter** throughout. Light-weight, tightly tracked display type; readable 400-weight body; small, widely tracked section labels.
- Content maximum 1680px. Desktop gutter scales to 6.5rem. Mobile gutter 1.4rem, or 1.1rem below 380px.
- Space, image proportions and fine rules establish hierarchy. No decorative cards, badges or invented statistics.

## Home

1. Full-bleed photographic cover with a short centered headline and a quiet portfolio link.
2. Three existing project images: Hospitality Collection, Johannes Obrecht and Restaurant Looks. Captions link to the corresponding project, and retain photography credit where provided by the content.
3. Previous/next buttons and arrow keys change the cover photograph and caption together. **No automatic slideshow or hero video.** Controls are hidden without JavaScript; the first image and portfolio links remain usable.
4. Existing studio copy moves below the cover, with a two-column editorial introduction.
5. An asymmetric, four-project image gallery, using the existing featured projects.
6. Numbered design/documentation/build disciplines on a charcoal surface.
7. Existing sketch-to-visualisation comparison and process copy.
8. Plain charcoal invitation to enquire, with working WhatsApp and contact links.

## Shared pages

- Header: transparent and white over home/project photography; paper and charcoal on inner pages or after scrolling. Existing logo, four navigation links, language switch and contact action remain.
- Mobile: full-height navigation, focus moved into the menu, Escape returns focus to the opener. Existing WhatsApp/call/enquiry bar remains.
- Projects: two-column photography with restrained sector filters; one column on small screens. All project content and routes are preserved.
- Project: large image cover, clear facts and narrative, existing keyboard-operable image dialog.
- Contact: paper form panel, clear progress, accessible errors and unchanged validation logic. Preview explicitly states that the form does not send; WhatsApp/email remain available.
- EN and NL are real static pages. Language switch preserves the counterpart page.
- Preview remains public without a password and noindex. Production `cuttingedge.world` is not changed by publishing the preview.

## Motion and accessibility

- Manual image crossfade, modest reveal and hover transitions; no autoplay on the home page.
- `prefers-reduced-motion` removes animations and smooth scrolling.
- Existing skip link, heading hierarchy, descriptive bilingual image alternatives, keyboard interaction and visible focus states remain.
- Touch controls are at least 44px. No third-party fonts, trackers or UI dependencies are introduced.

## Checks

- Build: `PREVIEW=1 PREVIEW_SITE=https://edge.oopuo.nl PREVIEW_BASE=/ npm run build -- --outDir dist-edge`.
- Existing `tests/crawl.mjs`: all EN/NL pages, internal links, assets, metadata, browser errors and third-party requests.
- `tests/editorial.mjs`: preview-safe cover controls, keyboard interactions, gallery, filters, menu, no-JS fallback and layout at 360, 390, 768, 1280, 1440 and 1920px. It never sends an enquiry.
- `tests/e2e.mjs` is the production/PHP integration suite. Video controls are exercised on the Restaurant Looks case study; the home cover is checked as a manual, non-autoplay surface. Full PHP delivery is outside the static-preview acceptance check.
