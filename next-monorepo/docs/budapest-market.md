# Hungary and Budapest housing data and example listings

Snapshot reviewed on 28 December 2026. Data ships with the web app. No scheduled refresh runs.

## Country and municipality map

The [Hungarian Central Statistical Office (KSH) Ingatlanadattár](https://www.ksh.hu/s/ingatlanadattar/terkep) supplies the [county and settlement outlines](https://www.ksh.hu/s/ingatlanadattar/assets/maps_coun-sett.js), [locality identifiers](https://www.ksh.hu/s/ingatlanadattar/assets/teleplist.min.js) and [property transaction data](https://www.ksh.hu/s/ingatlanadattar/inga-data.json). The supplied map series are labelled 2026 for counties and 2023 for municipalities. These are schematic boundaries for orientation. Budapest opens its own district map.

The sale map uses KSH 2025 mean transaction prices per square metre for all residential types, in thousands of forints. The national summary is the median of the county and capital means. Of 3,154 municipalities outside Budapest, 1,918 have a published price. Missing values are grey. [KSH methodology](https://www.ksh.hu/s/ingatlanadattar/modszertan) requires at least three eligible transactions for publication. Sales counts refer to transactions, separate from sample listings.

The asking and rental layers use the 36 non-capital cities in the December apartment tables linked below. Other municipalities remain unpriced on those layers. The days-listed layer retains county values. KSH’s [rental index methodology](https://www.ksh.hu/s/kiserleti-statisztika/kiadvanyok/kshingatlancom-lakberindex-2026-november/modszertan) groups Budapest districts, so the separate rental layer still uses advertised medians. Municipality selections narrow the search regardless of statistical coverage. Names are scoped to counties to distinguish the municipality of Balaton from the lake region.

[Annual KSH prices](../apps/web/lib/ksh-sales.json) cover 2021–2025 for Budapest, its 23 districts and all 19 counties. Price change is the percentage change in the mean sale price per square metre from 2024 to 2025, available in 1,181 municipalities. Comparing changes uses the median of the selected areas’ individual changes. A change in the property mix can affect these figures.

Zoom magnifies the current map level. Selecting a county frames it and loads its municipalities. Escape returns to the full overview and preserves the active layer. In comparison mode, clicks change the set of whole counties or districts, and the search matches any member of that set.

To rebuild, save the three KSH files and both December 22 listing tables locally. From apps/web run the following command using Python and Shapely 2.2. The generator parses the source text without executing downloaded scripts. It joins statistics by KSH code and validates coverage before writing the 19 per-county files and lookup tables. Review the snapshot assertions before refreshing.

```sh
python3 scripts/build-municipalities.py maps_coun-sett.js teleplist.min.js inga-data.json sale.html rent.html
```

## Asking price and rent

The [map data](../apps/web/lib/district-market.ts) uses the 22 December 2026 Négyzetméterárak [sale](https://negyzetmeterarak.hu/statisztika?tipus=lakas&ugylet=elado) and [rental](https://negyzetmeterarak.hu/statisztika?tipus=lakas&ugylet=kiado) tables for apartments. The city row is published separately. Its median advertised sale price was 1,505,860 Ft/m² across 32,424 ads. Median monthly rent was 5,580 Ft/m² across 9,926 ads. Advertised apartments include different building types and conditions.

- Each of 23 districts, 19 counties and the capital has seven observations. The [District I series](https://negyzetmeterarak.hu/statisztika?hely=Budapest+I.+ker%C3%BClet&tipus=lakas&ugylet=elado) illustrates the underlying table. The archived listing series samples every second week from weeks 40 to 52 of 2026. Inventory changes can move a median even if individual prices stay unchanged.
- Multiple areas use the unweighted median of their individual medians at each date. The national overview uses the same convention. Listing counts sum across the chosen areas. Unfiltered Budapest uses the published city row.
- The 50 m² rent estimate multiplies the median rent per m² by 50. Gross yield divides twelve months of median rent per m² by the median asking price per m². This assumes full occupancy and excludes costs, taxes and financing.
- An earlier historical comparison used [KSH Q2 2026](https://www.ksh.hu/s/kiadvanyok/lakaspiaci-arak-lakasarindex-2026-ii-negyedev/). Existing Budapest homes sold for an average close to 1.3 M Ft/m². The time period, property mix and measure differ from the asking-price median.
- The noise, competition, travel time and days listed layers remain illustrative. Search result counts reflect the catalogue.

## Budapest neighbourhoods

The [interactive atlas](../apps/web/lib/budapest-boundaries.json) contains district and neighbourhood polygons in a shared local projection. Paths are simplified at roughly nine metres. Each label sits within its area after subtracting smaller nested polygons. The renderer hides overlapping names at small scales. The neighbourhood selector lists all available names.

The default layers show KSH mean transaction prices per square metre for sales and monthly rent per square metre for rentals. The legend runs from pale lavender to deep violet. Only the selected district shows neighbourhood boundaries. Clicking a district frames it and selecting a neighbourhood narrows the listing search without changing that frame. All map layers use district values in the neighbourhood view. The search result count can differ from the district count.

## Source files

[Street prices](https://www.ksh.hu/s/adatvizualizaciok/ingatlanadattar-utca-terkep/) use KSH Ingatlanadattár, year 2025, all residential types combined. The source [GeoJSON](https://www.ksh.hu/s/adatvizualizaciok/ingatlanadattar-utca-terkep/inga-budapest.json) records the mean in thousands of Ft/m² and number of sales by street and district. Each street with several line segments contributes a single observation per district. The 23 [district files](../apps/web/public/budapest) cover 1,910 district–street pairs. The interactive map loads only the boundary atlas and does not render these street records.

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright) supply boundaries via the [BBBike Budapest extract](https://download.bbbike.org/osm/bbbike/Budapest/). The derived spatial database is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Smaller illustration maps retain the separate credits in the [README](../README.md).

- Intersect level 10 and 11 polygons plus Vérmező park with the level 9 district boundaries. The resulting 222 selectable district parts include shared names, nested areas and parks. They are not a count of distinct official neighbourhoods.
- Clip street geometry to the district, simplify it and transform coordinates into approximate local metres. The archived street grid uses roughly 100 × 100 m cells and the median of distinct street averages sampled along lines crossing each cell.
- Streets can touch multiple neighbourhoods. Their prices and counts refer to the full district segment. Avoid summing neighbourhood counts. A street crossing a boundary can appear in both lists.
- [Ingatlannet District I](https://www.ingatlannet.hu/statisztika/budapest-i-kerulet) lists eight names. Seven have mapped boundaries. Vérmező has no qualifying street observation. [Vároldal](https://www.ingatlannet.hu/statisztika/budapest-i-kerulet/varoldal) has no verified separate polygon in the extract. The UI offers an exact name filter and shows the district outline without inferring local values.
- For an update, verify source dates and units, regenerate all districts together, revisit legend thresholds and adjust the snapshot assertions in the catalogue test.

## Example homes

The [base catalogue](../apps/web/lib/homes.ts), [additional flats](../apps/web/lib/budapest-homes.ts) and [lease terms](../apps/web/lib/rentals.ts) are scenarios. There are 30 sale entries and 27 rental entries. Many intentionally show the same dwelling under different terms. No seller, available unit or contact is represented as real. [Photo sources](../apps/web/public/homes/sources.txt) list the illustrative Unsplash images.

Price ranges reflect district medians with adjustments for size, construction, renovation, floor, outdoor space and location. A [Csepel studio](https://www.zenga.hu/ingatlan/elado-teglalakas-budapest-xxi-kerulet/9270836) and [District VII studio rental](https://ingatlan.com/35656592) informed the lower range. House and holiday-home checks included [Budapest house medians](https://budapest-ingatlanszakerto.hu/budapesti-ingatlanarak), [Érd](https://negyzetmeterarak.hu/statisztika?hely=%C3%89rd&tipus=haz&ugylet=elado), [Balatonfüred](https://negyzetmeterarak.hu/statisztika?hely=Balatonf%C3%BCred&tipus=haz&ugylet=elado) and [Siófok](https://negyzetmeterarak.hu/statisztika?hely=Si%C3%B3fok&tipus=haz&ugylet=elado). Bills, deposits, price reductions, condition and availability are illustrative. The Kőbánya renovation project has no rental counterpart.

## Rebuilding the Budapest detail files

Use the linked BBBike PBF and KSH GeoJSON in a local directory. From `apps/web`, run the [generator](../apps/web/scripts/build-districts.py) with Python 3.13, osmium 4.4 and shapely 2.2. It reads local files only. Check the district counts before replacing the published JSON.

```sh
python3 scripts/build-districts.py Budapest.osm.pbf inga-budapest.json /tmp/budapest-review --atlas /tmp/budapest-boundaries.json
diff lib/budapest-boundaries.json /tmp/budapest-boundaries.json
diff -qr public/budapest /tmp/budapest-review
```
