const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./database');

// استيراد المسارات
const patientsRouter = require('./routes/patients');
const appointmentsRouter = require('./routes/appointments');
const servicesRouter = require('./routes/services');
const visitsRouter = require('./routes/visits');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// تسجيل الطلبات
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
});

// صفحة الترحيب
app.get('/', (req, res) => {
    res.json({
        message: 'مرحباً بك في نظام إدارة عيادة الأسنان',
        version: '1.0.0',
        endpoints: {
            patients: '/api/patients',
            appointments: '/api/appointments',
            services: '/api/services',
            visits: '/api/visits',
            dashboard: '/api/dashboard'
        }
    });
});

// استخدام المسارات
app.use('/api/patients', patientsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/services', servicesRouter);
app.use('/api/visits', visitsRouter);

// إحصائيات لوحة التحكم
app.get('/api/dashboard', (req, res) => {
    const stats = {};

    // عدد المرضى
    db.get('SELECT COUNT(*) as count FROM patients', (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        stats.patients_count = row.count;

        // عدد المواعيد
        db.get('SELECT COUNT(*) as count FROM appointments', (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            stats.appointments_count = row.count;

            // المواعيد القادمة
            db.get(`SELECT COUNT(*) as count FROM appointments 
              WHERE status = 'confirmed' OR status = 'pending'`, (err, row) => {
                if (err) return res.status(500).json({ error: err.message });
                stats.upcoming_appointments = row.count;

                // عدد الزيارات
                db.get('SELECT COUNT(*) as count FROM visits', (err, row) => {
                    if (err) return res.status(500).json({ error: err.message });
                    stats.visits_count = row.count;

                    // إجمالي الإيرادات
                    db.get('SELECT SUM(cost) as total FROM visits', (err, row) => {
                        if (err) return res.status(500).json({ error: err.message });
                        stats.total_revenue = row.total || 0;

                        // آخر المواعيد
                        db.all(`SELECT a.*, p.name as patient_name 
                    FROM appointments a 
                    LEFT JOIN patients p ON a.patient_id = p.id 
                    ORDER BY a.created_at DESC LIMIT 5`, (err, rows) => {
                            if (err) return res.status(500).json({ error: err.message });
                            stats.recent_appointments = rows;

                            res.json({ dashboard: stats });
                        });
                    });
                });
            });
        });
    });
});

// معالجة الأخطاء
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'حدث خطأ في الخادم' });
});

// تشغيل الخادم
app.listen(PORT, () => {
    console.log('═══════════════════════════════════════');
    console.log('  🦷 نظام إدارة عيادة الأسنان');
    console.log('  Dental Clinic Management System');
    console.log('═══════════════════════════════════════');
    console.log(`  ✓ الخادم يعمل على: http://localhost:${PORT}`);
    console.log(`  ✓ API متاح على: http://localhost:${PORT}/api`);
    console.log('═══════════════════════════════════════');
});

module.exports = app;
