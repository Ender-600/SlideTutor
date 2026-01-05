/**
 * Basic unit tests for StepRunner logic
 * Run with: npm test (once jest is configured)
 */

import { StepRunner, StepRunnerContext } from './stepRunner';
import { StepScript, Step } from '@ai-tutor/shared';

describe('StepRunner', () => {
  it('should initialize with idle state', () => {
    const script: StepScript = {
      deck_title: 'Test',
      slides: [
        {
          slide_index: 0,
          steps: [{ action: 'goto', slide: 0 }],
        },
      ],
    };

    let capturedContext: StepRunnerContext | null = null;
    const runner = new StepRunner(script, (ctx) => {
      capturedContext = ctx;
    });

    expect(runner.getState()).toBe('idle');
  });

  it('should execute goto action and update current slide', (done) => {
    const script: StepScript = {
      deck_title: 'Test',
      slides: [
        {
          slide_index: 0,
          steps: [
            { action: 'goto', slide: 0 },
            { action: 'goto', slide: 1 },
          ],
        },
      ],
    };

    let updateCount = 0;
    const runner = new StepRunner(script, (ctx) => {
      updateCount++;
      if (updateCount === 2) {
        // After second update, slide should be 1
        expect(ctx.currentSlide).toBe(1);
        done();
      }
    });

    runner.start();
  });

  it('should handle wait_user by pausing', (done) => {
    const script: StepScript = {
      deck_title: 'Test',
      slides: [
        {
          slide_index: 0,
          steps: [{ action: 'wait_user' }],
        },
      ],
    };

    const runner = new StepRunner(script, (ctx) => {
      if (ctx.state === 'waiting') {
        expect(ctx.state).toBe('waiting');
        done();
      }
    });

    runner.start();
  });
});

