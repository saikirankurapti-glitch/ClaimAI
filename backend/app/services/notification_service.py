"""
Notification Service — Multi-channel notifications (in-app, email, Google Chat)
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional, List
import uuid
import logging

from app.models.models import Notification, User, InsuranceCompany
from app.services.google_service import GoogleChatService, GmailService

logger = logging.getLogger(__name__)


class NotificationService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.chat_service = GoogleChatService()
        self.gmail_service = GmailService()

    async def create_in_app(
        self,
        user_id: str,
        title: str,
        message: str,
        notification_type: str = "info",
        claim_id: Optional[str] = None,
    ) -> Notification:
        """Create an in-app notification"""
        notif = Notification(
            id=str(uuid.uuid4()),
            user_id=user_id,
            claim_id=claim_id,
            title=title,
            message=message,
            type=notification_type,
            channel="in_app",
        )
        self.db.add(notif)
        await self.db.flush()
        return notif

    async def notify_claim_status_change(
        self,
        claim_id: str,
        new_status: str,
        patient_name: str,
        claim_number: str,
        total_amount: float,
        hospital_user_ids: List[str],
        insurance_webhook: Optional[str] = None,
        reason: Optional[str] = None,
    ):
        """Notify all relevant parties of claim status change"""
        title_map = {
            "approved": "Claim Approved",
            "denied": "Claim Denied",
            "human_review": "Claim Requires Human Review",
            "escalated": "Claim Escalated",
            "submitted_to_payer": "Claim Submitted to Payer",
        }
        type_map = {
            "approved": "success",
            "denied": "error",
            "human_review": "warning",
            "escalated": "escalation",
            "submitted_to_payer": "info",
        }

        title = title_map.get(new_status, f"Claim Status: {new_status}")
        notif_type = type_map.get(new_status, "info")
        msg = f"Claim {claim_number} for {patient_name} (${total_amount:,.2f}) is now {new_status.replace('_', ' ')}"
        if reason:
            msg += f". Reason: {reason}"

        # Create in-app notifications for hospital staff
        for user_id in hospital_user_ids:
            await self.create_in_app(
                user_id=user_id,
                title=title,
                message=msg,
                notification_type=notif_type,
                claim_id=claim_id,
            )

        # Send Google Chat notification to insurance
        if insurance_webhook:
            await self.chat_service.send_claim_notification(
                webhook_url=insurance_webhook,
                claim_number=claim_number,
                status=new_status,
                patient_name=patient_name,
                amount=total_amount,
                reason=reason,
            )

    async def notify_human_review_needed(
        self,
        claim_id: str,
        claim_number: str,
        reviewer_ids: List[str],
        reason: str,
    ):
        """Alert reviewers that a claim needs human review"""
        for reviewer_id in reviewer_ids:
            await self.create_in_app(
                user_id=reviewer_id,
                title="Human Review Required",
                message=f"Claim {claim_number} has been flagged for your review. {reason}",
                notification_type="warning",
                claim_id=claim_id,
            )

    async def notify_escalation(
        self,
        claim_id: str,
        claim_number: str,
        admin_ids: List[str],
        reason: str,
        insurance_webhook: Optional[str] = None,
    ):
        """Notify admins about escalated claim"""
        for admin_id in admin_ids:
            await self.create_in_app(
                user_id=admin_id,
                title="⚠️ Claim Escalated",
                message=f"Claim {claim_number} has been escalated. Reason: {reason}",
                notification_type="escalation",
                claim_id=claim_id,
            )

        if insurance_webhook:
            await self.chat_service.send_notification(
                insurance_webhook,
                f"⚠️ *ESCALATION* — Claim `{claim_number}` requires immediate attention. Reason: {reason}",
            )

    async def create_calendar_reminder(
        self,
        claim_id: str,
        claim_number: str,
        triggers: List[str],
        recipient_emails: List[str],
    ) -> Optional[str]:
        """Create a Google Calendar reminder for claim escalation review"""
        try:
            from app.services.google_service import GoogleCalendarService
            from datetime import datetime, timedelta
            calendar_service = GoogleCalendarService()

            summary = f"🚨 Escalation Review: Claim {claim_number}"
            description = (
                f"Claim {claim_number} has been escalated and requires immediate attention.\n\n"
                f"Escalation Triggers:\n" + "\n".join(f"- {t}" for t in triggers) + f"\n\n"
                f"Link to claim details: http://localhost:5173/claims/{claim_id}"
            )

            # Schedule reminder 1 hour from now for 30 minutes
            start_time = datetime.utcnow() + timedelta(hours=1)
            end_time = start_time + timedelta(minutes=30)

            event_link = await calendar_service.create_reminder_event(
                summary=summary,
                description=description,
                start_time_iso=start_time.isoformat() + "Z",
                end_time_iso=end_time.isoformat() + "Z",
                attendees=recipient_emails,
            )
            return event_link
        except Exception as e:
            logger.error(f"Failed to create Google Calendar reminder: {e}")
            return None

    async def send_email_notification(
        self,
        recipient_emails: List[str],
        subject: str,
        html_body: str,
    ) -> bool:
        """Send a real email notification via Gmail API"""
        if not recipient_emails:
            logger.warning("No recipient emails provided for notification.")
            return False
            
        try:
            return await self.gmail_service.send_email(
                to_addresses=recipient_emails,
                subject=subject,
                html_body=html_body,
            )
        except Exception as e:
            logger.error(f"Failed to send email via NotificationService: {e}")
            return False

