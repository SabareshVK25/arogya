from pathlib import Path

from flask import Flask, jsonify
from flask.cli import with_appcontext
from sqlalchemy.exc import IntegrityError
from werkzeug.exceptions import HTTPException

from .config import get_config
from .extensions import cors, db, jwt, migrate
from .routes import register_routes
from .services.schema import ensure_runtime_schema


def create_app(config_object=None):
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(config_object or get_config())

    Path(app.instance_path).mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    register_routes(app)
    register_error_handlers(app)
    register_cli(app)

    with app.app_context():
        ensure_runtime_schema(app)

    return app


def register_error_handlers(app):
    @app.errorhandler(HTTPException)
    def handle_http_error(exc):
        return jsonify({"error": exc.name, "message": exc.description}), exc.code

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(exc):
        db.session.rollback()
        return jsonify({"error": "Integrity error", "message": str(exc.orig)}), 409

    @app.errorhandler(ValueError)
    def handle_value_error(exc):
        return jsonify({"error": "Validation error", "message": str(exc)}), 400

    @app.errorhandler(Exception)
    def handle_unexpected_error(exc):
        if app.debug:
            raise exc
        return jsonify({"error": "Server error", "message": "Unexpected server error"}), 500


def register_cli(app):
    @app.cli.command("init-db")
    @with_appcontext
    def init_db_command():
        db.create_all()
        ensure_runtime_schema(app)
        print("Database tables created.")

    @app.cli.command("seed-demo")
    @with_appcontext
    def seed_demo_command():
        from .services.seed import seed_demo_data

        ensure_runtime_schema(app)
        seed_demo_data()
        print("Demo data seeded.")
