"""
Google Services — Drive, Gmail, Calendar, Chat
"""
from typing import Optional, Tuple, List
import logging
import base64
from email.message import EmailMessage

logger = logging.getLogger(__name__)


class GoogleDriveService:
    """Google Drive integration for document storage"""

    def __init__(self):
        from app.core.config import settings
        self.credentials_path = settings.GOOGLE_SERVICE_ACCOUNT_KEY_PATH
        self.service = None

    def _get_service(self):
        """Get authenticated Google Drive service"""
        if self.service:
            return self.service
        try:
            from google.oauth2 import service_account
            from googleapiclient.discovery import build

            if self.credentials_path and self.credentials_path != "/path/to/service-account.json":
                creds = service_account.Credentials.from_service_account_file(
                    self.credentials_path,
                    scopes=["https://www.googleapis.com/auth/drive"],
                )
                self.service = build("drive", "v3", credentials=creds)
                return self.service
        except Exception as e:
            logger.warning(f"Google Drive auth failed: {e}")
        return None

    async def upload_file(
        self,
        file_path: str,
        file_name: str,
        mime_type: str,
        folder_id: Optional[str] = None,
    ) -> Tuple[str, str]:
        """Upload file to Google Drive and return (file_id, web_url)"""
        service = self._get_service()
        if not service:
            logger.warning("Google Drive service unavailable, skipping upload")
            return "", ""

        try:
            from googleapiclient.http import MediaFileUpload

            file_metadata = {"name": file_name}
            if folder_id:
                file_metadata["parents"] = [folder_id]

            media = MediaFileUpload(file_path, mimetype=mime_type, resumable=True)
            file = service.files().create(
                body=file_metadata,
                media_body=media,
                fields="id, webViewLink",
            ).execute()

            return file.get("id", ""), file.get("webViewLink", "")

        except Exception as e:
            logger.error(f"Drive upload error: {e}")
            return "", ""

    async def upload_file_stream(
        self,
        file_content: bytes,
        file_name: str,
        mime_type: str,
        folder_id: Optional[str] = None,
    ) -> Tuple[str, str]:
        """Upload in-memory file to Google Drive and return (file_id, web_url)"""
        service = self._get_service()
        if not service:
            logger.warning("Google Drive service unavailable, skipping upload")
            return "", ""

        try:
            from googleapiclient.http import MediaIoBaseUpload
            import io

            file_metadata = {"name": file_name}
            if folder_id:
                file_metadata["parents"] = [folder_id]

            media = MediaIoBaseUpload(io.BytesIO(file_content), mimetype=mime_type, resumable=True)
            file = service.files().create(
                body=file_metadata,
                media_body=media,
                fields="id, webViewLink",
            ).execute()

            return file.get("id", ""), file.get("webViewLink", "")

        except Exception as e:
            logger.error(f"Drive stream upload error: {e}")
            return "", ""

    async def download_file_stream(self, file_id: str) -> Optional[bytes]:
        """Download a file from Google Drive into memory"""
        service = self._get_service()
        if not service:
            return None
        
        try:
            from googleapiclient.http import MediaIoBaseDownload
            import io
            
            request = service.files().get_media(fileId=file_id)
            fh = io.BytesIO()
            downloader = MediaIoBaseDownload(fh, request)
            done = False
            while done is False:
                status, done = downloader.next_chunk()
            
            return fh.getvalue()
        except Exception as e:
            logger.error(f"Drive stream download error: {e}")
            return None

    async def create_folder(self, name: str, parent_id: Optional[str] = None) -> str:
        """Create a folder in Google Drive"""
        service = self._get_service()
        if not service:
            return ""

        try:
            file_metadata = {
                "name": name,
                "mimeType": "application/vnd.google-apps.folder",
            }
            if parent_id:
                file_metadata["parents"] = [parent_id]

            folder = service.files().create(body=file_metadata, fields="id").execute()
            return folder.get("id", "")
        except Exception as e:
            logger.error(f"Create folder error: {e}")
            return ""


class GoogleChatService:
    """Google Chat webhook notifications"""

    async def send_notification(self, webhook_url: str, message: str) -> bool:
        """Send notification via Google Chat webhook"""
        if not webhook_url:
            return False
        try:
            import httpx
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(webhook_url, json={"text": message})
                return resp.status_code == 200
        except Exception as e:
            logger.error(f"Google Chat notification failed: {e}")
            return False

    async def send_claim_notification(
        self,
        webhook_url: str,
        claim_number: str,
        status: str,
        patient_name: str,
        amount: float,
        reason: Optional[str] = None,
    ) -> bool:
        """Send formatted claim status notification"""
        status_emoji = {
            "approved": "✅",
            "denied": "❌",
            "human_review": "👤",
            "escalated": "⚠️",
            "submitted_to_payer": "📤",
        }.get(status, "📋")

        message = (
            f"{status_emoji} *Claim Update* — `{claim_number}`\n"
            f"*Patient:* {patient_name}\n"
            f"*Status:* {status.replace('_', ' ').title()}\n"
            f"*Amount:* ${amount:,.2f}\n"
        )
        if reason:
            message += f"*Reason:* {reason}\n"

        return await self.send_notification(webhook_url, message)


class GoogleSheetsService:
    """Google Sheets integration for reporting"""

    def __init__(self):
        from app.core.config import settings
        self.credentials_path = settings.GOOGLE_SERVICE_ACCOUNT_KEY_PATH
        self.service = None

    def _get_service(self):
        if self.service:
            return self.service
        try:
            from google.oauth2 import service_account
            from googleapiclient.discovery import build
            creds = service_account.Credentials.from_service_account_file(
                self.credentials_path,
                scopes=["https://www.googleapis.com/auth/spreadsheets"],
            )
            self.service = build("sheets", "v4", credentials=creds)
            return self.service
        except Exception as e:
            logger.warning(f"Google Sheets auth failed: {e}")
        return None

    async def append_row(self, spreadsheet_id: str, sheet_name: str, row_data: list) -> bool:
        """Append a row to a Google Sheet"""
        service = self._get_service()
        if not service:
            return False
        try:
            service.spreadsheets().values().append(
                spreadsheetId=spreadsheet_id,
                range=f"{sheet_name}!A:Z",
                valueInputOption="RAW",
                body={"values": [row_data]},
            ).execute()
            return True
        except Exception as e:
            logger.error(f"Sheets append error: {e}")
            return False


class GoogleCalendarService:
    """Google Calendar integration for escalation scheduling"""

    def __init__(self):
        from app.core.config import settings
        self.credentials_path = settings.GOOGLE_SERVICE_ACCOUNT_KEY_PATH
        self.service = None

    def _get_service(self):
        if self.service:
            return self.service
        try:
            from google.oauth2 import service_account
            from googleapiclient.discovery import build

            if self.credentials_path and self.credentials_path != "/path/to/service-account.json":
                creds = service_account.Credentials.from_service_account_file(
                    self.credentials_path,
                    scopes=["https://www.googleapis.com/auth/calendar"],
                )
                self.service = build("calendar", "v3", credentials=creds)
                return self.service
        except Exception as e:
            logger.warning(f"Google Calendar auth failed: {e}")
        return None

    async def create_reminder_event(
        self,
        summary: str,
        description: str,
        start_time_iso: str,
        end_time_iso: str,
        attendees: Optional[list] = None,
    ) -> Optional[str]:
        """Create a calendar event for escalation reminder"""
        service = self._get_service()
        if not service:
            logger.warning("Google Calendar service unavailable, skipping event creation")
            return None
        try:
            event = {
                "summary": summary,
                "description": description,
                "start": {"dateTime": start_time_iso, "timeZone": "UTC"},
                "end": {"dateTime": end_time_iso, "timeZone": "UTC"},
            }
            if attendees:
                event["attendees"] = [{"email": email} for email in attendees]

            created_event = service.events().insert(calendarId="primary", body=event).execute()
            return created_event.get("htmlLink")
        except Exception as e:
            logger.error(f"Calendar event creation error: {e}")
            return None


class GmailService:
    """Gmail API integration for sending emails"""

    def __init__(self):
        from app.core.config import settings
        self.credentials_path = settings.GOOGLE_SERVICE_ACCOUNT_KEY_PATH
        self.service = None

    def _get_service(self):
        if self.service:
            return self.service
        try:
            from google.oauth2 import service_account
            from googleapiclient.discovery import build

            if self.credentials_path and self.credentials_path != "/path/to/service-account.json":
                # For Gmail with Service Accounts, domain-wide delegation is required.
                creds = service_account.Credentials.from_service_account_file(
                    self.credentials_path,
                    scopes=["https://www.googleapis.com/auth/gmail.send"],
                )
                self.service = build("gmail", "v1", credentials=creds)
                return self.service
        except Exception as e:
            logger.warning(f"Gmail auth failed: {e}")
        return None

    async def send_email(self, to_addresses: List[str], subject: str, html_body: str, sender: str = "me") -> bool:
        """Send an email using the Gmail API"""
        service = self._get_service()
        if not service:
            logger.warning("Gmail service unavailable, skipping email send")
            return False

        try:
            message = EmailMessage()
            message.set_content("Please enable HTML to view this message.")
            message.add_alternative(html_body, subtype='html')
            
            message["To"] = ", ".join(to_addresses)
            message["From"] = sender
            message["Subject"] = subject

            # Encode message
            encoded_message = base64.urlsafe_b64encode(message.as_bytes()).decode()
            create_message = {"raw": encoded_message}

            # Send the email
            service.users().messages().send(userId=sender, body=create_message).execute()
            logger.info(f"Email sent successfully to {to_addresses}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email: {e}")
            return False

