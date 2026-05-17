const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// إنشاء قاعدة البيانات
const dbPath = path.join(__dirname, 'dental_clinic.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('خطأ في الاتصال بقاعدة البيانات:', err.message);
  } else {
    console.log('✓ تم الاتصال بقاعدة البيانات بنجاح');
    initDatabase();
  }
});

// تفعيل دعم اللغة العربية (UTF-8)
db.run("PRAGMA encoding = 'UTF-8'");

// إنشاء الجداول
function initDatabase() {
  // جدول المرضى
  db.run(`
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      date_of_birth TEXT,
      medical_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('خطأ في إنشاء جدول المرضى:', err.message);
    else console.log('✓ جدول المرضى جاهز');
  });

  // جدول المواعيد
  db.run(`
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_by TEXT DEFAULT 'system',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) console.error('خطأ في إنشاء جدول المواعيد:', err.message);
    else console.log('✓ جدول المواعيد جاهز');
  });

  // جدول الخدمات
  db.run(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      duration INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('خطأ في إنشاء جدول الخدمات:', err.message);
    else console.log('✓ جدول الخدمات جاهز');
    
    // إضافة خدمات افتراضية
    addDefaultServices();
  });

  // جدول الزيارات
  db.run(`
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      appointment_id INTEGER,
      visit_date TEXT NOT NULL,
      service_id INTEGER,
      diagnosis TEXT,
      treatment TEXT,
      notes TEXT,
      cost REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
    )
  `, (err) => {
    if (err) console.error('خطأ في إنشاء جدول الزيارات:', err.message);
    else console.log('✓ جدول الزيارات جاهز');
  });
}

// إضافة خدمات افتراضية
function addDefaultServices() {
  const defaultServices = [
    { name: 'كشف وفحص', description: 'فحص شامل للأسنان واللثة', price: 100, duration: 30 },
    { name: 'تنظيف الأسنان', description: 'تنظيف وتلميع الأسنان', price: 200, duration: 45 },
    { name: 'حشو الأسنان', description: 'حشو تسوس الأسنان', price: 300, duration: 60 },
    { name: 'خلع الأسنان', description: 'خلع ضرس أو سن', price: 250, duration: 30 },
    { name: 'تبييض الأسنان', description: 'تبييض طبي للأسنان', price: 800, duration: 90 },
    { name: 'علاج العصب', description: 'علاج جذور الأسنان', price: 600, duration: 120 },
    { name: 'تركيب تاج', description: 'تركيب تاج للأسنان', price: 1200, duration: 90 }
  ];

  db.get('SELECT COUNT(*) as count FROM services', (err, row) => {
    if (!err && row.count === 0) {
      const stmt = db.prepare('INSERT INTO services (name, description, price, duration) VALUES (?, ?, ?, ?)');
      defaultServices.forEach(service => {
        stmt.run(service.name, service.description, service.price, service.duration);
      });
      stmt.finalize();
      console.log('✓ تم إضافة الخدمات الافتراضية');
    }
  });
}

module.exports = db;
