// Packages dist/ into an itch.io HTML5 ZIP with no external tools, so the result
// is the same on Windows, macOS and Linux (index.html at the archive root).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const distDir = path.join(process.cwd(), 'dist');
const outFile = path.join(process.cwd(), 'sunshift-dead-district-itch.zip');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Error: dist/index.html does not exist. Run vite build first.');
  process.exit(1);
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function listFiles(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix + entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(full, `${name}/`);
    return name.endsWith('.zip') ? [] : [{ name, full }];
  });
}

const parts = [];
const central = [];
let offset = 0;
const files = listFiles(distDir);

for (const { name, full } of files) {
  const data = fs.readFileSync(full);
  const packed = zlib.deflateRawSync(data, { level: 9 });
  const nameBuf = Buffer.from(name, 'utf8');
  const crc = crc32(data);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);          // version needed
  local.writeUInt16LE(0x0800, 6);      // UTF-8 file names
  local.writeUInt16LE(8, 8);           // deflate
  local.writeUInt16LE(0x21, 12);       // date: 1980-01-01
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);

  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(20, 4);          // version made by
  local.copy(entry, 6, 4, 30);         // shared fields
  entry.writeUInt32LE(offset, 42);

  parts.push(local, nameBuf, packed);
  central.push(entry, nameBuf);
  offset += local.length + nameBuf.length + packed.length;
}

const centralSize = central.reduce((sum, b) => sum + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);

fs.writeFileSync(outFile, Buffer.concat([...parts, ...central, end]));
const sizeMB = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
console.log(`itch.io ZIP ready: ${outFile} (${files.length} files, ${sizeMB} MB)`);
