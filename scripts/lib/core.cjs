'use strict';
// Shared helpers for the static build. No runtime dependency, no bundler.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'data');
const PUBLIC = path.join(ROOT, 'public');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const data = {
  college: readJson(path.join(DATA, 'college.json')),
  domainStatus: readJson(path.join(DATA, 'domain-status.json')),
  archiveGallery: readJson(path.join(DATA, 'archive-gallery.json')),
  teachers: readJson(path.join(DATA, 'teachers.json')),
  subjects: readJson(path.join(DATA, 'subjects.json')),
  classRoutine: readJson(path.join(DATA, 'source', 'class-routine.json')),
  studyRoutines: readJson(path.join(DATA, 'study-routines.json')),
  exams: readJson(path.join(DATA, 'exam-calendar-2027.json')),
  notices: readJson(path.join(DATA, 'notices.json')),
  recentSources: readJson(path.join(DATA, 'recent-sources.json')),
  ictMcq: readJson(path.join(DATA, 'mcq', 'ict-chapter-mcq.json')),
  banglaMcq: readJson(path.join(DATA, 'mcq', 'bangla-1-mcq.json')),
  topologyMcq: readJson(path.join(DATA, 'mcq', 'ict-topology-cable.json')),
};

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bn = (value) => String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
const escape = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escapeAttr = escape;

const slug = (value) =>
  String(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

/** "2027-06-06" -> Bengali long date. Formatted with an explicit UTC date to stay deterministic. */
const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
function dateBn(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${bn(d)} ${MONTHS_BN[m - 1]} ${bn(y)}`;
}

/** Total number of chapters across every subject, used by the dashboard counters. */
const totalChapters = data.subjects.subjects.reduce((sum, s) => sum + s.chapters.length, 0);
const subjectById = Object.fromEntries(data.subjects.subjects.map((s) => [s.id, s]));
const deptOrder = [
  { id: 'science', nameBn: 'বিজ্ঞান', gradeKey: 'বিজ্ঞান', icon: 'flask', group: 'science' },
  { id: 'humanities', nameBn: 'মানবিক', gradeKey: 'মানবিক', icon: 'book', group: 'humanities' },
  { id: 'commerce', nameBn: 'ব্যবসায় শিক্ষা', gradeKey: 'ব্যবসায় শিক্ষা', icon: 'briefcase', group: 'commerce' },
];

module.exports = {
  ROOT, DATA, PUBLIC, data, bn, escape, escapeAttr, slug, dateBn,
  totalChapters, subjectById, deptOrder, MONTHS_BN, WEEKDAYS_BN, readJson,
};
