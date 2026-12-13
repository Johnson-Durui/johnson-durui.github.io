// Keep the large AV1 editions out of Git. Pages serves the verified copies with
// normal same-origin range requests, including when a viewer seeks in the film.
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { setTimeout as delay } from 'node:timers/promises';

const release = 'in-an-instant-4k120-v7';
const editions = {
  'in-an-instant-4k120.mp4': '0acf51d55e9e0b6a030dfe582a365f68aa7c65425ef235dee5b1c38b28e96b1a',
  'in-an-instant-4k120-lite.mp4': '0540b87db3f585c40462152d8047c9526aa2fedd8d6ef2e7b2ceacc6039f0208',
};

async function verified(file, sha256) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex') === sha256;
}

for (const [name, sha256] of Object.entries(editions)) {
  const url = 'https://github.com/Johnson-Durui/johnson-durui.github.io/releases/download/' + release + '/' + name;
  const target = new URL('../public/media/blink/72/' + name, import.meta.url);
  const temporary = new URL(target.href + '.' + process.pid + '.part');
  if (existsSync(target) && await verified(target, sha256)) {
    console.log('Verified', name, sha256);
    continue;
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(300_000) });
      if (!response.ok || !response.body) throw new Error('Film download failed with HTTP ' + response.status);
      await pipeline(response.body, createWriteStream(temporary));
      if (!await verified(temporary, sha256)) throw new Error('Film SHA-256 mismatch');
      await rename(temporary, target);
      break;
    } catch (error) {
      if (attempt === 3) throw error;
      console.warn(error.message, 'Retrying download.');
      await delay(2000 * attempt);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  console.log('Verified', name, sha256);
}
