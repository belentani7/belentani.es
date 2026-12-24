import { describe, expect, it } from 'vitest';
import { ENTRY_SECONDS, entryEnvelope } from '../components/voyage/entryTimeline';
describe('cinematic entry timeline',()=>{
  it('starts in darkness, peaks during flight and settles before navigation',()=>{
    expect(ENTRY_SECONDS).toBe(12);
    expect(entryEnvelope(0)).toEqual({warp:0,reveal:0,settle:0});
    expect(entryEnvelope(.5).warp).toBeCloseTo(1);
    expect(entryEnvelope(1)).toEqual({warp:0,reveal:1,settle:1});
  });
  it('clamps progress outside the flight window',()=>{
    expect(entryEnvelope(-1)).toEqual(entryEnvelope(0));
    expect(entryEnvelope(2)).toEqual(entryEnvelope(1));
  });
});
