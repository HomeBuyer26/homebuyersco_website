# Home Buyers CO

Replacement website for Home Buyers CO. The source builds to a static site and needs Node.js 22 or later. There are no npm dependencies.

```sh
node scripts/build.mjs
node --test scripts/site.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8765/ to review locally.

## Private Cloudflare review

Use the separate Home Buyers CO Cloudflare account and project. For Cloudflare Pages the build command is `node scripts/build.mjs` and the output directory is `dist`. The repository’s `main` branch contains the site code. Disable production auto-deploys and use a review branch for the preview. Before building the review branch, enable Cloudflare Access for the preview hostnames and allow only the approved reviewers. Check the branch alias and immutable deployment URL in a signed-out session. Unauthenticated viewers should see the access gate. Keep the production `pages.dev` hostname free of the review build and leave custom domains and DNS alone. The repository is public, so keep credentials, private photos and personal data outside it.

[Cloudflare Pages preview access](https://developers.cloudflare.com/pages/configuration/preview-deployments/#customize-preview-deployments-access)

## Inquiries

The contact page uses the existing published business phone and inbox. Its form builds an email draft on the visitor’s device. The visitor reviews and sends it through their email app. The site has no submission endpoint, database, or email service connection.

To enable server-side submissions, connect the Home Buyers CO Supabase project and confirm the lead destination and retention requirements. Use a server-only database credential, private lead storage with row-level security and no public read or insert permissions, and server-side validation and abuse protection. Add Resend notifications after the sender and recipient are verified. Confirm database persistence separately from notification delivery before enabling the submit button.

## Add a verified purchase

Add approved local photos under `public/assets/` and list each property in `content/properties.json`. Required fields are `title`, `location`, `description`, `image` (for example `/assets/property-name.webp`), `alt`, `source`, and `verification`. Use only public source URLs or non-sensitive source references. Keep addresses and seller information private unless approved for publication. Record who confirmed that Chris purchased the property in a private source record and use only a non-sensitive reference in this public repository.

## Source audit

| Source | Recovered | Status |
| --- | --- | --- |
| [Live homepage](https://homebuyersco.com/) | Company identity, as-is property sales and general cash offer process | Retained the indexed URL and rewrote the copy |
| [Live Sell Your Home page](https://homebuyersco.com/sell-your-home/) | Seller questions, eligible property types, `855-936-0175` and `info@homebuyersco.com` | Retained the page URL and indexed public contact details |
| Live page source, robots file, sitemap and image search | Direct retrieval failed in the working environment. Image search produced no matching source images. | Other legacy URLs and purchase photography remain unverified |
| [A Footage of a Beautiful House](https://www.pexels.com/video/a-footage-of-a-beautiful-house-5072388/) by Curtis Adams | Homepage background footage and still frame | [Pexels license](https://www.pexels.com/license/). Preview footage |
| [Charming Traditional House with Front Porch and Garden](https://www.pexels.com/photo/charming-traditional-house-with-front-porch-and-garden-34625611/) by Makayla Asuncion | Property types section photography | [Pexels license](https://www.pexels.com/license/). Preview photograph |
| [El Cielito Springs, Santa Barbara](https://commons.wikimedia.org/wiki/File:El_Cielito_Springs,_Santa_Barbara_by_Michael_E._Arth_-_Before_%26_After.jpg) by Michael E. Arth | Before and after of the same property, cropped into two files | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Credited preview example, excluded from Chris’s purchase showcase |
| Home Buyers CO roofline logo concept | Custom wordmark and architectural mark developed for this preview | Original site artwork could not be retrieved for comparison |

The public indexed copy was used to verify what the business publishes. Testimonials, transaction counts, nationwide coverage, turnaround times, cost figures and guarantees were left out pending verification.
