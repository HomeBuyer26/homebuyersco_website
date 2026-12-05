# Home Buyers CO

Replacement website for Home Buyers CO. The source builds to a static site and needs Node.js 22 or later. There are no npm dependencies.

```sh
node scripts/build.mjs
node --test scripts/*.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8765/ to review locally.

## Cloudflare review link

The current [public review](https://homebuyersco-review.pages.dev/) uses Cloudflare Pages Direct Upload. To prepare another upload, run `REVIEW_NOINDEX=1 REVIEW_DIRECT_UPLOAD=1 node scripts/build.mjs` and zip the contents of `dist` at the archive root. Deploy that ZIP from the existing Pages project. The build includes the signup endpoint and search-indexing directives.

For an automatically deployed review, create a separate Git-integrated Pages project using the settings below.

In the Home Buyers CO Cloudflare account, open **Workers & Pages → Create application → Pages → Import an existing Git repository**. Authorize GitHub for `HomeBuyer26/homebuyersco_website` and use the following build settings.

| Setting | Value |
| --- | --- |
| Project name | `homebuyersco-review`, if available |
| Framework preset | None |
| Branch | `main` |
| Root directory | Leave blank |
| Build command | `node scripts/build.mjs` |
| Output directory | `dist` |
| Environment variable | `REVIEW_NOINDEX=1` |

Use the project's assigned `*.pages.dev` URL to share the build. Anyone with the URL can open it. The review setting asks search engines to skip indexing. Leave Cloudflare Access off for this review and leave custom domains and DNS alone. The signup endpoint is a Pages Function in the same project.

[Cloudflare Pages GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)

## Inquiries

The cash-offer contact page uses the existing published business phone and inbox. Its form builds an email draft on the visitor’s device. The visitor reviews and sends it through their email app.

## Seller prep guide email signup

The homepage and `/seller-resources/` offer a one-time email with the full seller prep guide in a branded HTML layout and a plain-text version. The website shows a signup form and delivers the checklist through email. The signup records consent and delivery acceptance in Supabase. It does not enroll the visitor in a marketing sequence.

1. Create or select the Home Buyers CO Supabase project and run [the signup SQL](supabase/seller-resource-signups.sql) in its SQL Editor. It grants access to the backend role only.
2. In Resend, create an API key with **Sending access**. For a test with no DNS changes, use `onboarding@resend.dev` and the email address on the Resend account. To send to other addresses, verify a separate approved sending domain.
3. In the Cloudflare Pages project, open **Settings → Variables and Secrets**. Add the values to the environment that serves the review link. The primary `pages.dev` project URL uses the Production environment.

| Name | Type | Value |
| --- | --- | --- |
| `SUPABASE_URL` | Text | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Secret | Supabase backend key beginning with `sb_secret_` |
| `RESEND_API_KEY` | Secret | Resend sending API key |
| `RESOURCE_FROM_EMAIL` | Text | `Home Buyers CO <onboarding@resend.dev>` for a test, or an address on the verified sender domain |
| `RESOURCE_SITE_URL` | Text | The assigned HTTPS `pages.dev` review URL |
| `RESOURCE_TEST_EMAIL` | Secret | The inbox on the Resend account. Required when using the shared Resend sender. Set this with a verified sender to keep testing limited to one inbox. |

Redeploy after adding the variables. Use a test inbox you control to verify inbox delivery, the `seller_resource_signups` row, and the guide links. A provider acceptance receipt can be checked in Supabase and Resend. The signup rejects addresses outside the test inbox before contacting either provider. When ready for general signups, switch to a verified sender, clear `RESOURCE_TEST_EMAIL` and redeploy. Keep service keys out of GitHub and client code.

[Pages variables and secrets](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables) · [Supabase API keys](https://supabase.com/docs/guides/api/api-keys) · [Resend sender domains](https://resend.com/docs/dashboard/domains/introduction)

## Add a verified purchase

Add approved local photos under `public/assets/` and list each property in `content/properties.json`. Required fields are `title`, `description`, `image` (for example `/assets/property-name.webp`), `alt`, `source`, `imageSource`, and `verification`. Use only public source URLs or non-sensitive source references. Keep addresses and seller information private unless approved for publication. Record who confirmed that Chris purchased the property in a private source record and use only a non-sensitive reference in this public repository.

The showcase renders the three illustrative entries in `content/showcase-examples.json` until a verified purchase is added. Each photo’s photographer and source are recorded with the example and linked from the site’s Photo credits page.

## Source audit

| Source | Recovered | Status |
| --- | --- | --- |
| [Live homepage](https://homebuyersco.com/) | Company identity, as-is property sales and general cash offer process | Retained the indexed URL and rewrote the copy |
| [Live Sell Your Home page](https://homebuyersco.com/sell-your-home/) | Seller questions, eligible property types, `855-936-0175` and `info@homebuyersco.com` | Retained the page URL and indexed public contact details |
| [Get My Offer](https://homebuyersco.com/get-my-offer/) and [Areas We Serve](https://homebuyersco.com/areas-we-serve/) | Existing offer and service-area links for Texas, Alabama, and Florida | Restored the original URLs and used the existing offer contact workflow |
| [Original homepage purchase gallery](https://homebuyersco.com/) | Seven distinct house exteriors published under “Some Houses We Have Bought” | Original upload URLs and the purchase attribution are recorded in `content/properties.json`. No paired renovation photos were verified |
| [Homepage](https://homebuyersco.com/) and [Sell Your Home](https://homebuyersco.com/sell-your-home/) testimonial sections | Elementor renders the seller quotes and star ratings directly in the page. Several quotes recur across pages, and the homepage shows identical wording under two names | No live review provider or original review links were found. Use the business’s verified review profile or seller-approved original quotes before publishing testimonials |
| [A Footage of a Beautiful House](https://www.pexels.com/video/a-footage-of-a-beautiful-house-5072388/) by Curtis Adams | Homepage background footage and still frame | [Pexels license](https://www.pexels.com/license/). Preview footage edited into an eased forward-and-reverse loop |
| [Original Home Buyers CO logo](https://homebuyersco.com/wp-content/uploads/2025/09/995d2a5a-1400-4a16-af9c-1e002915f22a.png) | Original wordmark paired with the custom house-and-fence mark | The artwork is displayed cropped to the wordmark. The source image is preserved as published |

The public indexed copy was used to verify what the business publishes. Testimonials, transaction counts, nationwide coverage, turnaround times, cost figures and guarantees were left out pending verification.
