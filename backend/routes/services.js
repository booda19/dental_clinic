const express = require('express');
const router = express.Router();
const db = require('../database');

// جلب جميع الخدمات
router.get('/', (req, res) => {
    const sql = 'SELECT * FROM services ORDER BY is_active DESC, name';

    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ services: rows });
    });
});

// جلب الخدمات النشطة فقط
router.get('/active', (req, res) => {
    const sql = 'SELECT * FROM services WHERE is_active = 1 ORDER BY name';

    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ services: rows });
    });
});

// جلب خدمة محددة
router.get('/:id', (req, res) => {
    const sql = 'SELECT * FROM services WHERE id = ?';

    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'الخدمة غير موجودة' });
        }
        res.json({ service: row });
    });
});

// إضافة خدمة جديدة
router.post('/', (req, res) => {
    const { name, description, price, duration, is_active } = req.body;

    if (!name || !price) {
        return res.status(400).json({ error: 'اسم الخدمة والسعر مطلوبان' });
    }

    const sql = `INSERT INTO services (name, description, price, duration, is_active) 
               VALUES (?, ?, ?, ?, ?)`;

    db.run(sql, [name, description, price, duration, is_active !== undefined ? is_active : 1], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
            success: true,
            service_id: this.lastID,
            message: 'تم إضافة الخدمة بنجاح'
        });
    });
});

// تحديث خدمة
router.put('/:id', (req, res) => {
    const { name, description, price, duration, is_active } = req.body;

    const sql = `UPDATE services 
               SET name = ?, description = ?, price = ?, duration = ?, is_active = ?
               WHERE id = ?`;

    db.run(sql, [name, description, price, duration, is_active, req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الخدمة غير موجودة' });
        }
        res.json({
            success: true,
            message: 'تم تحديث الخدمة بنجاح'
        });
    });
});

// تفعيل/إلغاء تفعيل خدمة
router.patch('/:id/toggle', (req, res) => {
    const sql = 'UPDATE services SET is_active = NOT is_active WHERE id = ?';

    db.run(sql, [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الخدمة غير موجودة' });
        }
        res.json({
            success: true,
            message: 'تم تحديث حالة الخدمة بنجاح'
        });
    });
});

// حذف خدمة
router.delete('/:id', (req, res) => {
    const sql = 'DELETE FROM services WHERE id = ?';

    db.run(sql, [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الخدمة غير موجودة' });
        }
        res.json({
            success: true,
            message: 'تم حذف الخدمة بنجاح'
        });
    });
});

module.exports = router;
