/**
 * StepRunner - State machine for executing Step Scripts
 * Handles navigation, overlays, captions, and user interrupts
 */

import { Step, StepScript } from '@ai-tutor/shared';

export type StepRunnerState = 'idle' | 'running' | 'paused' | 'waiting' | 'completed';

export interface OverlayState {
  type: 'highlight' | 'dim_except' | 'zoom_to' | null;
  bbox: [number, number, number, number] | null;
}

export interface StepRunnerContext {
  currentSlide: number;
  currentStepIndex: number;
  state: StepRunnerState;
  caption: string | null;
  question: string | null;
  overlay: OverlayState;
}

export type StepRunnerCallback = (context: StepRunnerContext) => void;

export class StepRunner {
  private script: StepScript;
  private allSteps: Step[];
  private currentIndex: number;
  private state: StepRunnerState;
  private currentSlide: number;
  private caption: string | null;
  private question: string | null;
  private overlay: OverlayState;
  private onUpdate: StepRunnerCallback;
  private intervalId: number | null;

  constructor(script: StepScript, onUpdate: StepRunnerCallback) {
    this.script = script;
    this.allSteps = this.flattenSteps(script);
    this.currentIndex = 0;
    this.state = 'idle';
    this.currentSlide = 0;
    this.caption = null;
    this.question = null;
    this.overlay = { type: null, bbox: null };
    this.onUpdate = onUpdate;
    this.intervalId = null;
  }

  private flattenSteps(script: StepScript): Step[] {
    const steps: Step[] = [];
    for (const slideScript of script.slides) {
      steps.push(...slideScript.steps);
    }
    return steps;
  }

  private getContext(): StepRunnerContext {
    return {
      currentSlide: this.currentSlide,
      currentStepIndex: this.currentIndex,
      state: this.state,
      caption: this.caption,
      question: this.question,
      overlay: this.overlay,
    };
  }

  private notifyUpdate() {
    this.onUpdate(this.getContext());
  }

  start() {
    if (this.state === 'idle' || this.state === 'completed') {
      this.state = 'running';
      this.notifyUpdate();
      this.executeNextStep();
    }
  }

  pause() {
    this.state = 'paused';
    this.notifyUpdate();
  }

  resume() {
    if (this.state === 'paused' || this.state === 'waiting') {
      this.state = 'running';
      this.notifyUpdate();
      this.executeNextStep();
    }
  }

  insertSteps(steps: Step[]) {
    // Insert steps at the front of remaining steps
    this.allSteps.splice(this.currentIndex, 0, ...steps);
    this.notifyUpdate();
  }

  private async executeNextStep() {
    if (this.state !== 'running') return;
    if (this.currentIndex >= this.allSteps.length) {
      this.state = 'completed';
      this.caption = 'Lecture complete!';
      this.notifyUpdate();
      return;
    }

    const step = this.allSteps[this.currentIndex];
    await this.executeStep(step);
    this.currentIndex++;

    // Continue to next step if still running
    if (this.state === 'running') {
      // Small delay between steps for readability
      setTimeout(() => this.executeNextStep(), 500);
    }
  }

  private async executeStep(step: Step) {
    switch (step.action) {
      case 'goto':
        if (step.slide !== undefined) {
          this.currentSlide = step.slide;
          this.notifyUpdate();
        }
        break;

      case 'next':
        this.currentSlide = Math.min(
          this.currentSlide + 1,
          this.script.slides.length - 1
        );
        this.notifyUpdate();
        break;

      case 'prev':
        this.currentSlide = Math.max(this.currentSlide - 1, 0);
        this.notifyUpdate();
        break;

      case 'highlight':
        if (step.target?.bbox) {
          this.overlay = { type: 'highlight', bbox: step.target.bbox };
          this.notifyUpdate();
        }
        break;

      case 'dim_except':
        if (step.target?.bbox) {
          this.overlay = { type: 'dim_except', bbox: step.target.bbox };
          this.notifyUpdate();
        }
        break;

      case 'zoom_to':
        if (step.target?.bbox) {
          this.overlay = { type: 'zoom_to', bbox: step.target.bbox };
          this.notifyUpdate();
        }
        break;

      case 'clear_overlays':
        this.overlay = { type: null, bbox: null };
        this.notifyUpdate();
        break;

      case 'speak':
        if (step.text) {
          this.caption = step.text;
          this.notifyUpdate();
          // Auto-clear caption after reading time (rough estimate)
          const readingTime = Math.max(2000, step.text.length * 50);
          await new Promise((resolve) => setTimeout(resolve, readingTime));
          this.caption = null;
          this.notifyUpdate();
        }
        break;

      case 'ask':
        this.question = step.question || 'Question?';
        this.state = 'waiting';
        this.notifyUpdate();
        // Wait for user to continue (via resume())
        break;

      case 'wait_user':
        this.state = 'waiting';
        this.caption = 'Click Continue or ask a question';
        this.notifyUpdate();
        // Wait for user action
        break;
    }
  }

  continueFromAsk() {
    this.question = null;
    this.resume();
  }

  getState(): StepRunnerState {
    return this.state;
  }

  getCurrentSlide(): number {
    return this.currentSlide;
  }
}

