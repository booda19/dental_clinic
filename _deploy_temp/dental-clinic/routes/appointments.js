const express = require('express');
const router = express.Router();
const db = require('../database');

// جلب جميع المواعيد مع بيانات المرضى
router.get('/', (req, res) => {
    const sql = `
    SELECT a.*, p.name as patient_name, p.phone as patient_phone
    FROM appointments a
    LEFT JOIN patients p ON a.patient_id = p.id
    ORDER BY a.appointment_date DESC, a.appointment_time DESC
  `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ appointments: rows });
    });
});

// جلب المواعيد حسب التاريخ
router.get('/date/:date', (req, res) => {
    const sql = `
    SELECT a.*, p.name as patient_name, p.phone as patient_phone
    FROM appointments a
    LEFT JOIN patients p ON a.patient_id = p.id
    WHERE a.appointment_date = ?
    ORDER BY a.appointment_time
  `;

    db.all(sql, [req.params.date], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ appointments: rows });
    });
});

// جلب المواعيد حسب المريض
router.get('/patient/:patientId', (req, res) => {
    const sql = `
    SELECT a.*
    FROM appointments a
    WHERE a.patient_id = ?
    ORDER BY a.appointment_date DESC, a.appointment_time DESC
  `;

    db.all(sql, [req.params.patientId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ appointments: rows });
    });
});

// جلب المواعيد حسب الحالة
router.get('/status/:status', (req, res) => {
    const sql = `
    SELECT a.*, p.name as patient_name, p.phone as patient_phone
    FROM appointments a
    LEFT JOIN patients p ON a.patient_id = p.id
    WHERE a.status = ?
    ORDER BY a.appointment_date, a.appointment_time
  `;

    db.all(sql, [req.params.status], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ appointments: rows });
    });
});

// إضافة موعد جديد
router.post('/', (req, res) => {
    const { patient_id, appointment_date, appointment_time, notes, created_by } = req.body;

    if (!patient_id || !appointment_date || !appointment_time) {
        return res.status(400).json({ error: 'بيانات الموعد غير مكتملة' });
    }

    const sql = `INSERT INTO appointments (patient_id, appointment_date, appointment_time, notes, created_by, status) 
               VALUES (?, ?, ?, ?, ?, 'pending')`;

    db.run(sql, [patient_id, appointment_date, appointment_time, notes, created_by || 'system'], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
            success: true,
            appointment_id: this.lastID,
            message: 'تم إضافة الموعد بنجاح'
        });
    });
});

// تحديث موعد
router.put('/:id', (req, res) => {
    const { appointment_date, appointment_time, status, notes } = req.body;

    const sql = `UPDATE appointments 
               SET appointment_date = ?, appointment_time = ?, status = ?, notes = ?
               WHERE id = ?`;

    db.run(sql, [appointment_date, appointment_time, status, notes, req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الموعد غير موجود' });
        }
        res.json({
            success: true,
            message: 'تم تحديث الموعد بنجاح'
        });
    });
});

// تحديث حالة الموعد فقط
router.patch('/:id/status', (req, res) => {
    const { status } = req.body;

    const sql = 'UPDATE appointments SET status = ? WHERE id = ?';

    db.run(sql, [status, req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الموعد غير موجود' });
        }
        res.json({
            success: true,
            message: 'تم تحديث حالة الموعد بنجاح'
        });
    });
});

// حذف/إلغاء موعد
router.delete('/:id', (req, res) => {
    const sql = 'DELETE FROM appointments WHERE id = ?';

    db.run(sql, [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الموعد غير موجود' });
        }
        res.json({
            success: true,
            message: 'تم إلغاء الموعد بنجاح'
        });
    });
});

// ============================================
// Webhook لـ n8n - حجز موعد عبر الذكاء الاصطناعي
// ============================================
router.post('/webhook/book', (req, res) => {
    const { patient_id, patient_name, patient_phone, appointment_date, appointment_time, notes } = req.body;

    if (!appointment_date || !appointment_time) {
        return res.status(400).json({
            success: false,
            error: 'التاريخ والوقت مطلوبان'
        });
    }

    // إذا تم إرسال patient_id
    if (patient_id) {
        const sql = `INSERT INTO appointments (patient_id, appointment_date, appointment_time, notes, created_by, status) 
                 VALUES (?, ?, ?, ?, 'ai_agent', 'pending')`;

        db.run(sql, [patient_id, appointment_date, appointment_time, notes], function (err) {
            if (err) {
                return res.status(500).json({ success: false, error: err.message });
            }
            res.status(201).json({
                success: true,
                appointment_id: this.lastID,
                message: `تم حجز الموعد بنجاح للتاريخ ${appointment_date} الساعة ${appointment_time}`,
                data: {
                    id: this.lastID,
                    appointment_date,
                    appointment_time,
                    status: 'pending'
                }
            });
        });
    }
    // إذا تم إرسال بيانات المريض (إنشاء مريض جديد وحجز موعد)
    else if (patient_name && patient_phone) {
        const patientSql = 'INSERT INTO patients (name, phone) VALUES (?, ?)';

        db.run(patientSql, [patient_name, patient_phone], function (err) {
            if (err) {
                return res.status(500).json({ success: false, error: err.message });
            }

            const newPatientId = this.lastID;
            const appointmentSql = `INSERT INTO appointments (patient_id, appointment_date, appointment_time, notes, created_by, status) 
                              VALUES (?, ?, ?, ?, 'ai_agent', 'pending')`;

            db.run(appointmentSql, [newPatientId, appointment_date, appointment_time, notes], function (err) {
                if (err) {
                    return res.status(500).json({ success: false, error: err.message });
                }
                res.status(201).json({
                    success: true,
                    patient_id: newPatientId,
                    appointment_id: this.lastID,
                    message: `تم تسجيل المريض ${patient_name} وحجز الموعد للتاريخ ${appointment_date} الساعة ${appointment_time}`,
                    data: {
                        patient_id: newPatientId,
                        appointment_id: this.lastID,
                        appointment_date,
                        appointment_time,
                        status: 'pending'
                    }
                });
            });
        });
    } else {
        return res.status(400).json({
            success: false,
            error: 'يجب إرسال patient_id أو (patient_name و patient_phone)'
        });
    }
});

// ============================================
// Webhook لـ n8n - تأكيد موعد عبر الذكاء الاصطناعي
// ============================================
router.post('/webhook/confirm', (req, res) => {
    const { appointment_id } = req.body;

    if (!appointment_id) {
        return res.status(400).json({
            success: false,
            error: 'رقم الموعد مطلوب'
        });
    }

    const sql = 'UPDATE appointments SET status = ? WHERE id = ?';

    db.run(sql, ['confirmed', appointment_id], function (err) {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({
                success: false,
                error: 'الموعد غير موجود'
            });
        }
        res.json({
            success: true,
            message: 'تم تأكيد الموعد بنجاح',
            appointment_id
        });
    });
});

// ============================================
// Webhook لـ n8n - إلغاء موعد عبر الذكاء الاصطناعي
// ============================================
router.post('/webhook/cancel', (req, res) => {
    const { appointment_id } = req.body;

    if (!appointment_id) {
        return res.status(400).json({
            success: false,
            error: 'رقم الموعد مطلوب'
        });
    }

    const sql = 'UPDATE appointments SET status = ? WHERE id = ?';

    db.run(sql, ['cancelled', appointment_id], function (err) {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({
                success: false,
                error: 'الموعد غير موجود'
            });
        }
        res.json({
            success: true,
            message: 'تم إلغاء الموعد',
            appointment_id
        });
    });
});

module.exports = router;
