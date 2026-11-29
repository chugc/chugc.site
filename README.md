# Chunarughat Government College — information site

A Bengali-first, institution-focused static site with a linked academic and student-resource layer. It is an **unofficial** information site, not a college or government service. Content was consolidated from the [Web-Linked-Structure repository](https://github.com/chugc/Web-Linked-Structure); historical information and draft material are labelled on the site. Verify current notices, personnel, admission requirements and routines with the college and relevant education board.

## Copyright and third-party licenses

See [LICENSE](LICENSE) and [COPYRIGHT.md](COPYRIGHT.md) for the rights-reservation notice and its scope. Previously granted AGPL rights in the subject scenes remain in effect, and bundled fonts and other third-party materials retain their own licenses and owners' rights. This is an unofficial site; the notice does not imply institutional endorsement.

## Build and test

Node.js 18 or newer is required. No npm packages or external build service are needed.

```sh
node scripts/build.cjs                # Generate HTML and indexes in public/
node scripts/build.cjs --check        # Check generated HTML is up to date
node --test tests/site.test.cjs       # Structural and content checks
python3 -m http.server 8080 --bind 0.0.0.0 --directory public
```

Deploy the contents of `public/` at the domain root. The site uses root-relative links. Static output is checked in for hosts that do not run a build. The feedback form additionally requires the Cloudflare Worker endpoint in `worker/index.mjs`; a static-only host needs an equivalent `/api/feedback` backend. For Cloudflare Workers Builds, `wrangler.jsonc` configures the `main` Worker, the `public/` assets directory, custom 404 pages, and the required Preview configuration. On the configured hosts `chugc.cyou`, `main.chugc.workers.dev`, and `chugc.site`, the Worker adjusts sitemap, robots and page metadata to match the requested host; it does not redirect or designate one site-wide primary domain. Unrecognized hosts use the generated `chugc.site` metadata rather than reflecting arbitrary hostnames. A static-only host does not receive these per-host rewrites. Search engines may still select a canonical URL among duplicate pages. Document HTML and metadata requests use the Worker; ordinary static assets bypass it. Production deploys use `npx wrangler deploy`; branch previews use `npx wrangler preview`. Changes to page sources should be built and checked in before deployment.

## Structure

- `data/` holds structured institutional, subject, routine and practice material. `data/source/` retains extracted source data.
- `scripts/pages/` contains page renderers; `scripts/lib/` contains the shared layout, components and index generators.
- `public/` contains the built pages and locally hosted fonts, images, CSS and JavaScript.
- `tests/` contains Node's built-in test runner checks.

For optional mobile browser regression tests, make `playwright-core` available via `NODE_PATH`, start the local server, and run `MOBILE_TEST_URL=http://127.0.0.1:8080 CHROMIUM_PATH=/path/to/chromium node --test tests/mobile.test.cjs`. The test checks mobile and tablet widths and common controls; it skips when the browser or configuration is not supplied.

## Subject animations and sources

Subject scenes are adapted from [numb-netizen/Temp](https://github.com/numb-netizen/Temp) at revision `5498a64cd68a78492ed91ff7de718111f954531d`. The imported scene files are licensed under GNU AGPL v3; their unminified source, adaptation notice and license are in `public/assets/vendor/subject-scenes/`. Placement changes are in `public/assets/css/subject-scenes-adapter.css`. Animations honor the operating system’s reduced-motion preference. The lightweight animation control slows movement and disables some paint-heavy effects while keeping the scenes moving; offscreen scenes are paused to save resources.

`data/recent-sources.json` records the research date, links and verification limits. A newspaper report is explicitly attributed and not presented as board-verified results. Indexed historical notice titles are not treated as current circulars.

The site does not accept or store eShiksa, National University or other credentials. Chapter progress is stored locally in the visitor's browser. The feedback form forwards the name, subject, message, and optional mobile number and email through the Cloudflare Worker to the supplied Google Apps Script web app; no feedback database or GitHub Actions worker is used by this repository. The known Apps Script accepts the name and email directly but has no mobile field, so the bridge includes the mobile number on a separate line in the page field (as well as sending it as `phone`) to avoid losing it to the message length limit. Its actual deployed code and delivery behavior must be verified with the script owner. Google, Cloudflare and the script operator may process submitted data; the public endpoint is subject to the Apps Script deployment's permissions, quotas and abuse protections. A health response alone does not prove delivery; test a real submission with the operator and do not assume a timeout means the message was not sent. External portal links take users away from the site. The 2027 exam dates and AI-drafted practice questions are unverified and must not be treated as official.

### পুরোনো সাইটের গ্যালারি ও বিজ্ঞপ্তি

`data/archive-gallery.json`-এ কলেজের ১৪ এপ্রিল ২০২৬-এর সংরক্ষিত মূল পৃষ্ঠার ১০টি ছবির URL এবং সংরক্ষিত ভিডিও তালিকার শিরোনাম/YouTube ID রাখা হয়েছে। ভিডিও তালিকার দ্বিতীয় ও তৃতীয় পৃষ্ঠা ১৫ নভেম্বর ২০২৫-এর capture; পুরোনো পৃষ্ঠায় না থাকা তথ্য অনুমান করা হয়নি। Wayback ছবির ফাইল এখানে ডাউনলোড বা দৃশ্যগতভাবে যাচাই করা যায়নি: গ্যালারিতে ব্যবহারকারী চাইলে তবেই সেগুলি আর্কাইভ থেকে লোডের চেষ্টা হয়; মূল উৎসের লিংক ও ব্যর্থতার বার্তা রয়েছে। YouTube লিংক ক্লিক করলে বাইরের সাইট খুলবে, ভিডিওর বর্তমান প্রাপ্যতা নিশ্চিত নয়। ক্যাম্পাসের বিদ্যমান ছবি স্থানীয়। ছবির স্বত্ব মূল অধিকারীদের।

অভিভাবক সমাবেশের বিজ্ঞপ্তি ও ছবি `chugc/Web-Linked-Structure`-এর সংরক্ষিত কপি থেকে নেওয়া; ইভেন্টের ২০২৬ সালের নির্দিষ্ট সময়সূচি ও কলেজ অফিসে নিশ্চিত করার পরামর্শ নোটিশ পৃষ্ঠায় রয়েছে। আর্কাইভের capture date প্রকাশের বা সর্বশেষ হালনাগাদের তারিখ নয়।

### তথ্যের অবস্থা ও তালিকার সংখ্যা

প্রাতিষ্ঠানিক তথ্য ও শিক্ষার্থী প্রস্তুতির প্রবেশপথ হোমপেজে আলাদা। ব্যবহারকারীর অনুরোধে শিক্ষক ও রুটিনের প্রতিটি কার্ডে পুনরাবৃত্ত ‘যাচাই বাকি’ সতর্কতা সরানো হয়েছে; উৎসের লিংক রাখা হয়েছে। ১৪ জন অধ্যক্ষ ও শিক্ষকের নাম-নম্বর `chugc/Web-Linked-Structure` (f996ec2f4e87741d30767d883b38886f34e03dd2), `numb-netizen/Web-Linked-Structure` (748c5037fbdaa6e5a6576a9baf5bf774c1e9733c) এবং `numb-netizen/Temp` (a1d73686e479d0014276fb023f5b4110d0e4f147)-এর শিক্ষক কার্ডের সঙ্গে মিলেছে। এগুলো একই তালিকার কপি হতে পারে; এই তুলনা স্বতন্ত্রভাবে বর্তমান কর্মস্থল বা নম্বর নিশ্চিত করে না। রুটিনের উৎসে প্রকাশের তারিখ উল্লেখ নেই। ভর্তি পৃষ্ঠার ধাপ সাধারণ নির্দেশনা, কোনো নির্দিষ্ট শিক্ষাবর্ষের ভর্তি বিজ্ঞপ্তি নয়। আর্কাইভের তথ্য ও খসড়া সময়সূচি তাদের উৎস ও অবস্থা অনুযায়ী চিহ্নিত থাকে।

`data/subjects.json`-এর সব গ্রুপের এন্ট্রি যোগ করে ৩৯৪: সাধারণ বিষয়ে ১৫৯, বিজ্ঞান ৭৫, মানবিক ৭৫ ও ব্যবসায় শিক্ষায় ৮৫। এগুলো উৎস তালিকার এন্ট্রি, একজন শিক্ষার্থীর জন্য বাধ্যতামূলক বা যাচাইকৃত সিলেবাসের অধ্যায়সংখ্যা নয়। সাধারণ বিষয় বিভাগীয় সংখ্যার মধ্যে অন্তর্ভুক্ত নয়।

## Installable app and native beta builds

The HTTPS site is an installable PWA on supporting browsers. `scripts/lib/pwa.cjs` enumerates the generated local site and produces a versioned `public/sw.js` during `node scripts/build.cjs`; `--check` also checks that worker. Its cache contains only same-origin, static GET resources; HTML is network-first and a cached fallback is explicitly marked offline. No credentials or external pages, videos or archival images are cached. The initial online cache installation must finish before offline use is possible. Browser storage eviction, private browsing, unsupported WebViews or an interrupted installation can prevent offline use. Old notices, admissions, staff and routines must be verified after reconnecting. A new worker waits for existing tabs to close before replacing the old one.

`android/` is a WebView shell for `https://main.chugc.workers.dev/`, API 23+, with no JavaScript bridge, file access or in-app external browsing. `desktop/` is a sandboxed Electron shell for Windows and Linux x64. Both bundle a static copy of the site for offline use even on first launch. Known resources use the live site when available; if the network fails, the bundled snapshot is shown with an offline warning. Bundled information can become outdated until the app is updated. The PWA still requires its initial online installation and completed cache. Progress/preferences are separate in each app and browser, and are lost on clearing app data. Native binaries do not automatically update themselves; the site can update when connected. External links open in the system browser, so portals and video require internet. These are unofficial apps, not college- or government-endorsed.

To conserve GitHub Actions usage, no workflow in this repository runs automatically on pushes or pull requests. Run `node scripts/build.cjs --check`, `node --test tests/site.test.cjs tests/feedback-worker.test.cjs desktop/policy.test.cjs desktop/offline.test.cjs`, and `python3 tests/android_signing_test.py` locally before proposing changes; native builds should also be tested when their code changes. Cloudflare's deployment is separate from GitHub Actions. `Build college apps` runs only when manually dispatched or called by the manual release workflow, and builds a **debug-signed Android APK for testing only**, an unsigned Windows x64 installer and ZIP, and unsigned Linux x64 DEB (Debian/Ubuntu), RPM (Fedora), and tar.gz packages. The workflow also verifies release signing using a disposable CI key; those CI release outputs are not uploaded. Debug keys differ between runners and a debug APK cannot update a release-signed installation. Desktop builds are not code signed and OS warnings are expected. These are beta builds, not official college applications. Successful workflow artifacts may require GitHub login and expire after seven days; no GitHub Release or store publication is implied.

The separate **Android signed test build** workflow is manually dispatched on `main` and generates a signed APK and AAB plus SHA-256 checksums, with no automatic publication. Before running it, restrict the `android-release` GitHub Environment to the `main` branch via Settings → Environments → android-release → Deployment branches (and consider required reviewers). Its `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` environment secrets must contain the base64 PKCS12 upload keystore and its password; the alias is `chugc-upload`. The environment's branch restriction is essential: an in-workflow `if` alone cannot stop a malicious branch from changing the workflow. Protect `main`, review workflow/dependency changes, and grant access only to trusted maintainers. Never expose the secrets to pull request jobs or print them. After setting restrictions and secrets, use Actions → Android signed test build → Run workflow → main, or `gh workflow run android-release.yml --ref main`. The runner decodes the keystore to a temporary file, removes it on exit, checks the APK signature against the supplied key and checks the AAB signature. The APK can be installed for testing; an AAB is for distribution tooling and is not directly installable. The workflow is not configured to publish to Google Play. With Play App Signing, Play's app-signing certificate may differ from this upload certificate. Preserve the original key and password securely; a new key will generally not update an already signed installation. Never commit or share the keystore or password.

To create a **new** Android upload keystore on your own Windows PC, install Python and JDK 17+ and run this command in PowerShell from the repository root:

```powershell
py scripts/android_signing.py create-key --directory "$HOME\chugc-android-signing"
```

The script runs `keytool` interactively and creates `chugc-upload-key.p12` with alias `chugc-upload` in that directory. It does not overwrite an existing file. Do not create a replacement for an already published app's existing key: retain its original key. Back up the keystore securely and store its password separately; never share either in chat or commit them. Ignoring common keystore extensions is a safeguard, not a substitute for checking what you commit. This utility only creates a key; it does not yet configure a signed Android release. With Play App Signing, the upload key and the Play-managed app signing key can be different.

The app display name is `cgc`; existing Android application ID and desktop app ID are retained. **Publish cgc beta** is a separate manually dispatched `main` workflow. It runs the site, desktop, debug and real-key Android builds before preparing APK, AAB, Windows installer/ZIP, Linux DEB/RPM/tarball and checksums. Only after all builds succeed does it create a GitHub pre-release and push the same files to `ghcr.io/chugc/cgc:0.1.0-beta.2` as an OCI artifact. It does not publish to Google Play or operate an apt/dnf repository. A newly created GitHub package may need its visibility changed to public by a package administrator; GitHub Packages and Actions permissions can also prevent publication. This workflow never exposes Android signing secrets to pull-request builds. Packages and release steps are separate, so check both results. The beta is not a substitute for testing installers and the Android app on actual devices.

For local builds: Android requires JDK 17, Android SDK 35 and Gradle 8.10.2 (`cd android && gradle assembleDebug`). Desktop requires Node 22 (`cd desktop && npm ci && npm test && npm run dist:win` or `npm run dist:linux`). Build on the corresponding OS. Browser regression: `MOBILE_TEST_URL=http://127.0.0.1:8080 CHROMIUM_PATH=/path/to/chromium node --test tests/pwa.test.cjs` with `playwright-core` in `NODE_PATH` checks first online install, offline fallback, retained local data and reconnection. Native runners/builds are distinct from that browser test and need their own platform verification.


### cgc lite (development)

`lite/` is a separate Tauri system-WebView desktop build (Windows x64 NSIS, Linux x64 Debian/Ubuntu DEB and Fedora RPM). It embeds the site and attempts fresh data online; on failure it uses saved public pages where available or the embedded snapshot, with a stale-data warning. It uses a separate app origin, so progress and preferences do not transfer automatically from the browser, Android, or Electron. The Lite app needs the system WebView2 runtime on Windows and WebKitGTK on Linux; installer size does not include those system runtimes. External portals, videos and remote archive images still require internet. Offline first launch applies to bundled pages only, not newly added pages unknown to that build. Test the installers on real devices before distribution. Builds are unsigned.

Build on the target OS after installing Rust, Tauri prerequisites and Node 22: `cd lite && npm ci && npm run test:rust && npm run build:windows` (Windows) or `npm run build:linux` (Linux). The Linux build needs WebKitGTK 4.1 development libraries, `libappindicator3-dev`, `librsvg2-dev`, `patchelf` and `rpm`.
