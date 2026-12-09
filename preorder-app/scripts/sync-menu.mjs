// Copies the website's menu (the single source of prices, synced from Petpooja)
// into this app so the browser and the server functions price orders identically.
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..', 'src', 'data', 'menuData.js');
const dest = join(here, '..', 'shared', 'menuData.js');
if (existsSync(src)) {
  copyFileSync(src, dest);
  console.log('menu synced from website');
} else if (!existsSync(dest)) {
  throw new Error('menuData.js not found: ' + src);
}
