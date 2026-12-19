"""Schemas for the conversation endpoints (/admin/contacts).

Read-only inspection (Sprint 5) + the human-handoff inbox (Sprint 7,
ADR-004): conversation mode, operator messages, attention metadata.
"""

import uuid
from datetime import datetime
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, Field, field_validator


class LastMessagePreview(BaseModel):
    direction: str
    type: str
    text: str | None
    created_at: datetime


class ContactListItem(BaseModel):
    id: uuid.UUID
    channel: str
    external_id: str
    wa_id: str | None
    display_name: str | None
    profile_picture_url: str | None = None
    created_at: datetime
    updated_at: datetime
    message_count: int
    last_message: LastMessagePreview | None
    # Inbox fields (ADR-004) — "agent" unless a conversation says otherwise
    mode: str = "agent"
    handoff_reason: str | None = None
    handoff_at: str | None = None  # ISO string straight from the audit JSONB
    # The 24h-window anchor (channel-specific advisory, computed client-side)
    last_inbound_at: datetime | None = None
    persona_id: uuid.UUID | None = None
    persona_name: str | None = None


class ContactListResponse(BaseModel):
    items: list[ContactListItem]
    total: int


class ContactSocialLinks(BaseModel):
    x: str | None = Field(default=None, max_length=2048)
    linkedin: str | None = Field(default=None, max_length=2048)
    github: str | None = Field(default=None, max_length=2048)
    instagram: str | None = Field(default=None, max_length=2048)

    @field_validator("x", "linkedin", "github", "instagram")
    @classmethod
    def validate_social_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            return None
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("Social links must be HTTP or HTTPS URLs")
        return value


class ContactProfile(BaseModel):
    description: str | None = Field(default=None, max_length=1000)
    city: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    social_links: ContactSocialLinks = Field(default_factory=ContactSocialLinks)

    @field_validator("description", "city", "country")
    @classmethod
    def normalize_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class ContactDetail(BaseModel):
    id: uuid.UUID
    channel: str
    external_id: str
    wa_id: str | None
    display_name: str | None
    profile_picture_url: str | None = None
    profile: ContactProfile = Field(default_factory=ContactProfile)
    meta: dict
    created_at: datetime
    updated_at: datetime
    mode: str = "agent"
    handoff_reason: str | None = None
    handoff_at: str | None = None
    last_inbound_at: datetime | None = None
    persona_id: uuid.UUID | None = None
    persona_name: str | None = None
    agent_id: uuid.UUID | None = None
    agent_name: str | None = None
    agent_instructions: str | None = None
    agent_tools: list[str] = Field(default_factory=list)


class ContactProfileUpdate(ContactProfile):
    """Admin-managed, editable fields for a contact's profile."""


class ModeUpdateRequest(BaseModel):
    mode: Literal["agent", "human"]


class ModeResponse(BaseModel):
    mode: str


class OperatorMessageCreate(BaseModel):
    """An operator reply: plain text, or media carried as a base64 data URI
    (the mirror of the inbound contract — never a URL the gateway can't
    fetch). Caption travels in `text` for image/document."""

    type: Literal["text", "image", "document", "audio"] = "text"
    text: str | None = Field(default=None, max_length=4096)
    media_data_uri: str | None = None
    filename: str | None = None  # documents: shown to the user by WhatsApp


class MessageItem(BaseModel):
    id: uuid.UUID
    direction: str
    type: str
    text: str | None
    meta: dict
    created_at: datetime
    # media_url (the object key) is intentionally absent — the admin never
    # receives keys or blobs. has_media=True means GET /admin/media/{id}
    # will return a presigned URL for it (ADR-003).
    has_media: bool = False


class MediaUrlResponse(BaseModel):
    url: str
    expires_in: int


class MessageListResponse(BaseModel):
    items: list[MessageItem]
    total: int


class MemoryItem(BaseModel):
    id: uuid.UUID
    content: str
    has_embedding: bool  # never the vector itself
    created_at: datetime


class MemoryListResponse(BaseModel):
    items: list[MemoryItem]
