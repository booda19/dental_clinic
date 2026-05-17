const express = require('express');
const router = express.Router();
const db = require('../database');

// جلب جميع المرضى
router.get('/', (req, res) => {
    const sql = 'SELECT * FROM patients ORDER BY created_at DESC';

    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ patients: rows });
    });
});

// جلب مريض محدد
router.get('/:id', (req, res) => {
    const sql = 'SELECT * FROM patients WHERE id = ?';

    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'المريض غير موجود' });
        }
        res.json({ patient: row });
    });
});

// البحث عن مريض بالاسم أو الهاتف
router.get('/search/:query', (req, res) => {
    const query = `%${req.params.query}%`;
    const sql = 'SELECT * FROM patients WHERE name LIKE ? OR phone LIKE ? ORDER BY created_at DESC';

    db.all(sql, [query, query], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ patients: rows });
    });
});

// إضافة مريض جديد
router.post('/', (req, res) => {
    const { name, phone, email, date_of_birth, medical_notes } = req.body;

    if (!name || !phone) {
        return res.status(400).json({ error: 'الاسم ورقم الهاتف مطلوبان' });
    }

    const sql = `INSERT INTO patients (name, phone, email, date_of_birth, medical_notes) 
               VALUES (?, ?, ?, ?, ?)`;

    db.run(sql, [name, phone, email, date_of_birth, medical_notes], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
            success: true,
            patient_id: this.lastID,
            message: 'تم إضافة المريض بنجاح'
        });
    });
});

// تحديث بيانات مريض
router.put('/:id', (req, res) => {
    const { name, phone, email, date_of_birth, medical_notes } = req.body;

    const sql = `UPDATE patients 
               SET name = ?, phone = ?, email = ?, date_of_birth = ?, medical_notes = ?
               WHERE id = ?`;

    db.run(sql, [name, phone, email, date_of_birth, medical_notes, req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'المريض غير موجود' });
        }
        res.json({
            success: true,
            message: 'تم تحديث بيانات المريض بنجاح'
        });
    });
});

// حذف مريض
router.delete('/:id', (req, res) => {
    const sql = 'DELETE FROM patients WHERE id = ?';

    db.run(sql, [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'المريض غير موجود' });
        }
        res.json({
            success: true,
            message: 'تم حذف المريض بنجاح'
        });
    });
});

// ============================================
// Webhook لـ n8n - إضافة مريض عبر الذكاء الاصطناعي
// ============================================
router.post('/webhook/create', (req, res) => {
    const { name, phone, email, date_of_birth, medical_notes } = req.body;

    if (!name || !phone) {
        return res.status(400).json({
            success: false,
            error: 'الاسم ورقم الهاتف مطلوبان'
        });
    }

    const sql = `INSERT INTO patients (name, phone, email, date_of_birth, medical_notes) 
               VALUES (?, ?, ?, ?, ?)`;

    db.run(sql, [name, phone, email, date_of_birth, medical_notes], function (err) {
        if (err) {
            return res.status(500).json({
                success: false,
                error: err.message
            });
        }

        res.status(201).json({
            success: true,
            patient_id: this.lastID,
            message: `تم تسجيل المريض ${name} بنجاح`,
            data: {
                id: this.lastID,
                name,
                phone,
                email,
                date_of_birth
            }
        });
    });
});

module.exports = router;
