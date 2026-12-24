import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { ConsoleComponent } from '../features/console/console';
import { CopilotEngine } from './copilot-engine';

describe('citations', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('highlight the sentence the answer quotes, not a fixed-length prefix', async () => {
    const engine = TestBed.inject(CopilotEngine);
    const view = TestBed.createComponent(ConsoleComponent).componentInstance;

    for (const question of engine.suggestions) {
      const done = engine.ask(question);
      await vi.runAllTimersAsync();
      await done;

      const answer = engine.messages().at(-1)!;
      expect(answer.citations.length).toBeGreaterThan(0);
      for (const citation of answer.citations) {
        const body = engine.getPolicy(citation.policyId)!.body;
        view.openCite(citation);
        const drawer = view.openPolicy()!;

        expect(drawer.markText).toBe(citation.passage);
        expect(drawer.beforeText + drawer.markText + drawer.restText).toBe(body);
        expect(answer.text).toContain(`${citation.passage} [${citation.marker}]`);
        expect(drawer.markText.endsWith('.')).toBe(true);
      }
    }
  });
});
