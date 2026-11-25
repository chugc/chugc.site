# Chunarughat Government College — information site

A Bengali-first, institution-focused static site with a linked academic and student-resource layer. It is an **unofficial** information site, not a college or government service. Content was consolidated from the [Web-Linked-Structure repository](https://github.com/chugc/Web-Linked-Structure); historical information and draft material are labelled on the site. Verify current notices, personnel, admission requirements and routines with the college and relevant education board.

## Build and test

Node.js 18 or newer is required. No npm packages or external build service are needed.

```sh
node scripts/build.cjs                # Generate HTML and indexes in public/
node scripts/build.cjs --check        # Check generated HTML is up to date
node --test tests/site.test.cjs       # Structural and content checks
python3 -m http.server 8080 --bind 0.0.0.0 --directory public
```

Deploy the contents of `public/` to a static host at the domain root. The site uses root-relative links. Static output is checked in for hosts that do not run a build.

## Structure

- `data/` holds structured institutional, subject, routine and practice material. `data/source/` retains extracted source data.
- `scripts/pages/` contains page renderers; `scripts/lib/` contains the shared layout, components and index generators.
- `public/` contains the built pages and locally hosted fonts, images, CSS and JavaScript.
- `tests/` contains Node's built-in test runner checks.

For optional mobile browser regression tests, make `playwright-core` available via `NODE_PATH`, start the local server, and run `MOBILE_TEST_URL=http://127.0.0.1:8080 CHROMIUM_PATH=/path/to/chromium node --test tests/mobile.test.cjs`. The test checks mobile and tablet widths and common controls; it skips when the browser or configuration is not supplied.

The site does not accept or store eShiksa, National University or other credentials. Chapter progress is stored locally in the visitor's browser; the site does not have a feedback backend or analytics. External portal links take users away from the site. The 2027 exam dates and AI-drafted practice questions are unverified and must not be treated as official.
