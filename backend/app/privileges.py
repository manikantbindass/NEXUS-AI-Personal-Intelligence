"""Reconcile table permissions after hosted migrations on a dedicated database."""

from sqlalchemy import text

from app.config import HOSTED
from app.database import engine
from app.models import Base


def grant_runtime() -> None:
    with engine.begin() as conn:
        if not conn.scalar(
            text("""
                SELECT NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
                    AND NOT has_schema_privilege(rolname, 'public', 'CREATE')
                    AND NOT pg_has_role(rolname, current_user, 'MEMBER')
                FROM pg_roles WHERE rolname = 'nexus_runtime'
            """)
        ):
            raise RuntimeError("Require a separate unprivileged nexus_runtime role")
        conn.execute(text("GRANT USAGE ON SCHEMA public TO nexus_runtime"))
        # Only metadata-defined relations. No default access to future extensions.
        for name in [*Base.metadata.tables, "alembic_version"]:
            privileges = {
                "agents": "SELECT",
                "alembic_version": "SELECT",
                "audit_logs": "SELECT, INSERT",
                "users": "SELECT, INSERT (id,email,password_hash), UPDATE (password_hash,updated_at)",
            }.get(name, "SELECT, INSERT, UPDATE, DELETE")
            table = "public." + conn.dialect.identifier_preparer.quote(name)
            conn.exec_driver_sql(f"REVOKE ALL ON TABLE {table} FROM nexus_runtime")
            conn.exec_driver_sql(
                f"GRANT {privileges} ON TABLE {table} TO nexus_runtime"
            )


if __name__ == "__main__":
    if not HOSTED:
        raise SystemExit("Hosted migrations only")
    grant_runtime()
