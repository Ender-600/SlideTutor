"""
Python Pydantic models generated from step-schema.json
Keep in sync with the JSON schema and TypeScript types
"""

from enum import Enum
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, field_validator


class StepAction(str, Enum):
    GOTO = "goto"
    NEXT = "next"
    PREV = "prev"
    HIGHLIGHT = "highlight"
    DIM_EXCEPT = "dim_except"
    ZOOM_TO = "zoom_to"
    CLEAR_OVERLAYS = "clear_overlays"
    SPEAK = "speak"
    ASK = "ask"
    WAIT_USER = "wait_user"


class Target(BaseModel):
    bbox: List[float] = Field(..., min_length=4, max_length=4)

    @field_validator("bbox")
    def validate_bbox(cls, v):
        if not all(0 <= coord <= 1 for coord in v):
            raise ValueError("All bbox coordinates must be in range [0, 1]")
        return v


class Step(BaseModel):
    action: StepAction
    slide: Optional[int] = Field(None, ge=0)
    target: Optional[Target] = None
    text: Optional[str] = None
    question: Optional[str] = None

    @field_validator("slide")
    def validate_goto_has_slide(cls, v, info):
        if info.data.get("action") == StepAction.GOTO and v is None:
            raise ValueError("'goto' action requires 'slide' field")
        return v

    @field_validator("target")
    def validate_target_actions(cls, v, info):
        needs_target = {StepAction.HIGHLIGHT, StepAction.DIM_EXCEPT, StepAction.ZOOM_TO}
        if info.data.get("action") in needs_target and v is None:
            raise ValueError(f"'{info.data.get('action')}' action requires 'target' field")
        return v

    @field_validator("text")
    def validate_speak_has_text(cls, v, info):
        if info.data.get("action") == StepAction.SPEAK and not v:
            raise ValueError("'speak' action requires 'text' field")
        return v

    @field_validator("question")
    def validate_ask_has_question(cls, v, info):
        if info.data.get("action") == StepAction.ASK and not v:
            raise ValueError("'ask' action requires 'question' field")
        return v


class SlideScript(BaseModel):
    slide_index: int = Field(..., ge=0)
    steps: List[Step]


class StepScript(BaseModel):
    deck_title: str
    slides: List[SlideScript]


# API Models
class DeckMetadata(BaseModel):
    deck_id: str
    deck_title: str
    slide_count: int
    slide_urls: List[str]
    created_at: str


class PlanRequest(BaseModel):
    deck_id: str


class PlanResponse(BaseModel):
    script: StepScript


class AnswerRequest(BaseModel):
    deck_id: str
    question: str
    current_slide: int


class AnswerResponse(BaseModel):
    answer_steps: List[Step]


class EventPayload(BaseModel):
    deck_id: str
    session_id: str
    event_type: str
    timestamp: str
    payload: Dict[str, Any]

