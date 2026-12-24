import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { verifyAuditChain } from './audit-chain';
import { CopilotEngine } from './copilot-engine';
import { AuditEntry } from './models';

describe('audit chain (in-memory demo)', () => {
  let entries: readonly AuditEntry[];

  beforeEach(async () => {
    vi.useFakeTimers();
    const engine = TestBed.inject(CopilotEngine);
    for (const decide of [() => engine.approve(), () => engine.reject('wrong threshold'), () => engine.approve()]) {
      const done = engine.ask(engine.suggestions[0]);
      await vi.runAllTimersAsync();
      await done;
      decide();
      await vi.runAllTimersAsync();
    }
    expect(engine.auditValid()).toBe(true);
    entries = engine.audit();
  });
  afterEach(() => vi.useRealTimers());

  it('verifies what the engine wrote', () => {
    expect(entries.length).toBe(3);
    expect(verifyAuditChain(entries)).toBe(true);
  });

  it.each(['action', 'runId', 'ts', 'hash', 'prevHash'] as const)('detects an altered %s', (field) => {
    const tampered = entries.map((e, i) => (i === 1 ? { ...e, [field]: e[field] + 'x' } : e));
    expect(verifyAuditChain(tampered)).toBe(false);
  });

  it('detects a removed or reordered entry', () => {
    const [a, b, c] = entries;
    expect(verifyAuditChain([a, c])).toBe(false);
    expect(verifyAuditChain([b, a, c])).toBe(false);
  });

  it('cannot detect entries dropped from the end (documented limit)', () => {
    expect(verifyAuditChain(entries.slice(0, 2))).toBe(true);
  });
});
