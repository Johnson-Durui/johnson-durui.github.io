import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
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

function archiveFiles(extensions) {
  return collectFiles(SRC_DIR, extensions).filter((file) => {
    const source = path.relative(SRC_DIR, file);
    return source !== 'App.tsx' && source !== 'main.tsx' && !source.startsWith('portfolio' + path.sep);
  });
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

test('Shared 1. All ./media/... asset paths in src/**/*.{ts,tsx,css} exist in public/media/ with non-zero bytes', () => {
  const srcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']);
  assert.ok(srcFiles.length > 0, 'Expected source files inside src/');

  const mediaRefRegex = /(?:\.\/media\/)([a-zA-Z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg|avif|mp4|webm|vtt))/g;
  const rootSlashMediaRegex = /(['"(])\/media\/([a-zA-Z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg|avif|mp4|webm|vtt))/g;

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

test('Shared 2. Zero transition: all or Tailwind transition-all anywhere in src/**/*.{ts,tsx,css}', () => {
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

test('Archive 3. Zero em-dashes (—) in rendered JSX/TS strings in src/sections/ and src/data/ (ignoring comments)', () => {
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

test('Archive 4. Factual & URL guardrails (#14): no broken /- URLs anywhere, forks not claimed as authored, Quantum in-rd & pure-software, 10 personal catalog items', () => {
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

test('Archive 5. gemini-frontend-design & M07/M12 contracts: <=2 font families, .cryo-glass + reduced-motion in tokens.css, all 7 section IDs', () => {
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

test('Shared 6. GitHub Profile Kit (README.md + well-formed quantum-profile-banner.svg) and .github/workflows/deploy-pages.yml exist', () => {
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

test('Shared 7. Built dist/index.html (when present) uses relative ./assets/ paths for GitHub Pages subpath compatibility', (t) => {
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

test('Archive 8. Archive.tsx mounts FlowPreviewProvider + all 7 sections + TopNav + OpticalXRayStage + FlowStudioDrawer in canonical order, wires shared thetaRad/phiRad state, and guards fixed mobile nav positioning', () => {
  const appPath = path.join(SRC_DIR, 'Archive.tsx');
  assert.ok(fs.existsSync(appPath), 'Missing src/Archive.tsx');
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
    assert.ok(idx !== -1, `Expected Archive.tsx to mount ${tag}`);
    assert.ok(
      idx > prevIndex,
      `Expected ${tag} to appear in canonical architectural sequence in Archive.tsx`,
    );
    prevIndex = idx;
  }

  // 8b. Shared single-qubit quantum angles wired into both HeroStageSection and QuantumLabSection
  assert.match(appCode, /\buseState<number>\([\s\S]*thetaRad|\bconst\s*\[\s*thetaRad\b/);
  assert.match(appCode, /\buseState<number>\([\s\S]*phiRad|\bconst\s*\[\s*phiRad\b/);
  assert.match(
    appCode,
    /<HeroStageSection[\s\S]*?thetaRad=\{thetaRad\}[\s\S]*?phiRad=\{phiRad\}/,
    'HeroStageSection must receive shared thetaRad and phiRad props from Archive.tsx',
  );
  assert.match(
    appCode,
    /<QuantumLabSection[\s\S]*?thetaRad=\{thetaRad\}[\s\S]*?phiRad=\{phiRad\}/,
    'QuantumLabSection must receive shared thetaRad and phiRad props from Archive.tsx',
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

test('Shared 9. STRICT CONTENT & CONFIDENTIALITY HYGIENE TEST: zero blocked terms or local machine paths across src/, public/ (incl. stills/ & flow/), dist/, README.md, FLOW_MEDIA_GUIDE.md, index.html, and github-profile-kit/', () => {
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

test('Archive 10. Flow Media Cinema Pipeline & Zero-404 Integrity: Vite plugin, 8 locked FlowSlotIds, zero unverified ./media/flow/ literals in src/, 4 valid JPEG stills, and Flow guides', () => {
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

test('Archive 11. High-Star Flagship Spotlight & Single-Source-of-Truth Integrity: siteData exports, Hero & Flagship wiring, and GitHub Profile Kit star sync', () => {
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

test('Archive 12. Photonic Daylight Theme, Contrast & Non-Dark Surface Integrity: light tokens.css, zero legacy dark hex/rgba surfaces, and NormalBlending 3D optics', () => {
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

  // The homepage owns theme metadata. Check archive source and its profile banner only.
  const bannerSvgPath = path.join(
    PROJECT_ROOT,
    'github-profile-kit',
    'quantum-profile-banner.svg',
  );
  assert.ok(fs.existsSync(bannerSvgPath), 'Missing github-profile-kit/quantum-profile-banner.svg');

  const scanTargets = [
    ...archiveFiles(['.ts', '.tsx', '.css']).map((filePath) => ({
      filePath,
      clean: stripCommentsPreserveLines(
        fs.readFileSync(filePath, 'utf8'),
        filePath.endsWith('.css'),
      ),
    })),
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

const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');

function publicAsset(relativePath) {
  const file = path.join(PUBLIC_DIR, relativePath);
  assert.ok(fs.existsSync(file), 'Missing public/' + relativePath);
  return fs.readFileSync(file);
}

function portfolioModule(name, replacements = []) {
  const file = path.join(SRC_DIR, 'portfolio', name + '.ts');
  let source = stripTypeScriptTypes(fs.readFileSync(file, 'utf8'));
  for (const [specifier, moduleUrl] of replacements) {
    source = source.replace(specifier, JSON.stringify(moduleUrl));
  }
  return 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
}

const contentModule = portfolioModule('content');
const loadContent = () => import(contentModule);

test('Homepage routes both historical entry points to the archive', () => {
  const main = fs.readFileSync(path.join(SRC_DIR, 'main.tsx'), 'utf8');
  assert.match(main, /query\.get\(['"]archive['"]\)\s*===\s*['"]20261207['"]/);
  assert.match(main, /query\.get\(['"]flow-preview['"]\)\s*===\s*['"]1['"]/);
  assert.match(main, /import\(['"]\.\/Archive['"]\)/);
  assert.match(main, /<Archive\s*\/>/);
});

test('Homepage lists nine public repositories and the verified featured experiences', async () => {
  const { projects, repoUrl, featured } = await import(
    portfolioModule('projects', [["'./content'", contentModule], ['"./content"', contentModule]])
  );
  const slugs = [
    'ApexCluster', 'Cognitive-Lagrange-Point', 'Companion-Space', 'Meta-Dev-Agent',
    'QuantumVista-QShield', 'heartfinding-2', 'law-exam-atlas', 'tuiyanju', 'viralforge-ai',
  ];
  assert.deepEqual(projects.map(repoUrl).sort(), slugs.map((slug) => 'https://github.com/Johnson-Durui/' + slug));
  const origin = 'https://johnson-durui.github.io';
  const entries = new Map([
    ['Companion-Space', ['/Companion-Space/demo/', '/Companion-Space/film/?play=1']],
    ['ApexCluster', ['/ApexCluster/', '/ApexCluster/demo-project/']],
    ['law-exam-atlas', ['/law-exam-atlas/', '/law-exam-atlas/study/']],
  ]);
  assert.equal(featured.length, entries.size);
  assert.equal(new Set(featured.map(({ slug }) => slug)).size, entries.size);
  for (const feature of featured) {
    const expected = entries.get(feature.slug);
    assert.ok(expected, 'Unknown featured project ' + feature.slug);
    assert.deepEqual([feature.demo, feature.extra], expected.map((route) => origin + route));
  }
});

test('Homepage self-hosts its fonts with matching SIL Open Font Licenses', () => {
  const css = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'site.css'), 'utf8');
  const html = fs.readFileSync(path.join(PROJECT_ROOT, 'index.html'), 'utf8');
  assert.doesNotMatch(css + html, /fonts\.(googleapis|gstatic)\.com/);
  for (const font of ['Manrope', 'InstrumentSerif']) {
    const file = publicAsset('fonts/' + font + '.woff2');
    assert.equal(file.toString('ascii', 0, 4), 'wOF2', font + ' must be valid WOFF2 media');
    assert.equal(file.readUInt32BE(8), file.length, font + ' has an inconsistent WOFF2 length');
    assert.ok(css.includes('/fonts/' + font + '.woff2'), font + ' must be used in site CSS');
    const license = publicAsset('fonts/' + font + '-OFL.txt').toString('utf8');
    assert.match(license, /SIL OPEN FONT LICENSE\s+Version 1\.1/i);
    assert.match(license, /Copyright[^\r\n]+/i);
  }
});

test('Homepage has five continuous bilingual movements and the same duration as the film', async () => {
  const { duration, shots, shotAt } = await loadContent();
  assert.deepEqual(shots.map(shot => shot.start), [0, 8, 18, 28, 52]);
  let cursor = 0;
  for (const [index, shot] of shots.entries()) {
    assert.equal(shot.frame, index);
    assert.equal(shot.start, cursor, 'No timeline gaps or overlaps');
    assert.ok(shot.end > shot.start);
    assert.equal(shotAt(shot.start), shot);
    assert.equal(shotAt(shot.end - 0.01), shot);
    for (const locale of ['zh', 'en']) {
      assert.ok(shot[locale].trim() && shot.line[locale].trim());
    }
    cursor = shot.end;
  }
  assert.equal(duration, 72);
  assert.equal(cursor, duration);
  assert.equal(shotAt(duration), shots.at(-1));
});

test('The restrained opening uses paired posters and no project thumbnails', () => {
  for (const cover of ['sky', 'return']) for (const type of ['', '-tall']) {
    const still = publicAsset('media/blink/72/' + cover + type + '.webp');
    assert.equal(still.toString('ascii', 0, 4), 'RIFF');
    assert.equal(still.toString('ascii', 8, 12), 'WEBP');
  }
  const page = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Opening.tsx'), 'utf8');
  assert.doesNotMatch(page, /media\/work|film-still|media\/light|shot-\d|\bloop\b/);
  assert.equal(publicAsset('fonts/TideText.woff').toString('ascii', 0, 4), 'wOFF');
  assert.match(publicAsset('fonts/TideText-OFL.txt').toString('utf8'), /SIL OPEN FONT LICENSE\s+Version 1\.1/i);
});

test('Every bilingual title is timed to the cut and the English subtitle track', async () => {
  const { cues, cueAt, duration, signatureAt } = await loadContent();
  const [header, ...subtitles] = publicAsset('media/blink/72/en.vtt')
    .toString('utf8').trim().replaceAll('\r', '').split(/\n{2,}/);
  assert.equal(header, 'WEBVTT');
  assert.equal(subtitles.length, cues.length);
  const stamp = frame => new Date(Math.round(frame * 1000 / 30)).toISOString().slice(11, 23);
  assert.equal(cueAt(0), undefined);
  let last = 0;
  for (const [index, cue] of cues.entries()) {
    assert.ok(cue.start >= last && cue.end > cue.start && cue.end <= signatureAt * 30);
    assert.ok(cue.zh && cue.en);
    assert.equal(cueAt(cue.start / 30), cue);
    assert.equal(cueAt((cue.end - 1) / 30), cue);
    assert.notEqual(cueAt(cue.end / 30), cue);
    const [timing, ...lines] = subtitles[index].split('\n');
    const line = [288, 942, 1125, 1214, 1289, 1463, 1625].includes(cue.start) ? '52%' : '64%';
    assert.equal(timing, stamp(cue.start) + ' --> ' + stamp(cue.end) + ' line:' + line);
    assert.equal(lines.join(' '), cue.en);
    last = cue.end;
  }
  assert.equal(duration - signatureAt, 3);
  assert.equal(cueAt(duration), undefined);
  assert.doesNotMatch(JSON.stringify(cues), /ApexCluster|QuantumVista|Companion Space|伴学空间/i);
});

test('Science labels follow the plates and the last blink plays without text', async () => {
  const { blinkAt, creditAt, cueAt, cues, cuesFor, flockAt, irisAt, shots, signatureAt, shotAt } = await loadContent();
  assert.match(creditAt(8).zh, /量子.*NIST/);
  assert.match(creditAt(9.5).zh, /氢原子.*3dxy.*模拟/);
  assert.match(creditAt(10).en, /Hydrogen.*Simulation/);
  assert.equal(creditAt(12), undefined);
  assert.equal(creditAt(25).en, 'NASA/NOAA');
  assert.match(creditAt(28).en, /ISS.*NASA/);
  assert.equal(creditAt(29), undefined);
  assert.equal(creditAt(31.2), undefined);
  assert.deepEqual([flockAt, blinkAt, irisAt, signatureAt], [47.7, 57.4, 65.8, 69]);
  assert.match(creditAt(flockAt).zh, /2,048.*群集模拟/);
  assert.equal(creditAt(52), undefined);
  assert.equal(shotAt(52), shots.at(-1));
  assert.equal(cueAt(10).zh, '点越密，越可能找到电子。');
  assert.equal(cueAt(32).zh, '天黑了，人间亮了。');
  assert.match(shotAt(22).line.zh, /冰岛.*浮冰/);
  assert.match(shotAt(32).line.zh, /极光.*雪花.*烟火.*灯笼.*满街/);
  assert.match(shotAt(32).line.en, /aurora.*snowflakes.*Fireworks.*crowds/);
  assert.match(cueAt(35).zh, /鸟群.*转弯/);
  assert.match(cueAt(39).zh, /航线/);
  assert.match(cueAt(41).zh, /靠得太近/);
  assert.match(cueAt(44).zh, /身边的鸟转向/);
  assert.match(cueAt(46).zh, /写成代码/);
  assert.match(cueAt(56).zh, /下一圈涟漪/);
  assert.match(shots[3].line.zh, /弧线.*空间.*转向.*2,048/);
  assert.match(shots[3].line.en, /flight path.*neighbors.*2,048/);
  assert.match(shots.at(-1).line.zh, /18 张照片.*9 个实拍片段.*三角洲.*叶脉.*唱片.*陶轮.*玻璃.*泳者.*浪头.*虹膜/);
  assert.match(shots.at(-1).line.en, /Eighteen photographs.*nine live-action glimpses.*delta.*leaf.*record.*wheel.*glass.*swimmer.*waves.*iris/);
  const chapters = shots.map(cuesFor);
  assert.deepEqual(chapters.map(chapter => chapter.length), [3, 2, 1, 7, 2]);
  assert.deepEqual(chapters.flat(), cues);
  for (const [index, chapter] of chapters.entries()) {
    for (const cue of chapter) {
      assert.equal(shotAt(cue.start / 30), shots[index], 'Transcript cues belong to the chapter in which they start');
    }
  }
  for (let frame = blinkAt * 30; frame < signatureAt * 30; frame++) {
    assert.equal(cueAt(frame / 30), undefined);
    assert.equal(creditAt(frame / 30), undefined);
  }
});

test('The bilingual film title, opening lines, credits and screening links agree', async () => {
  const { filmTitle, filmAssets, cuesFor, shots } = await loadContent();
  assert.deepEqual(filmTitle, { zh: '瞬息之间', en: 'In an Instant' });
  const html = fs.readFileSync(path.join(PROJECT_ROOT, 'index.html'), 'utf8');
  const credits = publicAsset('media/blink/72/credits.txt').toString('utf8');
  const header = filmTitle.zh + ' / ' + filmTitle.en.toUpperCase();
  assert.equal(credits.split(/\r?\n/)[0], header);
  assert.ok(html.includes(filmAssets + 'in-an-instant.mp4'));
  for (const locale of ['zh', 'en']) {
    const title = filmTitle[locale];
    assert.ok(html.includes(title));
    assert.ok(shots.at(-1).line[locale].includes(title));
  }
  assert.deepEqual(cuesFor(shots[0]).map(cue => cue.zh), ['眨一下眼。', '我把这一瞬放慢了。', '你看，光在流动。']);
  assert.deepEqual(cuesFor(shots[0]).map(cue => cue.en), ['Blink.', 'I slowed that instant down.', 'See how the light flows.']);
});

test('Homepage social card points at a published JPEG', () => {
  const html = fs.readFileSync(path.join(PROJECT_ROOT, 'index.html'), 'utf8');
  assert.match(html, /<meta name="theme-color" content="#080b12"/);
  const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  assert.equal(image, 'https://johnson-durui.github.io/social.jpg');
  assert.equal(publicAsset('social.jpg').subarray(0, 3).toString('hex'), 'ffd8ff');
});

// ISO Base Media File Format stores box lengths in big-endian byte order.
function mp4Boxes(bytes, start = 0, end = bytes.length) {
  const boxes = [];
  for (let offset = start; offset < end;) {
    assert.ok(end - offset >= 8, 'Truncated MP4 box header');
    let size = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    let headerSize = 8;
    if (size === 1) {
      assert.ok(end - offset >= 16, 'Truncated extended MP4 box header');
      size = Number(bytes.readBigUInt64BE(offset + 8));
      headerSize = 16;
    }
    if (size === 0) size = end - offset;
    assert.ok(size >= headerSize && size <= end - offset, 'Invalid MP4 box length for ' + type);
    boxes.push({ type, offset, body: offset + headerSize, end: offset + size });
    offset += size;
  }
  return boxes;
}

function assertWebMp4(relativePath, { width, height, duration, fps, audio, title, codec = 'avc1' }) {
  const bytes = publicAsset(relativePath);
  const match = (boxes, type) => {
    const box = boxes.find((candidate) => candidate.type === type);
    assert.ok(box, relativePath + ' lacks ' + type);
    return box;
  };
  const children = (box) => mp4Boxes(bytes, box.body, box.end);
  const child = (box, type) => match(children(box), type);
  const topLevel = mp4Boxes(bytes);
  assert.equal(topLevel[0]?.type, 'ftyp');
  const movie = match(topLevel, 'moov');
  if (title) {
    const metadata = bytes.subarray(movie.body, movie.end);
    assert.ok(metadata.includes(Buffer.from(title)), relativePath + ' has the wrong embedded film title');
  }
  assert.ok(movie.offset < match(topLevel, 'mdat').offset, 'MP4 metadata must precede media (fast start)');
  const tracks = children(movie)
    .filter((box) => box.type === 'trak')
    .map((box) => child(box, 'mdia'));
  const handler = (track) => bytes.toString('ascii', child(track, 'hdlr').body + 8, child(track, 'hdlr').body + 12);
  const videoTrack = tracks.find((track) => handler(track) === 'vide');
  const audioTrack = tracks.find((track) => handler(track) === 'soun');
  assert.ok(videoTrack, 'Expected a video track');
  assert.equal(Boolean(audioTrack), audio, 'Unexpected audio track layout');
  const sampleTable = (track) => child(child(track, 'minf'), 'stbl');
  const videoTable = sampleTable(videoTrack);
  const videoEntry = child(videoTable, 'stsd').body + 8;
  assert.equal(bytes.toString('ascii', videoEntry + 4, videoEntry + 8), codec);
  assert.deepEqual(
    [bytes.readUInt16BE(videoEntry + 32), bytes.readUInt16BE(videoEntry + 34)],
    [width, height],
    'Unexpected encoded dimensions',
  );
  if (audioTrack) {
    const audioEntry = child(sampleTable(audioTrack), 'stsd').body + 8;
    assert.equal(bytes.toString('ascii', audioEntry + 4, audioEntry + 8), 'mp4a');
  }
  const mediaHeader = child(videoTrack, 'mdhd').body;
  const version = bytes.readUInt8(mediaHeader);
  assert.ok(version === 0 || version === 1, 'Unsupported MP4 media header version');
  const timescale = bytes.readUInt32BE(mediaHeader + (version === 1 ? 20 : 12));
  const ticks = version === 1
    ? Number(bytes.readBigUInt64BE(mediaHeader + 24))
    : bytes.readUInt32BE(mediaHeader + 16);
  const seconds = ticks / timescale;
  assert.ok(Math.abs(seconds - duration) < 0.05, 'Unexpected video duration ' + seconds);
  const samples = bytes.readUInt32BE(child(videoTable, 'stsz').body + 8);
  assert.equal(samples, Math.round(duration * fps), 'Unexpected video sample count');
}

for (const [file, width, height] of [
  ['intro-540.mp4', 960, 540],
  ['intro-540-tall.mp4', 540, 960],
  ['in-an-instant-vertical-540.mp4', 540, 960],
  ['intro.mp4', 1920, 1080],
  ['intro-small.mp4', 1280, 720],
  ['intro-tall.mp4', 720, 1280],
  ['in-an-instant.mp4', 1920, 1080],
  ['in-an-instant-720.mp4', 1280, 720],
  ['in-an-instant-540.mp4', 960, 540],
  ['in-an-instant-vertical-720.mp4', 720, 1280],
  ['in-an-instant-vertical.mp4', 1080, 1920],
]) {
  test('Opening media / ' + file + ' is sized and encoded for web playback', async () => {
    const { duration, filmTitle } = await loadContent();
    const title = filmTitle.zh + ' · ' + filmTitle.en + ' — Johnson Du';
    assertWebMp4('media/blink/72/' + file, { width, height, duration, fps: 30, audio: true, title });
  });
}

for (const file of ['in-an-instant-4k120.mp4', 'in-an-instant-4k120-lite.mp4']) {
  test(file + ' is fast-start 3840×2160 AV1 with 8,640 video samples and AAC', async t => {
    const asset = 'media/blink/72/' + file;
    const target = path.join(PROJECT_ROOT, 'public', asset);
    if (!fs.existsSync(target) && !process.env.GITHUB_ACTIONS) {
      return t.skip('Install the optional releases with npm run film:4k');
    }
    const { duration, filmTitle } = await loadContent();
    const title = filmTitle.zh + ' · ' + filmTitle.en + ' — Johnson Du';
    assertWebMp4(asset, { width: 3840, height: 2160, duration, fps: 120, audio: true, title, codec: 'av01' });
    if (file.endsWith('-lite.mp4')) assert.ok(fs.statSync(target).size < 160_000_000);
  });
}

for (const clip of ['companion', 'apex', 'law']) {
  test('Project clip / ' + clip + ' is sized and encoded for web playback', () => {
    assertWebMp4('media/work/' + clip + '.mp4', {
      width: 1280, height: 720, duration: 6.5, fps: 24, audio: false,
    });
  });
}


const quantum = () => import(portfolioModule('../engine/quantumMath'));
const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-10, value + ' != ' + expected);

test('Lab reports relative intensities for two coherent beams, including destructive interference', async () => {
  const { relativeIntensity } = await quantum();
  for (const [angle, value] of [[0, 1], [60, .75], [90, .5], [180, 0], [270, .5], [360, 1]]) {
    near(relativeIntensity(Math.PI * angle / 180), value);
  }
});

test('Lab qubit probabilities and Bloch length are normalized for arbitrary gate sequences', async () => {
  const { applyQuantumGate, computeQuantumReadout } = await quantum();
  let theta = .53;
  let phi = 4.1;
  for (let i = 0; i < 72; i++) {
    for (const op of ['T', 'H', 'T', 'X', 'Z', 'H']) {
      const next = applyQuantumGate(op, theta, phi);
      theta = next.thetaRad;
      phi = next.phiRad;
      const result = computeQuantumReadout(theta, phi);
      near(result.probZero + result.probOne, 1);
      near(Math.hypot(result.blochX, result.blochY, result.blochZ), 1);
      assert.ok(theta >= 0 && theta <= Math.PI);
      assert.ok(phi >= 0 && phi < 2 * Math.PI);
    }
  }
});

test('Lab phase gates have the correct angle and a second Hadamard reads the relative phase', async () => {
  const { applyQuantumGate, computeQuantumReadout } = await quantum();
  const operate = (...sequence) => {
    const state = sequence.reduce((a, op) => applyQuantumGate(op, a.thetaRad, a.phiRad), { thetaRad: 0, phiRad: 0 });
    return computeQuantumReadout(state.thetaRad, state.phiRad);
  };
  near(operate('H', 'H').probZero, 1);
  near(operate('X').probOne, 1);
  near(operate('X', 'reset').probZero, 1);
  near(operate('H', 'Z', 'H').probOne, 1);
  near(operate('H', 'T', 'H').probOne, Math.sin(Math.PI / 8) ** 2);
  near(operate('H', 'S', 'H').probOne, .5);
  near(operate('Z', 'T').probZero, 1);
});

test('Published film credits preserve the sources for the science plates and score', () => {
  const credits = publicAsset('media/blink/72/credits.txt').toString('utf8');
  const photos = credits.split(/\r?\n/).filter(line => line.startsWith('https://unsplash.com/photos/'));
  assert.equal(new Set(photos).size, 19);
  assert.match(credits, /4K 120 fps/);
  for (const id of ['29477443', '38475572', '28492331', '35629931', '38736128', 'FXzdsbhH5Dw']) {
    assert.ok(credits.includes(id), 'Missing scene credit ' + id);
  }
  assert.match(credits, /72\s*(秒|s).*30 fps/);
  for (const reference of ['nist.gov/image/formfactor-dilution-refrigerator', 'svs.gsfc.nasa.gov/11971/',
    'svs.gsfc.nasa.gov/31281/', 'red3d.com/cwr/boids/', 'VSCO', '3dxy', 'unsplash.com/license']) {
    assert.ok(credits.includes(reference), 'Missing credit for ' + reference);
  }
});

test('Buffer check only counts the current buffered range, including the end of a shot', async () => {
  const { hasBuffer } = await loadContent();
  const buffered = { length: 2, start: i => [0, 16][i], end: i => [5, 50][i] };
  assert.ok(hasBuffer({ currentTime: 3, duration: 50, buffered }));
  assert.ok(!hasBuffer({ currentTime: 3, duration: 50, buffered }, 4));
  assert.ok(hasBuffer({ currentTime: 1, duration: 50, buffered }, 4));
  assert.ok(hasBuffer({ currentTime: 48, duration: 50, buffered }, 4));
  assert.ok(!hasBuffer({ currentTime: 4, duration: 50, buffered }));
  assert.ok(!hasBuffer({ currentTime: 14, duration: 50, buffered }));
  assert.ok(hasBuffer({ currentTime: 49.4, duration: 50, buffered }));
});

test('Cinema fits its orientation and leaves headroom on a constrained link', async () => {
  const { filmQuality } = await loadContent();
  const choose = (tall, downlink, lean = false) => filmQuality({ tall, downlink, lean }, tall ? 390 : 1440, []);
  assert.equal(choose(true, 10), 'vertical');
  assert.equal(choose(true, 4), 'tall720');
  assert.equal(choose(true, 2.8, true), 'tall540');
  assert.equal(choose(true, 1.35), 'tall540');
  assert.equal(choose(false, 7.5), '1080');
  assert.equal(choose(false, 4), '720');
  assert.equal(choose(false, 2.8, true), '540');
  assert.equal(choose(false, 2.8), '540');
  assert.equal(choose(false, 8, true), '540');
  assert.equal(filmQuality({ tall: false, lean: false, downlink: 12 }, 768, []), '720');
});

test('4K 120 fps is opt-in in the cinema and keeps a 1080p recovery path', async () => {
  const { filmQuality, is4kQuality } = await loadContent();
  const app = fs.readFileSync(path.join(SRC_DIR, 'App.tsx'), 'utf8');
  const screening = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Screening.tsx'), 'utf8');
  const opening = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Opening.tsx'), 'utf8');
  assert.equal(filmQuality({ tall: false, lean: false, downlink: 1000 }, 3840, []), '1080');
  assert.equal(filmQuality({ tall: true, lean: false, downlink: 1000 }, 2160, []), 'vertical');
  assert.doesNotMatch(opening, /4k120/i);
  assert.match(screening, /'4k120': filmAssets \+ 'in-an-instant-4k120\.mp4'/);
  assert.match(screening, /<option value="4k120">.*4K · 120 帧.*4K · 120 fps/);
  assert.match(screening, /direct && new URLSearchParams\(location.search\).get\('quality'\)/);
  for (const quality of ['4k120', '4k120-lite']) assert.ok(is4kQuality(quality));
  for (const other of [null, false, '4k', '1080', '4k120-other']) assert.equal(is4kQuality(other), false);
  assert.match(screening, /is4kQuality\(requested\)/);
  assert.match(app, /is4kQuality\(url.searchParams.get\('quality'\)\).*url.searchParams.delete\('quality'\)/);
  assert.match(screening, /<option value="4k120-lite">.*4K 120 · 流畅.*4K 120 · Lite/);
  assert.match(screening, /changeSource\('4k120-lite'\)/);
  assert.match(screening, /removeEventListener\('waiting', onWaiting\)/);
  assert.match(screening, /changeSource\('1080'\)/);
  assert.match(screening, /href=\{sources\[quality\]\} download/);
});

test('Opening starts with the still that scripts take over, including when they are disabled', async () => {
  const { filmFirst } = await loadContent();
  const html = fs.readFileSync(path.join(PROJECT_ROOT, 'index.html'), 'utf8');
  const beforeBoot = html.split('<div id="root">')[1].split('</div>')[0];
  assert.match(beforeBoot, /<picture/);
  // The live sea continues the closing plate. A film-first opening starts on its sky.
  const plate = filmFirst ? 'sky' : 'return';
  for (const poster of [plate + '.webp', plate + '-tall.webp']) {
    assert.ok(beforeBoot.includes('./media/blink/72/' + poster));
    assert.ok(html.includes('<link rel="preload" href="./media/blink/72/' + poster + '" as="image"'), poster + ' is fetched early');
  }
  if (filmFirst) {
    // Reduced motion plays no film, so only those visitors start on the closing plate.
    for (const source of beforeBoot.match(/<source[^>]+>/g)) {
      assert.equal(source.includes('return'), source.includes('prefers-reduced-motion: reduce'), source);
    }
  } else assert.ok(!beforeBoot.includes('sky'), 'The first paint must not flash the other plate');
  assert.doesNotMatch(beforeBoot, /<video|\.mp4/);
});

test('Opening resolution matches available bandwidth without overriding data saver', async () => {
  const { introFile } = await loadContent();
  const pick = (tall, downlink, lean = false, conserve = false, resources = []) =>
    introFile({ tall, downlink, lean, conserve }, tall ? 390 : 1440, resources);
  const fresh = [{ transferSize: 140300, encodedBodySize: 140000, responseStart: 210, responseEnd: 330 }];
  assert.equal(pick(false, 1.35, true), 'intro-540.mp4');
  assert.equal(pick(true, 1.35), 'intro-540-tall.mp4');
  assert.equal(pick(false, 2.8, true), 'intro-small.mp4');
  assert.equal(pick(true, 4), 'intro-tall.mp4');
  assert.equal(pick(false, 8), 'intro.mp4');
  assert.equal(pick(false, 1.5, false, false, fresh), 'intro.mp4');
  assert.equal(pick(false, 8, true, true, fresh), 'intro-540.mp4');
  assert.equal(pick(true, 8, true, true, fresh), 'intro-540-tall.mp4');
});

test('Full HD requires headroom for the cinema version even on a nominal 4G connection', async () => {
  const { filmQuality } = await loadContent();
  const canStreamFullHD = (downlink, resources) => filmQuality({ tall: false, lean: false, downlink }, 1280, resources) === '1080';
  const transfer = { transferSize: 200300, encodedBodySize: 200000, responseStart: 300, responseEnd: 500 };
  assert.equal(canStreamFullHD(4, []), false);
  assert.equal(canStreamFullHD(5.5, [{ ...transfer, responseEnd: 600 }]), false);
  assert.equal(canStreamFullHD(7.5, []), true);
  assert.equal(canStreamFullHD(undefined, []), true);
  assert.equal(canStreamFullHD(1.6, [transfer]), true);
  assert.equal(canStreamFullHD(4, [{ ...transfer, transferSize: 0 }]), false);
  assert.equal(canStreamFullHD(4, [{ ...transfer, encodedBodySize: 9000, responseEnd: 301 }]), false);
  assert.equal(canStreamFullHD(4, [{ ...transfer, responseEnd: 300 }]), false);
});

test('A browser that suspends preload can start with playable frames and no active download', async () => {
  const { hasBuffer } = await loadContent();
  const movie = { currentTime: 0, duration: 50, buffered: { length: 1, start: () => 0, end: () => .7 },
    NETWORK_IDLE: 1, HAVE_FUTURE_DATA: 3, networkState: 1, readyState: 3 };
  assert.ok(hasBuffer(movie));
  assert.ok(!hasBuffer({ ...movie, networkState: 2 }));
  assert.ok(!hasBuffer({ ...movie, readyState: 2 }));
});

test('The about artwork uses a document-relative image even when the built CSS lives in assets/', () => {
  const page = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Portfolio.tsx'), 'utf8');
  assert.match(page, /<img\b[^>]*\bsrc="\.\/media\/light\/scatter\.webp"/);
  const photo = publicAsset('media/light/scatter.webp');
  assert.equal(photo.toString('ascii', 8, 12), 'WEBP');
});

const engine = (name) => import(portfolioModule('../engine/' + name));

test('Every visit opens the same way, with no playback bar and a film that cannot trap a visitor', async () => {
  const opening = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Opening.tsx'), 'utf8');
  const content = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'content.ts'), 'utf8');
  const css = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'site.css'), 'utf8');
  const html = fs.readFileSync(path.join(PROJECT_ROOT, 'index.html'), 'utf8');
  assert.match(opening, /const still = finished \|\| quiet \|\| !filmFirst;/);
  assert.match(opening, /\{filmFirst && <video ref=\{reel\} muted playsInline/, 'The page asks for no film unless the film opens it');
  assert.match(opening, /<button type="button" className="watch" onClick=\{watch\}/, 'The film with sound stays one click away');
  // Without a skip button, a film that stops arriving must give way to the sea.
  assert.match(opening, /const patience = 10;/);
  assert.match(opening, /if \(video\.currentTime !== reached\) reached = video\.currentTime;\s+else if \(\(waited \+= \.5\) >= patience\) finish\(\);/);
  assert.match(opening, /if \(!disposed && error\.name === 'NotAllowedError'\) finish\(\);/, 'Refused autoplay goes to the sea');
  assert.match(opening, /onError=\{finish\}/);
  for (const source of [opening, css]) {
    assert.doesNotMatch(source, /stage-tools|reel-index|play-control|skip-film|scroll-on|chapter/, 'The playback bar is gone');
  }
  for (const source of [opening, content, html]) {
    assert.doesNotMatch(source, /localStorage[^\n]*opening|jd\.opening/, 'Earlier visits change nothing');
  }
  assert.doesNotMatch(html.split('<noscript>')[0].split('</head>')[1], /<script/, 'Nothing runs before the page itself');
});

test('The live stage is laid over the two closing plates and falls back to the painted sea', () => {
  const stage = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'stage', 'stage.ts'), 'utf8');
  for (const plate of ['return.webp', 'return-tall.webp']) {
    assert.ok(stage.includes("file: '" + plate + "'"));
    assert.equal(publicAsset('media/blink/72/' + plate).toString('ascii', 8, 12), 'WEBP');
  }
  const shaders = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'stage', 'shaders.ts'), 'utf8');
  assert.match(shaders, /export const DROPS = 24;/);
  assert.doesNotMatch(shaders, /smoothstep\(\s*1\.\s*,\s*0\./, 'smoothstep with reversed edges is undefined in GLSL');
  const opening = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Opening.tsx'), 'utf8');
  assert.match(opening, /lazy\(\(\) => import\('\.\/Stage'\)\)/, 'WebGL code stays out of the first bundle');
  assert.match(opening, /const live = still && !quiet && !painted;/);
  assert.match(opening, /<Suspense fallback=\{water\}>/);
});

test('Flock is repeatable, keeps its speed limits and stays inside its walls', async () => {
  const { createFlock } = await engine('flock');
  const bounds = { minX: -1, maxX: 1, minY: -.5, maxY: .5, minZ: -.08, maxZ: .08 };
  const first = createFlock(384, bounds, { seed: 11 });
  const second = createFlock(384, bounds, { seed: 11 });
  const other = createFlock(384, bounds, { seed: 12 });
  for (let i = 0; i < 240; i++) { first.step(1 / 60); second.step(1 / 60); other.step(1 / 60); }
  assert.deepEqual(first.state, second.state);
  assert.notDeepEqual(first.state, other.state);
  const { minSpeed, maxSpeed } = first.rules;
  let depth = 0;
  for (let i = 0; i < first.count; i++) {
    const [x, y, z, vx, vy, vz] = first.state.subarray(i * 6, i * 6 + 6);
    assert.ok([x, y, z, vx, vy, vz].every(Number.isFinite));
    assert.ok(Math.abs(x) < 1.1 && Math.abs(y) < .6 && Math.abs(z) < .12, 'Bird ' + i + ' left the volume');
    const speed = Math.hypot(vx, vy, vz);
    assert.ok(speed > minSpeed * .999 && speed < maxSpeed * 1.001);
    depth += z * z;
  }
  // The walls of a thin volume must not press the flock into a sheet.
  assert.ok(Math.sqrt(depth / first.count) > .015);
  first.step(10);
  assert.ok(first.state.every(Number.isFinite), 'A long frame is clamped');
});

test('Flock birds follow a few neighbors, line up through alignment and flee a predator', async () => {
  const { createFlock, defaultRules } = await engine('flock');
  const bounds = { minX: -.6, maxX: .6, minY: -.47, maxY: .47, minZ: 0, maxZ: 0 };
  const rules = { radius: .12, space: .045, minSpeed: .11, maxSpeed: .24, maxForce: .42 };
  const run = (change) => {
    const flock = createFlock(300, bounds, { seed: 1987, flat: true, rules: { ...rules, ...change } });
    for (let i = 0; i < 900; i++) flock.step(1 / 30);
    return flock;
  };
  const aligned = run({});
  const loose = run({ alignment: 0 });
  assert.ok(aligned.polarization() > loose.polarization() + .1,
    aligned.polarization() + ' should exceed ' + loose.polarization());
  for (let i = 0; i < aligned.count; i++) assert.equal(aligned.state[i * 6 + 2], 0, 'A flat flock stays flat');

  const { neighbors } = aligned.inspect(0);
  assert.ok(neighbors.length <= defaultRules.neighbors);
  assert.equal(new Set(neighbors).size, neighbors.length);
  for (const j of neighbors) {
    assert.notEqual(j, 0);
    const gap = Math.hypot(aligned.state[j * 6] - aligned.state[0], aligned.state[j * 6 + 1] - aligned.state[1]);
    assert.ok(gap < rules.radius);
  }

  // Two identical flocks. A hawk waits in the middle of one of them.
  const under = (flock) => {
    let total = 0;
    for (let i = 0; i < flock.count; i++) total += Math.hypot(flock.state[i * 6], flock.state[i * 6 + 1]) < .07 ? 1 : 0;
    return total;
  };
  const calm = run({});
  const hunted = run({});
  hunted.predator = { x: 0, y: 0, z: 0, radius: .25, strength: 3.6 };
  let passes = 0, caught = 0;
  for (let i = 0; i < 360; i++) {
    calm.step(1 / 30);
    hunted.step(1 / 30);
    passes += under(calm);
    if (i >= 30) caught += under(hunted);
  }
  assert.ok(passes > 0, 'The undisturbed flock crosses the middle');
  assert.equal(caught, 0, 'No bird stays under the hawk');

  // A hawk that appears beside a bird startles it into a burst of speed, within limits.
  const startled = run({});
  startled.predator = { x: startled.state[0] - .02, y: startled.state[1], z: 0, radius: .25, strength: 3.6 };
  let fastest = 0;
  for (let i = 0; i < 12; i++) {
    startled.step(1 / 30);
    for (let b = 0; b < startled.count; b++) {
      fastest = Math.max(fastest, Math.hypot(startled.state[b * 6 + 3], startled.state[b * 6 + 4]));
    }
  }
  assert.ok(fastest > rules.maxSpeed * 1.2, 'A startled bird outruns the flock for a moment: ' + fastest);
  assert.ok(fastest <= rules.maxSpeed * 1.8 + 1e-6);
});

test('Flock neighbor search favors no direction, so crowds do not settle on its grid', async () => {
  const { createFlock } = await engine('flock');
  // A crowd too dense to see whole. Everyone flies the same way and only cohesion acts,
  // so each change in velocity is the pull toward the neighbors a bird chose.
  const bounds = { minX: 0, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 0 };
  const rules = { separation: 0, alignment: 0, cohesion: 1, radius: .1, space: .03, minSpeed: .1, maxSpeed: .2, maxForce: .5 };
  for (const axis of [0, 1]) {
    const flock = createFlock(4000, bounds, { seed: 5, flat: true, rules });
    for (let i = 0; i < flock.count; i++) {
      flock.state[i * 6 + 3] = axis ? .15 : 0;
      flock.state[i * 6 + 4] = axis ? 0 : .15;
    }
    const before = Float32Array.from(flock.state);
    flock.step(1 / 240);
    // Compare the pull with where the bird sits inside its search cell, away from the walls.
    let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let i = 0; i < flock.count; i++) {
      const x = before[i * 6], y = before[i * 6 + 1];
      if (x < .25 || x > .75 || y < .25 || y > .75) continue;
      const a = ((axis ? y : x) / rules.radius) % 1 - .5;
      const b = flock.state[i * 6 + 3 + axis] - before[i * 6 + 3 + axis];
      n++; sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b;
    }
    const correlation = (sab / n - sa / n * sb / n) / Math.sqrt((saa / n - (sa / n) ** 2) * (sbb / n - (sb / n) ** 2));
    assert.ok(n > 800);
    assert.ok(Math.abs(correlation) < .15, 'Pull follows the search cell along ' + 'xy'[axis] + ': ' + correlation.toFixed(3));
  }
});

test('Hydrogen radial functions are normalized with the right size and nodes', async () => {
  const { radial, meanRadius, laguerre, levelEnergy } = await engine('orbitals');
  const integrate = (f, to = 160, steps = 16000) => {
    let sum = 0;
    for (let i = 0; i < steps; i++) sum += f((i + .5) * to / steps) * to / steps;
    return sum;
  };
  for (const [n, l] of [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [3, 2], [4, 0], [4, 2], [4, 3]]) {
    assert.ok(Math.abs(integrate(r => radial(n, l, r) ** 2 * r * r) - 1) < 1e-6, 'R' + n + l + ' is not normalized');
    assert.ok(Math.abs(integrate(r => radial(n, l, r) ** 2 * r ** 3) - meanRadius(n, l)) < 1e-4);
    let nodes = 0;
    for (let i = 1, last = radial(n, l, .01); i < 6000; i++) {
      const value = radial(n, l, .01 + i * .02);
      if (value * last < 0) nodes++;
      if (value) last = value;
    }
    assert.equal(nodes, n - l - 1, n + ',' + l + ' radial nodes');
  }
  assert.ok(Math.abs(integrate(r => radial(1, 0, r) * radial(2, 0, r) * r * r)) < 1e-8);
  assert.ok(Math.abs(radial(1, 0, 0) - 2) < 1e-12);
  assert.equal(laguerre(0, 3, .7), 1);
  assert.ok(Math.abs(laguerre(2, 1, 2) - (.5 * 4 - 3 * 2 + 3)) < 1e-12);
  near(levelEnergy(2) * 4, levelEnergy(1));
  assert.ok(Math.abs(levelEnergy(1) + 13.6057) < 1e-3);
});

test('Real spherical harmonics are orthonormal and give the film its 3dxy cloud', async () => {
  const { harmonic, orbital, orbitalName } = await engine('orbitals');
  const N = 96;
  const over = (f) => {
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const theta = (i + .5) / N * Math.PI;
      for (let j = 0; j < 2 * N; j++) sum += f(theta, (j + .5) / N * Math.PI) * Math.sin(theta) * (Math.PI / N) ** 2;
    }
    return sum;
  };
  const set = [[0, 0], [1, -1], [1, 0], [1, 1], [2, -2], [2, 0], [2, 2], [3, -3], [3, 1]];
  for (const [l, m] of set) for (const [k, q] of set) {
    const value = over((t, p) => harmonic(l, m, t, p) * harmonic(k, q, t, p));
    assert.ok(Math.abs(value - (l === k && m === q ? 1 : 0)) < 2e-3, 'Y' + l + m + ' with Y' + k + q + ': ' + value);
  }
  // Four lobes between the x and y axes, alternating in sign, and nothing on the axes.
  assert.ok(orbital(3, 2, -2, 3, 3, 0) > 0 && orbital(3, 2, -2, -3, -3, 0) > 0);
  assert.ok(orbital(3, 2, -2, 3, -3, 0) < 0 && orbital(3, 2, -2, -3, 3, 0) < 0);
  near(orbital(3, 2, -2, 4, 0, 0), 0);
  assert.ok(Math.abs(orbital(3, 2, -2, 0, 0, 4)) < 1e-12);
  assert.ok(Math.abs(orbital(1, 0, 0, 0, 0, 0) - 1 / Math.sqrt(Math.PI)) < 1e-12);
  assert.equal(orbital(2, 1, 0, 0, 0, 0), 0);
  assert.deepEqual(orbitalName(3, 2, -2), { shell: '3d', shape: 'xy' });
  assert.deepEqual(orbitalName(1, 0, 0), { shell: '1s', shape: '' });
  assert.deepEqual(orbitalName(4, 3, 0), { shell: '4f', shape: 'z³' });
});

test('Electron cloud samples follow the orbital they are drawn from', async () => {
  const { sampleOrbital, meanRadius, orbital } = await engine('orbitals');
  const { seeded } = await engine('flock');
  for (const [n, l, m] of [[1, 0, 0], [2, 1, 0], [3, 2, -2], [4, 3, 0]]) {
    const { points, radius } = sampleOrbital(n, l, m, 12000, seeded(7));
    assert.equal(points.length, 48000);
    let mean = 0, inside = 0, positive = 0;
    for (let i = 0; i < 12000; i++) {
      const [x, y, z, sign] = points.subarray(i * 4, i * 4 + 4);
      const r = Math.hypot(x, y, z);
      mean += r / 12000;
      if (r <= radius) inside++;
      if (sign > 0) positive++;
      const value = orbital(n, l, m, x, y, z);
      if (Math.abs(value) > 1e-7) assert.equal(sign, Math.sign(value), 'Sample ' + i + ' has the wrong sign');
    }
    assert.ok(Math.abs(mean / meanRadius(n, l) - 1) < .03, n + ',' + l + ' mean radius ' + mean);
    assert.ok(inside / 12000 > .97 && inside / 12000 < .995);
    if (l === 0) assert.equal(positive, 12000);
    else assert.ok(Math.abs(positive / 12000 - .5) < .03, 'The lobes of ' + n + ',' + l + ',' + m + ' hold equal shares');
    assert.deepEqual(sampleOrbital(n, l, m, 64, seeded(7)).points, sampleOrbital(n, l, m, 64, seeded(7)).points);
  }
});

test('Lab gates sweep the Bloch sphere to the same state the gate gives, and shots follow the odds', async () => {
  const { applyQuantumGate, computeQuantumReadout, gatePath, measureQubit } = await quantum();
  const { seeded } = await engine('flock');
  const vector = ({ thetaRad, phiRad }) => {
    const state = computeQuantumReadout(thetaRad, phiRad);
    return [state.blochX, state.blochY, state.blochZ];
  };
  for (const gate of ['H', 'X', 'Z', 'S', 'T']) {
    for (const [theta, phi] of [[.53, 4.1], [1.2, .3], [2.9, 5.9], [Math.PI / 2, 0], [0, 0], [Math.PI, 1]]) {
      const end = vector(gatePath(gate, theta, phi, 1));
      const expected = vector(applyQuantumGate(gate, theta, phi));
      assert.ok(Math.hypot(end[0] - expected[0], end[1] - expected[1], end[2] - expected[2]) < 1e-9, gate + ' from ' + theta + ',' + phi);
      const start = vector(gatePath(gate, theta, phi, 0));
      const before = vector({ thetaRad: theta, phiRad: phi });
      assert.ok(Math.hypot(start[0] - before[0], start[1] - before[1], start[2] - before[2]) < 1e-9);
      const middle = gatePath(gate, theta, phi, .5);
      assert.ok(middle.thetaRad >= 0 && middle.thetaRad <= Math.PI && middle.phiRad >= 0 && middle.phiRad < 2 * Math.PI);
    }
  }
  // Half of a Hadamard from |0> is a quarter turn about the diagonal axis.
  near(computeQuantumReadout(gatePath('H', 0, 0, .5).thetaRad, 0).probOne, .25);
  assert.deepEqual(gatePath('reset', 1.2, 2, 1), { thetaRad: 0, phiRad: 2 });
  near(gatePath('reset', 1.2, 2, .25).thetaRad, .9);

  assert.deepEqual(measureQubit(0, 50, seeded(3)), { zero: 50, one: 0 });
  assert.deepEqual(measureQubit(1, 50, seeded(3)), { zero: 0, one: 50 });
  const shots = measureQubit(.25, 20000, seeded(5));
  assert.equal(shots.zero + shots.one, 20000);
  assert.ok(Math.abs(shots.one / 20000 - .25) < .0125, 'Within four standard deviations of the Born rule');
  assert.deepEqual(measureQubit(.25, 100, seeded(9)), measureQubit(.25, 100, seeded(9)));
});

test('Work covers play the real recordings quietly, and push dates come from a build-time snapshot', async () => {
  const { projects } = await import(
    portfolioModule('projects', [["'./content'", contentModule], ['"./content"', contentModule]])
  );
  const snapshot = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'github.json'), 'utf8'));
  assert.match(snapshot.fetched, /^20\d\d-\d\d-\d\d$/);
  assert.deepEqual(Object.keys(snapshot.repos).sort(), projects.map(({ slug }) => slug).sort());
  for (const [slug, day] of Object.entries(snapshot.repos)) assert.match(day, /^20\d\d-\d\d-\d\d$/, slug);
  const page = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Portfolio.tsx'), 'utf8');
  const screen = page.match(/<span className="screen">[\s\S]*?<\/span>\s*<\/>/)?.[0] ?? '';
  for (const attribute of ['muted', 'playsInline', 'preload="none"', 'aria-hidden="true"', 'tabIndex={-1}']) {
    assert.ok(screen.includes(attribute), 'Cover recordings need ' + attribute);
  }
  assert.doesNotMatch(screen, /\bcontrols\b|\bautoPlay\b/);
  assert.doesNotMatch(page, /\bstars?\b|星标/i, 'The page shows the work, not its popularity');
  // The page keeps its promise of no third-party requests.
  for (const file of ['Portfolio.tsx', 'Laboratory.tsx', 'Stage.tsx', 'Cloud.tsx', 'Murmuration.tsx']) {
    assert.doesNotMatch(fs.readFileSync(path.join(SRC_DIR, 'portfolio', file), 'utf8'), /api\.github\.com|fetch\(/);
  }
  assert.match(fs.readFileSync(path.join(PROJECT_ROOT, 'scripts', 'sync-github.mjs'), 'utf8'), /api\.github\.com/);
});

test('Portfolio obeys strict 2-font cap, 3-size body tokens, zero warm beige slab, zero em-dashes, and zero pre-heading kickers', () => {
  const siteCss = stripCommentsPreserveLines(fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'site.css'), 'utf8'), true);
  const portfolioCss = stripCommentsPreserveLines(fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'portfolio.css'), 'utf8'), true);
  const fontFaces = [...siteCss.matchAll(/@font-face\b/g)];
  assert.equal(fontFaces.length, 2, 'Expected strictly 2 @font-face declarations in site.css (Manrope + Instrument Serif)');
  for (const token of ['--text-heading', '--text-body', '--text-sm']) {
    assert.ok(siteCss.includes(token), 'Missing locked body typography scale token ' + token + ' in site.css');
  }
  assert.doesNotMatch(portfolioCss, /#f6f5f0|#f4f2eb/i, 'Project directory must stay harmonized without warm-beige slab collisions');

  const portfolioSourceFiles = collectFiles(path.join(SRC_DIR, 'portfolio'), ['.ts', '.tsx']);
  for (const file of portfolioSourceFiles) {
    const clean = stripCommentsPreserveLines(fs.readFileSync(file, 'utf8'), false);
    assert.equal(clean.includes('\u2014'), false, rel(file) + ' must not contain em-dash (U+2014) in rendered copy');
  }

  const portfolioTsx = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Portfolio.tsx'), 'utf8');
  const labTsx = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Laboratory.tsx'), 'utf8');
  assert.doesNotMatch(portfolioTsx, /className=["']project-type["']/, 'Featured works must start directly with <h3> without pre-heading kickers');
  assert.match(portfolioTsx, /role="tablist"/, 'Project index filters should use connected segmented tablist controls');
  assert.match(labTsx, /role="tablist"/, 'Interactive lab switcher should use connected segmented tablist controls');
});

test('The table holds six open projects, each with both languages, a live page and a described object', async () => {
  const { projects, repoUrl } = await import(
    portfolioModule('projects', [["'./content'", contentModule], ['"./content"', contentModule]])
  );
  const { things, layers, scales, sourceOf, written } = await import(
    portfolioModule('things', [["'./content'", contentModule], ['"./content"', contentModule]])
  );
  assert.equal(things.length, 6);
  assert.equal(layers.length, things.length + 1, 'One lamp per object, and the night');
  const known = new Set(projects.map(repoUrl));
  for (const thing of things) {
    assert.ok(known.has(sourceOf(thing)), thing.slug + ' is also in the index');
    assert.ok(thing.href.startsWith('https://johnson-durui.github.io/' + thing.slug + '/'), thing.slug + ' opens its own page');
    for (const words of [thing.name, thing.line, thing.thing]) assert.ok(words.zh && words.en, thing.slug + ' in both languages');
  }
  for (const [shape, list] of Object.entries(scales)) {
    assert.equal(list.length, layers.length, shape);
    const places = [...layers.map(layer => shape + '/' + layer), ...[...written].map(layer => shape + '-en/' + layer)];
    for (const place of places) {
      const file = publicAsset('media/table/' + place + '.webp');
      assert.equal(file.toString('ascii', 0, 4) + file.toString('ascii', 8, 12), 'RIFFWEBP', place);
    }
    for (const still of [shape, shape + '-en']) {
      assert.ok(publicAsset('media/table/' + still + '.webp').length > 10000, 'A still picture for ' + still);
    }
  }
});

test('Opening and Screening provide accessible sound controls and preserve user gesture unmuted playback', () => {
  const opening = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Opening.tsx'), 'utf8');
  const screening = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Screening.tsx'), 'utf8');
  assert.match(opening, /className="film-sound"/, 'Opening must render floating sound toggle pill');
  assert.match(opening, /const toggleSound\b/, 'Opening must provide toggleSound handler');
  assert.match(opening, /onVolumeChange=/, 'Opening video must sync audible state via onVolumeChange');
  assert.match(opening, /event\.key === 'm' \|\| event\.key === 'M'/, 'Opening must support M mute/unmute hotkey');
  assert.match(opening, /let starting = false;/, 'Opening must guard concurrent in-flight play() attempts');
  assert.match(opening, /if \(starting \|\| video\.error \|\| !video\.paused \|\| video\.seeking\) return;/, 'Opening run() must bail while a play() promise is pending');
  assert.match(opening, /error\.name === 'NotAllowedError' && !video\.muted/, 'Opening must fall back to muted playback instead of aborting when unmuted play() is rejected');

  assert.match(screening, /\buseLayoutEffect\(/, 'Screening must start playback inside useLayoutEffect to preserve user click gesture');
  assert.match(screening, /media\.volume = 1;/, 'Screening must ensure full audible volume when unmuted');
  assert.match(screening, /audio-btn/, 'Screening header must expose an audio toggle button');
  assert.doesNotMatch(screening, /giveBufferTime|4400/, 'Screening must not discard user gesture activation behind a 4.4s async buffer delay');
});

test('Live WebGL and Canvas renderers unlock native 4K resolution budgets and 120Hz+ frame pacing', () => {
  const stageTs = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'stage', 'stage.ts'), 'utf8');
  const waterTsx = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Water.tsx'), 'utf8');
  const opticsTsx = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Optics.tsx'), 'utf8');
  const cloudTsx = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Cloud.tsx'), 'utf8');
  const murmurationTsx = fs.readFileSync(path.join(SRC_DIR, 'portfolio', 'Murmuration.tsx'), 'utf8');

  assert.match(stageTs, /8\.35e6/, 'WebGL2 stage must support 4K (8.35 MP) pixel budget');
  assert.doesNotMatch(stageTs, /3\.6e6/, 'WebGL2 stage must not remain capped at 3.6 MP');
  assert.match(stageTs, /gap < 3\.5/, 'WebGL2 stage must allow native 120Hz / 144Hz / 240Hz frame pacing');
  assert.match(waterTsx, /3840\s*\//, '2D fallback sea must support 4K (3840px) resolution');
  assert.doesNotMatch(opticsTsx, /1000\s*\/\s*30/, 'Optics interferometer must not be throttled to 30fps');
  assert.doesNotMatch(cloudTsx, /now - previous < 9\b/, 'Electron cloud must not skip every second frame on 120Hz displays');
  assert.doesNotMatch(murmurationTsx, /now - previous < 9\b/, 'Boids lab must not skip every second frame on 120Hz displays');
});
