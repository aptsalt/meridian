import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { CopilotEngine } from './copilot-engine';
import {
  ANSWERABLE,
  HELD_OUT_ANSWERABLE,
  HELD_OUT_OUT_OF_SCOPE,
  OUT_OF_SCOPE,
} from './retrieval-eval';

describe('CopilotEngine', () => {
  let engine: CopilotEngine;

  const ask = async (question: string): Promise<string[]> => {
    const done = engine.ask(question);
    await vi.runAllTimersAsync();
    await done;
    return engine.run()!.citations.map((c) => c.code);
  };

  const evaluate = async (
    answerable: readonly (readonly [string, string])[],
    outOfScope: readonly string[],
  ) => {
    const result = { rightPolicyFirst: 0, rightPolicyCited: 0, citations: 0, declined: 0 };
    for (const [question, expected] of answerable) {
      const codes = await ask(question);
      if (codes[0] === expected) result.rightPolicyFirst++;
      if (codes.includes(expected)) result.rightPolicyCited++;
      result.citations += codes.length;
    }
    for (const question of outOfScope) if (!(await ask(question)).length) result.declined++;
    return result;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    engine = TestBed.inject(CopilotEngine);
  });
  afterEach(() => vi.useRealTimers());

  // Exact counts, so a change in either direction has to update the README too.
  it('scores as documented on the development questions', async () => {
    expect(await evaluate(ANSWERABLE, OUT_OF_SCOPE)).toEqual({
      rightPolicyFirst: 18, // of 20
      rightPolicyCited: 20,
      citations: 24,
      declined: 8, // of 8
    });
  });

  it('scores as documented on the held-out questions', async () => {
    expect(await evaluate(HELD_OUT_ANSWERABLE, HELD_OUT_OUT_OF_SCOPE)).toEqual({
      rightPolicyFirst: 9, // of 10
      rightPolicyCited: 10,
      citations: 11,
      declined: 3, // of 6
    });
  });

  it('never cites a policy from a disabled category', async () => {
    const question = 'What is the maximum GDS ratio for a mortgage?';
    expect(await ask(question)).toContain('LEN-440');
    engine.toggleCategory('Lending');
    expect(await ask(question)).not.toContain('LEN-440');
  });

  it('declines without citations and scores zero groundedness when nothing matches', async () => {
    expect(await ask('Write me a poem about autumn leaves')).toEqual([]);
    expect(engine.messages().at(-1)!.text).toContain('will not guess');
    expect(engine.groundedness()).toBe(0);
    expect(engine.run()!.grounded).toBe(false);
  });

  it('quotes the sentence that matches the question, not just the first one', async () => {
    await ask('Which report does an international wire above CAD 3,000 trigger?');
    expect(engine.run()!.citations[0].passage).toMatch(/^International wires above CAD 3,000/);
    await ask('Who has to approve a domestic wire of CAD 12,000?');
    expect(engine.run()!.citations[0].passage).toMatch(/^Outbound domestic wire transfers/);
    await ask('What is the maximum GDS ratio for a mortgage?');
    expect(engine.run()!.citations[0].passage).toContain('should not exceed 39%');
  });

  it('keeps the approval step open until the advisor decides', async () => {
    await ask('What counts as structuring?');
    const approval = () => engine.run()!.trace.find((s) => s.node === 'approval')!;
    expect(approval().status).toBe('running');
    engine.approve();
    expect(approval()).toMatchObject({ status: 'done', label: 'Approved by advisor' });
  });

  it('records one chained audit entry per decision and ignores repeat clicks', async () => {
    await ask('What counts as structuring?');
    expect(engine.awaitingApproval()).toBe(true);
    engine.approve();
    engine.approve();
    engine.reject('too late');
    await ask('What counts as structuring?');
    engine.reject('Escalate');

    expect(engine.audit().map((a) => a.action)).toEqual([
      'APPROVED — answer released to client channel',
      'REJECTED — Escalate',
    ]);
    expect(new Set(engine.audit().map((a) => a.runId)).size).toBe(2);
    expect(engine.auditValid()).toBe(true);
  });

  it('does not let the previous run overwrite a question asked right after approval', async () => {
    await ask('What counts as structuring?');
    engine.approve();
    const done = engine.ask('How long do we keep transaction records?');
    await vi.advanceTimersByTimeAsync(300);
    expect(engine.run()!.query).toBe('How long do we keep transaction records?');
    await vi.runAllTimersAsync();
    await done;
  });

  it('ignores reset while a run is in progress, so approval never covers a hidden answer', async () => {
    const done = engine.ask('What counts as structuring?');
    while (!engine.messages().at(-1)!.streaming) await vi.advanceTimersByTimeAsync(20);
    engine.reset();
    await vi.runAllTimersAsync();
    await done;
    expect(engine.messages().at(-1)!.text).toContain('AML-210');
    engine.reset();
    expect(engine.messages()).toHaveLength(1);
    expect(engine.run()).toBeNull();
  });
});
