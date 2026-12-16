# Sccuni — add papers and sync to your website (Windows)
This copy includes the current site, exam layout, supplied Urdu font, dashboard,
all existing approved records and the Chemistry 2013 Group I paper.

## Recommended: one-time GitHub Desktop setup (no personal access token)
1. Install Node.js 24 LTS from https://nodejs.org/ and GitHub Desktop from
   https://desktop.github.com/. Chrome or Microsoft Edge must be installed.
2. Open GitHub Desktop, sign in to the GitHub account that owns the repository.
3. File > Clone repository > URL: https://github.com/hr9783270-a11y/sccuni-past-papers
   Choose a folder on your PC. Use this **cloned folder** for future changes, not
   a separately extracted ZIP. Do not copy an older ZIP over a newer clone.
4. Click Fetch origin / Pull origin before each batch so your clone is current.
5. Open the cloned project in File Explorer. Create/open incoming-papers.
   Copy or drag your JSON files (or ZIP archives containing JSON files) there.
6. Double-click IMPORT-PAPERS.cmd. On the first run it installs Node packages.
   It validates the batch, then writes individual normalized records to data/papers.
   No new records are written if validation reports errors. Move processed raw files
   out of incoming-papers, or leave them there; exact repeats are skipped.
7. Optional: double-click PREVIEW-WEBSITE.cmd, wait for the build to finish,
   then visit http://127.0.0.1:8765/ in a browser. It displays the same site
   and generated PDFs. Stop it with Ctrl+C in its command window.
8. Back in GitHub Desktop, review the changed files under data/papers, enter a
   commit message (e.g., Add Faisalabad Chemistry papers), Commit to main, then
   Push origin. Vercel automatically rebuilds the site from GitHub main.
9. Check https://sccuni-past-papers.vercel.app/ and open your new paper.
   This may take a few minutes while Vercel rebuilds all PDF files.

You can also add a valid **single paper JSON** directly to data/papers/ with
its id as filename, then commit and push. The importer is recommended for
validation, wrappers, ZIP files, and duplicate prevention. ZIPs can contain
multiple JSONs in nested folders. Never place ZIPs in data/papers/.

## If you prefer the downloaded ZIP
Extract the project into a writable, non-system folder. The ZIP is a source
snapshot, not a Git clone. You can use the same IMPORT-PAPERS and PREVIEW-WEBSITE
scripts offline after dependencies have been installed. To publish, copy the
approved **data/papers/*.json** files into your up-to-date GitHub Desktop clone.
Review and push them. Copy only new or intentionally updated papers.
The website is NOT synchronized merely because you save a file on your PC.

## Existing paper updates
If the importer reports an existing ID with different content, review it first.
For an intentional update to the same paper/group, run in the cloned project's
terminal: npm run import -- --replace
Don't use --replace to give an old ID to a different paper.

## Final static hosting
When all records are live, pull the latest main with GitHub Desktop, then open
the project's terminal and run npm ci and npm run build.
Before building for the final domain, set SITE_URL to that exact origin
(in PowerShell: $env:SITE_URL="https://your-domain.com").
Upload the contents of dist/ to the final web hosting document root. It includes
the paper HTML, all generated PDFs, assets, sitemap.xml and robots.txt. The web
studio requires a Node API, and will not publish from a static-only host.
Never upload .env or node_modules. The source ZIP intentionally omits these.
