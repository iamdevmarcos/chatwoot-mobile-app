import { concatBytes } from '@/utils/audioBytes';
import { concatMp4Audio, mp4Duration, mp4Samples } from '@/utils/mp4AudioConcat';

function atom(type: string, body: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(8 + body.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, bytes.length);
  bytes[4] = type.charCodeAt(0);
  bytes[5] = type.charCodeAt(1);
  bytes[6] = type.charCodeAt(2);
  bytes[7] = type.charCodeAt(3);
  bytes.set(body, 8);
  return bytes;
}

function container(type: string, children: Uint8Array[]): Uint8Array {
  return atom(type, concatBytes(children));
}

function zeros(length: number): Uint8Array {
  return new Uint8Array(length);
}

const TIMESCALE_OFFSET = 12;
const MEDIA_SCALE = 44100;
const MOVIE_SCALE = 10000;

function timedBody(
  durationOffset: number,
  duration: number,
  length: number,
  scale?: number,
): Uint8Array {
  const body = zeros(length);
  const view = new DataView(body.buffer);
  view.setUint32(durationOffset, duration);
  if (scale) view.setUint32(TIMESCALE_OFFSET, scale);
  return body;
}

function stts(count: number, delta: number): Uint8Array {
  const body = zeros(16);
  const view = new DataView(body.buffer);
  view.setUint32(4, 1);
  view.setUint32(8, count);
  view.setUint32(12, delta);
  return body;
}

function stsz(sizes: number[]): Uint8Array {
  const body = zeros(12 + sizes.length * 4);
  const view = new DataView(body.buffer);
  view.setUint32(8, sizes.length);
  sizes.forEach((size, index) => view.setUint32(12 + index * 4, size));
  return body;
}

function stsc(sampleCount: number): Uint8Array {
  const body = zeros(20);
  const view = new DataView(body.buffer);
  view.setUint32(4, 1);
  view.setUint32(8, 1);
  view.setUint32(12, sampleCount);
  view.setUint32(16, 1);
  return body;
}

function stco(offset: number): Uint8Array {
  const body = zeros(12);
  const view = new DataView(body.buffer);
  view.setUint32(4, 1);
  view.setUint32(8, offset);
  return body;
}

function co64(offset: number): Uint8Array {
  const body = zeros(16);
  const view = new DataView(body.buffer);
  view.setUint32(4, 1);
  view.setBigUint64(8, BigInt(offset));
  return body;
}

function buildMp4(
  samples: Uint8Array[],
  delta: number,
  codecMarker: number,
  chunkOffsets: 'stco' | 'co64' = 'stco',
): Uint8Array {
  const payload = concatBytes(samples);
  const ftyp = atom('ftyp', zeros(8));
  const payloadOffset = ftyp.length + 8;
  const duration = samples.length * delta;
  const movieDuration = Math.round((duration * MOVIE_SCALE) / MEDIA_SCALE);
  const stsd = zeros(8);
  stsd[4] = codecMarker;
  const moov = container('moov', [
    atom('mvhd', timedBody(16, movieDuration, 32, MOVIE_SCALE)),
    container('trak', [
      atom('tkhd', timedBody(20, movieDuration, 32)),
      container('mdia', [
        atom('mdhd', timedBody(16, duration, 24, MEDIA_SCALE)),
        atom('hdlr', zeros(4)),
        container('minf', [
          container('stbl', [
            atom('stsd', stsd),
            atom('stts', stts(samples.length, delta)),
            atom('stsc', stsc(samples.length)),
            atom('stsz', stsz(samples.map(sample => sample.length))),
            chunkOffsets === 'co64'
              ? atom('co64', co64(payloadOffset))
              : atom('stco', stco(payloadOffset)),
          ]),
        ]),
      ]),
    ]),
  ]);
  const mdat = atom('mdat', payload);
  return concatBytes([ftyp, mdat, moov]);
}

function movieDuration(file: Uint8Array): number {
  const type = new TextEncoder().encode('mvhd');
  const start = file.findIndex((_, index) => type.every((byte, at) => file[index + at] === byte));
  return new DataView(file.buffer, file.byteOffset).getUint32(start + 4 + 16);
}

describe('concatMp4Audio', () => {
  const delta = 1024;

  it('keeps one recording as it is', () => {
    const file = buildMp4([Uint8Array.of(1, 2)], delta, 9);
    expect(mp4Samples(concatMp4Audio([file]))).toEqual([Uint8Array.of(1, 2)]);
  });

  it('appends samples from a resumed take and extends the duration', () => {
    const first = buildMp4([Uint8Array.of(1, 2), Uint8Array.of(3)], delta, 9);
    const second = buildMp4([Uint8Array.of(4, 5, 6)], delta, 9);
    const joined = concatMp4Audio([first, second]);

    expect(mp4Samples(joined)).toEqual([
      Uint8Array.of(1, 2),
      Uint8Array.of(3),
      Uint8Array.of(4, 5, 6),
    ]);
    expect(mp4Duration(joined)).toBe(3 * delta);
  });

  it('joins android takes that store 64-bit chunk offsets', () => {
    const first = buildMp4([Uint8Array.of(1, 2)], delta, 9, 'co64');
    const second = buildMp4([Uint8Array.of(3, 4, 5)], delta, 9, 'co64');

    expect(mp4Samples(concatMp4Audio([first, second]))).toEqual([
      Uint8Array.of(1, 2),
      Uint8Array.of(3, 4, 5),
    ]);
  });

  it('extends the movie duration in the movie timescale', () => {
    const first = buildMp4([Uint8Array.of(1)], MEDIA_SCALE, 9);
    const second = buildMp4([Uint8Array.of(2)], MEDIA_SCALE, 9);

    expect(movieDuration(concatMp4Audio([first, second]))).toBe(2 * MOVIE_SCALE);
  });

  it('refuses to join recordings that were encoded differently', () => {
    const first = buildMp4([Uint8Array.of(1)], delta, 9);
    const second = buildMp4([Uint8Array.of(2)], delta, 4);

    expect(() => concatMp4Audio([first, second])).toThrow('do not share an audio format');
  });
});
