# Vercel-এ Deploy করার গাইড (TicketHub Pro)

এই অ্যাপ Vercel-এ deploy-এর জন্য পুরো প্রস্তুত। Routing **path-based** (`/`, `/app`, `/admin`) —
তাই কোনো subdomain config লাগে না, `your-app.vercel.app`-এই সব কাজ করবে।

---

## ধাপ ১ — কোড GitHub-এ তুলুন

```bash
cd "Ticketing Management"
git init                 # আগে না করা থাকলে
git add .
git commit -m "Deploy TicketHub Pro"
# GitHub-এ একটা repo বানিয়ে:
git remote add origin https://github.com/USERNAME/tickethub.git
git branch -M main
git push -u origin main
```
> `.env.local` commit হবে না (gitignore করা আছে) — ভালো।

---

## ধাপ ২ — Supabase প্রস্তুত (একবার)

1. Supabase project থাকলে ঠিক, নাহলে নতুন বানান।
2. SQL Editor-এ **`supabase/setup.sql`** পুরোটা চালান (সব migration একসাথে — idempotent, বার বার চালালেও সমস্যা নেই)।
   - এতে নতুন migration ২৩–২৬ও আছে (invoice fix, refund/void account, reissue fare, accurate refund/void)।
3. Dashboard → **Project Settings → API** থেকে নিচের ৩টা মান কপি করে রাখুন:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

---

## ধাপ ৩ — Vercel-এ Import করুন

1. [vercel.com](https://vercel.com) → **Add New → Project** → GitHub repo-টা import করুন।
2. Framework: **Next.js** (নিজে থেকে detect হবে)। Build/Output সব default রাখুন।
3. Deploy চাপার **আগে** Environment Variables দিন (নিচের ধাপ ৪)।

---

## ধাপ ৪ — Environment Variables (Vercel → Settings → Environment Variables)

| Name | Value | কোথা থেকে |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | https://xxxx.supabase.co | Supabase API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | eyJ… (anon) | Supabase API |
| `SUPABASE_SERVICE_ROLE_KEY` | eyJ… (service_role) | Supabase API |
| `PLATFORM_ADMIN_EMAILS` | your@email.com | আপনার admin email |
| `CRON_SECRET` | একটা লম্বা random string | নিজে বানান |
| `NEXT_PUBLIC_APP_NAME` | TicketHub Pro | (optional) |

> তিনটা environment (Production / Preview / Development) এই মানগুলো দিন।
> `CRON_SECRET` যেকোনো লম্বা random লেখা — যেমন `thb_9f3k2…`।

এরপর **Deploy** চাপুন।

---

## ধাপ ৫ — প্রথম লগইন

- Marketing: `https://your-app.vercel.app/`
- Agency app: `https://your-app.vercel.app/app/login`
- Super admin: `https://your-app.vercel.app/admin/login`

Admin login: `PLATFORM_ADMIN_EMAILS`-এ দেওয়া email দিয়ে Supabase Auth-এ একটা user থাকতে হবে
(Supabase → Authentication → Users → Add user, অথবা signup করে)। প্রথমবার ওই email দিয়ে
`/admin/login` করলে সে auto platform-owner হয়ে যাবে।

---

## ধাপ ৬ — Cron (Auto report + corporate auto-invoice)

`vercel.json`-এ একটা hourly cron দেওয়া আছে যা `/api/cron/automation` কল করে:
```json
{ "crons": [{ "path": "/api/cron/automation", "schedule": "0 * * * *" }] }
```
- `CRON_SECRET` সেট থাকলে Vercel নিজে থেকেই নিরাপদে এই endpoint কল করে।
- **Hobby (free) plan**: cron দিনে একবার চলে। তাই hobby-তে schedule বদলে দিন
  `"0 2 * * *"` (রোজ রাত ২টা) — আর agency-র report hour সেই সময়ের আগে রাখুন।
  **Pro plan**: hourly (`0 * * * *`) কাজ করবে।
- **Supabase pg_cron-ও সেট করে থাকলে** — দুটোর একটা রাখুন। দুটো চললেও engine
  নিজে dedupe করে, তাই কোনো কিছু দুইবার পাঠাবে না। Vercel cron সবচেয়ে সহজ (Vault লাগে না)।

---

## ধাপ ৭ — যা যা টেস্ট করবেন (problem খোঁজার চেকলিস্ট)

- [ ] `/app/login` → signup/login কাজ করে?
- [ ] Ticket entry → list-এ আসে? invoice auto তৈরি হয়?
- [ ] Client (Agency/Corporate tab) → corporate deal সেট হয়?
- [ ] Invoice open হয়? PDF/print ঠিক দেখায় (mobile-এ-ও)?
- [ ] Payments page → cash in hand / account balance ঠিক?
- [ ] Refund/Void → paid হলে টাকা ফেরত, unpaid হলে penalty owe?
- [ ] Reissue → ticket fare + invoice বাড়ে?
- [ ] Admin → Agency Report, Subscriptions, Support, Settings সব খোলে?
- [ ] Email/WhatsApp auto-invoice (Settings → Integrations-এ SMTP/WhatsApp connect করার পর)

কোথাও সমস্যা পেলে — Vercel → আপনার project → **Logs / Runtime Logs** দেখুন, ওখানে
server error গুলো (console.error সহ) দেখা যায়। সেই error আমাকে পাঠালে আমি ঠিক করে দেব।

---

## সাধারণ সমস্যা ও সমাধান

| সমস্যা | কারণ / সমাধান |
|---|---|
| Login-এর পর সব redirect হয় | env var ভুল/missing → Supabase URL+keys আবার মিলিয়ে দিন |
| "supabase not configured" | `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` সেট হয়নি |
| Admin login "no access" | email `PLATFORM_ADMIN_EMAILS`-এ নেই, বা ওই email-এ Supabase user নেই |
| Cron চলে না | `CRON_SECRET` সেট আছে কিনা; Hobby-তে hourly হয় না (daily করুন) |
| Table/column error | `setup.sql` পুরোটা চালানো হয়নি → আবার চালান |
| Email/WhatsApp যায় না | Settings → Integrations-এ SMTP/WhatsApp connect করতে হবে |

> ⚠️ পুরোনো API key যেগুলো আগে কোথাও paste হয়েছিল সেগুলো Supabase/Anthropic-এ rotate করে নিন।
