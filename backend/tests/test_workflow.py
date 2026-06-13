"""
Tests for LangGraph Workflow Engine
"""
import pytest
from app.langgraph.workflow import create_claim_workflow

def test_workflow_compilation():
    """Test that the LangGraph state machine compiles successfully"""
    workflow = create_claim_workflow()
    # If there are node/edge mismatches, compilation will raise an error
    assert workflow is not None
    assert hasattr(workflow, "invoke")


@pytest.mark.asyncio
async def test_workflow_state_initialization():
    """Test workflow state transitions conceptually"""
    from app.langgraph.workflow import ClaimWorkflowState
    state = ClaimWorkflowState(
        claim_id="test_claim_123",
        claim_data={"total_amount": 500, "diagnosis_codes": ["A00"]},
        hospital_data={"name": "Test Hosp"},
        insurance_data={"name": "Test Ins"},
        patient_data={"name": "John Doe"},
        payer_rules=[],
        validation_result={},
        payer_result={},
        coding_result={},
        is_valid=True,
        requires_human_review=False,
        human_review_decision=None,
        final_status="",
        escalation_reason=None,
        audit_log=[]
    )
    assert state["claim_id"] == "test_claim_123"
    assert state["is_valid"] is True
