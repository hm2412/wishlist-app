# Connecting to Supabase

Menu names may differ slightly from these, as dashboards change.

1. **Create a project** at supabase.com (a free account is enough to start).
2. **Create the tables:** SQL Editor > New query > paste `supabase/schema.sql` > Run.
3. **Authentication > Sign In / Providers:**
   - Turn on **Allow anonymous sign-ins** (guests and unsigned-in creators use these).
   - Turn on **Allow manual linking** (lets a guest become an account without losing their activity).
   - Keep **Email** enabled with **Confirm email** on. Sign-in is by emailed link, with no passwords.
   - Enable **Google**. Create an OAuth client (type: Web) in Google Cloud Console > APIs & Services > Credentials.
     Add the callback URL shown on Supabase's Google page as an authorised redirect URI, then paste the client ID and secret into Supabase.
4. **Authentication > URL Configuration:** set Site URL to `http://localhost:5173` and add `http://localhost:5173/**` to Redirect URLs.
5. **Keys:** Project Settings > API. Copy the Project URL and the anon (publishable) key.
6. In the project folder: `cp .env.example .env.local`, paste both values, then `npm install` and `npm run dev`.

Before launch: add your real domain to Redirect URLs, set the same two variables on your host,
and configure custom SMTP (Authentication > SMTP). The built-in email service allows only a few emails per hour.

Check privacy once by hand: sign in as the owner, have a friend (another browser) claim and comment, then
open the browser's Network tab as the owner. No claims, comments or friend-added items should appear.
