# Property photos and listing information

## Recommended photo format

Use **4:3 landscape** (width × height) for listing cards, the inline gallery, saved homes and comparisons. A 3:4 image is portrait. There is no single required ratio across portals. Upload guidance and the crop buyers see are separate design decisions.

- [Zillow’s upload guidance](https://zillow.zendesk.com/hc/en-us/articles/204023310-Photo-uploading-tips) suggests 1536 × 1152 px.
- [realestate.com.au’s residential requirements](https://help.realestate.com.au/hc/en-us/articles/115002640946-Image-and-video-requirements-for-realestate-com-au-listings) recommend 2000 × 1500 px and accept several other ratios.
- [REA’s commercial guidance](https://help.realestate.com.au/hc/en-us/articles/115005865903-Image-requirements-for-realcommercial-com-au) illustrates the distinction between source and display. It recommends a 3:2 source and crops results to 4:3.

For ingatlan1, aim for a 2000 × 1500 px or larger landscape source. Keep the original and let sellers preview the cover crop. A consistent 4:3 grid keeps more vertical context than 16:9, including floor and ceiling, while leaving room beside a listing for its price and key facts. Use the original proportions for future floor plans so dimensions stay legible.

| Use | Suggested output | Reason |
| --- | --- | --- |
| Thumbnails | 160 × 120 | Roughly twice the largest thumbnail width |
| Typical three-column card | 800 × 600 | Crisp at about 380 CSS pixels on a 2× display |
| Two-column card | 1200 × 900 | Covers the wider two-result layout |
| Detail gallery | 1600 × 1200 or 2000 × 1500 | Covers full-width tablets and the desktop split view |

These output sizes are a production recommendation. The existing 21 local demo photos are 1200 × 850 px. Their 4:3 frame trims about 5.6% of the width in total. The prototype uses the existing files, with no upscaling or replacement assets.

## What to show a Hungarian buyer

| Reference | Information buyers can check | Decision for this prototype |
| --- | --- | --- |
| [ingatlan.com, Lágymányos](https://ingatlan.com/xi-ker/elado%2Blakas/tegla-lakas/35185303) | Orientation, condition, construction year, building levels, accessibility, heating, parking and common charges | Show Hungarian labels, separate utilities from common charges, and keep the total visible in Lea’s pane. |
| [Redfin, Seattle](https://www.redfin.com/WA/Seattle/14327-Burke-Ave-N-98133/home/102663) | Construction year, parking and past sales | Show original and current asking prices with time on market. A completed sale needs a separate verified source. |
| [Zoopla, London](https://www.zoopla.co.uk/for-sale/details/73922553/) | Floor plan, energy performance and recurring fees | Include energy data and recurring costs. A floor plan should come from the seller. |
| [Ask Redfin](https://www.redfin.com/news/wp-content/uploads/2025/06/2024-03-07_Introducing_Ask_Redfin_an_AI_Powered_Tool_to_1061.pdf) | Listing-specific questions | Keep follow-ups in the same search conversation. Identify the property in each reply and acknowledge unknown facts. |

All values on ingatlan1 are fictitious examples. No listing values or images were imported from these portals.

## Next steps in order

1. **Validate the listing data.** Give each fact a source and last-updated date. Distinguish missing information from an explicit “no”. Show which costs are included, and flag unverified price changes and availability.
2. **Add floor plans and commute comparisons.** Let buyers switch between photos and a seller-provided plan inline. Compare door-to-door travel to a chosen destination across saved homes, with travel mode and departure time.
3. **Make conversations durable with consent.** Offer an explicit save action under the buyer’s account. Include rename, delete and resume controls. Keep the current temporary mode available. Use real listing IDs and verified field values when answering questions.
4. **Connect alerts to changes.** Notify buyers when a home enters their budget, a saved listing changes price or a new listing matches. Deduplicate reposts and show why each match was sent.
