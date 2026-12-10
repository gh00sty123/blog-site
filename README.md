# Scene Pulse Media

A polished, serverless-ready Hollywood and streaming publication workspace.

## Current MVP

- Responsive editorial admin dashboard
- Public site preview
- Article publishing wizard with banner upload, categories, draft state, and SEO fields
- Ad network setup and placement controls
- Shared revenue ledger with gross income, expenses, net profit, and partner split
- SEO defaults and technical SEO readiness panel
- Supabase client configuration and Row Level Security schema

## Run locally

```bash
npm install
npm run dev
```

The app starts with demo content so the product can be reviewed before a Supabase project is connected.

## Connect Supabase

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local`.
3. Add the project URL and anon key to `.env.local`.
4. Open the Supabase SQL editor and run [`supabase/schema.sql`](./supabase/schema.sql).
5. Enable email/password or magic-link authentication in Supabase Auth.
6. Create the first user, then add that user to `workspace_members` with the `owner` role.

The schema includes workspace membership, articles, categories, ad networks, ad placements, immutable ad slot versions, impression events, revenue entries, and an audit log. Replacing an ad creates a new `ad_slot_versions` row; the old code/link is retained and can be marked inactive without deleting it. Impression events point to the exact slot version that served them. Row Level Security ensures a partner only sees records belonging to a workspace they belong to.

## Production roadmap

1. Replace demo arrays with Supabase queries and realtime subscriptions.
2. Add Supabase Storage buckets for article banners and an image validation policy.
3. Complete the email invite flow for partners and editors.
4. Add Edge Functions for CSV imports and supported ad-network API syncs.
5. Add scheduled publishing and a server-rendered public article route for maximum SEO performance.
6. Connect Google Search Console and analytics after the domain is selected.

## Build

```bash
npm run build
```
