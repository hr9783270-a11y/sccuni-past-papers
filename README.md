# Sccuni past papers — publishing studio + static student archive

Student-facing site for Pakistan 9th, 10th, 11th and 12th class past exam papers.
The existing `papers.json` is the seed. Each approved upload is committed as
`data/papers/<id>.json` and replaces a matching seed ID; no database or paid
CMS is required. Every published year receives a downloadable PDF generated from the same rendered exam sheets, using headless Chromium, the same colors and embedded fonts. Existing PDF filenames are preserved.
The supplied eight incomplete year bundles stay in `data/in-review.json`.

## Run and test locally
Use Node.js 24 LTS (22.17+ also supported); install dependencies before building. On Windows/macOS, Chrome or Edge is needed for PDF generation.
```sh
npm ci
npm run build
npm test
npm run build
ADMIN_PASSWORD='your-own-12-plus-character-password' npm run dev
```
On Windows PowerShell: `$env:ADMIN_PASSWORD='your-own-strong-password'; npm run dev`.
Open http://127.0.0.1:8765/studio/ to sign in, upload multiple JSON files,
review validation errors, edit an individual draft record and publish valid
records. In local mode this writes files and regenerates `dist/`. The local
server only listens on loopback. Commit data/papers/ to GitHub when ready.

## Vercel
1. Import this GitHub repository into Vercel. Root directory: repository root;
   Framework: Other; Build command: npm run build; Output: dist.
2. Configure environment variables (do not send secrets in chat): ADMIN_PASSWORD
   (long random password, at least 12 characters), GITHUB_TOKEN (fine-grained
   token limited to this single repository with Contents read/write permission),
   GITHUB_REPOSITORY=hr9783270-a11y/sccuni-past-papers, GITHUB_BRANCH=main.
   Keep the Vercel production branch set to main. For preview branch testing
   set GITHUB_BRANCH to that preview branch, not main.
3. Set SITE_URL to the actual public origin (e.g. your Vercel domain for preview,
   then https://sccuni.com for final production). It must not contain a path.
4. Redeploy after adding env vars. Sign in at /studio/. Each successful publish
   creates one Git commit with all approved records; Vercel's Git integration
   then rebuilds and publishes. The commit is confirmed independently of
   Vercel build progress. Check the Deployments tab if it does not appear.
5. Use a strong password, protect Vercel access, and rotate token periodically.
   The temporary review password is stored as a server-side digest; set ADMIN_PASSWORD to override it. The dashboard supports validation/export without a GitHub token, but publishing is disabled. Never expose the token
   in browser code. No unauthenticated write endpoint exists.

The publishing endpoint accepts individual normalized records, JSON arrays,
{papers:[...]}, and the grouped format when each group contains a papers array.
The medium-based wrapper adapter attempts to pair languages but incomplete or
review-flagged groups are blocked; confirm transcription, marks and language
before removing review flags. Validation does not certify archival accuracy.
Batch upload is limited to 80 groups / approximately 3.5 MB; split larger batches.

## Final host migration
Once uploads are complete, pull the latest GitHub main branch and run npm run build
with SITE_URL set to the final public origin. Upload the *contents of dist/*
to a static host root (or keep Vercel and add the custom domain). Static files
include crawlable HTML, sitemap.xml, robots.txt, styles, and any existing PDFs.
If deploying at a subdirectory, change route/asset base or use the intended
domain root. The studio's publishing API needs Node serverless or the local
studio; do not expose the local server publicly. For a final static-only host
remove dist/studio and optionally remove its footer link. Keep source in Git.

## SEO
Keyword research source: Past_Papers_Keyword_Clusters, user provided, Matric,
Intermediate, Boards and Clusters tabs. Class, subject, board and year pages
follow the search hierarchy. 11th = 1st Year; 12th = 2nd Year. Each available
page has a unique title, descriptive text, H1, canonical URL, social metadata,
internal links, BreadcrumbList and paper-level LearningResource JSON-LD.
Empty class pages are noindex and excluded from sitemap; incomplete records
are excluded. Archive has no claim of solved papers or official affiliation.
All PDFs regenerate at build time from the exam HTML. Jameel Noori Nastaleeq is served as lossless WOFF2 (the source font is split into binary parts and assembled by build.cjs). The initial paper-page font load is larger than before, but browsers cache it. Feedback is a front-end-only draft until a backend is connected.
Submit sitemap in Google Search Console after connecting the final domain.
No tool can guarantee 10/10 SEO or search ranking; run Lighthouse and Search
Console after deployment and monitor real-world speed/indexing.

## Folder-based publishing (no dashboard token)
See WINDOWS-START-HERE.md. Import JSON files or ZIP archives from incoming-papers/ with npm run import, then commit and push approved data/papers/ files using GitHub Desktop. The raw inbox is ignored by Git. See IMPORT-PAPERS.cmd and PREVIEW-WEBSITE.cmd for Windows shortcuts.
