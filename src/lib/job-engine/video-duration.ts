/**
 * Extracts video duration from an MP4 buffer by parsing the `mvhd` atom header.
 * No external dependencies — works directly on the binary container structure.
 *
 * MP4 structure: nested boxes (atoms). We scan for the `mvhd` (movie header) atom
 * which contains `timescale` and `duration` fields:
 *   - Version 0: timescale at offset 12 (4 bytes), duration at offset 16 (4 bytes)
 *   - Version 1: timescale at offset 20 (4 bytes), duration at offset 24 (8 bytes)
 */
export function getVideoDuration(buffer: Buffer, contentType: string | null): number | null {
  if (!contentType || !contentType.includes('video/mp4')) return null;
  if (buffer.length < 8) return null;

  const mvhdOffset = findAtom(buffer, 'mvhd');
  if (mvhdOffset === -1) return null;

  // mvhdOffset points to start of the atom (size + type fields)
  // Data starts 8 bytes in (past size[4] + type[4])
  const dataStart = mvhdOffset + 8;
  if (dataStart + 4 > buffer.length) return null;

  const version = buffer.readUInt8(dataStart);

  let timescale: number;
  let duration: number;

  if (version === 0) {
    // Version 0: skip version(1) + flags(3) + creation_time(4) + modification_time(4)
    const tsOffset = dataStart + 12;
    const durOffset = dataStart + 16;
    if (durOffset + 4 > buffer.length) return null;
    timescale = buffer.readUInt32BE(tsOffset);
    duration = buffer.readUInt32BE(durOffset);
  } else {
    // Version 1: skip version(1) + flags(3) + creation_time(8) + modification_time(8)
    const tsOffset = dataStart + 20;
    const durOffset = dataStart + 24;
    if (durOffset + 8 > buffer.length) return null;
    timescale = buffer.readUInt32BE(tsOffset);
    // Duration is 8 bytes — read as two 32-bit values
    const high = buffer.readUInt32BE(durOffset);
    const low = buffer.readUInt32BE(durOffset + 4);
    duration = high * 0x100000000 + low;
  }

  if (timescale === 0) return null;
  return duration / timescale;
}

/**
 * Scans an MP4 buffer for an atom by its 4-character type name.
 * Handles nested moov → mvhd structure by scanning recursively into container atoms.
 */
function findAtom(buffer: Buffer, target: string, start = 0, end?: number): number {
  const limit = end ?? buffer.length;
  let offset = start;

  // Container atoms that may hold the target
  const containers = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl']);

  while (offset + 8 <= limit) {
    const size = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);

    // Prevent infinite loops on malformed files
    if (size < 8) break;

    if (type === target) return offset;

    // Recurse into container atoms
    if (containers.has(type)) {
      const inner = findAtom(buffer, target, offset + 8, offset + size);
      if (inner !== -1) return inner;
    }

    offset += size;
  }

  return -1;
}
