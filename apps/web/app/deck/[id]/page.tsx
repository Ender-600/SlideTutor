'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { DeckMetadata, StepScript, Step } from '@ai-tutor/shared';
import { StepRunner, StepRunnerContext } from '@/lib/stepRunner';
import { logEvent } from '@/lib/eventLogger';
import SlideOverlay from '@/components/SlideOverlay';
import styles from './page.module.css';

export default function DeckPage() {
  const params = useParams();
  const deckId = params.id as string;

  const [metadata, setMetadata] = useState<DeckMetadata | null>(null);
  const [script, setScript] = useState<StepScript | null>(null);
  const [runner, setRunner] = useState<StepRunner | null>(null);
  const [context, setContext] = useState<StepRunnerContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [askingQuestion, setAskingQuestion] = useState(false);

  const slideContainerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });

  // Fetch metadata and plan
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch metadata
        const metaResponse = await fetch(`/api/decks/${deckId}`);
        if (!metaResponse.ok) {
          throw new Error('Failed to fetch deck metadata');
        }
        const metaData = await metaResponse.json();
        setMetadata(metaData);

        // Fetch plan
        const planResponse = await fetch(`/api/decks/${deckId}/plan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!planResponse.ok) {
          throw new Error('Failed to fetch plan');
        }
        const planData = await planResponse.json();
        setScript(planData.script);

        await logEvent(deckId, 'deck_loaded', { deck_title: metaData.deck_title });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load deck');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [deckId]);

  // Initialize StepRunner when script is loaded
  useEffect(() => {
    if (script && !runner) {
      const newRunner = new StepRunner(script, (ctx) => {
        setContext(ctx);
        logEvent(deckId, 'step_executed', {
          step_index: ctx.currentStepIndex,
          slide: ctx.currentSlide,
          state: ctx.state,
        });
      });
      setRunner(newRunner);
    }
  }, [script, runner, deckId]);

  // Update container size on resize
  useEffect(() => {
    const updateSize = () => {
      if (slideContainerRef.current) {
        const rect = slideContainerRef.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const handleStart = () => {
    if (runner) {
      runner.start();
      logEvent(deckId, 'playback_started', {});
    }
  };

  const handlePause = () => {
    if (runner) {
      runner.pause();
      logEvent(deckId, 'playback_paused', {});
    }
  };

  const handleResume = () => {
    if (runner) {
      runner.resume();
      logEvent(deckId, 'playback_resumed', {});
    }
  };

  const handleContinueFromAsk = () => {
    if (runner) {
      runner.continueFromAsk();
    }
  };

  const handleAskQuestion = async () => {
    if (!questionText.trim() || !runner) return;

    setAskingQuestion(true);
    const currentSlide = runner.getCurrentSlide();

    try {
      // Pause the runner
      runner.pause();

      await logEvent(deckId, 'user_question', {
        question: questionText,
        slide: currentSlide,
      });

      // Call answer endpoint
      const response = await fetch(`/api/decks/${deckId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deck_id: deckId,
          question: questionText,
          current_slide: currentSlide,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get answer');
      }

      const data = await response.json();
      const answerSteps: Step[] = data.answer_steps;

      // Insert answer steps
      runner.insertSteps(answerSteps);

      await logEvent(deckId, 'answer_inserted', {
        question: questionText,
        step_count: answerSteps.length,
      });

      // Resume playback
      runner.resume();
      setQuestionText('');
    } catch (err) {
      console.error('Failed to ask question:', err);
      alert('Failed to get answer. Please try again.');
    } finally {
      setAskingQuestion(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading deck...</div>
      </div>
    );
  }

  if (error || !metadata) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>{error || 'Failed to load deck'}</div>
      </div>
    );
  }

  const currentSlide = context?.currentSlide ?? 0;
  const slideUrl = metadata.slide_urls[currentSlide];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{metadata.deck_title}</h1>
        <div className={styles.slideCounter}>
          Slide {currentSlide + 1} / {metadata.slide_count}
        </div>
      </div>

      <div className={styles.mainContent}>
        <div className={styles.slideArea}>
          <div className={styles.slideContainer} ref={slideContainerRef}>
            {slideUrl && (
              <img src={slideUrl} alt={`Slide ${currentSlide + 1}`} className={styles.slideImage} />
            )}
            {context?.overlay && (
              <SlideOverlay
                overlay={context.overlay}
                containerWidth={containerSize.width}
                containerHeight={containerSize.height}
              />
            )}
          </div>

          {context?.caption && (
            <div className={styles.captionBox}>{context.caption}</div>
          )}

          {context?.question && (
            <div className={styles.questionBox}>
              <p>{context.question}</p>
              <button onClick={handleContinueFromAsk} className={styles.continueButton}>
                Continue
              </button>
            </div>
          )}
        </div>

        <div className={styles.sidebar}>
          <div className={styles.controls}>
            <h2>Controls</h2>
            {!context || context.state === 'idle' ? (
              <button onClick={handleStart} className={styles.button}>
                ▶️ Start Lecture
              </button>
            ) : context.state === 'running' ? (
              <button onClick={handlePause} className={styles.button}>
                ⏸️ Pause
              </button>
            ) : context.state === 'paused' || context.state === 'waiting' ? (
              <button onClick={handleResume} className={styles.button}>
                ▶️ Continue
              </button>
            ) : (
              <div className={styles.completed}>✅ Lecture Complete</div>
            )}

            <div className={styles.stateIndicator}>
              State: <strong>{context?.state || 'idle'}</strong>
            </div>
          </div>

          <div className={styles.questionSection}>
            <h2>Ask a Question</h2>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Type your question here..."
              className={styles.questionInput}
              disabled={askingQuestion}
            />
            <button
              onClick={handleAskQuestion}
              disabled={!questionText.trim() || askingQuestion}
              className={styles.button}
            >
              {askingQuestion ? 'Processing...' : '❓ Ask'}
            </button>
          </div>

          <div className={styles.info}>
            <h3>How it works:</h3>
            <ul>
              <li>Click <strong>Start Lecture</strong> to begin</li>
              <li>The system will guide you through slides</li>
              <li>Ask questions anytime to get contextual answers</li>
              <li>All interactions are logged</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

