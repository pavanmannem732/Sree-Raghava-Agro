import uuid
from typing import Any
from sqlalchemy.orm import Session

from app.models.entities import AuditLog, User


def create_audit_log(
    db: Session,
    *,
    actor_user_id: str | uuid.UUID | None,
    actor_role: str | None,
    entity_type: str,
    entity_id: str | uuid.UUID | None,
    action: str,
    details: dict[str, Any] | None = None,
) -> AuditLog:
    entry = AuditLog(
        actor_user_id=uuid.UUID(str(actor_user_id)) if actor_user_id else None,
        actor_role=actor_role,
        entity_type=entity_type,
        entity_id=uuid.UUID(str(entity_id)) if entity_id else None,
        action=action,
        details=details or {},
    )
    db.add(entry)
    return entry


def list_audit_logs(db: Session, limit: int = 100) -> list[dict]:
    rows = (
        db.query(AuditLog, User.full_name.label("actor_name"))
        .outerjoin(User, AuditLog.actor_user_id == User.id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": str(log.id),
            "actor_user_id": str(log.actor_user_id) if log.actor_user_id else None,
            "actor_name": actor_name,
            "actor_role": log.actor_role,
            "entity_type": log.entity_type,
            "entity_id": str(log.entity_id) if log.entity_id else None,
            "action": log.action,
            "details": log.details,
            "created_at": log.created_at,
        }
        for log, actor_name in rows
    ]
