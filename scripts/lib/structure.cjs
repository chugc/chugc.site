'use strict';
// The single source of truth for routes, navigation and breadcrumbs.
const { data, subjectById } = require('./core.cjs');

const ORIGIN = 'https://chugc.site';
const SITE_NAME = 'চুনারুঘাট সরকারি কলেজ';

/**
 * kind: institutional | academic | student | help
 * nav:  which main menu group, if any
 */
const pages = [
  { id: 'home', path: '/', nav: 'হোম', labelBn: 'হোম', shortBn: 'হোম', titleBn: 'চুনারুঘাট সরকারি কলেজ', icon: 'building' },

  { id: 'about', path: '/about/', nav: 'কলেজ পরিচিতি', labelBn: 'কলেজ পরিচিতি', shortBn: 'পরিচিতি', icon: 'info', kicker: 'প্রতিষ্ঠান' },
  { id: 'history', path: '/about/history/', nav: 'কলেজ পরিচিতি', labelBn: 'ইতিহাস ও ঐতিহ্য', shortBn: 'ইতিহাস', icon: 'clock', kicker: 'প্রতিষ্ঠান', parent: 'about' },
  { id: 'campus', path: '/about/campus/', nav: 'কলেজ পরিচিতি', labelBn: 'ক্যাম্পাস ও ডিসিপ্লিন', shortBn: 'ক্যাম্পাস', icon: 'building', kicker: 'প্রতিষ্ঠান', parent: 'about' },
  { id: 'gallery', path: '/gallery/', nav: 'গ্যালারি', labelBn: 'ফটো ও ভিডিও গ্যালারি', shortBn: 'গ্যালারি', icon: 'grid', kicker: 'প্রতিষ্ঠান' },
  { id: 'governance', path: '/about/governance/', nav: 'কলেজ পরিচিতি', labelBn: 'শিক্ষক পরিষদ', shortBn: 'পরিষদ', icon: 'users', kicker: 'প্রতিষ্ঠান', parent: 'about' },

  { id: 'academics', path: '/academics/', nav: 'একাডেমিক', labelBn: 'একাডেমিক কার্যক্রম', shortBn: 'একাডেমিক', icon: 'graduation', kicker: 'একাডেমিক' },
  { id: 'departments', path: '/departments/', nav: 'একাডেমিক', labelBn: 'বিভাগসমূহ', shortBn: 'বিভাগ', icon: 'layers', kicker: 'একাডেমিক', parent: 'academics' },
  { id: 'subjects', path: '/subjects/', nav: 'একাডেমিক', labelBn: 'বিষয় ও অধ্যায়', shortBn: 'বিষয়', icon: 'book', kicker: 'একাডেমিক', parent: 'academics' },
  { id: 'honours', path: '/honours/', nav: 'একাডেমিক', labelBn: 'স্নাতক (সম্মান)', shortBn: 'অনার্স', icon: 'star', kicker: 'একাডেমিক', parent: 'academics' },

  { id: 'routine', path: '/routine/', nav: 'রুটিন', labelBn: 'ক্লাস রুটিন', shortBn: 'রুটিন', icon: 'calendar', kicker: 'শিক্ষার্থী' },

  { id: 'teachers', path: '/teachers/', nav: 'শিক্ষক', labelBn: 'শিক্ষক পরিচিতি', shortBn: 'শিক্ষক', icon: 'users', kicker: 'প্রতিষ্ঠান' },

  { id: 'admission', path: '/admission/', nav: 'ভর্তি', labelBn: 'ভর্তি তথ্য', shortBn: 'ভর্তি', icon: 'checklist', kicker: 'শিক্ষার্থী' },

  { id: 'study', path: '/study/', nav: 'শিক্ষার্থী কর্নার', labelBn: 'স্টাডি প্ল্যান ও ট্র্যাকার', shortBn: 'স্টাডি', icon: 'checklist', kicker: 'শিক্ষার্থী' },
  { id: 'tracker', path: '/tracker/', nav: 'শিক্ষার্থী কর্নার', labelBn: 'অধ্যায় ট্র্যাকার', shortBn: 'ট্র্যাকার', icon: 'check', kicker: 'শিক্ষার্থী', parent: 'study' },
  { id: 'practice', path: '/practice/', nav: 'শিক্ষার্থী কর্নার', labelBn: 'MCQ অনুশীলন', shortBn: 'অনুশীলন', icon: 'chart', kicker: 'শিক্ষার্থী', parent: 'study' },
  { id: 'exam', path: '/exam-2027/', nav: 'শিক্ষার্থী কর্নার', labelBn: 'HSC ২০২৭ পরীক্ষা', shortBn: 'পরীক্ষা ২০২৭', icon: 'calendar', kicker: 'শিক্ষার্থী', parent: 'study' },

  { id: 'notices', path: '/notices/', nav: 'নোটিশ', labelBn: 'নোটিশ ও আর্কাইভ', shortBn: 'নোটিশ', icon: 'file', kicker: 'তথ্য' },
  { id: 'domain-renewal', path: '/domain-renewal/', nav: 'নোটিশ', labelBn: 'ডোমেইন নবায়নের দাবি', shortBn: 'ডোমেইন নবায়ন', icon: 'globe', kicker: 'সচেতনতা', parent: 'notices' },
  { id: 'app', path: '/app/', nav: 'অ্যাপ', labelBn: 'অ্যাপ ও ইনস্টল', shortBn: 'অ্যাপ', icon: 'grid', kicker: 'অ্যাপ' },
  { id: 'contact', path: '/contact/', nav: 'যোগাযোগ', labelBn: 'যোগাযোগ', shortBn: 'যোগাযোগ', icon: 'message', kicker: 'তথ্য' },

  { id: 'search', path: '/search/', labelBn: 'খুঁজুন', shortBn: 'খুঁজুন', icon: 'search' },
  { id: 'feedback', path: '/feedback/', labelBn: 'মতামত ও সমস্যা', shortBn: 'মতামত', icon: 'edit', kicker: 'সহায়তা', parent: 'contact' },
  { id: 'colophon', path: '/about/site/', labelBn: 'সাইট সম্পর্কে', shortBn: 'সাইট তথ্য', icon: 'shield', kicker: 'তথ্য', parent: 'about' },
  { id: 'mahadin', path: '/mahadin/', labelBn: 'Mahadin', shortBn: 'Mahadin', icon: 'users', kicker: 'পরিচিতি', parent: 'colophon' },
  { id: 'notfound', path: '/404.html', labelBn: 'পাতা পাওয়া যায়নি', shortBn: '৪০৪', icon: 'info' },
];

// canonical main navigation order
const NAV_ORDER = ['হোম', 'কলেজ পরিচিতি', 'একাডেমিক', 'রুটিন', 'শিক্ষক', 'ভর্তি', 'শিক্ষার্থী কর্নার', 'নোটিশ', 'গ্যালারি', 'অ্যাপ', 'যোগাযোগ'];

const byId = Object.fromEntries(pages.map((p) => [p.id, p]));
const byPath = Object.fromEntries(pages.map((p) => [p.path, p]));

// Subject pages are generated, so they are declared here too.
const subjectPages = data.subjects.subjects.map((s) => {
  const dept = data.teachers.departments.find((d) => d.id === s.department);
  return {
    id: `subject:${s.id}`,
    path: `/subjects/${s.id}/`,
    labelBn: s.nameBn,
    shortBn: s.nameEn,
    icon: s.icon,
    kicker: 'বিষয়',
    titleBn: `${s.nameBn} — অধ্যায় ও প্রস্তুতি`,
    parentPath: '/subjects/',
    deptNameBn: dept ? dept.name : '',
    subject: s,
  };
});
const allPages = pages.concat(subjectPages);
const pathOf = (id) => (byId[id] ? byId[id].path : `/`);
const subjectPath = (id) => `/subjects/${id}/`;

const crumbsFor = (id, extra = []) => {
  const p = byId[id];
  const trail = [{ labelBn: 'হোম', path: '/' }];
  if (p && p.parent) {
    const parent = byId[p.parent];
    if (parent) trail.push({ labelBn: parent.shortBn || parent.labelBn, path: parent.path });
  }
  if (p && p.path !== '/') trail.push({ labelBn: p.shortBn || p.labelBn, path: p.path });
  return trail.concat(extra);
};

/** Primary navigation, with `active` resolved for the current page id. */
function navGroups(activeId) {
  const active = byId[activeId];
  // walk to the root nav item so a child page still highlights its section
  let rootNav = active && active.nav;
  return NAV_ORDER.map((label) => {
    const items = pages.filter((p) => p.nav === label && !p.parent);
    const groupActive = rootNav === label;
    return { label, items, active: groupActive, firstPath: items[0] ? items[0].path : '/' };
  }).filter((g) => g.items.length);
}

/** Flat list for the mobile drawer, grouped by nav section. */
function drawerGroups() {
  const out = [];
  for (const label of NAV_ORDER) {
    const items = pages.filter((p) => p.nav === label);
    // include children directly after their parent
    const ordered = [];
    items.filter((p) => !p.parent).forEach((p) => {
      ordered.push(p);
      items.filter((c) => c.parent === p.id).forEach((c) => ordered.push(c));
    });
    if (ordered.length) out.push({ label, items: ordered });
  }
  out.push({ label: 'সহায়তা', items: [byId.feedback, byId.search, byId.colophon] });
  return out;
}

module.exports = {
  ORIGIN, SITE_NAME, pages, allPages, subjectPages, byId, byPath, pathOf, subjectPath,
  crumbsFor, navGroups, drawerGroups, NAV_ORDER, subjectById,
};
