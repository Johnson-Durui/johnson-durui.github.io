import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'src');
const PUBLIC_MEDIA_DIR = path.join(PROJECT_ROOT, 'public', 'media');

/**
 * Recursively collect files matching allowed extensions inside `dir`.
 * @param {string} dir
 * @param {readonly string[]} exts
 * @returns {string[]}
 */
function collectFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, exts));
    } else if (exts.includes(path.extname(entry.name).toLowerCase())) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

/**
 * Strip JS/TS/CSS line (`//...`) and block (`/*...*\/`) comments while preserving
 * string literals (`'...'`, `"..."`, `` `...` ``) and exact line numbers (`\n`).
 * @param {string} source
 * @param {boolean} isCss
 * @returns {string}
 */
function stripCommentsPreserveLines(source, isCss = false) {
  let out = '';
  let i = 0;
  const len = source.length;
  let state = 'code'; // 'code' | 'single' | 'double' | 'template' | 'lineComment' | 'blockComment'

  while (i < len) {
    const ch = source[i];
    const next = i + 1 < len ? source[i + 1] : '';

    if (state === 'code') {
      if (!isCss && ch === '/' && next === '/') {
        state = 'lineComment';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'blockComment';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === "'") {
        state = 'single';
        out += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        state = 'double';
        out += ch;
        i += 1;
        continue;
      }
      if (!isCss && ch === '`') {
        state = 'template';
        out += ch;
        i += 1;
        continue;
      }
      out += ch;
      i += 1;
    } else if (state === 'lineComment') {
      if (ch === '\n') {
        state = 'code';
        out += '\n';
      } else {
        out += ' ';
      }
      i += 1;
    } else if (state === 'blockComment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        out += '  ';
        i += 2;
      } else {
        out += ch === '\n' ? '\n' : ' ';
        i += 1;
      }
    } else if (state === 'single') {
      if (ch === '\\' && i + 1 < len) {
        out += ch + next;
        i += 2;
        continue;
      }
      if (ch === "'" || ch === '\n') {
        state = 'code';
      }
      out += ch;
      i += 1;
    } else if (state === 'double') {
      if (ch === '\\' && i + 1 < len) {
        out += ch + next;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === '\n') {
        state = 'code';
      }
      out += ch;
      i += 1;
    } else if (state === 'template') {
      if (ch === '\\' && i + 1 < len) {
        out += ch + next;
        i += 2;
        continue;
      }
      if (ch === '`') {
        state = 'code';
      }
      out += ch;
      i += 1;
    }
  }

  return out;
}

/**
 * Format 1-based line number from character index.
 * @param {string} text
 * @param {number} index
 */
function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text[i] === '\n') line += 1;
  }
  return line;
}

function rel(filePath) {
  return path.relative(PROJECT_ROOT, filePath).replace(/\\/g, '/');
}

test('1. All ./media/... asset paths in src/**/*.{ts,tsx,css} exist in public/media/ with non-zero bytes', () => {
  const srcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']);
  assert.ok(srcFiles.length > 0, 'Expected source files inside src/');

  const mediaRefRegex = /(?:\.\/media\/)([a-zA-Z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg|avif|mp4|webm))/g;
  const rootSlashMediaRegex = /(['"(])\/media\/([a-zA-Z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg|avif|mp4|webm))/g;

  const referencedAssets = new Set();
  const missingAssets = [];
  const rootAbsoluteViolations = [];

  for (const file of srcFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const clean = stripCommentsPreserveLines(raw, file.endsWith('.css'));

    for (const match of clean.matchAll(rootSlashMediaRegex)) {
      const ln = lineAt(clean, match.index ?? 0);
      rootAbsoluteViolations.push(
        `${rel(file)}:${ln} uses root-absolute "/media/${match[2]}" instead of "./media/${match[2]}"`,
      );
    }

    for (const match of clean.matchAll(mediaRefRegex)) {
      const assetRelName = match[1];
      referencedAssets.add(assetRelName);
      const diskPath = path.join(PUBLIC_MEDIA_DIR, assetRelName);
      const ln = lineAt(clean, match.index ?? 0);

      if (!fs.existsSync(diskPath)) {
        missingAssets.push(`${rel(file)}:${ln} -> missing public/media/${assetRelName}`);
      } else {
        const stats = fs.statSync(diskPath);
        if (!stats.isFile() || stats.size <= 0) {
          missingAssets.push(`${rel(file)}:${ln} -> empty file public/media/${assetRelName}`);
        }
      }
    }
  }

  assert.deepEqual(
    rootAbsoluteViolations,
    [],
    `Found root-absolute /media/ URLs breaking GitHub Pages subpath safety:\n${rootAbsoluteViolations.join('\n')}`,
  );
  assert.deepEqual(
    missingAssets,
    [],
    `Missing or zero-byte media assets referenced in src/:\n${missingAssets.join('\n')}`,
  );
  assert.ok(
    referencedAssets.size > 0,
    'Expected at least one ./media/... visual asset reference in src/',
  );

  const localBlocklistPath = path.join(PROJECT_ROOT, '.confidentiality-blocklist.local.json');
  if (fs.existsSync(localBlocklistPath)) {
    const localBlocklist = JSON.parse(fs.readFileSync(localBlocklistPath, 'utf8'));
    for (const forbiddenMedia of localBlocklist.forbiddenMediaNames ?? []) {
      assert.equal(
        fs.existsSync(path.join(PUBLIC_MEDIA_DIR, forbiddenMedia)),
        false,
        `Purged media file must not exist in public/media/: ${forbiddenMedia}`,
      );
    }
  }
});

test('2. Zero transition: all or Tailwind transition-all anywhere in src/**/*.{ts,tsx,css}', () => {
  const srcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']);
  const violations = [];
  const forbiddenPatterns = [
    { name: 'CSS transition: all', regex: /\btransition\s*:\s*[^;{}]*\ball\b/g },
    { name: 'CSS transition-property: all', regex: /\btransition-property\s*:\s*all\b/g },
    { name: 'JS transitionProperty: "all"', regex: /\btransitionProperty\s*:\s*['"`]all['"`]/g },
    { name: 'Tailwind transition-all', regex: /\btransition-all\b/g },
  ];

  for (const file of srcFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const clean = stripCommentsPreserveLines(raw, file.endsWith('.css'));

    for (const { name, regex } of forbiddenPatterns) {
      for (const match of clean.matchAll(regex)) {
        const ln = lineAt(clean, match.index ?? 0);
        violations.push(`${rel(file)}:${ln} (${name}): ${match[0].trim()}`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Explicit transition property rule violated:\n${violations.join('\n')}`,
  );
});

test('3. Zero em-dashes (—) in rendered JSX/TS strings in src/sections/ and src/data/ (ignoring comments)', () => {
  const targetFiles = [
    ...collectFiles(path.join(SRC_DIR, 'sections'), ['.ts', '.tsx']),
    ...collectFiles(path.join(SRC_DIR, 'data'), ['.ts', '.tsx']),
  ];
  assert.ok(targetFiles.length > 0, 'Expected files in src/sections/ and src/data/');

  const violations = [];

  for (const file of targetFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const clean = stripCommentsPreserveLines(raw, false);

    for (let idx = 0; idx < clean.length; idx += 1) {
      if (clean.charCodeAt(idx) === 0x2014) {
        const ln = lineAt(clean, idx);
        const lineText = clean.split('\n')[ln - 1]?.trim() ?? '';
        violations.push(`${rel(file)}:${ln} -> ${lineText}`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Found forbidden em-dash (U+2014) in rendered copy/data:\n${violations.join('\n')}`,
  );
});

test('4. Factual & URL guardrails (#14): no broken /- URLs anywhere, forks not claimed as authored, Quantum in-rd & pure-software, 10 personal catalog items', () => {
  const allSrcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx']);
  const combinedClean = allSrcFiles
    .map((f) => ({
      file: rel(f),
      clean: stripCommentsPreserveLines(fs.readFileSync(f, 'utf8'), false),
    }));

  // 4a. Broken "/-" URL placeholder never appears anywhere in src/
  const brokenDashUrlRegex = /https?:\/\/(?:github\.com\/Johnson-Durui|johnson-durui\.github\.io)\/-(?:['"`/\s)]|$)/g;
  const brokenLagrangeBlockRegex = /Cognitive-Lagrange-Point[\s\S]{0,450}?https?:\/\/(?:github\.com\/Johnson-Durui|johnson-durui\.github\.io)\/-(?:['"`/\s)]|$)/g;
  const brokenUrlHits = [];
  for (const { file, clean } of combinedClean) {
    for (const m of clean.matchAll(brokenDashUrlRegex)) {
      brokenUrlHits.push(`${file}:${lineAt(clean, m.index ?? 0)} -> ${m[0]}`);
    }
    for (const m of clean.matchAll(brokenLagrangeBlockRegex)) {
      brokenUrlHits.push(`${file}:${lineAt(clean, m.index ?? 0)} -> Cognitive-Lagrange-Point references broken /- URL`);
    }
  }
  assert.deepEqual(
    brokenUrlHits,
    [],
    `Broken placeholder "/-" URL must never appear in src/:\n${brokenUrlHits.join('\n')}`,
  );

  // 4b. Forked repos are never claimed as `verified-public` original authored projects
  const forkNames = ['MiroFish', 'dsh-superagent-prototype', 'any-buddy'];
  const forkViolations = [];
  for (const { file, clean } of combinedClean) {
    for (const fork of forkNames) {
      // Disallow any object block within ~320 chars pairing a fork name with status: 'verified-public' or claimAsAuthored: true
      const forkClaimRegex = new RegExp(
        `(?:${fork}[\\s\\S]{0,300}?(?:status\\s*:\\s*['"\`]verified-public['"\`]|claimAsAuthored\\s*:\\s*true))|(?:status\\s*:\\s*['"\`]verified-public['"\`][\\s\\S]{0,300}?${fork})`,
        'g',
      );
      for (const m of clean.matchAll(forkClaimRegex)) {
        forkViolations.push(`${file}:${lineAt(clean, m.index ?? 0)} claims fork "${fork}" as original`);
      }
    }
  }
  assert.deepEqual(
    forkViolations,
    [],
    `Forked repositories must never be claimed as original verified-public works:\n${forkViolations.join('\n')}`,
  );

  // 4c. QuantumVista & QShield framed as active R&D (`in-rd` / 正在研发 / R&D) without fake GitHub repo URLs or false QPU claims
  const allJoined = combinedClean.map((x) => x.clean).join('\n');
  const fakeQuantumRepoUrl = /https?:\/\/github\.com\/Johnson-Durui\/(?:QuantumVista|QShield|01-quantum-cloud-platform|02-pqc-security-platform)\b/i;
  assert.equal(
    fakeQuantumRepoUrl.test(allJoined),
    false,
    'Unpublished local QuantumVista / QShield R&D suites must not link to non-existent GitHub repo URLs',
  );

  if (/QuantumVista|QShield/i.test(allJoined)) {
    assert.match(
      allJoined,
      /in-rd|正在研发|Active R&D|In R&D/i,
      'QuantumVista / QShield must be explicitly marked as active R&D (in-rd / 正在研发)',
    );
  }

  const falseQpuClaims = /(?:executed|tested|deployed|benchmarked)\s+on\s+(?:a\s+)?(?:real|physical)\s+(?:superconducting\s+)?(?:QPU|quantum\s+processor)|在真实超导量子芯片上运行|已完成超导量子真机部署/i;
  assert.equal(
    falseQpuClaims.test(allJoined),
    false,
    'Quantum R&D copy must remain strictly pure-software without false physical QPU execution claims',
  );

  // 4d. Pure-personal catalog contract: zero private-arch / verified-engineering statuses, StageMode includes lattice
  assert.doesNotMatch(
    allJoined,
    /\b(?:private-arch|verified-engineering)\b/,
    'Catalog must retain only verified-public personal repos and in-rd personal Quantum/PQC suites',
  );
  const siteTypesCode = fs.readFileSync(path.join(SRC_DIR, 'types', 'site.ts'), 'utf8');
  assert.match(
    siteTypesCode,
    /StageMode\s*=\s*['"]bloch['"]\s*\|\s*['"]interferometry['"]\s*\|\s*['"]lattice['"]/,
    'StageMode must be strictly "bloch" | "interferometry" | "lattice"',
  );
  assert.match(
    siteTypesCode,
    /['"]knowledge-systems['"]/,
    'ProjectCategory must use pure-software "knowledge-systems" category',
  );
});

test('5. gemini-frontend-design & M07/M12 contracts: <=2 font families, .cryo-glass + reduced-motion in tokens.css, all 7 section IDs', () => {
  // 5a. index.html loads <= 2 Google Font families and zero 3rd monospace font
  const indexHtmlPath = path.join(PROJECT_ROOT, 'index.html');
  assert.ok(fs.existsSync(indexHtmlPath), 'Expected index.html at project root');
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

  const googleFontHrefs = [
    ...indexHtml.matchAll(/href=["'](https:\/\/fonts\.googleapis\.com\/css2\?[^"']+)["']/gi),
  ].map((m) => m[1].replace(/&amp;/g, '&'));

  const loadedFamilies = new Set();
  for (const href of googleFontHrefs) {
    const parsed = new URL(href);
    for (const fam of parsed.searchParams.getAll('family')) {
      const familyName = fam.split(':')[0].trim();
      if (familyName) loadedFamilies.add(familyName);
    }
  }

  assert.ok(
    loadedFamilies.size <= 2,
    `Expected at most 2 web font families in index.html, found ${loadedFamilies.size}: ${[...loadedFamilies].join(', ')}`,
  );

  const forbiddenMonoFonts = /JetBrains\s*\+?\s*Mono|Fira\s*\+?\s*Code|Space\s*\+?\s*Mono|Source\s*\+?\s*Code\s*\+?\s*Pro|IBM\s*\+?\s*Plex\s*\+?\s*Mono/i;
  assert.equal(
    forbiddenMonoFonts.test(indexHtml),
    false,
    'Do not load a 3rd monospace webfont; use tabular-nums on Space Grotesk + Noto Sans SC',
  );

  // 5b. src/styles/tokens.css includes .cryo-glass, 3-size body scale tokens, and @media (prefers-reduced-motion: reduce)
  const tokensCssPath = path.join(SRC_DIR, 'styles', 'tokens.css');
  assert.ok(fs.existsSync(tokensCssPath), 'Expected src/styles/tokens.css');
  const tokensCss = stripCommentsPreserveLines(fs.readFileSync(tokensCssPath, 'utf8'), true);

  assert.match(tokensCss, /\.cryo-glass\b/, 'tokens.css must define .cryo-glass (M07)');
  assert.match(
    tokensCss,
    /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/,
    'tokens.css must honor @media (prefers-reduced-motion: reduce) (M12)',
  );
  for (const sizeToken of ['--text-heading', '--text-body', '--text-sm']) {
    assert.ok(
      tokensCss.includes(sizeToken),
      `tokens.css must define locked 3-size body token ${sizeToken}`,
    );
  }

  // 5c. All 7 required section IDs exist across src/sections/
  const sectionFiles = collectFiles(path.join(SRC_DIR, 'sections'), ['.ts', '.tsx']);
  const sectionsCombined = sectionFiles
    .map((f) => stripCommentsPreserveLines(fs.readFileSync(f, 'utf8'), false))
    .join('\n');

  const requiredIds = [
    'quantum-stage',
    'flagships',
    'projects',
    'quantum',
    'agents',
    'architecture',
    'method',
  ];
  const missingIds = requiredIds.filter((id) => {
    const idRegex = new RegExp(`\\bid\\s*=\\s*(?:["']${id}["']|\\{\\s*["'\`]${id}["'\`]\\s*\\})`);
    return !idRegex.test(sectionsCombined);
  });

  assert.deepEqual(
    missingIds,
    [],
    `Missing required section anchor IDs in src/sections/: ${missingIds.join(', ')}`,
  );
  assert.doesNotMatch(
    sectionsCombined,
    /\bid\s*=\s*(?:["']robotics["']|\{\s*["'`]robotics["'`]\s*\})/,
    'Legacy #robotics section ID must not remain after repurposing to #architecture',
  );

  // 5d. Zero .eyebrow or .kicker pre-heading clutter classes in src/
  const allSrc = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']);
  const eyebrowHits = [];
  for (const file of allSrc) {
    const clean = stripCommentsPreserveLines(
      fs.readFileSync(file, 'utf8'),
      file.endsWith('.css'),
    );
    for (const m of clean.matchAll(/\b(?:eyebrow|kicker)\b/g)) {
      eyebrowHits.push(`${rel(file)}:${lineAt(clean, m.index ?? 0)} -> ${m[0]}`);
    }
  }
  assert.deepEqual(
    eyebrowHits,
    [],
    `Zero pre-heading eyebrow/kicker classes allowed:\n${eyebrowHits.join('\n')}`,
  );
});

test('6. GitHub Profile Kit (README.md + well-formed quantum-profile-banner.svg) and .github/workflows/deploy-pages.yml exist', () => {
  const readmePath = path.join(PROJECT_ROOT, 'github-profile-kit', 'README.md');
  const bannerSvgPath = path.join(
    PROJECT_ROOT,
    'github-profile-kit',
    'quantum-profile-banner.svg',
  );
  const workflowPath = path.join(
    PROJECT_ROOT,
    '.github',
    'workflows',
    'deploy-pages.yml',
  );

  assert.ok(fs.existsSync(readmePath), 'Missing github-profile-kit/README.md');
  const readmeContent = fs.readFileSync(readmePath, 'utf8').trim();
  assert.ok(readmeContent.length > 120, 'github-profile-kit/README.md must be non-empty');
  assert.match(readmeContent, /Johnson-Durui/, 'Profile README should reference Johnson-Durui');

  assert.ok(
    fs.existsSync(bannerSvgPath),
    'Missing github-profile-kit/quantum-profile-banner.svg',
  );
  const svgContent = fs.readFileSync(bannerSvgPath, 'utf8').trim();
  assert.match(svgContent, /^<svg\b[\s\S]*xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["']/i);
  assert.match(svgContent, /<\/svg>\s*$/i);

  assert.ok(
    fs.existsSync(workflowPath),
    'Missing .github/workflows/deploy-pages.yml',
  );
  const workflowContent = fs.readFileSync(workflowPath, 'utf8').trim();
  assert.ok(workflowContent.length > 80, 'deploy-pages.yml must be non-empty');
  assert.match(
    workflowContent,
    /deploy-pages|upload-pages-artifact/i,
    'deploy-pages.yml should configure GitHub Pages artifact upload/deployment',
  );
});

test('7. Built dist/index.html (when present) uses relative ./assets/ paths for GitHub Pages subpath compatibility', (t) => {
  const distIndexPath = path.join(PROJECT_ROOT, 'dist', 'index.html');
  if (!fs.existsSync(distIndexPath)) {
    t.skip('dist/index.html not built yet');
    return;
  }

  const distHtml = fs.readFileSync(distIndexPath, 'utf8');
  assert.match(
    distHtml,
    /(?:src|href)=["']\.\/assets\//,
    'Expected relative ./assets/ bundle paths in dist/index.html',
  );
  assert.doesNotMatch(
    distHtml,
    /(?:src|href)=["']\/assets\//,
    'Found root-absolute /assets/ path in dist/index.html which breaks GitHub Pages project subpaths',
  );
});

test('8. App.tsx mounts FlowPreviewProvider + all 7 sections + TopNav + OpticalXRayStage + FlowStudioDrawer in canonical order, wires shared thetaRad/phiRad state, and guards fixed mobile nav positioning', () => {
  const appPath = path.join(SRC_DIR, 'App.tsx');
  assert.ok(fs.existsSync(appPath), 'Missing src/App.tsx');
  const appCode = stripCommentsPreserveLines(fs.readFileSync(appPath, 'utf8'), false);

  // 8a. Required mounted components in upgraded narrative sequence
  const orderedMounts = [
    '<FlowPreviewProvider',
    '<TopNav',
    '<HeroStageSection',
    '<FlagshipSpotlightSection',
    '<ProjectsPreviewSection',
    '<QuantumLabSection',
    '<AgentSystemsSection',
    '<RoboticsChamberSection',
    '<OpticalXRayStage',
    '<SiteFooter',
    '<FlowStudioDrawer',
  ];

  let prevIndex = -1;
  for (const tag of orderedMounts) {
    const idx = appCode.indexOf(tag);
    assert.ok(idx !== -1, `Expected App.tsx to mount ${tag}`);
    assert.ok(
      idx > prevIndex,
      `Expected ${tag} to appear in canonical architectural sequence in App.tsx`,
    );
    prevIndex = idx;
  }

  // 8b. Shared single-qubit quantum angles wired into both HeroStageSection and QuantumLabSection
  assert.match(appCode, /\buseState<number>\([\s\S]*thetaRad|\bconst\s*\[\s*thetaRad\b/);
  assert.match(appCode, /\buseState<number>\([\s\S]*phiRad|\bconst\s*\[\s*phiRad\b/);
  assert.match(
    appCode,
    /<HeroStageSection[\s\S]*?thetaRad=\{thetaRad\}[\s\S]*?phiRad=\{phiRad\}/,
    'HeroStageSection must receive shared thetaRad and phiRad props from App.tsx',
  );
  assert.match(
    appCode,
    /<QuantumLabSection[\s\S]*?thetaRad=\{thetaRad\}[\s\S]*?phiRad=\{phiRad\}/,
    'QuantumLabSection must receive shared thetaRad and phiRad props from App.tsx',
  );

  // 8c. Tailwind v4 cascade regression guard: unlayered .cryo-glass { position: relative }
  // overrides @layer utilities .fixed unless .cryo-glass positioning is layered/:not(.fixed)
  // or #mobile-cryo-nav-sheet explicitly enforces position: 'fixed' inline.
  const tokensCss = stripCommentsPreserveLines(
    fs.readFileSync(path.join(SRC_DIR, 'styles', 'tokens.css'), 'utf8'),
    true,
  );
  const topNavPath = path.join(SRC_DIR, 'components', 'TopNav.tsx');
  const topNavCode = fs.existsSync(topNavPath)
    ? stripCommentsPreserveLines(fs.readFileSync(topNavPath, 'utf8'), false)
    : '';

  const unlayeredCryoGlassRelative =
    !/@layer\s+components\s*\{[\s\S]*?\.cryo-glass\s*\{[\s\S]*?position\s*:\s*relative/.test(
      tokensCss,
    ) &&
    !/\.cryo-glass:not\(\.fixed\)/.test(tokensCss) &&
    /\.cryo-glass\s*\{[^}]*\bposition\s*:\s*relative\b/.test(tokensCss);

  const inlineFixedOnMobileSheet =
    /id=["']mobile-cryo-nav-sheet["'][\s\S]{0,450}?position\s*:\s*['"]fixed['"]/.test(
      topNavCode,
    );

  assert.ok(
    !unlayeredCryoGlassRelative || inlineFixedOnMobileSheet,
    'Tailwind v4 cascade bug: unlayered `.cryo-glass { position: relative }` overrides `.fixed` on `#mobile-cryo-nav-sheet` causing a ~330px blank gap at the top of mobile viewports. Wrap `.cryo-glass` in `@layer components` / `.cryo-glass:not(.fixed):not(.absolute):not(.sticky)` or set inline `position: "fixed"` on `#mobile-cryo-nav-sheet`.',
  );
});

test('9. STRICT CONTENT & CONFIDENTIALITY HYGIENE TEST: zero blocked terms or local machine paths across src/, public/ (incl. stills/ & flow/), dist/, README.md, FLOW_MEDIA_GUIDE.md, index.html, and github-profile-kit/', () => {
  const localBlocklistPath = path.join(PROJECT_ROOT, '.confidentiality-blocklist.local.json');
  let localPattern = null;
  if (fs.existsSync(localBlocklistPath)) {
    const cfg = JSON.parse(fs.readFileSync(localBlocklistPath, 'utf8'));
    if (typeof cfg.forbiddenContentPattern === 'string' && cfg.forbiddenContentPattern.length > 0) {
      localPattern = new RegExp(cfg.forbiddenContentPattern, 'gi');
    }
  }
  const LOCAL_PATH_LEAK_REGEX = /(?:[A-F]:\\(?:Users|Gemini|Codex)\\)/gi;
  const COMPANY_LEAK_REGEX = localPattern
    ? new RegExp(`${localPattern.source}|${LOCAL_PATH_LEAK_REGEX.source}`, 'gi')
    : LOCAL_PATH_LEAK_REGEX;

  const BINARY_MEDIA_EXTS = new Set([
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.avif',
    '.gif',
    '.ico',
    '.mp4',
    '.webm',
    '.woff',
    '.woff2',
    '.ttf',
    '.otf',
  ]);

  /**
   * Recursively collect every directory & file entry under `targetPath`.
   * @param {string} targetPath
   * @returns {string[]}
   */
  function collectAllEntries(targetPath) {
    assert.ok(
      fs.existsSync(targetPath),
      `Expected required audit target to exist (ensure dist/ is built): ${rel(targetPath)}`,
    );
    const stat = fs.statSync(targetPath);
    if (stat.isFile()) return [targetPath];

    const entries = [targetPath];
    for (const dirent of fs.readdirSync(targetPath, { withFileTypes: true })) {
      const child = path.join(targetPath, dirent.name);
      if (dirent.isDirectory()) {
        entries.push(...collectAllEntries(child));
      } else {
        entries.push(child);
      }
    }
    return entries;
  }

  /**
   * Extract container metadata / text chunks from binary media files (e.g., JPEG EXIF/XMP/COM
   * segments prior to Start-Of-Scan 0xFFDA and trailing bytes after EOI 0xFFD9, PNG text chunks,
   * or >= 6-char printable runs) so real embedded metadata is audited without false-positive
   * collisions on 3-byte Huffman-compressed DCT pixel entropy.
   * @param {Buffer} buf
   * @param {string} ext
   * @returns {string}
   */
  function extractBinaryMetadataText(buf, ext) {
    if (ext === '.jpg' || ext === '.jpeg') {
      const sosIdx = buf.indexOf(Buffer.from([0xff, 0xda]));
      const headerSlice = sosIdx > 0 ? buf.subarray(0, sosIdx) : buf;
      const eoiIdx = buf.lastIndexOf(Buffer.from([0xff, 0xd9]));
      const trailerSlice =
        eoiIdx >= 0 && eoiIdx + 2 < buf.length ? buf.subarray(eoiIdx + 2) : Buffer.alloc(0);
      return `${headerSlice.toString('utf8')}\n${trailerSlice.toString('utf8')}`;
    }

    if (ext === '.png') {
      // Walk PNG chunks: 8-byte signature, then [4B length][4B type][data][4B CRC]
      const textChunks = [];
      let offset = 8;
      while (offset + 8 <= buf.length) {
        const chunkLen = buf.readUInt32BE(offset);
        const chunkType = buf.subarray(offset + 4, offset + 8).toString('ascii');
        const dataStart = offset + 8;
        const dataEnd = Math.min(buf.length, dataStart + chunkLen);
        if (['tEXt', 'iTXt', 'eXIf', 'zTXt'].includes(chunkType)) {
          textChunks.push(buf.subarray(dataStart, dataEnd).toString('utf8'));
        }
        offset = dataEnd + 4;
        if (chunkLen === 0 && chunkType === 'IEND') break;
      }
      return textChunks.join('\n');
    }

    // Generic binary fallback: contiguous printable ASCII runs of length >= 6
    const latin = buf.toString('latin1');
    return [...latin.matchAll(/[\x20-\x7e]{6,}/g)].map((m) => m[0]).join('\n');
  }

  const auditTargets = [
    path.join(PROJECT_ROOT, 'src'),
    path.join(PROJECT_ROOT, 'public'),
    path.join(PROJECT_ROOT, 'dist'),
    path.join(PROJECT_ROOT, 'README.md'),
    path.join(PROJECT_ROOT, 'FLOW_MEDIA_GUIDE.md'),
    path.join(PROJECT_ROOT, 'index.html'),
    path.join(PROJECT_ROOT, 'github-profile-kit'),
  ];

  // Explicitly ensure new Flow docs and stills directory are present and covered by the scan
  const requiredSubTargets = [
    path.join(PROJECT_ROOT, 'FLOW_MEDIA_GUIDE.md'),
    path.join(PUBLIC_MEDIA_DIR, 'flow', 'README.txt'),
    path.join(PUBLIC_MEDIA_DIR, 'stills'),
  ];
  for (const subTarget of requiredSubTargets) {
    assert.ok(
      fs.existsSync(subTarget),
      `Expected confidentiality-audited Flow doc/still path to exist: ${rel(subTarget)}`,
    );
  }

  const violations = [];
  const scannedRelPaths = new Set();
  let scannedFileCount = 0;

  for (const target of auditTargets) {
    const entries = collectAllEntries(target);
    for (const entryPath of entries) {
      const relativePath = rel(entryPath);

      // 1. Audit path & filename for every file and directory
      for (const match of relativePath.matchAll(COMPANY_LEAK_REGEX)) {
        violations.push(`[FILENAME LEAK] ${relativePath} matched "${match[0]}"`);
      }

      if (!fs.statSync(entryPath).isFile()) continue;
      scannedFileCount += 1;
      scannedRelPaths.add(relativePath);

      const ext = path.extname(entryPath).toLowerCase();
      if (BINARY_MEDIA_EXTS.has(ext)) {
        const buf = fs.readFileSync(entryPath);
        const metaText = extractBinaryMetadataText(buf, ext);
        for (const match of metaText.matchAll(COMPANY_LEAK_REGEX)) {
          violations.push(`[BINARY METADATA LEAK] ${relativePath} matched "${match[0]}"`);
        }
      } else {
        // Full raw UTF-8 scan (including comments, bundled JS/CSS/HTML, SVG, Markdown, JSON)
        const rawText = fs.readFileSync(entryPath, 'utf8');
        for (const match of rawText.matchAll(COMPANY_LEAK_REGEX)) {
          const ln = lineAt(rawText, match.index ?? 0);
          violations.push(`[CONTENT LEAK] ${relativePath}:${ln} matched "${match[0]}"`);
        }
      }
    }
  }

  assert.ok(
    scannedRelPaths.has('FLOW_MEDIA_GUIDE.md'),
    'Expected FLOW_MEDIA_GUIDE.md to be scanned in Test #9',
  );
  assert.ok(
    scannedRelPaths.has('public/media/flow/README.txt'),
    'Expected public/media/flow/README.txt to be scanned in Test #9',
  );
  const scannedStills = [...scannedRelPaths].filter((p) => p.startsWith('public/media/stills/'));
  assert.ok(
    scannedStills.length >= 4,
    `Expected >= 4 stills scanned under public/media/stills/, found ${scannedStills.length}`,
  );
  assert.ok(scannedFileCount >= 28, `Expected >= 28 audited files, scanned ${scannedFileCount}`);
  assert.deepEqual(
    violations,
    [],
    `CRITICAL CONFIDENTIALITY VIOLATION — found ${violations.length} company/IP leak match(es):\n${violations.join('\n')}`,
  );
});

test('10. Flow Media Cinema Pipeline & Zero-404 Integrity: Vite plugin, 8 locked FlowSlotIds, zero unverified ./media/flow/ literals in src/, 4 valid JPEG stills, and Flow guides', () => {
  // 10a. vite.config.ts defines and mounts flowMediaInventoryPlugin + virtual:flow-media-inventory
  const viteConfigPath = path.join(PROJECT_ROOT, 'vite.config.ts');
  assert.ok(fs.existsSync(viteConfigPath), 'Missing vite.config.ts');
  const viteConfigClean = stripCommentsPreserveLines(fs.readFileSync(viteConfigPath, 'utf8'), false);
  assert.match(
    viteConfigClean,
    /\bfunction\s+flowMediaInventoryPlugin\s*\(/,
    'vite.config.ts must define flowMediaInventoryPlugin()',
  );
  assert.match(
    viteConfigClean,
    /['"`]virtual:flow-media-inventory['"`]/,
    'vite.config.ts must register virtual:flow-media-inventory module ID',
  );
  assert.match(
    viteConfigClean,
    /\bplugins\s*:\s*\[[\s\S]*?flowMediaInventoryPlugin\(\)/,
    'vite.config.ts must mount flowMediaInventoryPlugin() in Vite plugins array',
  );

  // 10b. src/data/flowMedia.ts defines all 8 locked FlowSlotIds with existing non-zero defaultPoster files
  const flowMediaPath = path.join(SRC_DIR, 'data', 'flowMedia.ts');
  assert.ok(fs.existsSync(flowMediaPath), 'Missing src/data/flowMedia.ts');
  const flowMediaClean = stripCommentsPreserveLines(fs.readFileSync(flowMediaPath, 'utf8'), false);

  const lockedSlotIds = [
    'hero-quantum-core',
    'flagship-companion-space',
    'flagship-apex-cluster',
    'flagship-law-atlas',
    'quantum-vista-sim',
    'quantum-pqc-shield',
    'agent-lagrange-field',
    'method-studio-reel',
  ];

  const slotsBlockMatch = flowMediaClean.match(
    /export\s+const\s+FLOW_MEDIA_SLOTS[\s\S]*?=\s*\{([\s\S]*?)\n\};/,
  );
  assert.ok(slotsBlockMatch, 'src/data/flowMedia.ts must export FLOW_MEDIA_SLOTS');
  const slotsBlock = slotsBlockMatch[1];

  for (const slotId of lockedSlotIds) {
    const slotEntryRegex = new RegExp(
      `['"]${slotId}['"]\\s*:\\s*\\{[\\s\\S]*?defaultPoster\\s*:\\s*['"](\\.\\/media\\/[a-zA-Z0-9._/-]+)['"]`,
    );
    const match = slotsBlock.match(slotEntryRegex);
    assert.ok(
      match,
      `FLOW_MEDIA_SLOTS must define locked slot "${slotId}" with a relative ./media/... defaultPoster`,
    );
    const posterRel = match[1].replace(/^\.\/media\//, '');
    const posterDiskPath = path.join(PUBLIC_MEDIA_DIR, posterRel);
    assert.ok(
      fs.existsSync(posterDiskPath) && fs.statSync(posterDiskPath).size > 0,
      `defaultPoster for Flow slot "${slotId}" missing or empty on disk: public/media/${posterRel}`,
    );
  }

  // 10c. Zero unverified ./media/flow/... literals in src/**/*.{ts,tsx,css}
  const srcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']);
  const flowLiteralHits = [];
  for (const file of srcFiles) {
    const clean = stripCommentsPreserveLines(fs.readFileSync(file, 'utf8'), file.endsWith('.css'));
    for (const m of clean.matchAll(/\.\/media\/flow\//g)) {
      flowLiteralHits.push(`${rel(file)}:${lineAt(clean, m.index ?? 0)} -> ${m[0]}`);
    }
  }
  assert.deepEqual(
    flowLiteralHits,
    [],
    `Found forbidden static ./media/flow/ literal in src/ (must resolve via virtual:flow-media-inventory):\n${flowLiteralHits.join('\n')}`,
  );

  // 10d. All 4 bespoke stills in public/media/stills/ exist, are non-zero, and have valid JPEG magic bytes (FF D8 FF)
  const expectedStills = [
    'flagship-companion-space.jpg',
    'flagship-apex-cluster.jpg',
    'quantum-pqc-shield.jpg',
    'method-studio-craft.jpg',
  ];
  for (const stillName of expectedStills) {
    const stillPath = path.join(PUBLIC_MEDIA_DIR, 'stills', stillName);
    assert.ok(fs.existsSync(stillPath), `Missing bespoke still: public/media/stills/${stillName}`);
    const stat = fs.statSync(stillPath);
    assert.ok(
      stat.isFile() && stat.size > 0,
      `Bespoke still must be a non-empty file: public/media/stills/${stillName}`,
    );
    const header = Buffer.alloc(3);
    const fd = fs.openSync(stillPath, 'r');
    try {
      fs.readSync(fd, header, 0, 3, 0);
    } finally {
      fs.closeSync(fd);
    }
    assert.ok(
      header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff,
      `Invalid JPEG magic bytes in public/media/stills/${stillName}: expected FF D8 FF, got ${header.toString('hex').toUpperCase()}`,
    );
  }

  // 10e. Drop-in Flow guides exist and are non-empty
  const flowReadmePath = path.join(PUBLIC_MEDIA_DIR, 'flow', 'README.txt');
  const flowGuidePath = path.join(PROJECT_ROOT, 'FLOW_MEDIA_GUIDE.md');
  assert.ok(
    fs.existsSync(flowReadmePath) && fs.readFileSync(flowReadmePath, 'utf8').trim().length > 100,
    'public/media/flow/README.txt must exist and be non-empty',
  );
  assert.ok(
    fs.existsSync(flowGuidePath) && fs.readFileSync(flowGuidePath, 'utf8').trim().length > 200,
    'FLOW_MEDIA_GUIDE.md must exist and be non-empty',
  );
});

test('11. High-Star Flagship Spotlight & Single-Source-of-Truth Integrity: siteData exports, Hero & Flagship wiring, and GitHub Profile Kit star sync', () => {
  // 11a. src/data/siteData.ts exports GITHUB_PROFILE_STATS, HERO_FLAGSHIP_RIBBON, and FLAGSHIP_SPOTLIGHTS
  const siteDataPath = path.join(SRC_DIR, 'data', 'siteData.ts');
  assert.ok(fs.existsSync(siteDataPath), 'Missing src/data/siteData.ts');
  const siteDataClean = stripCommentsPreserveLines(fs.readFileSync(siteDataPath, 'utf8'), false);

  const statsMatch = siteDataClean.match(
    /export\s+const\s+GITHUB_PROFILE_STATS\s*=\s*\{([\s\S]*?)\}\s*as\s+const/,
  );
  assert.ok(statsMatch, 'siteData.ts must export GITHUB_PROFILE_STATS');
  assert.match(statsMatch[1], /\btotalStars\s*:\s*1287\b/, 'GITHUB_PROFILE_STATS.totalStars must be 1287');
  assert.match(statsMatch[1], /\btotalForks\s*:\s*126\b/, 'GITHUB_PROFILE_STATS.totalForks must be 126');

  assert.match(
    siteDataClean,
    /export\s+const\s+HERO_FLAGSHIP_RIBBON\b/,
    'siteData.ts must export HERO_FLAGSHIP_RIBBON',
  );

  const spotlightsMatch = siteDataClean.match(
    /export\s+const\s+FLAGSHIP_SPOTLIGHTS\b[\s\S]*?=\s*\[([\s\S]*?)\n\];/,
  );
  assert.ok(spotlightsMatch, 'siteData.ts must export FLAGSHIP_SPOTLIGHTS');
  const spotlightsBlock = spotlightsMatch[1];

  const requiredSpotlights = [
    { id: 'companion-space', stars: 954 },
    { id: 'apex-cluster', stars: 331 },
    { id: 'law-exam-atlas', stars: 2 },
  ];
  for (const { id, stars } of requiredSpotlights) {
    const entryRegex = new RegExp(
      `\\bid\\s*:\\s*['"]${id}['"][\\s\\S]{0,420}?\\bstars\\s*:\\s*${stars}\\b`,
    );
    assert.match(
      spotlightsBlock,
      entryRegex,
      `FLAGSHIP_SPOTLIGHTS must contain "${id}" with verified stars: ${stars}`,
    );
  }

  // 11b. HeroStageSection.tsx consumes HERO_FLAGSHIP_RIBBON + GITHUB_PROFILE_STATS and mounts <FlowMediaStage
  const heroPath = path.join(SRC_DIR, 'sections', 'HeroStageSection.tsx');
  assert.ok(fs.existsSync(heroPath), 'Missing src/sections/HeroStageSection.tsx');
  const heroClean = stripCommentsPreserveLines(fs.readFileSync(heroPath, 'utf8'), false);
  assert.match(heroClean, /\bHERO_FLAGSHIP_RIBBON\b/, 'HeroStageSection must consume HERO_FLAGSHIP_RIBBON');
  assert.match(heroClean, /\bGITHUB_PROFILE_STATS\b/, 'HeroStageSection must consume GITHUB_PROFILE_STATS');
  assert.match(heroClean, /<FlowMediaStage\b/, 'HeroStageSection must mount <FlowMediaStage');

  // 11c. FlagshipSpotlightSection.tsx defines id="flagships", consumes FLAGSHIP_SPOTLIGHTS, and mounts <FlowMediaStage
  const flagshipPath = path.join(SRC_DIR, 'sections', 'FlagshipSpotlightSection.tsx');
  assert.ok(fs.existsSync(flagshipPath), 'Missing src/sections/FlagshipSpotlightSection.tsx');
  const flagshipClean = stripCommentsPreserveLines(fs.readFileSync(flagshipPath, 'utf8'), false);
  assert.match(
    flagshipClean,
    /\bid\s*=\s*(?:["']flagships["']|\{\s*["'`]flagships["'`]\s*\})/,
    'FlagshipSpotlightSection must define id="flagships"',
  );
  assert.match(
    flagshipClean,
    /\bFLAGSHIP_SPOTLIGHTS\b/,
    'FlagshipSpotlightSection must consume FLAGSHIP_SPOTLIGHTS',
  );
  assert.match(flagshipClean, /<FlowMediaStage\b/, 'FlagshipSpotlightSection must mount <FlowMediaStage');

  // 11d. GitHub Profile Kit README.md and quantum-profile-banner.svg reflect 1,287, 954, and 331
  const profileReadme = fs.readFileSync(
    path.join(PROJECT_ROOT, 'github-profile-kit', 'README.md'),
    'utf8',
  );
  const profileBanner = fs.readFileSync(
    path.join(PROJECT_ROOT, 'github-profile-kit', 'quantum-profile-banner.svg'),
    'utf8',
  );

  for (const metric of ['1,287', '954', '331']) {
    assert.ok(
      profileReadme.includes(metric),
      `github-profile-kit/README.md must reflect verified star count "${metric}"`,
    );
    assert.ok(
      profileBanner.includes(metric),
      `github-profile-kit/quantum-profile-banner.svg must reflect verified star count "${metric}"`,
    );
  }
});

test('12. Photonic Daylight Theme, Contrast & Non-Dark Surface Integrity: light tokens.css, light theme-color meta, zero legacy dark hex/rgba surfaces, and NormalBlending 3D optics', () => {
  /**
   * Strip HTML/XML comments while preserving exact line numbers.
   * @param {string} markup
   * @returns {string}
   */
  function stripMarkupCommentsPreserveLines(markup) {
    return markup.replace(/<!--[\s\S]*?-->/g, (comment) =>
      comment.replace(/[^\n]/g, ' '),
    );
  }

  /**
   * Resolve a CSS custom property value inside tokens.css (following up to 3 var(--alias) hops).
   * @param {string} cssText
   * @param {string} propName
   * @returns {string | null}
   */
  function resolveCssCustomProp(cssText, propName) {
    let currentProp = propName;
    for (let depth = 0; depth < 4; depth += 1) {
      const escaped = currentProp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = [...cssText.matchAll(new RegExp(`${escaped}\\s*:\\s*([^;{}]+);`, 'gi'))];
      if (matches.length === 0) return null;
      const rawVal = matches[matches.length - 1][1].trim();
      const aliasMatch = rawVal.match(/^var\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/);
      if (!aliasMatch) return rawVal;
      currentProp = aliasMatch[1];
    }
    return null;
  }

  // 12a. src/styles/tokens.css sets color-scheme: light and canonical Photonic Daylight hex tokens
  const tokensCssPath = path.join(SRC_DIR, 'styles', 'tokens.css');
  assert.ok(fs.existsSync(tokensCssPath), 'Missing src/styles/tokens.css');
  const tokensCssClean = stripCommentsPreserveLines(fs.readFileSync(tokensCssPath, 'utf8'), true);

  assert.match(
    tokensCssClean,
    /\bcolor-scheme\s*:\s*light\b/i,
    'src/styles/tokens.css must declare color-scheme: light',
  );
  assert.doesNotMatch(
    tokensCssClean,
    /\bcolor-scheme\s*:\s*dark\b/i,
    'src/styles/tokens.css must not declare color-scheme: dark',
  );

  const bgVacuum = resolveCssCustomProp(tokensCssClean, '--bg-vacuum');
  const bgElevated = resolveCssCustomProp(tokensCssClean, '--bg-elevated');
  const textPrimary = resolveCssCustomProp(tokensCssClean, '--text-primary');

  assert.equal(
    bgVacuum?.toLowerCase(),
    '#f4f7fc',
    `Expected --bg-vacuum in tokens.css to resolve to #f4f7fc, got "${bgVacuum}"`,
  );
  assert.ok(
    bgElevated?.toLowerCase() === '#ffffff' || bgElevated?.toLowerCase() === '#fff',
    `Expected --bg-elevated in tokens.css to resolve to #ffffff, got "${bgElevated}"`,
  );
  assert.equal(
    textPrimary?.toLowerCase(),
    '#0b1324',
    `Expected --text-primary in tokens.css to resolve to #0b1324, got "${textPrimary}"`,
  );

  // 12b. index.html sets <meta name="theme-color" content="#F4F7FC"> (case-insensitive)
  const indexHtmlPath = path.join(PROJECT_ROOT, 'index.html');
  assert.ok(fs.existsSync(indexHtmlPath), 'Missing index.html');
  const indexHtmlClean = stripMarkupCommentsPreserveLines(fs.readFileSync(indexHtmlPath, 'utf8'));

  const themeMetaTagMatch = indexHtmlClean.match(
    /<meta\b[^>]*\bname\s*=\s*["']theme-color["'][^>]*>/i,
  );
  assert.ok(themeMetaTagMatch, 'Expected <meta name="theme-color" ...> in index.html');
  const themeColorContentMatch = themeMetaTagMatch[0].match(/\bcontent\s*=\s*["']([^"']+)["']/i);
  assert.ok(themeColorContentMatch, 'Expected content="..." on <meta name="theme-color">');
  assert.equal(
    themeColorContentMatch[1].trim().toLowerCase(),
    '#f4f7fc',
    `Expected index.html theme-color meta content to be #F4F7FC, got "${themeColorContentMatch[1]}"`,
  );

  // 12c. Zero leftover legacy dark theme hexes or dark surface rgba fills across src/, index.html, and banner SVG
  const bannerSvgPath = path.join(
    PROJECT_ROOT,
    'github-profile-kit',
    'quantum-profile-banner.svg',
  );
  assert.ok(fs.existsSync(bannerSvgPath), 'Missing github-profile-kit/quantum-profile-banner.svg');

  const scanTargets = [
    ...collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']).map((filePath) => ({
      filePath,
      clean: stripCommentsPreserveLines(
        fs.readFileSync(filePath, 'utf8'),
        filePath.endsWith('.css'),
      ),
    })),
    {
      filePath: indexHtmlPath,
      clean: indexHtmlClean,
    },
    {
      filePath: bannerSvgPath,
      clean: stripMarkupCommentsPreserveLines(fs.readFileSync(bannerSvgPath, 'utf8')),
    },
  ];

  const legacyDarkPatterns = [
    {
      label: 'legacy dark hex (#04070d / #09111e / #0f1b2e)',
      regex: /(?:#|0x)(?:04070d|09111e|0f1b2e)\b/gi,
    },
    {
      label: 'legacy dark surface rgba fill',
      regex: /rgba\(\s*(?:4\s*,\s*7\s*,\s*13|9\s*,\s*17\s*,\s*30|15\s*,\s*27\s*,\s*46|2\s*,\s*5\s*,\s*11)\b/gi,
    },
  ];

  const darkSurfaceViolations = [];
  for (const { filePath, clean } of scanTargets) {
    for (const { label, regex } of legacyDarkPatterns) {
      for (const m of clean.matchAll(regex)) {
        const ln = lineAt(clean, m.index ?? 0);
        darkSurfaceViolations.push(`${rel(filePath)}:${ln} (${label}) -> ${m[0]}`);
      }
    }
  }

  assert.deepEqual(
    darkSurfaceViolations,
    [],
    `Found leftover legacy dark theme hex/rgba surfaces:\n${darkSurfaceViolations.join('\n')}`,
  );

  // 12d. 3D QuantumStageCanvas & shaders use NormalBlending with zero AdditiveBlending
  const quantumCanvasPath = path.join(SRC_DIR, 'engine', 'QuantumStageCanvas.tsx');
  const shadersPath = path.join(SRC_DIR, 'engine', 'shaders.ts');
  assert.ok(fs.existsSync(quantumCanvasPath), 'Missing src/engine/QuantumStageCanvas.tsx');
  assert.ok(fs.existsSync(shadersPath), 'Missing src/engine/shaders.ts');

  const quantumCanvasClean = stripCommentsPreserveLines(
    fs.readFileSync(quantumCanvasPath, 'utf8'),
    false,
  );
  const shadersClean = stripCommentsPreserveLines(fs.readFileSync(shadersPath, 'utf8'), false);

  assert.match(
    quantumCanvasClean,
    /\bNormalBlending\b/,
    'src/engine/QuantumStageCanvas.tsx must use NormalBlending for crisp Photonic Daylight alpha compositing',
  );

  const additiveViolations = [];
  for (const [enginePath, engineClean] of [
    [quantumCanvasPath, quantumCanvasClean],
    [shadersPath, shadersClean],
  ]) {
    for (const m of engineClean.matchAll(/\bAdditiveBlending\b/g)) {
      const ln = lineAt(engineClean, m.index ?? 0);
      additiveViolations.push(`${rel(enginePath)}:${ln} -> ${m[0]}`);
    }
  }

  assert.deepEqual(
    additiveViolations,
    [],
    `AdditiveBlending washes out 3D particles/lines on light #F4F7FC surfaces; use NormalBlending:\n${additiveViolations.join('\n')}`,
  );

  // 12e. Sticky preview deck regression guard: <section id="projects"> in ProjectsPreviewSection.tsx
  // must never apply overflow-hidden or overflow-y-hidden (which breaks position: sticky on right column)
  const projectsSectionPath = path.join(SRC_DIR, 'sections', 'ProjectsPreviewSection.tsx');
  assert.ok(fs.existsSync(projectsSectionPath), 'Missing src/sections/ProjectsPreviewSection.tsx');
  const projectsSectionClean = stripCommentsPreserveLines(
    fs.readFileSync(projectsSectionPath, 'utf8'),
    false,
  );
  const sectionOpenTagMatch = projectsSectionClean.match(
    /<section\b[\s\S]*?\bid\s*=\s*(?:["']projects["']|\{\s*["'`]projects["'`]\s*\})[\s\S]*?>/,
  );
  assert.ok(
    sectionOpenTagMatch,
    'Expected <section id="projects" ...> in src/sections/ProjectsPreviewSection.tsx',
  );
  assert.doesNotMatch(
    sectionOpenTagMatch[0],
    /\boverflow-(?:y-)?(?:hidden|auto|scroll)\b/,
    '<section id="projects"> must not use overflow-hidden / overflow-y-hidden (use overflow-x-clip so md:sticky works across all 10 cards)',
  );
});

