from sqlalchemy import inspect, text

from ..extensions import db


def ensure_runtime_schema(app):
    database_uri = app.config.get("SQLALCHEMY_DATABASE_URI", "")
    if not database_uri.startswith("sqlite"):
        return

    inspector = inspect(db.engine)
    if "users" not in inspector.get_table_names():
        return

    table_columns = {
        table_name: {column["name"] for column in inspector.get_columns(table_name)}
        for table_name in inspector.get_table_names()
    }
    statements = []

    users = table_columns.get("users", set())
    if "approval_status" not in users:
        statements.append("ALTER TABLE users ADD COLUMN approval_status VARCHAR(30) NOT NULL DEFAULT 'approved'")
    if "approval_notes" not in users:
        statements.append("ALTER TABLE users ADD COLUMN approval_notes TEXT")
    if "license_document_url" not in users:
        statements.append("ALTER TABLE users ADD COLUMN license_document_url VARCHAR(500)")
    if "reviewed_by_id" not in users:
        statements.append("ALTER TABLE users ADD COLUMN reviewed_by_id INTEGER")
    if "reviewed_at" not in users:
        statements.append("ALTER TABLE users ADD COLUMN reviewed_at DATETIME")

    appointments = table_columns.get("appointments", set())
    if "payment_status" not in appointments:
        statements.append("ALTER TABLE appointments ADD COLUMN payment_status VARCHAR(40) NOT NULL DEFAULT 'unpaid'")
    if "payment_reference" not in appointments:
        statements.append("ALTER TABLE appointments ADD COLUMN payment_reference VARCHAR(120)")
    if "cancellation_reason" not in appointments:
        statements.append("ALTER TABLE appointments ADD COLUMN cancellation_reason TEXT")
    if "reschedule_reason" not in appointments:
        statements.append("ALTER TABLE appointments ADD COLUMN reschedule_reason TEXT")
    if "checked_in_at" not in appointments:
        statements.append("ALTER TABLE appointments ADD COLUMN checked_in_at DATETIME")
    if "completed_at" not in appointments:
        statements.append("ALTER TABLE appointments ADD COLUMN completed_at DATETIME")

    for statement in statements:
        db.session.execute(text(statement))

    if statements:
        db.session.commit()
