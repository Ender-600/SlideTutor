/**
 * Event logger - sends events to backend
 */

export function getSessionId(): string {
  if (typeof window === 'undefined') return '';

  let sessionId = localStorage.getItem('ai-tutor-session-id');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem('ai-tutor-session-id', sessionId);
  }
  return sessionId;
}

export async function logEvent(
  deckId: string,
  eventType: string,
  payload: Record<string, any>
): Promise<void> {
  const sessionId = getSessionId();

  try {
    await fetch('/api/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deck_id: deckId,
        session_id: sessionId,
        event_type: eventType,
        timestamp: new Date().toISOString(),
        payload,
      }),
    });
  } catch (error) {
    console.error('Failed to log event:', error);
  }
}

