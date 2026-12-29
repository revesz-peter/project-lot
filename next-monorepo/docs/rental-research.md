# Rental search and listing design for ingatlan1

A renter needs to know whether a home fits their monthly budget, whether they can afford to move in, and whether the lease fits their plans. The main search keeps the Eladó / Kiadó choice visible. More detailed questions belong in the filters, comparison and listing editor.

## Reference findings and decisions

| Reference | What matters for renters | Decision for ingatlan1 |
| --- | --- | --- |
| [Zoopla rental search](https://help.zoopla.co.uk/hc/en-gb/articles/360006053137-How-do-I-tailor-my-rental-searches) | Pet policies, furnishings and bills can narrow a search alongside location and travel. | Let a Hungarian sentence set several filters. Show the resulting criteria so the renter can correct them. Keep map and travel controls accessible. |
| [Rightmove filters](https://faq.rightmove.co.uk/support/solutions/articles/7000100591-how-to-use-the-search-filters-to-find-properties-to-rent) | Partly furnished homes are a distinct option. The date a renter needs a home matters. | Use three furnishing states. Match homes available on or before the requested day. |
| [Realtor.com availability](https://www.realtor.com/homemade/timing-is-everything-when-renting-a-new-home-realtor-coms-move-in-date-filter-makes-it-easier/) | A move-in deadline can rule out an otherwise suitable apartment. | Store availability separately from Hamarosan. The status describes the ad and the date describes the lease. A deadline alone cannot guarantee a landlord will hold a vacant home. |
| [Zillow rental pricing](https://www.zillow.com/learn/rental-pricing-transparency/) | Base rent can hide recurring charges. Zillow includes mandatory monthly charges in its pricing approach. | Show rent, common charges and estimated utilities separately. Allow a ceiling on rent and another on estimated monthly cost. Utility use can vary, so avoid promising a fixed total. |
| [Hungarian listing example](https://ingatlan.com/35595183) and [second example](https://ingatlan.com/35658302) | Local listings express prices in Ft per month and describe terms such as common charges, minimum duration and pet policy. | Use Ft/hó, months of deposit and minimum months. Calculate the deposit in Ft alongside the first payment. These examples inform the fields and do not establish market averages. |
| [idealista saved searches](https://www.idealista.com/aplicaciones) | Renters revisit map searches and want to know what changed. | Save criteria and previously seen listing IDs. Count new matching homes when the catalogue is viewed again. |
| [Redfin landlord tools](https://www.redfin.com/news/wp-content/uploads/2025/06/2024-10-15_Redfin_Expands_Free_Rental_Tools_1193.pdf#page=1) | Owners can create a rental listing with photos and description and manage interest. | Reuse the editor, photo tools and preview. Add lease terms, a local inquiry and pause controls. Screening and application handling would require a separate service. |
| [Hemnet premarket listings](https://www.hemnet.se/annonsera-bostad) | Sellers can present homes before a full launch. This is a sales reference. | Retain the existing early listing status without treating it as proof of availability. |

## Worked search

Enter **Kiadó lakás Budán 250 ezerig, kisállattal**. The sample in Lágymányos fits the rent limit. Its 245,000 Ft rent plus 15,200 Ft common charge and 18,600 Ft utilities gives an estimated 278,800 Ft per month. A 270,000 Ft total budget excludes it. Two months of deposit plus first rent requires 735,000 Ft. That figure excludes moving costs, agent fees and any other upfront charges.

## Verification and release priorities

1. Save a search up to 200,000 Ft. Publish a 180,000 Ft apartment from **Ingatlan kiadása**. Verify one new match, save an inquiry, check the landlord overview and pause the ad. The result should disappear.
2. Compare saved rentals at narrow and wide screen sizes. Check both monthly and move-in costs. Convert a sale listing and check that its former price in millions is cleared before a monthly figure is entered.
3. Before public launch, replace the eight illustrative rentals and browser storage with owner-authorized inventory and private messaging. Separate accounts should be tested for data isolation. Add opt-in alert delivery and expiry checks for stale availability.
4. Collect whether charges are included, unknown or separately payable. The prototype uses numeric estimates, so owners must enter costs carefully and avoid double counting. Next test how often renters revise their budget after seeing the total. Measure completed inquiries and the share of listings with verified cost breakdowns.

The prototype keeps alerts and inquiries in the local browser. It sends no email and processes no applications, contracts or payments. Travel times and noise levels are illustrative.
