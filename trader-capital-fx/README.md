# Trader Capital FX

Static site (`public/`) plus API (`functions/api/[[path]].js`) on Cloudflare Pages + D1.

Cloudflare Pages build settings: Framework preset None, build command empty, build output directory `public`.
Bindings (set in the dashboard, not in code): D1 database as `DB`; secrets `ADMIN_PASSWORD` and `AUTH_SECRET`.
Run `schema.sql` once in the D1 console. Admin is at `/admin`.
