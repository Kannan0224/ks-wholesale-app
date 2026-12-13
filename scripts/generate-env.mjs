import fs from 'node:fs';
import path from 'node:path';

const isDevMode = process.argv.includes('--dev');
const envDir = path.resolve(process.cwd(), 'src/environments');
const prodPath = path.join(envDir, 'environment.ts');
const devPath = path.join(envDir, 'environment.development.ts');

fs.mkdirSync(envDir, { recursive: true });

const devContent = `export const environment = {
  production: false,
  apiOrigin: '',
  apiBaseUrl: '/api/v1',
  serverApiBaseUrl: 'http://localhost:8080/api/v1',
};
`;

if (!fs.existsSync(devPath)) {
  fs.writeFileSync(devPath, devContent, 'utf8');
}

const rawOrigin = (process.env.API_ORIGIN || '').trim().replace(/\/+$/, '');

if (isDevMode) {
  if (!fs.existsSync(prodPath)) {
    fs.writeFileSync(prodPath, devContent, 'utf8');
  }
  process.exit(0);
}

if (rawOrigin) {
  let parsed;
  try {
    parsed = new URL(rawOrigin);
  } catch {
    console.error(`Invalid API_ORIGIN URL: "${rawOrigin}"`);
    process.exit(1);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    console.error(`API_ORIGIN must use https:// or http:// (got "${parsed.protocol}")`);
    process.exit(1);
  }
  const cleanOrigin = parsed.origin;
  const prodContent = `export const environment = {
  production: true,
  apiOrigin: '${cleanOrigin}',
  apiBaseUrl: '${cleanOrigin}/api/v1',
  serverApiBaseUrl: '${cleanOrigin}/api/v1',
};
`;
  fs.writeFileSync(prodPath, prodContent, 'utf8');
  process.exit(0);
}

if (fs.existsSync(prodPath)) {
  // Preserve existing untracked local environment.ts when running local builds.
  process.exit(0);
}

console.error(
  'Error: API_ORIGIN environment variable is not set and src/environments/environment.ts is not present.\n' +
    'Set API_ORIGIN (e.g. https://ks-wholesale-api.onrender.com) in your CI/Cloudflare build environment variables, ' +
    'or copy src/environments/environment.example.ts to src/environments/environment.ts locally.'
);
process.exit(1);
