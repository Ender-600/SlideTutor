"""
Dummy planner - generates simple step scripts for demo purposes
Phase 0: No real AI, just rule-based generation
"""

from typing import List
from shared.models import StepScript, SlideScript, Step, StepAction, Target


def generate_plan(deck_id: str, deck_title: str, slide_count: int) -> StepScript:
    """
    Generate a simple demo Step Script for a deck.
    For each slide:
    1. goto slide
    2. highlight title area (top ~20% of slide)
    3. speak a generic intro
    4. wait_user (for user to continue or ask questions)
    """
    slides = []
    
    for i in range(slide_count):
        steps = []
        
        # Step 1: Navigate to slide
        steps.append(Step(action=StepAction.GOTO, slide=i))
        
        # Step 2: Highlight title region (top portion)
        steps.append(Step(
            action=StepAction.HIGHLIGHT,
            target=Target(bbox=[0.08, 0.08, 0.92, 0.22])
        ))
        
        # Step 3: Speak introduction
        intro_text = f"This is slide {i + 1} of {slide_count}."
        if i == 0:
            intro_text = f"Welcome to {deck_title}. Let's begin with slide 1."
        
        steps.append(Step(action=StepAction.SPEAK, text=intro_text))
        
        # Step 4: Clear overlays
        steps.append(Step(action=StepAction.CLEAR_OVERLAYS))
        
        # Step 5: Wait for user to continue or ask
        steps.append(Step(action=StepAction.WAIT_USER))
        
        slides.append(SlideScript(slide_index=i, steps=steps))
    
    return StepScript(deck_title=deck_title, slides=slides)


def generate_answer_steps(question: str, current_slide: int) -> List[Step]:
    """
    Generate dummy answer steps.
    Phase 0: Just highlight a region and provide a canned response.
    """
    steps = []
    
    # Highlight center region of current slide
    steps.append(Step(
        action=StepAction.HIGHLIGHT,
        target=Target(bbox=[0.25, 0.35, 0.75, 0.65])
    ))
    
    # Speak a response that references the question
    answer_text = f"Great question! Regarding '{question[:50]}...', let me highlight this area. "
    answer_text += "In Phase 0, this is a placeholder answer. "
    answer_text += "Future versions will use AI to generate contextual responses."
    
    steps.append(Step(action=StepAction.SPEAK, text=answer_text))
    
    # Clear highlight
    steps.append(Step(action=StepAction.CLEAR_OVERLAYS))
    
    # Wait before continuing
    steps.append(Step(action=StepAction.WAIT_USER))
    
    return steps

