"""
Database Seeding Script - Seed realistic dummy records for testing and populating the dashboard
"""
import asyncio
import logging
import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from sqlalchemy import select

from app.db.session import AsyncSessionLocal
from app.models.models import (
    Hospital, InsuranceCompany, User, Patient, Claim,
    ClaimStatus, ClaimWorkflow, AuditLog, Notification
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def seed_data():
    async with AsyncSessionLocal() as db:
        try:
            logger.info("Starting database seed...")

            # 1. Create Hospital
            hospital_name = "City Health Center"
            existing_hospital = await db.execute(select(Hospital).where(Hospital.name == hospital_name))
            hospital = existing_hospital.scalar_one_or_none()
            
            if not hospital:
                hospital = Hospital(
                    id=str(uuid.uuid4()),
                    name=hospital_name,
                    address="100 Medical Plaza, Suite 400",
                    city="Metro City",
                    state="NY",
                    zip_code="10001",
                    phone="555-019-2834",
                    email="info@cityhealth.org",
                    npi_number="1827364509",
                    tax_id="12-3456789",
                    license_number="LIC-83746-NY",
                    contact_person="Dr. Sarah Jenkins",
                    google_drive_folder_id="mock_drive_folder_id",
                    is_active=True
                )
                db.add(hospital)
                await db.flush()
                logger.info(f"Created hospital: {hospital.name}")

            # 2. Link Default Super Admin to Hospital
            existing_admin = await db.execute(select(User).where(User.email == "admin@claims.ai"))
            admin_user = existing_admin.scalar_one_or_none()
            if admin_user and not admin_user.hospital_id:
                admin_user.hospital_id = hospital.id
                await db.flush()
                logger.info("Linked default admin to City Health Center")

            # 3. Create Insurance Companies
            insurance_data = [
                {
                    "name": "Medicare Part B",
                    "payer_id": "MC001",
                    "address": "7500 Security Blvd",
                    "city": "Baltimore",
                    "state": "MD",
                    "zip_code": "21244",
                    "phone": "800-633-4227",
                    "email": "claims@cms.hhs.gov",
                    "contact_person": "Medicare Representative",
                    "claims_submission_url": "https://api.medicare.gov/v1/claims",
                    "google_chat_webhook": "https://chat.googleapis.com/v1/spaces/mock_space/messages",
                },
                {
                    "name": "Aetna Health",
                    "payer_id": "AE002",
                    "address": "151 Farmington Ave",
                    "city": "Hartford",
                    "state": "CT",
                    "zip_code": "06156",
                    "phone": "800-872-3862",
                    "email": "billing@aetna.com",
                    "contact_person": "Aetna Support Team",
                    "claims_submission_url": "https://api.aetna.com/v1/claims",
                    "google_chat_webhook": "",
                }
            ]

            insurance_list = []
            for ins in insurance_data:
                existing_ins = await db.execute(select(InsuranceCompany).where(InsuranceCompany.payer_id == ins["payer_id"]))
                insurance_obj = existing_ins.scalar_one_or_none()
                if not insurance_obj:
                    insurance_obj = InsuranceCompany(
                        id=str(uuid.uuid4()),
                        name=ins["name"],
                        payer_id=ins["payer_id"],
                        address=ins["address"],
                        city=ins["city"],
                        state=ins["state"],
                        zip_code=ins["zip_code"],
                        phone=ins["phone"],
                        email=ins["email"],
                        contact_person=ins["contact_person"],
                        claims_submission_url=ins["claims_submission_url"],
                        google_chat_webhook=ins["google_chat_webhook"],
                        is_active=True
                    )
                    db.add(insurance_obj)
                    await db.flush()
                    logger.info(f"Created Insurance Company: {ins['name']}")
                insurance_list.append(insurance_obj)

            medicare = insurance_list[0]
            aetna = insurance_list[1]

            # 4. Create Patients
            patients_data = [
                {
                    "first_name": "John",
                    "last_name": "Doe",
                    "date_of_birth": date(1985, 5, 12),
                    "gender": "Male",
                    "ssn_last4": "1234",
                    "address": "456 Oak Avenue",
                    "city": "Metro City",
                    "state": "NY",
                    "zip_code": "10002",
                    "phone": "555-010-2211",
                    "email": "johndoe@example.com",
                    "insurance_company_id": medicare.id,
                    "insurance_member_id": "MC-JD-8374",
                    "insurance_group_number": "GRP-MC-99",
                },
                {
                    "first_name": "Jane",
                    "last_name": "Smith",
                    "date_of_birth": date(1990, 11, 23),
                    "gender": "Female",
                    "ssn_last4": "5678",
                    "address": "789 Maple Drive",
                    "city": "Upstate City",
                    "state": "NY",
                    "zip_code": "10928",
                    "phone": "555-019-3388",
                    "email": "janesmith@example.com",
                    "insurance_company_id": aetna.id,
                    "insurance_member_id": "AE-JS-2938",
                    "insurance_group_number": "GRP-AET-55",
                },
                {
                    "first_name": "Robert",
                    "last_name": "Johnson",
                    "date_of_birth": date(1975, 2, 15),
                    "gender": "Male",
                    "ssn_last4": "9012",
                    "address": "12 Pine Court",
                    "city": "Metro City",
                    "state": "NY",
                    "zip_code": "10001",
                    "phone": "555-012-9847",
                    "email": "rjohnson@example.com",
                    "insurance_company_id": medicare.id,
                    "insurance_member_id": "MC-RJ-4729",
                    "insurance_group_number": "GRP-MC-99",
                }
            ]

            patient_list = []
            for pt in patients_data:
                existing_pt = await db.execute(
                    select(Patient).where(
                        Patient.first_name == pt["first_name"], 
                        Patient.last_name == pt["last_name"]
                    )
                )
                patient_obj = existing_pt.scalar_one_or_none()
                if not patient_obj:
                    patient_obj = Patient(
                        id=str(uuid.uuid4()),
                        hospital_id=hospital.id,
                        first_name=pt["first_name"],
                        last_name=pt["last_name"],
                        date_of_birth=pt["date_of_birth"],
                        gender=pt["gender"],
                        ssn_last4=pt["ssn_last4"],
                        address=pt["address"],
                        city=pt["city"],
                        state=pt["state"],
                        zip_code=pt["zip_code"],
                        phone=pt["phone"],
                        email=pt["email"],
                        insurance_company_id=pt["insurance_company_id"],
                        insurance_member_id=pt["insurance_member_id"],
                        insurance_group_number=pt["insurance_group_number"]
                    )
                    db.add(patient_obj)
                    await db.flush()
                    logger.info(f"Created Patient: {pt['first_name']} {pt['last_name']}")
                patient_list.append(patient_obj)

            pt_john = patient_list[0]
            pt_jane = patient_list[1]
            pt_robert = patient_list[2]

            # 5. Create Claims
            claims_data = [
                {
                    "claim_number": "CLM-2026-0001",
                    "insurance_company_id": medicare.id,
                    "patient_id": pt_john.id,
                    "service_date": date.today() - timedelta(days=20),
                    "discharge_date": date.today() - timedelta(days=19),
                    "admission_type": "elective",
                    "place_of_service": "11", # Office
                    "diagnosis_codes": ["I10", "E11.9"], # Essential hypertension, Type 2 diabetes
                    "procedure_codes": ["99213", "93000"], # Outpatient visit, EKG
                    "modifiers": ["25"],
                    "total_amount": Decimal("450.00"),
                    "approved_amount": Decimal("450.00"),
                    "denied_amount": Decimal("0.00"),
                    "status": "approved",
                    "notes": "Claim validated and paid in full.",
                    "workflow_state": {"completed": True, "step": "analytics"}
                },
                {
                    "claim_number": "CLM-2026-0002",
                    "insurance_company_id": aetna.id,
                    "patient_id": pt_jane.id,
                    "service_date": date.today() - timedelta(days=10),
                    "discharge_date": date.today() - timedelta(days=8),
                    "admission_type": "emergency",
                    "place_of_service": "21", # Inpatient Hospital
                    "diagnosis_codes": ["M17.11"], # Unilateral osteoarthritis, right knee
                    "procedure_codes": ["27447"], # Total knee arthroplasty
                    "modifiers": [],
                    "total_amount": Decimal("15500.00"), # High value!
                    "approved_amount": Decimal("0.00"),
                    "denied_amount": Decimal("0.00"),
                    "status": "human_review",
                    "notes": "Claim marked for human review due to High-Value escalation rules.",
                    "workflow_state": {"needs_review": True, "step": "human_review", "thread_id": "thread_jane_smith_1"}
                },
                {
                    "claim_number": "CLM-2026-0003",
                    "insurance_company_id": medicare.id,
                    "patient_id": pt_robert.id,
                    "service_date": date.today() - timedelta(days=15),
                    "discharge_date": date.today() - timedelta(days=15),
                    "admission_type": "elective",
                    "place_of_service": "11",
                    "diagnosis_codes": ["J00"], # Common Cold
                    "procedure_codes": ["99211"], # Brief visit
                    "modifiers": [],
                    "total_amount": Decimal("120.00"),
                    "approved_amount": Decimal("0.00"),
                    "denied_amount": Decimal("120.00"),
                    "status": "denied",
                    "notes": "Denied: Place of service inappropriate for cold treatment.",
                    "workflow_state": {"completed": True, "step": "analytics"}
                },
                {
                    "claim_number": "CLM-2026-0004",
                    "insurance_company_id": medicare.id,
                    "patient_id": pt_john.id,
                    "service_date": date.today() - timedelta(days=5),
                    "discharge_date": date.today() - timedelta(days=5),
                    "admission_type": "elective",
                    "place_of_service": "11",
                    "diagnosis_codes": ["M17.11"],
                    "procedure_codes": ["27447"],
                    "modifiers": [],
                    "total_amount": Decimal("9500.00"),
                    "approved_amount": Decimal("0.00"),
                    "denied_amount": Decimal("0.00"),
                    "status": "submitted_to_payer",
                    "notes": "Submitted to medicare gateway and awaiting final clearance.",
                    "workflow_state": {"completed": False, "step": "status_tracking"}
                }
            ]

            admin_user_id = admin_user.id if admin_user else None

            for clm in claims_data:
                existing_clm = await db.execute(select(Claim).where(Claim.claim_number == clm["claim_number"]))
                if not existing_clm.scalar_one_or_none():
                    claim = Claim(
                        id=str(uuid.uuid4()),
                        claim_number=clm["claim_number"],
                        hospital_id=hospital.id,
                        insurance_company_id=clm["insurance_company_id"],
                        patient_id=clm["patient_id"],
                        submitted_by=admin_user_id,
                        service_date=clm["service_date"],
                        discharge_date=clm["discharge_date"],
                        admission_type=clm["admission_type"],
                        place_of_service=clm["place_of_service"],
                        diagnosis_codes=clm["diagnosis_codes"],
                        procedure_codes=clm["procedure_codes"],
                        modifiers=clm["modifiers"],
                        total_amount=clm["total_amount"],
                        approved_amount=clm["approved_amount"],
                        denied_amount=clm["denied_amount"],
                        status=clm["status"],
                        notes=clm["notes"],
                        workflow_state=clm["workflow_state"],
                        langgraph_thread_id=clm["workflow_state"].get("thread_id")
                    )
                    db.add(claim)
                    await db.flush()
                    logger.info(f"Created Claim: {claim.claim_number}")

                    # 6. Seed Status History
                    hist = ClaimStatus(
                        id=str(uuid.uuid4()),
                        claim_id=claim.id,
                        status=claim.status,
                        changed_by=admin_user_id,
                        reason=f"Initial seed status set to {claim.status}",
                        created_at=datetime.utcnow() - timedelta(minutes=30)
                    )
                    db.add(hist)

                    # 7. Seed Workflow Steps
                    steps = ["validation", "payer_rules", "coding_compliance", "human_review", "submission", "status_tracking", "escalation_check", "analytics"]
                    for idx, step_name in enumerate(steps):
                        status_str = "completed"
                        if claim.status == "human_review" and step_name in ["submission", "status_tracking", "escalation_check", "analytics"]:
                            status_str = "pending"
                        elif claim.status == "submitted_to_payer" and step_name in ["escalation_check", "analytics"]:
                            status_str = "pending"

                        wf_step = ClaimWorkflow(
                            id=str(uuid.uuid4()),
                            claim_id=claim.id,
                            step_name=step_name,
                            step_order=idx + 1,
                            status=status_str,
                            agent_name=f"{step_name}_agent",
                            started_at=datetime.utcnow() - timedelta(minutes=40 - idx),
                            completed_at=datetime.utcnow() - timedelta(minutes=39 - idx) if status_str == "completed" else None
                        )
                        db.add(wf_step)

                    # 8. Seed Notifications
                    notif = Notification(
                        id=str(uuid.uuid4()),
                        user_id=admin_user_id,
                        claim_id=claim.id,
                        title=f"Claim {claim.claim_number} Update",
                        message=f"Claim {claim.claim_number} is now in state: {claim.status}",
                        type="info",
                        channel="in_app",
                        is_read=False
                    )
                    db.add(notif)

                    # 9. Seed Audit Logs
                    audit = AuditLog(
                        id=str(uuid.uuid4()),
                        user_id=admin_user_id,
                        action="CREATE_CLAIM",
                        resource_type="claims",
                        resource_id=claim.id,
                        new_values={"status": claim.status, "amount": float(claim.total_amount)},
                        ip_address="127.0.0.1",
                        user_agent="System Seeder"
                    )
                    db.add(audit)

            await db.commit()
            logger.info("Database seeding completed successfully!")
            
        except Exception as e:
            await db.rollback()
            logger.error(f"Seeding failed: {e}")
            raise

if __name__ == "__main__":
    asyncio.run(seed_data())
