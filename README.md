# Home Buyers CO

Replacement website for Home Buyers CO. The source builds to a static site and needs Node.js 22 or later. There are no npm dependencies.

```sh
node scripts/build.mjs
node --test scripts/*.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8765/ to review locally.

## Cloudflare Pages deployment

The live website and the Pages preview use the existing direct-upload project, `homebuyersco-review`. The GitHub Actions [deployment workflow](.github/workflows/cloudflare-pages.yml) tests and builds `main` before publishing `dist` to that project. It also supports **Run workflow** on `main`. The Pages preview sends a noindex header, while the live site can be indexed.

In the repository’s **Settings → Secrets and variables → Actions**, set the `CLOUDFLARE_ACCOUNT_ID` repository variable to the Cloudflare account ID. Set the `CLOUDFLARE_API_TOKEN` repository secret to a token scoped to this Cloudflare account with **Account → Cloudflare Pages → Edit**. The Pages project keeps the mail and database bindings.

[Cloudflare Direct Upload with GitHub Actions](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)

## Inquiries

The cash-offer contact page uses the existing published business phone and inbox. Its form builds an email draft on the visitor’s device. The visitor reviews and sends it through their email app.

## Seller prep guide email signup

The homepage and `/seller-resources/` offer a one-time branded email with practical tips and a signed download link to the full PDF checklist. The signup records consent and delivery acceptance in Supabase. It does not enroll the visitor in a marketing sequence. Rotating `SUPABASE_SECRET_KEY` invalidates previously emailed PDF links.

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

Redeploy after adding the variables. Use a test inbox you control to verify inbox delivery, the `seller_resource_signups` row, and the PDF download. A provider acceptance receipt can be checked in Supabase and Resend. Keep `RESOURCE_TEST_EMAIL` to limit the Pages preview to one inbox. The canonical `homebuyersco.com` website accepts public signups and generates links on that hostname. Keep service keys out of GitHub and client code.

[Pages variables and secrets](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables) · [Supabase API keys](https://supabase.com/docs/guides/api/api-keys) · [Resend sender domains](https://resend.com/docs/dashboard/domains/introduction)

## Website chat and Chris’s Inbox

The Chat button opens a glass email form until AI answers are enabled. Apply [website questions](supabase/website-questions.sql), [Chris’s Inbox](supabase/chris-inbox.sql), and [chat follow-up alerts](supabase/chat-follow-up-alerts.sql), in that order, in the Home Buyers CO Supabase project. The Pages backend uses the existing `SUPABASE_SECRET_KEY` binding for public requests. The owner signs in with the existing Planning account and can add [Chris’s Inbox](https://homebuyersco.com/chris-inbox/) to the iPhone Home Screen.

Set `OPENAI_API_KEY` as an encrypted production secret in the `homebuyersco-review` Pages project. It must come from an API project with billing enabled. The default model is `gpt-5-mini`. When enabled, the assistant uses published website facts and approved public knowledge saved by Chris in Settings. Talk with Chris live and Book a call are offered in that mode.

Email-form submissions enter Chris’s Inbox and are forwarded to his Home Buyers CO Gmail through the existing `RESEND_API_KEY` and `RESOURCE_FROM_EMAIL` bindings. The email uses the visitor’s address as Reply-To. Chris can retry an alert in the inbox if Resend does not confirm acceptance. Chris can also respond in the visitor’s live chat or send an email reply from the inbox. Set the working hours and time zone in Settings before enabling instant bookings. Until then, Book a call sends a callback request to the inbox. Appointments use the Home Buyers CO website calendar and can include a meeting URL. Outlook, automatic Zoom meeting creation, and phone push require separate connections.

## Add a verified purchase

Add approved local photos under `public/assets/` and list each property in `content/properties.json`. Required fields are `title`, `description`, `image` (for example `/assets/property-name.webp`), `alt`, `source`, `imageSource`, and `verification`. Use only public source URLs or non-sensitive source references. Keep addresses and seller information private unless approved for publication. Record who confirmed that Chris purchased the property in a private source record and use only a non-sensitive reference in this public repository.

The showcase renders the three illustrative entries in `content/showcase-examples.json` until a verified purchase is added. Each photo’s photographer and source are recorded with the example and linked from the site’s Photo credits page.

## Source audit

| Source | Recovered | Status |
| --- | --- | --- |
| [Live homepage](https://homebuyersco.com/) | Company identity, as-is property sales and general cash offer process | Retained the indexed URL and rewrote the copy |
| [Live Sell Your Home page](https://homebuyersco.com/sell-your-home/) | Seller questions, eligible property types and the public business inbox | Retained the page URL. Current contact is `(855) 936-0175` and `info@homebuyersco.com` |
| [Get My Offer](https://homebuyersco.com/get-my-offer/) and [Areas We Serve](https://homebuyersco.com/areas-we-serve/) | Existing offer and service-area links for Texas, Alabama, and Florida | Restored the original URLs and used the existing offer contact workflow |
| [Original homepage purchase gallery](https://homebuyersco.com/) | Seven distinct house exteriors published under “Some Houses We Have Bought” | Original upload URLs and the purchase attribution are recorded in `content/properties.json`. No paired renovation photos were verified |
| [Homepage](https://homebuyersco.com/) and [Sell Your Home](https://homebuyersco.com/sell-your-home/) testimonial sections | Elementor renders the seller quotes and star ratings directly in the page. Several quotes recur across pages, and the homepage shows identical wording under two names | No live review provider or original review links were found. Use the business’s verified review profile or seller-approved original quotes before publishing testimonials |
| [Homepage video source](https://www.pexels.com/video/a-footage-of-a-beautiful-house-5072388/) | Homepage background footage and its still frame | [Pexels license](https://www.pexels.com/license/). Footage edited into an eased forward-and-reverse loop |
| [Original Home Buyers CO logo](https://homebuyersco.com/wp-content/uploads/2025/09/995d2a5a-1400-4a16-af9c-1e002915f22a.png) | Original wordmark used in the site header, footer, email, and PDF | The artwork is displayed cropped to the wordmark. The source image is preserved as published |

The public indexed copy was used to verify what the business publishes. Testimonials, transaction counts, nationwide coverage, turnaround times, cost figures and guarantees were left out pending verification.

## Facebook leads from One Stop Social

Apply [the Facebook workspace migration](supabase/planning-facebook-workspace.sql) before deploying the matching dashboard code. Planning keeps the source text, Chris’s edits, the automatic A–F grade, and optional AI findings in Supabase. The offer ceiling is calculated from the entered resale value, repairs, costs, and target profit. An override stays in place when the same Facebook post is delivered again.

For the Royal TSX shortcut, set the Pages production variable `FACEBOOK_VM_HOST` to the VM’s private hostname or private IP. For VM health, generate a dedicated RSA 2048-bit key on the VM and keep its private half in `~/.config/homebuyersco/facebook-vm.key` with mode 600. Set `FACEBOOK_VM_PUBLIC_KEY` to the base64-encoded DER public key from `openssl pkey -in ~/.config/homebuyersco/facebook-vm.key -pubout -outform DER | openssl base64 -A`. Deploy with that configuration and schedule [the signed heartbeat script](scripts/facebook-vm-heartbeat.sh) every five minutes as the account that runs Chrome.

The monitoring page updates lead counts and quality automatically. The enabled-group roster is a dated snapshot from One Stop Social settings. Webhook matches can reveal additional source groups, and scans that produce no delivery are not visible to Planning.

To enable OpenAI enrichment, apply [the enrichment queue migration](supabase/migrations/20261215032526_planning_facebook_enrichment_queue.sql) and set the encrypted Pages production secret `FACEBOOK_ENRICHMENT_OPENAI_API_KEY` before deploying. New leads from every One Stop Social delivery enter the queue regardless of grade. The signed VM heartbeat continues pending work and retries unfinished leads. Saved enrichments are skipped. GPT-6 Luna uses structured output, no reasoning, no paid tools, up to 2,300 listing characters, and up to 650 output tokens. Direct contact details are kept in the lead card and removed from the model input where identified. Confirm the buy box and source for verified comps before incorporating either into deal recommendations.

Sales Planning combines Dot and Facebook in the private `/planning/leads/` queue. Use **Export all leads CSV** to download both sources with their saved contacts, deal terms, notes and enrichment. The `/planning/` Dashboard shows new leads and Facebook grades over the last 14 days, plus follow-ups, pipeline, Inbox and scan health. Set the encrypted Pages production secret `YOUTUBE_DATA_API_KEY` to display public channel and Episode 1 counts from the YouTube Data API. Apply [the unified pipeline migration](supabase/migrations/20261215025442_planning_unified_pipeline.sql) before deploying this version. For a new One Stop Social installation, apply [the Facebook leads SQL](supabase/planning-facebook-leads.sql) in Supabase and add a nonempty shared secret (a long random value is recommended) as `ONE_STOP_SOCIAL_WEBHOOK_SECRET` in the Cloudflare Pages production environment.

In One Stop Social, choose **Notifications → Add Webhook → Other / custom endpoint**. Use `https://homebuyersco.com/api/one-stop-social` and enter the same secret in the vendor’s **Webhook Secret** field. The receiver allows Chrome’s preflight from the One Stop Social extension only. It verifies an HMAC-SHA256 `X-Webhook-Signature` over the exact request body (hex, with or without `sha256=`), then maps the vendor’s `scan_completed` event and `leads[]` entries. The vendor’s Test button sends a `test` event that verifies delivery without adding leads. Verify a scan with new matches to check dashboard ingestion. Keep the shared secret out of the URL and use the private Planning queue for lead data.

A trusted relay can still send one normalized match as a JSON POST to the same URL using `Authorization: Bearer <secret>` or `X-Webhook-Secret: <secret>`. Here is the relay shape:

```json
{
  "post_url": "https://www.facebook.com/groups/example/posts/123456/",
  "post_text": "Looking to sell my house in Waco as-is. Need to sell this week.",
  "group_name": "Example Waco property group",
  "market": "Waco, TX",
  "posted_at": "2026-12-13T19:00:00-06:00"
}
```

Include `post_text` or `comment_text`. Optional fields are `author_name`, `group_name`, `market`, `summary`, and an ISO 8601 `posted_at`. For a matched comment, use a post permalink with the `comment_id` query parameter when available. A 200 response acknowledges a new or previously delivered permalink. The queue ranks leads from the text and offers editable reply suggestions. Paste and submit your chosen reply on Facebook, then mark the lead contacted in Planning.
