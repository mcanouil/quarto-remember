// Check where "Resume" sends the reader for a given stored position.
// Run with: node tests/check-resume-path.cjs
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', '_extensions', 'remember', 'remember.js'), 'utf8');
const WEB = 'https://site.example/index.html';
const FILE = 'file:///tmp/book/index.html';

function element() {
  return {
    classList: { add() {}, contains: () => false, toggle() {} },
    style: { setProperty() {} },
    appendChild() {},
    insertBefore() {},
    setAttribute() {},
    addEventListener() {},
    removeEventListener() {},
    remove() {},
    contains: () => false,
    getBoundingClientRect: () => ({ top: 0 }),
  };
}

function storage(entries) {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

// Load the script on `pageUrl`, accept the banner if there is one, and return
// the address the script navigates to, 'scrolled' when it stays on the page, or
// null when it offers nothing.
function resume(pageUrl, entries, separateChapterState) {
  const page = new URL(pageUrl);
  let target = null;
  const location = {
    pathname: page.pathname,
    protocol: page.protocol,
    host: page.host,
    hash: page.hash,
    get href() { return page.href; },
    set href(value) { target = new URL(value, page).href; },
  };
  const buttons = [];
  const config = { 'project-type': 'book', 'separate-chapter-state': separateChapterState };
  const context = {
    URL,
    console,
    localStorage: storage(entries),
    sessionStorage: storage({}),
    history: {},
    location,
    matchMedia: () => ({ matches: false }),
    scrollTo: () => { target = 'scrolled'; },
    addEventListener() {},
    removeEventListener() {},
    setTimeout: () => 0,
    clearTimeout() {},
    document: {
      readyState: 'complete',
      body: element(),
      getElementById: (id) => (id === 'quarto-remember-config' ? { textContent: JSON.stringify(config) } : null),
      querySelector: () => null,
      createElement: (tag) => {
        const created = element();
        if (tag === 'button') buttons.push(created);
        return created;
      },
      addEventListener() {},
      removeEventListener() {},
    },
  };
  context.window = context;
  vm.runInNewContext(SCRIPT, context);
  if (buttons.length) buttons[0].onclick();
  return target;
}

function bookDirectory(pageUrl) {
  return new URL(pageUrl).pathname.replace(/\/[^/]*$/, '') || '/';
}

function position(pageUrl, url, hash) {
  return {
    'quarto-remember-position': JSON.stringify({ page: bookDirectory(pageUrl), url, hash, scrollY: 500 }),
    'quarto-remember-timestamp': String(Date.now()),
  };
}

function chapter(pageUrl, url, hash) {
  return {
    'quarto-remember-chapter': JSON.stringify({ page: bookDirectory(pageUrl), url, hash }),
  };
}

const refused = [
  [WEB, '//other.example/x'],
  [WEB, '/\\other.example/x'],
  [WEB, '\\\\other.example/x'],
  [WEB, '\\/other.example/x'],
  [WEB, '/\t/other.example/x'],
  [WEB, '/\n/other.example/x'],
  [WEB, ' //other.example/x'],
  [WEB, 'https://other.example/x'],
  [WEB, 'http://site.example/x'],
  [WEB, 'javascript:void(0)'],
  [WEB, 'data:text/html,x'],
  [WEB, 'blob:https://site.example/id'],
  [WEB, '/', '/other.example/x'],
  [WEB, 'https://site.example', '.other.example/x'],
  [WEB, ['//other.example/x']],
  [FILE, '//server/share/x.html'],
  [FILE, 'https://site.example/x'],
  [FILE, 'javascript:void(0)'],
];

const accepted = [
  [WEB, '/chapter.html', '', 'https://site.example/chapter.html'],
  [WEB, '/chapter.html', '#part', 'https://site.example/chapter.html#part'],
  [WEB, '/a%20b.html', '', 'https://site.example/a%20b.html'],
  [WEB, 'https://site.example/chapter.html', '', 'https://site.example/chapter.html'],
  [FILE, '/tmp/book/chapter.html', '', 'file:///tmp/book/chapter.html'],
];

let failures = 0;
function expect(label, actual, wanted) {
  if (actual !== wanted) {
    failures += 1;
    console.error(`FAIL: ${label}: expected ${wanted}, got ${actual}`);
  }
}

for (const separate of [false, true]) {
  const stored = separate ? chapter : position;
  const kind = separate ? 'chapter' : 'position';
  for (const [page, url, hash = ''] of refused) {
    expect(`${kind} ${JSON.stringify(url + hash)} on ${page}`, resume(page, stored(page, url, hash), separate), null);
  }
  for (const [page, url, hash, wanted] of accepted) {
    expect(`${kind} ${JSON.stringify(url + hash)} on ${page}`, resume(page, stored(page, url, hash), separate), wanted);
  }
}

// A path that starts with `//` cannot be navigated to, but the page it names
// still scrolls back to its position, because that needs no navigation.
const doubled = 'https://site.example//docs/index.html';
expect('same page with a doubled slash', resume(doubled, position(doubled, '//docs/index.html', ''), false), 'scrolled');

if (failures === 0) {
  console.log('OK: Resume stays on the same site.');
}
process.exit(failures === 0 ? 0 : 1);
