from .admin import bp as admin_bp
from .analytics import bp as analytics_bp
from .appointments import bp as appointments_bp
from .assistant import bp as assistant_bp
from .auth import bp as auth_bp
from .doctors import bp as doctors_bp
from .emergency import bp as emergency_bp
from .hospitals import bp as hospitals_bp
from .lab_reports import bp as lab_reports_bp
from .medical_records import bp as medical_records_bp
from .notifications import bp as notifications_bp
from .patients import bp as patients_bp
from .pharmacy import bp as pharmacy_bp
from .prescriptions import bp as prescriptions_bp
from .schemes import bp as schemes_bp
from .tracker import bp as tracker_bp


def register_routes(app):
    app.register_blueprint(auth_bp, url_prefix="/api/v1/auth")
    app.register_blueprint(patients_bp, url_prefix="/api/v1/patients")
    app.register_blueprint(doctors_bp, url_prefix="/api/v1/doctors")
    app.register_blueprint(hospitals_bp, url_prefix="/api/v1/hospitals")
    app.register_blueprint(appointments_bp, url_prefix="/api/v1/appointments")
    app.register_blueprint(medical_records_bp, url_prefix="/api/v1/medical-records")
    app.register_blueprint(prescriptions_bp, url_prefix="/api/v1/prescriptions")
    app.register_blueprint(lab_reports_bp, url_prefix="/api/v1/lab-reports")
    app.register_blueprint(pharmacy_bp, url_prefix="/api/v1/pharmacy")
    app.register_blueprint(emergency_bp, url_prefix="/api/v1/emergency")
    app.register_blueprint(schemes_bp, url_prefix="/api/v1/schemes")
    app.register_blueprint(assistant_bp, url_prefix="/api/v1/assistant")
    app.register_blueprint(tracker_bp, url_prefix="/api/v1/tracker")
    app.register_blueprint(notifications_bp, url_prefix="/api/v1/notifications")
    app.register_blueprint(analytics_bp, url_prefix="/api/v1/analytics")
    app.register_blueprint(admin_bp, url_prefix="/api/v1/admin")

    @app.get("/api/v1/health")
    def health():
        return {"status": "ok", "service": "Arogya Tamil Nadu"}
