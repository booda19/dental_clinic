const express = require('express');
const router = express.Router();
const db = require('../database');

// جلب جميع الزيارات مع بيانات المرضى والخدمات
router.get('/', (req, res) => {
    const sql = `
    SELECT v.*, 
           p.name as patient_name,
           p.phone as patient_phone,
           s.name as service_name,
           s.price as service_price
    FROM visits v
    LEFT JOIN patients p ON v.patient_id = p.id
    LEFT JOIN services s ON v.service_id = s.id
    ORDER BY v.visit_date DESC, v.created_at DESC
  `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ visits: rows });
    });
});

// جلب زيارات مريض محدد
router.get('/patient/:patientId', (req, res) => {
    const sql = `
    SELECT v.*, 
           s.name as service_name,
           s.price as service_price
    FROM visits v
    LEFT JOIN services s ON v.service_id = s.id
    WHERE v.patient_id = ?
    ORDER BY v.visit_date DESC, v.created_at DESC
  `;

    db.all(sql, [req.params.patientId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ visits: rows });
    });
});

// جلب زيارة محددة
router.get('/:id', (req, res) => {
    const sql = `
    SELECT v.*, 
           p.name as patient_name,
           p.phone as patient_phone,
           s.name as service_name,
           s.price as service_price
    FROM visits v
    LEFT JOIN patients p ON v.patient_id = p.id
    LEFT JOIN services s ON v.service_id = s.id
    WHERE v.id = ?
  `;

    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'الزيارة غير موجودة' });
        }
        res.json({ visit: row });
    });
});

// تسجيل زيارة جديدة
router.post('/', (req, res) => {
    const { patient_id, appointment_id, visit_date, service_id, diagnosis, treatment, notes, cost } = req.body;

    if (!patient_id || !visit_date) {
        return res.status(400).json({ error: 'رقم المريض وتاريخ الزيارة مطلوبان' });
    }

    const sql = `INSERT INTO visits (patient_id, appointment_id, visit_date, service_id, diagnosis, treatment, notes, cost) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

    db.run(sql, [patient_id, appointment_id, visit_date, service_id, diagnosis, treatment, notes, cost], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        // تحديث حالة الموعد إلى مكتمل إذا كان مرتبطاً بموعد
        if (appointment_id) {
            db.run('UPDATE appointments SET status = ? WHERE id = ?', ['completed', appointment_id]);
        }

        res.status(201).json({
            success: true,
            visit_id: this.lastID,
            message: 'تم تسجيل الزيارة بنجاح'
        });
    });
});

// تحديث زيارة
router.put('/:id', (req, res) => {
    const { visit_date, service_id, diagnosis, treatment, notes, cost } = req.body;

    const sql = `UPDATE visits 
               SET visit_date = ?, service_id = ?, diagnosis = ?, treatment = ?, notes = ?, cost = ?
               WHERE id = ?`;

    db.run(sql, [visit_date, service_id, diagnosis, treatment, notes, cost, req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الزيارة غير موجودة' });
        }
        res.json({
            success: true,
            message: 'تم تحديث الزيارة بنجاح'
        });
    });
});

// حذف زيارة
router.delete('/:id', (req, res) => {
    const sql = 'DELETE FROM visits WHERE id = ?';

    db.run(sql, [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الزيارة غير موجودة' });
        }
        res.json({
            success: true,
            message: 'تم حذف الزيارة بنجاح'
        });
    });
});

// إحصائيات الزيارات
router.get('/stats/summary', (req, res) => {
    const sql = `
    SELECT 
      COUNT(*) as total_visits,
      COUNT(DISTINCT patient_id) as unique_patients,
      SUM(cost) as total_revenue,
      AVG(cost) as average_cost
    FROM visits
  `;

    db.get(sql, [], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ stats: row });
    });
});

module.exports = router;
