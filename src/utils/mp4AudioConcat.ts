import { concatBytes } from '@/utils/audioBytes';

const ATOM_HEADER_BYTES = 8;
const TIMESCALE_OFFSET = 12;
const MDHD_DURATION_OFFSET = 16;
const TKHD_DURATION_OFFSET = 20;
const STTS_HEADER_BYTES = 8;
const STSZ_HEADER_BYTES = 12;
const STCO_HEADER_BYTES = 8;
const STCO_ENTRY_BYTES = 4;
const CO64_ENTRY_BYTES = 8;
const STSC_ENTRY_BYTES = 12;
const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'dinf', 'edts']);

type Atom = {
  type: string;
  body: Uint8Array;
  children?: Atom[];
};

type SttsEntry = {
  count: number;
  delta: number;
};

type DurationExtension = {
  movie: number;
  media: number;
};

type StscEntry = {
  firstChunk: number;
  samplesPerChunk: number;
};

function viewOf(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function fourcc(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3],
  );
}

function parseAtoms(data: Uint8Array, start: number, end: number): Atom[] {
  const atoms: Atom[] = [];
  let offset = start;
  while (offset + ATOM_HEADER_BYTES <= end) {
    const view = new DataView(data.buffer, data.byteOffset + offset, end - offset);
    let size = view.getUint32(0);
    const type = fourcc(data, offset + 4);
    let header = ATOM_HEADER_BYTES;
    if (size === 1) {
      size = Number(view.getBigUint64(ATOM_HEADER_BYTES));
      header = 16;
    } else if (size === 0) {
      size = end - offset;
    }
    if (size < header || offset + size > end) throw new Error('Broken audio file');
    const bodyStart = offset + header;
    const bodyEnd = offset + size;
    if (CONTAINERS.has(type)) {
      atoms.push({ type, body: new Uint8Array(), children: parseAtoms(data, bodyStart, bodyEnd) });
    } else {
      atoms.push({ type, body: data.slice(bodyStart, bodyEnd) });
    }
    offset += size;
  }
  return atoms;
}

function atomBytes(atom: Atom): Uint8Array {
  const body = atom.children ? concatBytes(atom.children.map(atomBytes)) : atom.body;
  const bytes = new Uint8Array(ATOM_HEADER_BYTES + body.length);
  const view = viewOf(bytes);
  view.setUint32(0, bytes.length);
  bytes[4] = atom.type.charCodeAt(0);
  bytes[5] = atom.type.charCodeAt(1);
  bytes[6] = atom.type.charCodeAt(2);
  bytes[7] = atom.type.charCodeAt(3);
  bytes.set(body, ATOM_HEADER_BYTES);
  return bytes;
}

function findAtom(atoms: Atom[], type: string): Atom | undefined {
  for (const atom of atoms) {
    if (atom.type === type) return atom;
    if (atom.children) {
      const nested = findAtom(atom.children, type);
      if (nested) return nested;
    }
  }
  return undefined;
}

function requireAtom(atoms: Atom[] | undefined, type: string): Atom {
  const found = atoms ? findAtom(atoms, type) : undefined;
  if (!found) throw new Error(`Audio is missing ${type}`);
  return found;
}

function addDuration(body: Uint8Array, fieldOffset: number, extra: number): Uint8Array {
  if (body[0] !== 0) throw new Error('Unsupported audio timing');
  const next = body.slice();
  const view = viewOf(next);
  const duration = view.getUint32(fieldOffset) + extra;
  if (duration > 0xffffffff) throw new Error('Recording is too long to join');
  view.setUint32(fieldOffset, duration);
  return next;
}

function readStts(body: Uint8Array): SttsEntry[] {
  const view = viewOf(body);
  const count = view.getUint32(4);
  const entries: SttsEntry[] = [];
  for (let index = 0; index < count; index += 1) {
    const offset = STTS_HEADER_BYTES + index * 8;
    entries.push({ count: view.getUint32(offset), delta: view.getUint32(offset + 4) });
  }
  return entries;
}

function sttsDuration(entries: SttsEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.count * entry.delta, 0);
}

function mergeStts(first: SttsEntry[], second: SttsEntry[]): SttsEntry[] {
  const merged = first.map(entry => ({ ...entry }));
  second.forEach(entry => {
    const last = merged[merged.length - 1];
    if (last && last.delta === entry.delta) last.count += entry.count;
    else merged.push({ ...entry });
  });
  return merged;
}

function writeStts(entries: SttsEntry[]): Uint8Array {
  const body = new Uint8Array(STTS_HEADER_BYTES + entries.length * 8);
  const view = viewOf(body);
  view.setUint32(4, entries.length);
  entries.forEach((entry, index) => {
    const offset = STTS_HEADER_BYTES + index * 8;
    view.setUint32(offset, entry.count);
    view.setUint32(offset + 4, entry.delta);
  });
  return body;
}

function readSampleSizes(body: Uint8Array): number[] {
  const view = viewOf(body);
  const fixed = view.getUint32(4);
  const count = view.getUint32(8);
  if (fixed > 0) return Array.from({ length: count }, () => fixed);
  const sizes: number[] = [];
  for (let index = 0; index < count; index += 1) {
    sizes.push(view.getUint32(STSZ_HEADER_BYTES + index * 4));
  }
  return sizes;
}

function writeSampleSizes(sizes: number[]): Uint8Array {
  const body = new Uint8Array(STSZ_HEADER_BYTES + sizes.length * 4);
  const view = viewOf(body);
  view.setUint32(8, sizes.length);
  sizes.forEach((size, index) => view.setUint32(STSZ_HEADER_BYTES + index * 4, size));
  return body;
}

function chunkOffsetAtom(stbl: Atom[]): Atom {
  const found = findAtom(stbl, 'stco') ?? findAtom(stbl, 'co64');
  if (!found) throw new Error('Audio is missing stco');
  return found;
}

function readChunkOffsets(atom: Atom): number[] {
  const view = viewOf(atom.body);
  const count = view.getUint32(4);
  const wide = atom.type === 'co64';
  const offsets: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const offset = STCO_HEADER_BYTES + index * (wide ? CO64_ENTRY_BYTES : STCO_ENTRY_BYTES);
    offsets.push(wide ? Number(view.getBigUint64(offset)) : view.getUint32(offset));
  }
  return offsets;
}

function writeChunkOffset(offset: number, wide: boolean): Uint8Array {
  const body = new Uint8Array(STCO_HEADER_BYTES + (wide ? CO64_ENTRY_BYTES : STCO_ENTRY_BYTES));
  const view = viewOf(body);
  view.setUint32(4, 1);
  if (wide) view.setBigUint64(STCO_HEADER_BYTES, BigInt(offset));
  else view.setUint32(STCO_HEADER_BYTES, offset);
  return body;
}

function timescale(atom: Atom): number {
  if (atom.body[0] !== 0) throw new Error('Unsupported audio timing');
  return viewOf(atom.body).getUint32(TIMESCALE_OFFSET);
}

function readStsc(body: Uint8Array): StscEntry[] {
  const view = viewOf(body);
  const count = view.getUint32(4);
  const entries: StscEntry[] = [];
  for (let index = 0; index < count; index += 1) {
    const offset = 8 + index * STSC_ENTRY_BYTES;
    entries.push({
      firstChunk: view.getUint32(offset),
      samplesPerChunk: view.getUint32(offset + 4),
    });
  }
  return entries;
}

function samplesInChunk(entries: StscEntry[], chunkNumber: number): number {
  let current = entries[0];
  for (const entry of entries) {
    if (entry.firstChunk > chunkNumber) break;
    current = entry;
  }
  if (!current) throw new Error('Audio is missing its sample map');
  return current.samplesPerChunk;
}

function writeStsc(sampleCount: number): Uint8Array {
  const body = new Uint8Array(8 + STSC_ENTRY_BYTES);
  const view = viewOf(body);
  view.setUint32(4, 1);
  view.setUint32(8, 1);
  view.setUint32(12, sampleCount);
  view.setUint32(16, 1);
  return body;
}

function readSamples(file: Uint8Array, stbl: Atom[]): Uint8Array[] {
  if (findAtom(stbl, 'ctts') || findAtom(stbl, 'stss')) {
    throw new Error('Unsupported audio layout');
  }
  const sizes = readSampleSizes(requireAtom(stbl, 'stsz').body);
  const chunks = readChunkOffsets(chunkOffsetAtom(stbl));
  const groups = readStsc(requireAtom(stbl, 'stsc').body);
  const samples: Uint8Array[] = [];
  let sampleIndex = 0;
  chunks.forEach((chunkOffset, chunkIndex) => {
    const count = samplesInChunk(groups, chunkIndex + 1);
    let cursor = chunkOffset;
    for (let index = 0; index < count; index += 1) {
      const size = sizes[sampleIndex];
      if (size == null || cursor + size > file.length) throw new Error('Broken audio file');
      samples.push(file.slice(cursor, cursor + size));
      cursor += size;
      sampleIndex += 1;
    }
  });
  if (sampleIndex !== sizes.length) throw new Error('Broken audio file');
  return samples;
}

function rewrite(
  atom: Atom,
  replacements: Map<string, Uint8Array>,
  extraDuration: DurationExtension,
): Atom {
  const replacement = replacements.get(atom.type);
  if (replacement) return { type: atom.type, body: replacement };
  if (atom.type === 'mvhd') {
    return {
      type: atom.type,
      body: addDuration(atom.body, MDHD_DURATION_OFFSET, extraDuration.movie),
    };
  }
  if (atom.type === 'mdhd') {
    return {
      type: atom.type,
      body: addDuration(atom.body, MDHD_DURATION_OFFSET, extraDuration.media),
    };
  }
  if (atom.type === 'tkhd') {
    return {
      type: atom.type,
      body: addDuration(atom.body, TKHD_DURATION_OFFSET, extraDuration.movie),
    };
  }
  if (!atom.children) return atom;
  return {
    type: atom.type,
    body: atom.body,
    children: atom.children.map(child => rewrite(child, replacements, extraDuration)),
  };
}

function tracks(moov: Atom): Atom[] {
  return (moov.children ?? []).filter(child => child.type === 'trak');
}

function concatPair(first: Uint8Array, second: Uint8Array): Uint8Array {
  const firstAtoms = parseAtoms(first, 0, first.length);
  const secondAtoms = parseAtoms(second, 0, second.length);
  const firstMoov = requireAtom(firstAtoms, 'moov');
  const secondMoov = requireAtom(secondAtoms, 'moov');
  if (tracks(firstMoov).length !== 1 || tracks(secondMoov).length !== 1) {
    throw new Error('Unsupported audio layout');
  }
  const firstStbl = requireAtom(firstMoov.children, 'stbl').children ?? [];
  const secondStbl = requireAtom(secondMoov.children, 'stbl').children ?? [];
  const firstStsd = requireAtom(firstStbl, 'stsd').body;
  const secondStsd = requireAtom(secondStbl, 'stsd').body;
  if (
    firstStsd.length !== secondStsd.length ||
    firstStsd.some((byte, index) => byte !== secondStsd[index])
  ) {
    throw new Error('Recordings do not share an audio format');
  }

  const samples = [...readSamples(first, firstStbl), ...readSamples(second, secondStbl)];
  const stts = mergeStts(
    readStts(requireAtom(firstStbl, 'stts').body),
    readStts(requireAtom(secondStbl, 'stts').body),
  );
  const extraMedia = sttsDuration(readStts(requireAtom(secondStbl, 'stts').body));
  const movieScale = timescale(requireAtom(firstMoov.children, 'mvhd'));
  const mediaScale = timescale(requireAtom(firstMoov.children, 'mdhd'));
  const extraDuration: DurationExtension = {
    media: extraMedia,
    movie: Math.round((extraMedia * movieScale) / mediaScale),
  };
  const ftyp = atomBytes(requireAtom(firstAtoms, 'ftyp'));
  const payloadOffset = ftyp.length + ATOM_HEADER_BYTES;
  const replacements = new Map<string, Uint8Array>([
    ['stts', writeStts(stts)],
    ['stsz', writeSampleSizes(samples.map(sample => sample.length))],
    ['stsc', writeStsc(samples.length)],
    ['stco', writeChunkOffset(payloadOffset, false)],
    ['co64', writeChunkOffset(payloadOffset, true)],
  ]);
  const moov = atomBytes(rewrite(firstMoov, replacements, extraDuration));
  const payload = concatBytes(samples);
  const mdat = new Uint8Array(ATOM_HEADER_BYTES + payload.length);
  viewOf(mdat).setUint32(0, mdat.length);
  mdat[4] = 'm'.charCodeAt(0);
  mdat[5] = 'd'.charCodeAt(0);
  mdat[6] = 'a'.charCodeAt(0);
  mdat[7] = 't'.charCodeAt(0);
  mdat.set(payload, ATOM_HEADER_BYTES);
  return concatBytes([ftyp, mdat, moov]);
}

export function concatMp4Audio(files: Uint8Array[]): Uint8Array {
  if (files.length === 0) throw new Error('No recording to join');
  return files.reduce((joined, file) => (joined ? concatPair(joined, file) : file));
}

export function mp4Duration(file: Uint8Array): number {
  const atoms = parseAtoms(file, 0, file.length);
  const mdhd = requireAtom(requireAtom(atoms, 'moov').children, 'mdhd');
  return viewOf(mdhd.body).getUint32(MDHD_DURATION_OFFSET);
}

export function mp4Samples(file: Uint8Array): Uint8Array[] {
  const atoms = parseAtoms(file, 0, file.length);
  const stbl = requireAtom(requireAtom(atoms, 'moov').children, 'stbl').children ?? [];
  return readSamples(file, stbl);
}
