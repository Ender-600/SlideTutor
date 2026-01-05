/**
 * TypeScript types generated from step-schema.json
 * Keep in sync with the JSON schema and Python Pydantic models
 */

export type StepAction =
  | "goto"
  | "next"
  | "prev"
  | "highlight"
  | "dim_except"
  | "zoom_to"
  | "clear_overlays"
  | "speak"
  | "ask"
  | "wait_user";

export interface Target {
  bbox: [number, number, number, number]; // [x1, y1, x2, y2] normalized 0..1
}

export interface Step {
  action: StepAction;
  slide?: number; // for goto
  target?: Target; // for highlight, dim_except, zoom_to
  text?: string; // for speak
  question?: string; // for ask
}

export interface SlideScript {
  slide_index: number;
  steps: Step[];
}

export interface StepScript {
  deck_title: string;
  slides: SlideScript[];
}

// API types
export interface DeckMetadata {
  deck_id: string;
  deck_title: string;
  slide_count: number;
  slide_urls: string[];
  created_at: string;
}

export interface PlanRequest {
  deck_id: string;
}

export interface PlanResponse {
  script: StepScript;
}

export interface AnswerRequest {
  deck_id: string;
  question: string;
  current_slide: number;
}

export interface AnswerResponse {
  answer_steps: Step[];
}

export interface EventPayload {
  deck_id: string;
  session_id: string;
  event_type: string;
  timestamp: string;
  payload: Record<string, any>;
}

