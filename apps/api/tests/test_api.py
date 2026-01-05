"""
Basic API tests for Phase 0
"""

import pytest
from fastapi.testclient import TestClient
from main import app
from shared.models import StepScript

client = TestClient(app)


def test_health_check():
    """Test health endpoint"""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "dependencies" in data


def test_plan_validation():
    """Test that plan endpoint returns valid Step Script schema"""
    # Note: This test requires a deck to exist, which is hard in unit tests
    # For now, test the schema validation logic directly
    from planner import generate_plan
    
    script = generate_plan("test-deck", "Test Deck", 3)
    
    # Validate it's a valid StepScript (Pydantic will raise if invalid)
    assert isinstance(script, StepScript)
    assert script.deck_title == "Test Deck"
    assert len(script.slides) == 3
    
    # Validate structure
    for slide_script in script.slides:
        assert slide_script.slide_index >= 0
        assert len(slide_script.steps) > 0
        
        for step in slide_script.steps:
            # Each step must have an action
            assert step.action is not None
            
            # Validate action-specific requirements
            if step.action.value == "goto":
                assert step.slide is not None
            elif step.action.value in ["highlight", "dim_except", "zoom_to"]:
                assert step.target is not None
                assert len(step.target.bbox) == 4
                assert all(0 <= coord <= 1 for coord in step.target.bbox)
            elif step.action.value == "speak":
                assert step.text is not None
            elif step.action.value == "ask":
                assert step.question is not None


def test_answer_validation():
    """Test that answer endpoint returns valid steps"""
    from planner import generate_answer_steps
    
    steps = generate_answer_steps("What is this?", 0)
    
    # Should return a list of valid steps
    assert isinstance(steps, list)
    assert len(steps) > 0
    
    for step in steps:
        assert step.action is not None

