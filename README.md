# Pharmachrome – SEO and usability update

This revision incorporates the requested removal of homepage quick access and related-tool recommendations, based on the prior SEO update and supplied Calculator.zip. The original color palette, layout, navigation, 13 calculator categories, 57 calculator definitions, unit conversion tables, molecular formula parser, worked examples, and local pin storage key are retained. All 13 files in js/calculators/ are unchanged. No account, analytics tracker, or server is introduced.

## Deploy to the existing GitHub Pages site

1. Back up the existing branch or clone the repository.
2. Extract this ZIP into a temporary folder.
3. Copy the **contents** of the extracted folder into the repository root (where the old index.html is). Include hidden files, particularly .nojekyll. Do not replace the repository's .git folder.
4. Review the changes in GitHub Desktop or Git. Confirm that graph/index.html and the complete assets/release-… directory are included, not only the root index.html. The release directory contains the matching JavaScript and CSS; do not omit it. Commit and push to the branch used by GitHub Pages. If Pages uses another branch or folder, copy the files into that publishing source instead.
5. Wait for the GitHub Pages deployment to finish, then inspect:
   - https://pharmachrome.github.io/
   - https://pharmachrome.github.io/calculators/
   - https://pharmachrome.github.io/calc/fundamental/molarity/
   - https://pharmachrome.github.io/units/
   - https://pharmachrome.github.io/mw/
   - https://pharmachrome.github.io/drug-sheets/
   - https://pharmachrome.github.io/graph/
   - https://pharmachrome.github.io/sitemap.xml
   - https://pharmachrome.github.io/robots.txt
6. After deployment, refresh with Ctrl+F5 (or open a private window). The Graph paper generator should appear as the fifth homepage card; open it, refresh /graph/ directly, and verify that the page still loads. If GitHub serves 404, check the publishing branch/folder and deployment status.
7. Test the original bookmark URL without a trailing slash, for example /calc/fundamental/molarity. GitHub Pages normally redirects a directory to its slash URL. Confirm the final response is HTTP 200 in your deployment, and that a nonexistent path returns 404.

The ZIP is already built, so no npm installation or build command is required for this deployment. It does not contain the old .git directory, repository history, or private credentials. The original license and supplied formula workbook are retained.

## Future edits and local testing

Use Node.js 22 or newer. No package dependencies are required for the static build.

```sh
npm run build
npm run check
python -m http.server 8000
```

Open http://localhost:8000/. Do not open index.html as a local file; the existing application uses root-relative module imports.

- Edit calculator definitions in js/calculators/ and categories in js/core/categories.js as before.
- Shared titles, descriptions, canonical URLs and page copy are in js/core/site-content.js.
- Update CALCULATOR_COUNT and the calculator index metadata in site-content.js if adding/removing calculators.
- Edit scripts/build.mjs if changing the generated HTML shell; edit the section modules for interactive UI.
- Regenerate pages after changing source content and commit both source and generated files, including the new assets/release-… directory. Each generated HTML page references the same content-hashed JS/CSS release to avoid mixing old cached scripts with new pages. Older deployed release directories may be retained for previously cached HTML.
- scripts/check.mjs verifies routes, static metadata, links, and a few representative numerical results.

## SEO changes

The original site served a copy of its homepage from 404.html for deep routes. A crawler may encounter HTTP 404 even when the JavaScript later displays a valid calculator. This version creates 63 independent directory-index HTML pages: 57 calculators plus Home, Calculators, Unit converter, Molecular weight, Drug sheets and Graph paper.

Each calculator now has a distinct title and meta description, canonical directory URL, crawlable formula, variables, worked examples, breadcrumb navigation and structured data. Homepage has WebSite structured data. The existing search verification meta tag is preserved. All pages include an accurate sitemap; robots.txt allows crawling and advertises that sitemap. The actual error page is noindex. No false ratings, guarantees, or fabricated medical credentials were added.

Google determines what it indexes and may rewrite search titles/descriptions. No ranking or click increase is guaranteed.

## Usability improvements

- Home provides the five main tools and pharmacy calculation reference description; quick access has been removed.
- Search calculator titles, expanded names, descriptions and categories; show match counts and a no-match state. Existing category groups and pins are retained and pin state now updates in both lists.
- Breadcrumb navigation remains above calculators; the Related tools section has been removed.
- Unit converter and molecular-weight instructions are retained without calculator recommendations.
- Swap button in the unit converter. Tiny nonzero results are displayed in scientific notation rather than rounded to zero (the original conversion factors are unchanged).
- Molecular-weight examples can be entered with one click.
- Improved form labels, live result feedback and local pin-storage handling.
- Educational/reference-use disclaimer; no claim that these calculations are clinically validated.

## Drug sheet generator

The fourth homepage tool is based on the supplied pharmacology study-sheet reference and HTML generator. Enter your own verified drug information, save multiple sheets, search, edit, duplicate or delete them, and download either a blank A4 template, a single saved sheet, or a combined PDF. Longer notes continue onto additional A4 pages instead of being silently clipped. The PDF is rendered as high-resolution page images (approximately 216 dpi), so its text is not individually selectable, but the editable notes remain available in the browser. JSON backup export/import provides an editable copy and can transfer notes between browsers. All processing is local: no automatic drug data lookup, AI generation, database, patient data collection, or external PDF library.

The generator preserves the storage key used by the supplied HTML on the same origin. A standalone local HTML file and your published domain have different storage, so existing standalone notes are not automatically transferred. Do not enter confidential patient data. Medication information remains user-entered and must be independently verified.

## Graph paper and scientific chart generator

The fifth homepage tool, /graph/, provides linear X/Y scatter or connected line graphs, base-10 log–log, semi-log X and semi-log Y, bar graphs, histograms, pie charts, calibration curves (unweighted least-squares regression), and box and whisker plots. Three initial rows are provided; up to 500 rows can be added. Data-entry fields adapt to the selected chart. Compatible charts share the same temporary data; unrelated data layouts retain separate temporary drafts while navigating within the tab. No data is uploaded.

The linear graph starts at (0,0) with 0–10 axes. Its automatic range ends at the next whole integer strictly above the largest input once it exceeds ten. Manual ranges remain optional. Decimal points are accurately positioned and numeric axis endpoints remain unchanged in exports. Incomplete, invalid and out-of-range data prevent export. Negative coordinates are invalid for the original first-quadrant graph; log axes require strictly positive data. Other scientific chart inputs accept finite values of nonzero magnitude 1e-12 through 1e12 where appropriate. Pie and categorical charts support up to 12 distinct categories or groups. Histograms use equal-width bins (automatic Sturges' rule or 1–30 manual bins); frequencies are counts, with the final bin including its upper endpoint. Pie shares use the entered nonnegative values and require a positive total. Calibration regression requires at least two distinct X values and displays the slope, intercept, R² and sample count; R² is undefined for constant Y. A fitted line does not establish analytical-method validity. Box plots use linearly interpolated quartiles and Tukey 1.5 IQR whiskers, requiring at least four observations per group, and mark outliers separately. Log plots support up to 12 decades per axis.

### Pharmacy-specific graph modes

The Graph type menu now contains 26 modes: the original nine general charts plus 17 pharmacy-specific modes. The groups are based on common pharmaceutics, drug-delivery and biopharmaceutics coursework and research workflows; they do not claim approval or exact mapping to every university's curriculum.

**Drug release kinetics:** Enter time and cumulative percent of the total releasable drug amount (100% represents M-infinity, not necessarily the last observed sample). Compatible release modes share one raw data table:

| Mode | X | Y |
|---|---|---|
| Dissolution profile | Time | Cumulative release (%) |
| Zero order | Time | Cumulative release (%) |
| First order | Time | log10(100 - release %) |
| Higuchi | Square root of time | Cumulative release (%) |
| Korsmeyer–Peppas | log10(time) | log10(release fraction) |
| Hixson–Crowell | Time | cube root(100) minus cube root(100 - release %) |
| Weibull (zero lag) | log10(time) | log10[-ln(1 - release fraction)] |

The zero-, first-order, Higuchi, Korsmeyer–Peppas, Hixson–Crowell and Weibull modes fit a free-intercept, unweighted linear least-squares model once there are at least three distinct eligible X values; fewer eligible values produce a clearly labelled plot without a fitted line. The fit equation, R² on fitted coordinates, number of observations and relevant constants are reported. First order excludes 100% release; Korsmeyer–Peppas excludes nonpositive time and release outside 0 < F <= 0.60; Weibull excludes nonpositive time and F at 0 or 1. Exclusions are counted and reported. R² from different response transformations is not a direct model-comparison criterion, and fit alone does not establish the release mechanism.

**Biopharmaceutics and pharmacokinetics:** Plasma concentration–time (observed Cmax, earliest Tmax and linear-trapezoidal AUC over the entered observation interval, without extrapolation); terminal log concentration (requires user-selected terminal points), urinary excretion rate versus collection midpoint (enter average rates), sigma-minus (provide externally established total Ae-infinity), Wagner–Nelson (requires observed baseline (0,0), one-compartment first-order elimination assumptions, independently supplied ke and AUC0-infinity), IVIVC (matched percentages of dissolved and absorbed drug; exploratory regression only), observed Michaelis–Menten concentration–rate plot and Lineweaver–Burk reciprocal fit (Vmax and Km when positive estimates are supported). Raw rate data are shared between the latter two charts. Reciprocal linearization is not direct nonlinear fitting. Terminal/urinary fits report apparent elimination rate and half-life only for a negative slope; these plots do not estimate a patient's dose or validate a pharmacokinetic model.

**Drug delivery characterization:** Steady-state permeation slope (enter cumulative permeated amount per unit area for the selected linear region) and cumulative particle-size distribution (diameter on log axis; D10/D50/D90 and span estimated by interpolation in log diameter using one consistent undersize basis; no extrapolation). General scatter, bar, line and histogram modes remain suitable for other laboratory measurements.

New chart inputs are validated for nonnegative finite values, with nonzero magnitude from 1e-12 through 1e12; normalized percentages must be in 0–100, positive values are required where logarithms or reciprocals demand them, and cumulative-profile methods reject duplicate times or diameters. Ineligible release and reciprocal observations are explicitly counted; invalid entries prevent export. Wagner–Nelson plots flag decreasing estimates or values beyond 100% rather than silently smoothing or clipping them. All calculations are performed locally for educational/research use. Model assumptions, data selection, units, laboratory validity and estimates require independent verification.

Method references are linked on the graph page: [PCI B.Pharm syllabus](https://www.pci.nic.in/pdf/Syllabus_B_Pharm.pdf), [PCI M.Pharm syllabus](https://www.pci.nic.in/pdf/Syllabus_M_Pharm.pdf), [release kinetics review](https://www.mdpi.com/1999-4923/13/10/1703), [Korsmeyer–Peppas range](https://pmc.ncbi.nlm.nih.gov/articles/PMC7468471/), [Wagner–Nelson assumptions](https://pmc.ncbi.nlm.nih.gov/articles/PMC4779109/), [FDA IVIVC guidance](https://www.fda.gov/media/70939/download), [permeation flux](https://pmc.ncbi.nlm.nih.gov/articles/PMC3881672/), [reciprocal kinetics](https://pmc.ncbi.nlm.nih.gov/articles/PMC7604385/) and [particle percentiles](https://pmc.ncbi.nlm.nih.gov/articles/PMC10610132/).

### Full-page export

PDF and SVG use A4 portrait (210 × 297 mm) within a 10 mm print-safe area. The original graph-only preview and SVG retain exact metric geometry: 1/5/10 mm ruling on ordinary linear axes, base-10 subdivision spacing on logarithmic axes. The default PDF preserves the original physical metric geometry and aspect ratio, including the exact 1/5/10 mm linear ruling. Choose Fit A4 proportionally to enlarge the chart using one common factor along both axes: the grid, ticks, observations and fitted lines keep the original shape, but their absolute physical sizes increase. Actual physical axis scales are printed in the header. No PDF option stretches the axes independently. Both PDF layouts omit the calibration square and bring axis titles closer to numbers. The full A4 PDF preview shows the selected PDF layout; the SVG remains true-scale with its original calibration square. Conventional pie, bar, histogram and box plots retain their established chart/legend geometry. Chart shapes, paths, points and standard Latin labels are vector-based; unsupported script labels use rasterized labels only.

PDF sets PrintScaling to None, but readers and printers may override this preference. Print on A4 at Actual size / 100% with scaling disabled. For exact metric output, verify the stated print dimensions with a ruler (the SVG also includes a 20 × 20 mm check square). Printer mechanics and settings can change the physical result. The compact on-screen preview is responsive and not physically calibrated.

## Scientific calculator
The standalone scientific keypad at `/scientific-calculator/` supports arithmetic with parentheses and operator precedence, powers and roots, factorials, percentage and remainder, base-10 and natural logarithms, exponentials, scientific notation, constants, trigonometry in degrees or radians, previous answers and memory. The adjacent selector explains all 52 controls with examples. Its real-number evaluator uses a bounded parser, not executable expressions. It is included on the homepage, in both navigation systems and in the generated sitemap.

## Search Console baseline and next steps

Data: 29 Sep – 28 Dec 2026, Web search, uploaded Chart.csv.
- Impressions: 580
- Clicks: 6
- CTR: 1.03%
- Impression-weighted average position: 10.59
- The Pages.csv lists the homepage with 580 impressions and 6 clicks; the calculator index, unit converter and molecular weight each have only 2 impressions and no clicks. Page-level and property-level impressions are aggregated differently, so their sums need not match.
- The reported queries show no clicks; some clicks lack a visible query because of Search Console's reporting limits.
- The terms “pharma calculator” (15 impressions, position 9.33), “pharmaceutical calculations” (6, 11.17), “pharmacy+calculator” (5, 5.4), and “pharmacist calculator” (5, 11.4) are relevant. “Pharmaceutical calculation software free download” has 25 impressions, but targets a different intent; do not promise a downloadable program unless one exists.
- Mobile: 308 impressions, 2 clicks (0.65% CTR); desktop: 269 impressions, 2 clicks (0.74% CTR). Tablet results have only 3 impressions, too few to interpret.

After publishing:
1. Submit https://pharmachrome.github.io/sitemap.xml under Indexing > Sitemaps in Google Search Console.
2. Inspect the homepage, calculator index, molarity, normality and molecular-weight pages with URL Inspection. Test live URLs and request indexing for priority pages when appropriate.
3. Check the Pages indexing report for HTTP errors, duplicate canonicals and crawled/discovered but not indexed pages. Confirm the crawlable HTML contains the actual calculator-specific content.
4. Test mobile and desktop in PageSpeed Insights, and verify all important workflows in a real browser. The package uses existing Google Fonts and KaTeX dependencies.
5. Compare the next 28 days and then 90 days to the baseline: clicks, impressions, CTR, average position, number of indexed calculator URLs and device/query-level performance. Small samples fluctuate; compare longer windows before drawing conclusions.
6. Improve content gradually: add verifiable authoritative references and review dates to each clinical formula, and identify the actual qualified reviewer. Do not publish unsupported claims of accuracy. For long-tail search, prioritize specific calculator pages (molarity, normality, dilution, percent concentration, molecular weight and unit conversion) rather than keyword stuffing.

Official guidance:
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/crawling/docs/troubleshooting/http-status-codes
- https://developers.google.com/search/help/site-appearance-faq

## Validation and limitations

- Static generation and dependency-free checks passed for all 63 pages, including canonical URLs, unique titles/descriptions, H1, internal links, sitemap and 57 calculator definitions.
- A local HTTP server returned 200 for all 63 routes and redirected the old no-trailing-slash molarity URL.
- Representative molarity, molecular-weight and unit conversion numerical tests passed.
- All original calculator definition files were compared byte-for-byte and preserved.
- The drug sheet data model, backup round trip, wrapping, long-note pagination and PDF structure passed regression checks. Blank, filled and overflow A4 PDFs were generated with a local canvas test backend, opened and visually inspected. Full interactive cross-browser/mobile testing could not be completed because the local Chromium executable was unavailable. The package is not deployed to the live site; verify deployment and interactive features before promoting it.
- The graph regression checks verify every 1 mm line position and tier, axes, numeric inputs and vector export geometry. The fixed-origin and automatic scaling regression checks verify exactly 101 vertical and 101 horizontal lines in the initial graph, and the physical spacing at expanded ranges, with no duplicate grid segments, and a single zero label. The 17 pharmaceutical chart modes are also tested against synthetic observations with known parameters, excluded-domain cases, PK AUC arithmetic and vector A4 export. Type switching and compatible data reuse are tested with a document double. Physical printer accuracy and full interactive browser testing remain unverified.
- This is an SEO and usability revision, not a validation of clinical formula accuracy. Clinical examples, constants and solver implementations require independent domain review before clinical use.
