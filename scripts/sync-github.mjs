// Refresh the stars, forks and last push dates shown in the work section and the project index.
// The page itself never calls GitHub: it reads the snapshot this script writes.
//
//   node scripts/sync-github.mjs
//
// GITHUB_TOKEN is optional and only raises the rate limit.
import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('../src/portfolio/github.json', import.meta.url);
const owner = 'Johnson-Durui';
const current = JSON.parse(await readFile(file, 'utf8'));

try {
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'site-build' };
  if (process.env.GITHUB_TOKEN) headers.authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const response = await fetch('https://api.github.com/users/' + owner + '/repos?per_page=100&type=owner', { headers });
  if (!response.ok) throw new Error('GitHub answered ' + response.status);
  const listed = new Map((await response.json()).map(repo => [repo.name, repo]));
  const repos = {};
  for (const slug of Object.keys(current.repos)) {
    const repo = listed.get(slug);
    if (!repo) throw new Error('Missing repository ' + slug);
    repos[slug] = {
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      pushed: repo.pushed_at.slice(0, 10),
    };
  }
  await writeFile(file, JSON.stringify({ fetched: new Date().toISOString().slice(0, 10), repos }, null, 2) + '\n');
  console.log('GitHub snapshot refreshed for ' + Object.keys(repos).length + ' repositories.');
} catch (error) {
  // The site builds from the last snapshot whenever GitHub cannot be reached.
  console.warn('Kept the existing GitHub snapshot: ' + error.message);
}
