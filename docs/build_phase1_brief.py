# -*- coding: utf-8 -*-
"""Final Phase 1 build brief. Regenerates the PDF the project is built from."""

from reportlab.lib.colors import Color, HexColor, white
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    CondPageBreak,
    Frame,
    KeepTogether,
    ListFlowable,
    ListItem,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

pdfmetrics.registerFont(TTFont("Segoe", r"C:\Windows\Fonts\segoeui.ttf"))
pdfmetrics.registerFont(TTFont("Segoe-Bold", r"C:\Windows\Fonts\segoeuib.ttf"))
pdfmetrics.registerFontFamily(
    "Segoe",
    normal="Segoe",
    bold="Segoe-Bold",
    italic="Segoe",
    boldItalic="Segoe-Bold",
)

NAVY = HexColor("#0E2A47")
NAVY_MID = HexColor("#16385C")
TEAL = HexColor("#0F6E6B")
TEAL_DEEP = HexColor("#0B5553")
ICE = HexColor("#E6F3F2")
PAPER = HexColor("#F4F7F8")
INK = HexColor("#1C2430")
MUTED = HexColor("#5C6B7A")
LINE = HexColor("#D3DEE3")
CARD = HexColor("#F8FBFC")

SEV = {
    "CRITICAL": {"fg": white, "bg": HexColor("#8E1B2C"), "soft": HexColor("#FDECEE")},
    "HIGH": {"fg": white, "bg": HexColor("#C2410C"), "soft": HexColor("#FFF1E8")},
    "MEDIUM": {"fg": white, "bg": HexColor("#8A5A00"), "soft": HexColor("#FFF8E6")},
    "LOW": {"fg": white, "bg": HexColor("#1E4E8C"), "soft": HexColor("#E8F1FA")},
}

PAGE_W, PAGE_H = A4
LEFT = 14 * mm
RIGHT = 14 * mm
TOP = 16 * mm
BOTTOM = 14 * mm
CONTENT_W = PAGE_W - LEFT - RIGHT

OUT = r"D:\Real esatage\Real Estate SaaS Phase 1 Final Build Brief.pdf"


def esc(text):
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


ISSUES = [
    {
        "id": "C-01",
        "sev": "CRITICAL",
        "where": "Steps 2, 5, 12, 21",
        "title": "Public site disagrees on pending, expired, and missing tenants",
        "problem": "Step 2 returns 404 Website not found for any tenant that is not active. Step 5 repeats 404 for expired and suspended. Step 12 asks for two different pages: not found, and currently unavailable. Step 21 says a pending tenant shows Coming soon, and the owner can still use the panel.",
        "rule": "Unknown host is 404. Pending is Coming soon, noindex, panel still usable for drafts. Expired and suspended are an unavailable page with HTTP 503, and panel writes return 403.",
    },
    {
        "id": "C-02",
        "sev": "CRITICAL",
        "where": "Steps 11 and 15",
        "title": "Sold and rented listings cannot both be hidden and badged",
        "problem": "Step 11 lists only status published, and the checklist says sold can stay off the listing API. Step 15 says a sold or rented property shows a badge and turns inquiry off. A detail page cannot badge a record the API refuses to return.",
        "rule": "Default search returns published only. Detail allows published, sold, and rented. Sold and rented show a badge and disable inquiry. Draft and archived stay in the panel only.",
    },
    {
        "id": "C-03",
        "sev": "CRITICAL",
        "where": "Steps 3, 4, and 12",
        "title": "Sanctum bearer tokens and an httpOnly cookie are not the same design",
        "problem": "Step 3 is token auth on the API host. Step 4 stores the token in an httpOnly cookie. A cookie set by api.domain is not sent to alpha.domain or the admin host. The prompt never says who sets the cookie, how logout works, or how CSRF is handled.",
        "rule": "The browser talks only to Next.js. Next.js stores the Sanctum token in an httpOnly, Secure, SameSite=Lax cookie and attaches Authorization Bearer on server-side calls to Laravel. The browser never sees the token.",
    },
    {
        "id": "C-04",
        "sev": "CRITICAL",
        "where": "Steps 2 and 3",
        "title": "A global tenant scope on users breaks login and hides super admin",
        "problem": "BelongsToTenant filters every query to the current tenant. super_admin has a null tenant_id, so the scope hides that user. Login must look up an email before the tenant check. The roadmap also never says whether email is unique per tenant or across the whole product.",
        "rule": "Do not put the global tenant scope on users. Policies check tenant_id in code. Email is unique across the product in Phase 1. A user of tenant A who posts to tenant B is rejected after the lookup.",
    },
    {
        "id": "C-05",
        "sev": "CRITICAL",
        "where": "Step 8, area helper",
        "title": "1 marla = 225 sq ft is only one Pakistan standard",
        "problem": "The prompt hard-codes 1 marla = 225 sq ft, 1 kanal = 20 marla, 1 sq yd = 9 sq ft. Many Punjab records use the canal marla of 272.25 sq ft, which makes 1 kanal 5,445 sq ft. Search filters convert every unit to sq ft, so a wrong factor silently mis-filters area.",
        "rule": "Put the factors in config, default marla_sqft = 225, and document 272.25 as the canal alternative. Do not scatter 225 through the code. Lock the number with Abdul before the first real listings.",
    },
    {
        "id": "C-06",
        "sev": "CRITICAL",
        "where": "Steps 11, 12, and 17",
        "title": "Save-and-see-it-now conflicts with a 60 second cache",
        "problem": "Step 11 caches per tenant and says to clear the cache on change. Step 12 revalidates Next.js fetches every 60 seconds. Step 17 says a CMS edit shows on the site immediately. Laravel file and database caches do not support tags. Redis is not in the stack.",
        "rule": "Cache keys include a per-tenant version. A settings, page, or property save bumps that version and calls Next.js revalidateTag. Database cache is acceptable in Phase 1. Redis can replace it later without a new key design.",
    },
    {
        "id": "H-01",
        "sev": "HIGH",
        "where": "Steps 9, 18, and 23",
        "title": "Image jobs are queued before a queue exists",
        "problem": "Step 9 processes uploads in a queued job. The database queue, the worker command, and Supervisor arrive in Steps 18 and 23. Until a worker runs, thumbnails never appear, but the checklist expects WebP files.",
        "rule": "Use QUEUE_CONNECTION=sync on a developer machine from Step 9. Production uses the database driver plus a worker. The README in Step 9 includes the worker command.",
    },
    {
        "id": "H-02",
        "sev": "HIGH",
        "where": "Steps 3, 10, and 18",
        "title": "Password reset and agent invite send mail before mail exists",
        "problem": "Step 3 adds forgot-password and reset-password. Step 10 emails a set-password link. Branded mail, queues, and templates are Step 18. Those earlier steps cannot pass an end-to-end email check on a fresh machine.",
        "rule": "Steps 3 and 10 create the tokens and notification classes. They must pass tests with Mail::fake. Real SMTP is required only from Step 18. The app must boot when mail is not configured.",
    },
    {
        "id": "H-03",
        "sev": "HIGH",
        "where": "Steps 7 and 23",
        "title": "Custom-domain HTTPS is designed twice, with two proxies",
        "problem": "Step 7 verifies DNS and marks a domain verified. Step 23 puts Nginx in front of PHP and Node, then also puts Caddy in front for on-demand TLS. Two public proxies on the same hosts will fight. Local Windows cannot prove wildcard DNS.",
        "rule": "One public proxy only. Wildcard TLS covers *.base domain. Custom-domain HTTPS uses that same proxy's on-demand path plus the Laravel ask endpoint. Verified means DNS checked, not that HTTPS already works.",
    },
    {
        "id": "H-04",
        "sev": "HIGH",
        "where": "Step 6, then nowhere",
        "title": "Agencies can request an area, and nobody can approve it",
        "problem": "Step 6 adds area_requests (tenant, city, name, status). No later step gives super admin an approve or reject screen, and approval never inserts a row into areas.",
        "rule": "Add the review UI in Step 6, on the super admin areas screen: approve creates the area, reject stores a note. Tenants still cannot edit master data.",
    },
    {
        "id": "H-05",
        "sev": "HIGH",
        "where": "Steps 5 and 8",
        "title": "Plan listing limits do not say what is counted",
        "problem": "canAddListing() runs when publishing. The prompt does not say whether drafts, sold, rented, archived, or duplicates count. An owner can draft past the limit and then fail on publish, or unpublish and republish to dodge it.",
        "rule": "The cap counts published + sold + rented. Draft and archived are free. The check runs on any transition into a counted status, including duplicate-then-publish.",
    },
    {
        "id": "H-06",
        "sev": "HIGH",
        "where": "Step 14",
        "title": "Three different SEO URL shapes are specified",
        "problem": "The step summary shows /buy/houses-in-dha. The prompt shows /buy/{type} and /buy/{type}/{area-slug}. The checklist says /buy/houses. One route family has to be chosen or the sitemap and titles will drift.",
        "rule": "Use /buy, /rent, /buy/{type-slug}, /rent/{type-slug}, /buy/{type-slug}/{area-slug}, and the same for rent. Filtered searches stay on /properties with query parameters.",
    },
    {
        "id": "H-07",
        "sev": "HIGH",
        "where": "Step 19",
        "title": "Structured data says RealEstateListing and then Product",
        "problem": "The step summary asks for RealEstateListing and Organization. The prompt then says Product/Offer-style markup. Those are different Google types. A real-estate page marked only as Product is the weaker match.",
        "rule": "Home uses Organization (RealEstateAgent). Property pages use RealEstateListing plus Offer. Listing and detail pages use BreadcrumbList. Do not use Product as the primary type.",
    },
    {
        "id": "H-08",
        "sev": "HIGH",
        "where": "Step 12",
        "title": "Host routing names two hosts and forgets the rest",
        "problem": "Step 12 handles the marketing host, the admin host, and then treats every other host as a tenant. That catches the API host, www, and a typo. It also never says where /panel lives on the marketing host, or how the apex and www avoid duplicate content.",
        "rule": "Classify hosts in this order: api, admin, marketing apex, www (redirect to apex), then tenant subdomain or verified custom domain. Anything else is Website not found.",
    },
    {
        "id": "H-09",
        "sev": "HIGH",
        "where": "Steps 2 and 8",
        "title": "Soft deletes plus a unique subdomain will block reuse",
        "problem": "tenants.subdomain, tenants.custom_domain, and tenants.slug are unique, and tenants use soft deletes. properties.slug is unique per tenant and also soft-deleted. A deleted agency keeps the subdomain forever under a plain unique index.",
        "rule": "Unique indexes must ignore soft-deleted rows (a partial unique index, or a generated active key). A released subdomain can be registered again.",
    },
    {
        "id": "H-10",
        "sev": "HIGH",
        "where": "Step 16",
        "title": "Click tracking is both a lead and not a lead",
        "problem": "leads.source includes whatsapp_click and call_click. The public track-click endpoint says it stores no personal data. The inbox would then fill with nameless rows, or clicks would not be leads. The prompt requires both.",
        "rule": "A lead requires a submitted name and phone. WhatsApp and call clicks go to a separate track_events table and show up as counts, not as inbox rows.",
    },
    {
        "id": "M-01",
        "sev": "MEDIUM",
        "where": "Steps 5 and 21",
        "title": "Pending owners can write; expired owners cannot. The matrix is incomplete.",
        "problem": "Step 5 blocks writes for expired and suspended only. Step 21 allows a pending owner to finish onboarding and save drafts. Active is the only status that should serve the public site. Cancelled subscriptions are never mapped onto tenant status.",
        "rule": "Pending can write drafts and settings. Active can write. Suspended, expired, and cancelled are read-only in the panel. Public behaviour stays with C-01.",
    },
    {
        "id": "M-02",
        "sev": "MEDIUM",
        "where": "Steps 4 and 5",
        "title": "Subscription status and tenant status can drift apart",
        "problem": "Manual activation sets the tenant to active. The daily command sets the tenant to expired when the subscription ends. Suspend, extend, and cancel are separate actions. Nothing says which field wins when they disagree.",
        "rule": "Tenant status is the switch the rest of the app reads. Subscription changes must update tenant status in the same transaction. A later suspend still wins over an active subscription until a person lifts it.",
    },
    {
        "id": "M-03",
        "sev": "MEDIUM",
        "where": "Steps 4 and 18",
        "title": "Expiry uses an unnamed timezone and no grace period",
        "problem": "The daily command marks subscriptions expired at ends_at. The server default is often UTC, so a Karachi agency can expire at 5:00 in the morning. No grace days are defined. Reminder emails fire 7 and 2 days before.",
        "rule": "Store instants in UTC. Compare expiry in Asia/Karachi, end of the ends_at local day. Phase 1 has no grace period. Say that in the admin UI.",
    },
    {
        "id": "M-04",
        "sev": "MEDIUM",
        "where": "Steps 3, 10, and 21",
        "title": "The same email could be an owner in two agencies",
        "problem": "Signup, agent invite, and login never define email uniqueness. Per-tenant uniqueness lets one person own two agencies under one email and makes the login lookup ambiguous.",
        "rule": "Phase 1: one email, one user, one tenant. A second agency needs a second email. Revisit only if multi-agency staff is a real requirement.",
    },
    {
        "id": "M-05",
        "sev": "MEDIUM",
        "where": "Steps 7 and 16",
        "title": "Pakistani phone validation is specified as +92 only",
        "problem": "Owners and lead forms will type 03xx numbers. A validator that accepts only +92 will reject the common local format.",
        "rule": "Accept 03xxxxxxxxx and +92 3xx numbers. Store one canonical +92 form.",
    },
    {
        "id": "M-06",
        "sev": "MEDIUM",
        "where": "Step 7",
        "title": "The reserved subdomain list is too short",
        "problem": "Blocked words are www, admin, api, app, and mail. panel, staging, demo, cdn, static, support, billing, and dashboard would still be claimable, and they collide with the product's own hosts.",
        "rule": "Also block panel, staging, demo, cdn, static, assets, support, billing, docs, help, status, preview, dashboard, saas, ftp, smtp, webmail, blog, and ns1. Keep the list in config.",
    },
    {
        "id": "M-07",
        "sev": "MEDIUM",
        "where": "Steps 14 and 17",
        "title": "CMS slugs can steal product routes",
        "problem": "CMS pages render at /{slug}. An agency can publish a page named buy, properties, property, panel, admin, sitemap.xml, or contact and override a real route.",
        "rule": "Reserve those slugs. Contact is the built-in contact route, not a free CMS slug. About, privacy, and terms are the seeded pages.",
    },
    {
        "id": "M-08",
        "sev": "MEDIUM",
        "where": "Steps 8 and 13",
        "title": "Featured is unlimited in the panel and capped at 8 on the home page",
        "problem": "Owners can feature every listing. Home shows at most 8. There is no rule for which 8 win.",
        "rule": "Home shows the 8 newest featured published listings. The panel can warn above 8. It does not need a hard block in Phase 1.",
    },
    {
        "id": "M-09",
        "sev": "MEDIUM",
        "where": "Step 11",
        "title": "View counting has no store for the per-IP throttle",
        "problem": "Detail increments views_count, throttled per IP. The prompt does not say whether the throttle lives in cache, a table, or not at all. A naive increment inflates the dashboard's top-viewed list.",
        "rule": "Throttle with a cache key tenant + property + IP for 6 hours. Increment views_count only when the key is new.",
    },
    {
        "id": "M-10",
        "sev": "MEDIUM",
        "where": "Steps 7 and 19",
        "title": "A verified custom domain and the subdomain can both return 200",
        "problem": "Canonical is set to the custom domain, but the subdomain still serves the same pages. Canonical tags help. They do not replace a redirect.",
        "rule": "Once a custom domain is verified and serving HTTPS, the subdomain 301-redirects to it. Until HTTPS works, both can stay on 200 and the canonical tag points at the custom domain.",
    },
    {
        "id": "M-11",
        "sev": "MEDIUM",
        "where": "Step 8",
        "title": "Purpose and status can contradict each other",
        "problem": "purpose is sale or rent. status includes sold and rented. Nothing stops a sale listing from being marked rented, or a rent listing from being marked sold.",
        "rule": "Sale can move to sold. Rent can move to rented. The other combination is a 422. Draft, published, and archived are allowed for both.",
    },
    {
        "id": "M-12",
        "sev": "MEDIUM",
        "where": "Steps 4 and 12",
        "title": "The admin UI is built before host routing exists",
        "problem": "Step 4 mounts pages at app/(admin)/admin. Step 12 later rewrites by host. A path that works on localhost in Step 4 can be shadowed when middleware arrives.",
        "rule": "Step 4 may use a path on localhost. Step 12 must keep that path working on the admin host and must not treat the admin host as a tenant. Add a regression check in Step 12.",
    },
    {
        "id": "M-13",
        "sev": "MEDIUM",
        "where": "Steps 4 and 21",
        "title": "A payment can be created by signup and again by the admin form",
        "problem": "Step 21 creates a pending payment from the proof upload. Step 4 also has create subscription + record payment. An admin activating that signup could insert a second payment and a second subscription.",
        "rule": "Signup creates one pending subscription and one pending payment. Admin activation updates those rows. It does not insert a parallel pair. Admin can still create a subscription for an agency that did not self-serve.",
    },
    {
        "id": "M-14",
        "sev": "MEDIUM",
        "where": "Step 22",
        "title": "CORS cannot be a fixed host list once custom domains exist",
        "problem": "Step 22 limits Laravel CORS to our hosts. Every verified custom domain is a new origin. A static allow-list will break the first agency that points its own domain at the API from the browser.",
        "rule": "Public and panel traffic goes through Next.js, so the browser does not call Laravel cross-origin. CORS on Laravel allows only the configured app origins.",
    },
    {
        "id": "M-15",
        "sev": "MEDIUM",
        "where": "Steps 1 and 22",
        "title": "Tests never choose MySQL or SQLite",
        "problem": "Production is MySQL. SQLite is faster for tests and diverges on JSON, partial indexes, and locking. The isolation suite in Step 22 is the wrong place to discover that.",
        "rule": "Run feature tests on MySQL, same major version as production. Document the test database name in .env.testing.",
    },
    {
        "id": "M-16",
        "sev": "MEDIUM",
        "where": "Step 9",
        "title": "WebP resizing never names GD or Imagick",
        "problem": "The job must resize, strip EXIF, and write WebP. On Windows, GD and Imagick are easy to miss. A missing library fails only when the first photo is uploaded.",
        "rule": "Use the PHP GD WebP build, and fail the Step 9 setup check if imagewebp is missing. Keep the storage disk swappable for S3 later.",
    },
    {
        "id": "M-17",
        "sev": "MEDIUM",
        "where": "Step 8",
        "title": "PRP-00001 can collide under two simultaneous saves",
        "problem": "reference_code is the next number per tenant. Two requests can read the same max and insert one code twice. Slug generation has the same gap.",
        "rule": "Allocate the code inside a transaction with a per-tenant counter row, or a unique index plus a retry. Slugs get a short suffix on collision.",
    },
    {
        "id": "M-18",
        "sev": "MEDIUM",
        "where": "Steps 6 and 8",
        "title": "Plots still carry bedrooms, bathrooms, and furnished",
        "problem": "property_types.category includes plot, but the property form always has beds, baths, floors, and furnished. Those fields are noise on a plot and empty on a meaningful listing.",
        "rule": "Show beds, baths, floors, and furnished for residential and commercial. Hide them for plot. The columns stay nullable.",
    },
    {
        "id": "L-01",
        "sev": "LOW",
        "where": "Source pages 1, 3, and 22",
        "title": "Several source pages are mostly empty",
        "problem": "The cover, the milestone table, and the Phase 2/3 page are readable, and they leave most of the page blank. Content pages are fine. This is a document issue, not a product bug.",
        "rule": "Do not treat sparse source pages as missing scope. The milestone table on page 3 is complete.",
    },
    {
        "id": "L-02",
        "sev": "LOW",
        "where": "Source pages 13 to 14",
        "title": "The Step 13 checklist starts on the next page",
        "problem": "The home-page checklist is split. A person copying only page 13 would miss the search-URL and price-format checks.",
        "rule": "Treat each step's checklist as the whole step, even when it crosses a page break.",
    },
    {
        "id": "L-03",
        "sev": "LOW",
        "where": "Page 2, recommendations",
        "title": "Package versions are intentionally unpinned",
        "problem": "The source says to use the latest stable Laravel, Next.js, and PHP packages and to check versions at build time. A later security pass can otherwise drift from what Step 1 installed.",
        "rule": "Step 1 records the exact versions in the README the day they are installed. Do not float them again mid-phase.",
    },
    {
        "id": "L-04",
        "sev": "LOW",
        "where": "Page 2",
        "title": "The overview says 3 apps and then lists two codebases plus MySQL",
        "problem": "Laravel, Next.js, and MySQL are called three apps. The Next.js app also holds four surfaces: marketing, public site, agency panel, and super admin. Scope arguments will start from the wrong count.",
        "rule": "Two deployable apps: backend and frontend. MySQL is the database. Four frontend surfaces live in one Next.js app.",
    },
    {
        "id": "L-05",
        "sev": "LOW",
        "where": "Step 3",
        "title": "Role middleware is written two ways",
        "problem": "The summary shows role:super_admin and role:agency_owner,agent. The prompt asks for EnsureRole(...roles). Implementers can build two middlewares.",
        "rule": "One middleware, EnsureRole, registered so routes can read role:agency_owner,agent. Comma means any listed role.",
    },
    {
        "id": "L-06",
        "sev": "LOW",
        "where": "Whole roadmap",
        "title": "The product still has no name, base domain, or admin host",
        "problem": "config/saas.php needs base_domain and admin_host. The marketing host is a separate env value. None of the three have been chosen. Local development can use localhost stand-ins.",
        "rule": "Local defaults: marketing on localhost:3000, admin on admin.localhost:3000, tenants on {slug}.localhost:3000, API on 127.0.0.1:8000. Real domains are an Abdul decision before deploy.",
    },
    {
        "id": "L-07",
        "sev": "LOW",
        "where": "This machine, 19 Dec 2026",
        "title": "PHP, Composer, MySQL, and Docker are not installed",
        "problem": "Node 24 and Git are present. php, composer, mysql, and docker are not on PATH. Step 1 cannot be installed or migrated until a PHP 8.3+ toolchain and MySQL 8 exist.",
        "rule": "Do not write application code in this pass. Install the toolchain, then start at Step 1 only.",
    },
    {
        "id": "L-08",
        "sev": "LOW",
        "where": "Steps 9 and 12",
        "title": "Watermark and Powered by have no fields yet",
        "problem": "Step 9 mentions an on/off text watermark with the agency name. Step 12 mentions a Powered by line that a plan can hide later. Neither setting is a column in Steps 4 or 7.",
        "rule": "Store both in tenant settings JSON: watermark_enabled (default off) and show_powered_by (default on). A plan flag can wait.",
    },
]


def styles():
    s = {}
    s["kicker"] = ParagraphStyle(
        "kicker",
        fontName="Segoe",
        fontSize=9,
        leading=12,
        textColor=HexColor("#9FE3DE"),
        tracking=0.6,
        spaceAfter=6,
    )
    s["cover_title"] = ParagraphStyle(
        "cover_title",
        fontName="Segoe-Bold",
        fontSize=28,
        leading=32,
        textColor=white,
        spaceAfter=6,
    )
    s["cover_sub"] = ParagraphStyle(
        "cover_sub",
        fontName="Segoe",
        fontSize=11,
        leading=15,
        textColor=HexColor("#D5E4EF"),
        spaceAfter=4,
    )
    s["h1"] = ParagraphStyle(
        "h1",
        fontName="Segoe-Bold",
        fontSize=14,
        leading=18,
        textColor=NAVY,
        spaceBefore=0,
        spaceAfter=2,
    )
    s["h2"] = ParagraphStyle(
        "h2",
        fontName="Segoe-Bold",
        fontSize=11.5,
        leading=15,
        textColor=TEAL_DEEP,
        spaceBefore=8,
        spaceAfter=3,
    )
    s["body"] = ParagraphStyle(
        "body",
        fontName="Segoe",
        fontSize=9,
        leading=12.4,
        textColor=INK,
        spaceAfter=4,
    )
    s["small"] = ParagraphStyle(
        "small",
        fontName="Segoe",
        fontSize=8,
        leading=10.6,
        textColor=INK,
    )
    s["muted"] = ParagraphStyle(
        "muted",
        fontName="Segoe",
        fontSize=8,
        leading=10.6,
        textColor=MUTED,
    )
    s["th"] = ParagraphStyle(
        "th",
        fontName="Segoe-Bold",
        fontSize=7.5,
        leading=9.5,
        textColor=white,
    )
    s["td"] = ParagraphStyle(
        "td",
        fontName="Segoe",
        fontSize=7.5,
        leading=9.6,
        textColor=INK,
    )
    s["td_b"] = ParagraphStyle(
        "td_b",
        fontName="Segoe-Bold",
        fontSize=7.5,
        leading=9.6,
        textColor=INK,
    )
    s["sev"] = ParagraphStyle(
        "sev",
        fontName="Segoe-Bold",
        fontSize=7,
        leading=9,
        textColor=white,
        alignment=TA_LEFT,
    )
    s["card_title"] = ParagraphStyle(
        "card_title",
        fontName="Segoe-Bold",
        fontSize=9.5,
        leading=12.2,
        textColor=NAVY,
        spaceAfter=2,
    )
    s["card_meta"] = ParagraphStyle(
        "card_meta",
        fontName="Segoe",
        fontSize=7.5,
        leading=9.5,
        textColor=MUTED,
        spaceAfter=3,
    )
    s["card_body"] = ParagraphStyle(
        "card_body",
        fontName="Segoe",
        fontSize=8,
        leading=10.8,
        textColor=INK,
        spaceAfter=2,
    )
    s["rule_label"] = ParagraphStyle(
        "rule_label",
        fontName="Segoe-Bold",
        fontSize=8,
        leading=10.6,
        textColor=TEAL_DEEP,
        spaceBefore=1,
        spaceAfter=1,
    )
    s["footer_note"] = ParagraphStyle(
        "footer_note",
        fontName="Segoe",
        fontSize=8,
        leading=10.6,
        textColor=HexColor("#D5E4EF"),
    )
    s["white_small"] = ParagraphStyle(
        "white_small",
        fontName="Segoe",
        fontSize=8.5,
        leading=11.4,
        textColor=HexColor("#E7EEF4"),
    )
    s["stat_n"] = ParagraphStyle(
        "stat_n",
        fontName="Segoe-Bold",
        fontSize=16,
        leading=18,
        textColor=white,
        alignment=1,
    )
    s["stat_l"] = ParagraphStyle(
        "stat_l",
        fontName="Segoe",
        fontSize=7.5,
        leading=9,
        textColor=white,
        alignment=1,
    )
    s["bullet"] = ParagraphStyle(
        "bullet",
        fontName="Segoe",
        fontSize=9,
        leading=12.2,
        textColor=INK,
    )
    return s


S = styles()


def P(text, style="body"):
    return Paragraph(esc(text), S[style])


def raw(text, style="body"):
    return Paragraph(text, S[style])


def section_head(title, lede=None):
    rule = Table([[""]], colWidths=[CONTENT_W])
    rule.setStyle(
        TableStyle(
            [
                ("LINEBELOW", (0, 0), (-1, -1), 1.25, TEAL),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    bits = [Spacer(1, 8), raw(esc(title), "h1"), rule, Spacer(1, 6)]
    if lede:
        bits.append(P(lede))
    return KeepTogether(bits)


def callout(text, kind="ice"):
    bg = ICE if kind == "ice" else HexColor("#FDECEE")
    bar = TEAL if kind == "ice" else SEV["CRITICAL"]["bg"]
    inner = Paragraph(text, S["body"])
    tbl = Table([["", inner]], colWidths=[4, CONTENT_W - 4])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, 0), bar),
                ("BACKGROUND", (1, 0), (1, 0), bg),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (0, 0), 0),
                ("RIGHTPADDING", (0, 0), (0, 0), 0),
                ("LEFTPADDING", (1, 0), (1, 0), 8),
                ("RIGHTPADDING", (1, 0), (1, 0), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LINEBELOW", (0, 0), (-1, -1), 0.3, LINE),
                ("LINEABOVE", (0, 0), (-1, -1), 0.3, LINE),
                ("LINEAFTER", (0, 0), (-1, -1), 0.3, LINE),
            ]
        )
    )
    return tbl


def issue_card(item):
    sev = item["sev"]
    meta = SEV[sev]
    badge = Paragraph(f"{sev}<br/>{esc(item['id'])}", S["sev"])
    body = [
        raw(esc(item["title"]), "card_title"),
        raw("Where: " + esc(item["where"]), "card_meta"),
        raw(esc(item["problem"]), "card_body"),
        raw("Build rule", "rule_label"),
        raw(esc(item["rule"]), "card_body"),
    ]
    tbl = Table([[badge, body]], colWidths=[62, CONTENT_W - 62])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, 0), meta["bg"]),
                ("BACKGROUND", (1, 0), (1, 0), meta["soft"]),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (0, 0), 6),
                ("RIGHTPADDING", (0, 0), (0, 0), 4),
                ("LEFTPADDING", (1, 0), (1, 0), 8),
                ("RIGHTPADDING", (1, 0), (1, 0), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LINEBEFORE", (0, 0), (0, 0), 0, meta["bg"]),
                ("BOX", (0, 0), (-1, -1), 0.4, LINE),
            ]
        )
    )
    return KeepTogether([tbl, Spacer(1, 6)])


def simple_table(headers, rows, widths):
    head = [Paragraph(esc(h), S["th"]) for h in headers]
    data = [head]
    for row in rows:
        data.append([Paragraph(esc(cell), S["td"]) for cell in row])
    tbl = Table(data, colWidths=widths, repeatRows=1)
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), white),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("GRID", (0, 0), (-1, -1), 0.3, LINE),
        ("FONTNAME", (0, 0), (-1, 0), "Segoe-Bold"),
    ]
    for i in range(1, len(data)):
        if i % 2 == 0:
            style_cmds.append(("BACKGROUND", (0, i), (-1, i), PAPER))
        else:
            style_cmds.append(("BACKGROUND", (0, i), (-1, i), white))
    tbl.setStyle(TableStyle(style_cmds))
    return tbl


def register_table():
    headers = ["ID", "Severity", "Where", "Issue"]
    widths = [38, 62, 108, CONTENT_W - 38 - 62 - 108]
    head = [Paragraph(esc(h), S["th"]) for h in headers]
    data = [head]
    for item in ISSUES:
        data.append(
            [
                Paragraph(esc(item["id"]), S["td_b"]),
                Paragraph(esc(item["sev"]), S["td_b"]),
                Paragraph(esc(item["where"]), S["td"]),
                Paragraph(esc(item["title"]), S["td"]),
            ]
        )
    tbl = Table(data, colWidths=widths, repeatRows=1)
    cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
        ("GRID", (0, 0), (-1, -1), 0.3, LINE),
        ("ALIGN", (0, 1), (1, -1), "LEFT"),
    ]
    for i, item in enumerate(ISSUES, start=1):
        bg = SEV[item["sev"]]["soft"]
        cmds.append(("BACKGROUND", (0, i), (-1, i), bg))
        cmds.append(("TEXTCOLOR", (1, i), (1, i), SEV[item["sev"]]["bg"]))
    tbl.setStyle(TableStyle(cmds))
    return tbl


def bullets(items):
    flow = []
    for text in items:
        flow.append(Paragraph("•  " + esc(text), S["bullet"]))
        flow.append(Spacer(1, 2))
    return flow


def draw_cover(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    canvas.setFillColor(TEAL)
    canvas.rect(0, 0, 8 * mm, PAGE_H, fill=1, stroke=0)
    canvas.setFillColor(TEAL)
    canvas.rect(0, 0, PAGE_W, 16 * mm, fill=1, stroke=0)
    canvas.setFillColor(white)
    canvas.setFont("Segoe", 8)
    canvas.drawString(14 * mm, 6.5 * mm, "Build from this brief where it differs from the source roadmap.")
    canvas.drawRightString(PAGE_W - 14 * mm, 6.5 * mm, "Not application code")
    canvas.restoreState()


def draw_body(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, PAGE_H - 12 * mm, PAGE_W, 12 * mm, fill=1, stroke=0)
    canvas.setFillColor(TEAL)
    canvas.rect(0, PAGE_H - 13.2 * mm, PAGE_W, 1.2 * mm, fill=1, stroke=0)
    canvas.setFillColor(white)
    canvas.setFont("Segoe", 8)
    canvas.drawString(14 * mm, PAGE_H - 7.6 * mm, "Real Estate SaaS   |   Phase 1 Final Build Brief")
    canvas.drawRightString(PAGE_W - 14 * mm, PAGE_H - 7.6 * mm, "19 December 2026")
    canvas.setFillColor(TEAL)
    canvas.rect(0, 0, PAGE_W, 10 * mm, fill=1, stroke=0)
    canvas.setFillColor(white)
    canvas.setFont("Segoe", 8)
    canvas.drawString(14 * mm, 4 * mm, "Source roadmap stays the step list. This file wins on conflicts.")
    canvas.setFont("Segoe", 8)
    canvas.drawRightString(PAGE_W - 14 * mm, 4 * mm, f"Page {doc.page}")
    canvas.restoreState()


def counts():
    out = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0}
    for item in ISSUES:
        out[item["sev"]] += 1
    return out


def stat_row():
    c = counts()
    cells = []
    for key, label in (
        ("CRITICAL", "Critical"),
        ("HIGH", "High"),
        ("MEDIUM", "Medium"),
        ("LOW", "Low"),
    ):
        inner = [
            Paragraph(str(c[key]), S["stat_n"]),
            Paragraph(label.upper(), S["stat_l"]),
        ]
        cells.append(inner)
    width = (CONTENT_W - 9) / 4
    tbl = Table([cells], colWidths=[width] * 4)
    cmds = [
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (2, 0), 6),
    ]
    for i, key in enumerate(("CRITICAL", "HIGH", "MEDIUM", "LOW")):
        cmds.append(("BACKGROUND", (i, 0), (i, 0), SEV[key]["bg"]))
    tbl.setStyle(TableStyle(cmds))
    return tbl


def cover_story():
    story = []
    story.append(Spacer(1, 8 * mm))
    story.append(raw("PHASE 1  ·  FINAL BUILD BRIEF", "kicker"))
    story.append(raw("Real Estate SaaS", "cover_title"))
    story.append(
        raw(
            "Every contradiction, gap, and fix pulled from the 22-page roadmap.<br/>This is the file the build follows when the source prompts disagree.",
            "cover_sub",
        )
    )
    story.append(Spacer(1, 6 * mm))
    story.append(stat_row())
    story.append(Spacer(1, 6 * mm))

    card_bits = [
        raw("Prepared for Abdul Samad", "card_title"),
        Spacer(1, 2),
        Paragraph(
            "Source: <b>Real Estate SaaS Phase 1 Roadmap</b>, 22 pages, 18 December 2026. Author on the file: Abdul Samad.",
            S["card_body"],
        ),
        Paragraph(
            "This brief: 19 December 2026. Stack in the source: Laravel API, MySQL, Next.js, manual billing.",
            S["card_body"],
        ),
        Paragraph(
            "Repo shape for the GitHub step: one repository, two folders. <b>backend</b> is the Laravel API (the roadmap's /api). <b>frontend</b> is the Next.js app (the roadmap's /web).",
            S["card_body"],
        ),
        Spacer(1, 2),
        Paragraph("Pehle yeh PDF. Application code is baad mein, ek step ek waqt.", S["card_body"]),
    ]
    card = Table([[card_bits]], colWidths=[CONTENT_W])
    card.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), white),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(card)
    story.append(Spacer(1, 4 * mm))
    left = [
        raw("Inside this brief", "card_title"),
        Spacer(1, 3),
        Paragraph("1  How to use this file", S["card_body"]),
        Paragraph("2  Milestone order, unchanged", S["card_body"]),
        Paragraph("3  Full register, all 42 findings", S["card_body"]),
        Paragraph("4  Critical and high, with a build rule", S["card_body"]),
        Paragraph("5  Medium and low, with a build rule", S["card_body"]),
    ]
    right = [
        raw("Then the rules you code", "card_title"),
        Spacer(1, 3),
        Paragraph("6  Status, listings, auth, area, cache", S["card_body"]),
        Paragraph("7  Four defaults to confirm", S["card_body"]),
        Paragraph("8  Toolchain, repo, and the start line", S["card_body"]),
        Spacer(1, 4),
        Paragraph("One step at a time. Plan first, then code, then commit.", S["card_body"]),
    ]
    inner = Table([[left, right]], colWidths=[CONTENT_W / 2.0, CONTENT_W / 2.0])
    inner.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (0, 0), 10),
                ("RIGHTPADDING", (0, 0), (0, 0), 8),
                ("LEFTPADDING", (1, 0), (1, 0), 8),
                ("RIGHTPADDING", (1, 0), (1, 0), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("LINEBEFORE", (1, 0), (1, 0), 0.6, LINE),
                ("BACKGROUND", (0, 0), (-1, -1), white),
            ]
        )
    )
    story.append(inner)
    story.append(Spacer(1, 4 * mm))
    decide_head = raw("Four defaults already written into section 7. Change them before Step 1 if you disagree.", "card_title")
    decide = simple_table(
        ["#", "Default this brief will follow"],
        [
            ["1", "Pending public page is Coming soon. The owner can still save drafts."],
            ["2", "Sold and rented stay on the detail page, with a badge and no inquiry."],
            ["3", "One marla is 225 sq ft unless you switch the config to 272.25."],
            ["4", "Repo folders are backend and frontend, not api and web."],
        ],
        [28, CONTENT_W - 28 - 20],
    )
    decide_wrap = Table(
        [[ [decide_head, Spacer(1, 4), decide] ]],
        colWidths=[CONTENT_W],
    )
    decide_wrap.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), white),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(decide_wrap)
    story.append(Spacer(1, 5 * mm))
    story.append(
        raw(
            "42 findings: 6 critical, 10 high, 18 medium, 8 low. The 24-step order can stay. Six conflicts have to be treated as build rules before Step 1, or the later steps will rewrite the early ones. PHP, Composer, and MySQL are not on this machine yet, so this file stops at the brief.",
            "white_small",
        )
    )
    story.append(NextPageTemplate("body"))
    story.append(PageBreak())
    return story


def body_story():
    story = []
    story.append(section_head(
        "1. How to use this brief",
        "The source roadmap is still the step list: Goal, what gets built, the English Cursor prompt, and the done checklist. Keep that order. Where a prompt fights another prompt, follow the build rule in this file.",
    ))
    story.extend(
        bullets(
            [
                "Give the agent one step at a time. Ask for a short plan, approve it, then let it write code.",
                "Do not paste the whole 22-page roadmap, or this whole brief, into one coding prompt.",
                "Each finished step gets its own commit after the done checklist passes.",
                "Tenant isolation is the critical risk. The Step 22 suite is mandatory.",
                "Application code was not started on 19 December 2026. PHP, Composer, MySQL, and Docker are not on this machine.",
            ]
        )
    )
    story.append(Spacer(1, 4))
    story.append(
        callout(
            "<b>What already stands.</b> Multi-tenant shared MySQL with tenant_id. Monorepo. Roles: super_admin, agency_owner, agent. Manual billing, admin activates. Pakistan market, PKR as whole rupees in an unsigned BIGINT. Area stored as value + unit, plus area_sqft. No buyer login in Phase 1. Inquiry form and WhatsApp only. English API messages. REST under /api/v1. Form Requests and API Resources. Feature tests on every new endpoint."
        )
    )

    story.append(section_head(
        "2. Milestone order (unchanged)",
        "Keep the five milestones. The findings below change rules inside steps. They do not reorder the product.",
    ))
    story.append(
        simple_table(
            ["Milestone", "Steps", "What gets built"],
            [
                ["A. Foundation", "1–5", "Setup, database, tenancy, auth, super admin, plans and limits"],
                ["B. Agency core", "6–10", "Master data, onboarding, properties, media, team"],
                ["C. Public website", "11–15", "Public API, host routing, home, search, detail"],
                ["D. Leads and content", "16–20", "Inquiries, CMS, email, SEO, agency dashboard"],
                ["E. SaaS and launch", "21–24", "Marketing site, signup, security, deploy, launch"],
            ],
            [110, 50, CONTENT_W - 160],
        )
    )
    story.append(Spacer(1, 6))
    story.append(P("Roles stay as written. super_admin sees every tenant. agency_owner sees one agency. agent sees assigned properties and assigned leads."))

    story.append(section_head(
        "3. Full register",
        "Severity is about what happens if the step is coded as written. Critical items will force a rewrite, or will leak or mis-state tenant data. High items block a later checklist. Medium items are rules the prompts left open. Low items are document, naming, or machine notes.",
    ))
    story.append(register_table())

    story.append(section_head(
        "4. Critical and high — problem and the rule to code",
        "Each card is one conflict. The build rule is what a later step must implement. Abdul can override a rule before that step starts.",
    ))
    for item in ISSUES:
        if item["sev"] in ("CRITICAL", "HIGH"):
            story.append(issue_card(item))

    story.append(section_head(
        "5. Medium and low",
        "Same format. These should be decided inside the step that first touches them, not saved up for Step 22.",
    ))
    for item in ISSUES:
        if item["sev"] in ("MEDIUM", "LOW"):
            story.append(issue_card(item))

    story.append(section_head(
        "6. Working rules to code against",
        "This section is the short form of the cards. If a Cursor prompt from the source disagrees with this section, this section wins until Abdul changes it.",
    ))
    story.append(raw("6.1 Tenant status", "h2"))
    story.append(
        simple_table(
            ["Status", "Panel", "Public site", "HTTP"],
            [
                ["pending", "Login, onboarding, drafts", "Coming soon, noindex", "200"],
                ["active", "Full read and write", "Full website", "200"],
                ["suspended", "Read-only, writes 403", "Unavailable", "503"],
                ["expired", "Read-only, writes 403", "Unavailable", "503"],
                ["cancelled", "Read-only, writes 403", "Unavailable", "503"],
                ["unknown host", "Not a tenant", "Website not found", "404"],
            ],
            [80, 145, 145, CONTENT_W - 370],
        )
    )
    story.append(Spacer(1, 4))
    story.append(P("Tenant status is the switch every other check reads. Subscription changes update it in the same database transaction. A manual suspend still wins until someone lifts it. Compare ends_at as the end of that day in Asia/Karachi. No grace period in Phase 1."))

    story.append(raw("6.2 Listings", "h2"))
    story.append(
        simple_table(
            ["Status", "Search", "Detail page", "Counts toward plan cap"],
            [
                ["draft", "No", "No", "No"],
                ["published", "Yes", "Yes", "Yes"],
                ["sold", "No", "Yes, badge, no inquiry", "Yes"],
                ["rented", "No", "Yes, badge, no inquiry", "Yes"],
                ["archived", "No", "No", "No"],
            ],
            [80, 90, 180, CONTENT_W - 350],
        )
    )
    story.append(Spacer(1, 4))
    story.append(P("Sale may become sold. Rent may become rented. The crossed pair returns 422. Beds, baths, floors, and furnished show for residential and commercial, and hide for plot. Home features the 8 newest featured published listings. Reference codes come from a per-tenant counter inside a transaction."))

    story.append(raw("6.3 Auth, hosts, and folders", "h2"))
    story.extend(
        bullets(
            [
                "backend/ is Laravel. frontend/ is Next.js. One Git repository.",
                "Browser to Next.js only. Next.js holds the Sanctum token in an httpOnly cookie and calls Laravel with Bearer.",
                "Users are not globally tenant-scoped. Email is unique for the whole product.",
                "Agency users log in only on their tenant host. super_admin logs in only on the admin host.",
                "Host order: api, admin, marketing apex, www redirect, tenant subdomain, verified custom domain, else 404.",
                "Local stand-ins: localhost:3000 marketing, admin.localhost:3000, {slug}.localhost:3000, API on 127.0.0.1:8000.",
                "Reserved subdomains live in config and include panel, staging, demo, cdn, static, assets, support, billing, docs, help, status, preview, dashboard, saas, ftp, smtp, webmail, blog, and ns1, plus www, admin, api, app, and mail.",
                "Reserved CMS slugs: buy, rent, properties, property, panel, admin, contact, sitemap.xml, robots.txt.",
            ]
        )
    )

    story.append(raw("6.4 Area, cache, queue, mail, files", "h2"))
    story.extend(
        bullets(
            [
                "marla_sqft defaults to 225 in config. Canal marla 272.25 is documented and not hard-coded. kanal = 20 marla. sq yd = 9 sq ft. Filters convert to area_sqft.",
                "Cache keys carry a per-tenant version. Saves bump the version and revalidate the Next.js tag.",
                "Developer machines use a sync queue from Step 9. Production uses the database queue and a worker.",
                "Forgot-password and agent invite are tested with Mail::fake until Step 18.",
                "Images use PHP GD WebP. Disk path: tenants/{id}/properties/{id}/. Names are random. MIME is checked from content.",
                "Leads need name and phone. WhatsApp and call clicks are track events, not inbox rows.",
                "Phones accept 03xx and +92, stored as +92.",
                "Signup creates one pending subscription and one pending payment. Admin activation updates those rows.",
                "Area requests are approved or rejected in Step 6. Approve creates the area.",
                "SEO routes: /buy, /rent, /buy/{type}, /buy/{type}/{area}, and the rent pair. JSON-LD is RealEstateListing, not Product.",
                "One public proxy at deploy. Wildcard TLS for the base domain. Custom domains use that proxy's on-demand TLS and the Laravel ask endpoint.",
                "Feature tests run on MySQL.",
            ]
        )
    )

    story.append(section_head(
        "7. Confirm before the step that needs them",
        "These four change what agencies see. Everything else in section 6 can be coded as written. Reply with a change if any line below is wrong.",
    ))
    story.append(
        simple_table(
            ["#", "Default in this brief", "Override if you want something else"],
            [
                ["1", "Pending public page is Coming soon, panel drafts allowed", "Or keep the site on 404 until you activate"],
                ["2", "Sold and rented stay on the detail page with a badge", "Or hide them from the public site entirely"],
                ["3", "Marla default is 225 sq ft, configurable", "Or start on the canal marla, 272.25 sq ft"],
                ["4", "Folders are backend and frontend", "Or keep the roadmap names api and web"],
            ],
            [24, 230, CONTENT_W - 254],
        )
    )
    story.append(Spacer(1, 6))
    story.append(P("Still needed before deploy, not before Step 1: product name, base domain, admin host, and marketing host. Localhost stand-ins cover development."))

    story.append(section_head(
        "8. What happens next",
        "No application code in this pass. The machine cannot run Laravel yet, and the GitHub repository is Abdul's to create.",
    ))
    story.append(
        simple_table(
            ["Check", "State on 19 Dec 2026"],
            [
                ["Node.js", "v24.21.0, present"],
                ["npm", "11.19.0, present"],
                ["Git", "2.56.0, present"],
                ["PHP, Composer, MySQL, Docker", "Not on PATH"],
                ["Workspace", "D:\\Real esatage — empty of application code"],
                ["GitHub remote", "Not connected. Abdul creates the repo."],
            ],
            [170, CONTENT_W - 170],
        )
    )
    story.append(Spacer(1, 6))
    story.append(raw("Start line when the toolchain and the repo exist", "h2"))
    story.extend(
        bullets(
            [
                "Step 1 only: Laravel in backend/, Next.js in frontend/, README, .env.example, and .cursor/rules.",
                "Record exact package versions in the README.",
                "Show a short plan and wait for Abdul's OK before writing that step.",
                "Do not jump to tenancy, auth, or the admin UI in the same pass.",
            ]
        )
    )
    story.append(Spacer(1, 6))
    story.append(
        callout(
            "<b>Phase 2 and 3 stay parked.</b> Payments gateway, central portal, CRM, WhatsApp Business API, projects, themes, buyer accounts, map search, mobile apps, AI copy, virtual tours, rent collection, Urdu, and portal feeds wait until Phase 1 is live and pilots have spoken. Prompts for those get written against the real code, not against this brief."
        )
    )
    return story


def main():
    doc = BaseDocTemplate(
        OUT,
        pagesize=A4,
        title="Real Estate SaaS — Phase 1 Final Build Brief",
        author="Abdul Samad",
        subject="Contradictions, gaps, and build rules from the Phase 1 roadmap",
        creator="Phase 1 build brief",
    )
    cover_frame = Frame(
        14 * mm,
        20 * mm,
        PAGE_W - 28 * mm,
        PAGE_H - 28 * mm,
        id="cover",
        showBoundary=0,
    )
    body_frame = Frame(
        LEFT,
        14 * mm,
        CONTENT_W,
        PAGE_H - 14 * mm - 16 * mm,
        id="body",
        showBoundary=0,
    )
    doc.addPageTemplates(
        [
            PageTemplate(id="cover", frames=[cover_frame], onPage=draw_cover),
            PageTemplate(id="body", frames=[body_frame], onPage=draw_body),
        ]
    )
    story = []
    story.extend(cover_story())
    story.extend(body_story())
    doc.build(story)
    print(OUT)


if __name__ == "__main__":
    main()
