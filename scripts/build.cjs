#!/usr/bin/env node
'use strict';
/**
 * Static build for chugc.site
 *   node scripts/build.cjs           build into ./public (HTML colocated with assets)
 *   node scripts/build.cjs --check   verify the built output is up to date
 */
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, PUBLIC, data } = require('./lib/core.cjs');
const S = require('./lib/structure.cjs');
const { buildSearchIndex } = require('./lib/search.cjs');

const pageBuilders = {
  home: require('./pages/home.cjs'),
  about: require('./pages/about.cjs'),
  academics: require('./pages/academics.cjs'),
  teachers: require('./pages/teachers.cjs'),
  routine: require('./pages/routine.cjs'),
  admission: require('./pages/admission.cjs'),
  student: require('./pages/student.cjs'),
  misc: require('./pages/misc.cjs'),
};

function routes() {
  const list = [];
  // single-page routes
  for (const p of S.pages) {
    if (p.id === 'search' || p.id === 'notfound') continue;
    const builder = pick(p.id);
    list.push({ path: p.path, html: builder() });
  }
  // generated subject + department pages, sitemap
  for (const [id, fn] of Object.entries(pageBuilders)) {
    if (typeof fn.routes === 'function') list.push(...fn.routes());
  }
  list.push({ path: '/search/', html: pageBuilders.misc.search() });
  list.push({ path: '/404.html', html: pageBuilders.misc.notfound() });
  return list;
}

function pick(id) {
  const map = {
    home: () => pageBuilders.home.build(),
    about: () => pageBuilders.about.intro(),
    history: () => pageBuilders.about.history(),
    campus: () => pageBuilders.about.campus(),
    governance: () => pageBuilders.about.governance(),
    notices: () => pageBuilders.about.notices(),
    'domain-renewal': () => pageBuilders.misc.domainRenewal(),
    gallery: () => pageBuilders.about.gallery(),
    app: () => pageBuilders.misc.app(),
    contact: () => pageBuilders.about.contact(),
    colophon: () => pageBuilders.about.colophon(),
    mahadin: () => pageBuilders.misc.mahadin(),
    feedback: () => pageBuilders.misc.feedback(),
    academics: () => pageBuilders.academics.overview(),
    departments: () => pageBuilders.academics.departmentsIndex(),
    subjects: () => pageBuilders.academics.subjectsIndex(),
    honours: () => pageBuilders.academics.honours(),
    teachers: () => pageBuilders.teachers.page(),
    routine: () => pageBuilders.routine.page(),
    admission: () => pageBuilders.admission.page(),
    study: () => pageBuilders.student.study(),
    tracker: () => pageBuilders.student.tracker(),
    practice: () => pageBuilders.student.practice(),
    exam: () => pageBuilders.student.exam(),
  };
  if (!map[id]) throw new Error(`No builder for route: ${id}`);
  return map[id];
}

function outFile(routePath) {
  if (routePath === '/404.html') return path.join(PUBLIC, '404.html');
  const clean = routePath.replace(/^\//, '').replace(/\/$/, '');
  return path.join(PUBLIC, clean ? clean : '.', 'index.html');
}

async function main() {
  const check = process.argv.includes('--check');
  const list = routes();
  const seen = new Set();
  const written = [];
  let stale = 0;

  for (const r of list) {
    if (seen.has(r.path)) throw new Error(`Duplicate route: ${r.path}`);
    seen.add(r.path);
    const file = outFile(r.path);
    const html = r.html.trimStart();
    if (!html.startsWith('<!DOCTYPE html>')) throw new Error(`Route ${r.path} did not render a document`);
    if (check) {
      const prev = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
      if (prev !== html) { console.error(`STALE ${path.relative(ROOT, file)}`); stale++; }
    } else {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, html);
      written.push(path.relative(ROOT, file));
    }
  }

  // Explicit route allowlist for the experimental per-page editor.
  const pageFile = path.join(PUBLIC, 'assets/data/night-pages.json');
  const pageContent = JSON.stringify(list.filter(r => /^\/(?:[a-z0-9-]+\/)*$/.test(r.path)).map(r => ({path:r.path,title:((r.html.match(/<title>([^<]+)<\/title>/) || [])[1] || r.path)}))) + '\n';
  if (check) {
    if (!fs.existsSync(pageFile) || fs.readFileSync(pageFile, 'utf8') !== pageContent) { console.error('STALE public/assets/data/night-pages.json'); stale++; }
  } else {
    fs.mkdirSync(path.dirname(pageFile), {recursive:true}); fs.writeFileSync(pageFile, pageContent);
  }

  // Compact public source snapshots make multi-page backup recovery use one
  // asset fetch instead of exceeding Workers Free subrequest limits.
  const {compilePage} = await import('../worker/page-editor.mjs');
  const snapshotFile = path.join(PUBLIC, 'assets/data/night-page-restore.json');
  const snapshots = [];
  for (const r of list.filter(r => /^\/(?:[a-z0-9-]+\/)*$/.test(r.path))) {
    const b = await compilePage(r.html.trimStart(), r.path);
    snapshots.push({path:b.path,hash:b.hash,slots:b.slots.map(({id,type,original}) => ({id,type,original}))});
  }
  const snapshotContent = JSON.stringify(snapshots) + '\n';
  if (check) {
    if (!fs.existsSync(snapshotFile) || fs.readFileSync(snapshotFile,'utf8') !== snapshotContent) { console.error('STALE public/assets/data/night-page-restore.json'); stale++; }
  } else fs.writeFileSync(snapshotFile,snapshotContent);

  // Static source used by the experimental editor; never contains private data.
  const routineFile = path.join(PUBLIC, 'assets/data/class-routine.json');
  const routineContent = JSON.stringify(data.classRoutine) + '\n';
  if (check) {
    if (!fs.existsSync(routineFile) || fs.readFileSync(routineFile, 'utf8') !== routineContent) { console.error('STALE public/assets/data/class-routine.json'); stale++; }
  } else {
    fs.mkdirSync(path.dirname(routineFile), {recursive: true});
    fs.writeFileSync(routineFile, routineContent);
  }

  const noticeFile = path.join(PUBLIC, 'assets/data/site-notices.json');
  const noticeContent = JSON.stringify(data.notices.notices) + '\n';
  if (check) {
    if (!fs.existsSync(noticeFile) || fs.readFileSync(noticeFile, 'utf8') !== noticeContent) { console.error('STALE public/assets/data/site-notices.json'); stale++; }
  } else {
    fs.mkdirSync(path.dirname(noticeFile), {recursive: true});
    fs.writeFileSync(noticeFile, noticeContent);
  }

  const teacherFile = path.join(PUBLIC, 'assets/data/site-teachers.json');
  const teacherData = [{id:'principal', teacher:data.teachers.principal}, ...data.teachers.departments.flatMap(d => d.teachers.map((teacher,i) => ({id:d.id + '-' + i, department:d.name, teacher})))];
  const teacherContent = JSON.stringify(teacherData) + '\n';
  if (check) {
    if (!fs.existsSync(teacherFile) || fs.readFileSync(teacherFile, 'utf8') !== teacherContent) { console.error('STALE public/assets/data/site-teachers.json'); stale++; }
  } else {
    fs.mkdirSync(path.dirname(teacherFile), {recursive: true});
    fs.writeFileSync(teacherFile, teacherContent);
  }

  // assets generated from data
  if (!check) {
    buildSearchIndex(list);
    require('./lib/extras.cjs').writeAll();
    fs.writeFileSync(path.join(PUBLIC, 'robots.txt'), require('./lib/extras.cjs').robots());
  }
  const sitemap = require('./lib/extras.cjs').sitemap;
  for (const [name, content] of [
    ['sitemap.xml', sitemap(list.map((r) => r.path))],
    ['sitemap-pages.xml', sitemap(list.map((r) => r.path), {simple: true, origin: 'https://chugc.cyou'})],
  ]) {
    const file = path.join(PUBLIC, name);
    if (check) {
      if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content) { console.error(`STALE public/${name}`); stale++; }
    } else fs.writeFileSync(file, content);
  }

  require('./lib/pwa.cjs').writeOrCheck(check);

  if (check && stale) { console.error(`\n${stale} page(s) out of date. Run: node scripts/build.cjs`); process.exit(1); }
  if (stale) return;
  console.log(check ? `OK — ${list.length} pages up to date.` : `Built ${list.length} pages + assets.`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });

module.exports = { routes, outFile };
