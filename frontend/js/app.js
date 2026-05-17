// التطبيق الرئيسي
class DentalClinicApp {
    constructor() {
        this.currentPage = 'dashboard';
        this.init();
    }

    init() {
        this.setupNavigation();
        this.setupModal();
        this.loadDashboard();
        this.checkAPIConnection();
    }

    // إعداد التنقل
    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');

        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const page = item.getAttribute('data-page');
                this.navigateTo(page);
            });
        });
    }

    // التنقل بين الصفحات
    navigateTo(page) {
        // تحديث القائمة النشطة
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-page="${page}"]`).classList.add('active');

        // إخفاء جميع الصفحات
        document.querySelectorAll('.page-content').forEach(content => {
            content.classList.remove('active');
        });

        // إظهار الصفحة المحددة
        const pageElement = document.getElementById(`${page}-page`);
        pageElement.classList.add('active');

        // تحديث العنوان
        const titles = {
            'dashboard': 'لوحة التحكم',
            'patients': 'إدارة المرضى',
            'appointments': 'إدارة المواعيد',
            'services': 'إدارة الخدمات',
            'visits': 'متابعة الزيارات'
        };
        document.getElementById('page-title').textContent = titles[page];

        // تحميل محتوى الصفحة
        this.currentPage = page;
        this.loadPageContent(page);
    }

    // تحميل محتوى الصفحة
    loadPageContent(page) {
        switch (page) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'patients':
                if (window.patientsManager) {
                    window.patientsManager.loadPatients();
                }
                break;
            case 'appointments':
                if (window.appointmentsManager) {
                    window.appointmentsManager.loadAppointments();
                }
                break;
            case 'services':
                if (window.servicesManager) {
                    window.servicesManager.loadServices();
                }
                break;
            case 'visits':
                if (window.visitsManager) {
                    window.visitsManager.loadVisits();
                }
                break;
        }
    }

    // تحميل لوحة التحكم
    async loadDashboard() {
        try {
            const { dashboard } = await DashboardAPI.getStats();

            // تحديث الإحصائيات
            document.getElementById('total-patients').textContent = dashboard.patients_count || 0;
            document.getElementById('upcoming-appointments').textContent = dashboard.upcoming_appointments || 0;
            document.getElementById('total-visits').textContent = dashboard.visits_count || 0;
            document.getElementById('total-revenue').textContent = `${dashboard.total_revenue || 0} ريال`;

            // عرض آخر المواعيد
            this.displayRecentAppointments(dashboard.recent_appointments || []);
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
    }

    // عرض آخر المواعيد
    displayRecentAppointments(appointments) {
        const container = document.getElementById('recent-appointments');

        if (!appointments.length) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><p>لا توجد مواعيد حديثة</p></div>';
            return;
        }

        const statusBadges = {
            'pending': 'badge-pending',
            'confirmed': 'badge-confirmed',
            'completed': 'badge-completed',
            'cancelled': 'badge-cancelled'
        };

        const statusTexts = {
            'pending': 'قيد الانتظار',
            'confirmed': 'مؤكد',
            'completed': 'مكتمل',
            'cancelled': 'ملغي'
        };

        const html = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>المريض</th>
                        <th>التاريخ</th>
                        <th>الوقت</th>
                        <th>الحالة</th>
                    </tr>
                </thead>
                <tbody>
                    ${appointments.map(apt => `
                        <tr>
                            <td>${apt.patient_name || 'غير محدد'}</td>
                            <td>${apt.appointment_date}</td>
                            <td>${apt.appointment_time}</td>
                            <td><span class="badge ${statusBadges[apt.status]}">${statusTexts[apt.status]}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        container.innerHTML = html;
    }

    // فحص اتصال الـ API
    async checkAPIConnection() {
        try {
            await fetch('http://localhost:3000/');
            document.querySelector('.status-indicator').style.background = '#00f2fe';
            document.querySelector('.status-text').textContent = 'متصل بالخادم';
        } catch (error) {
            document.querySelector('.status-indicator').style.background = '#f5576c';
            document.querySelector('.status-text').textContent = 'غير متصل';
        }
    }

    // إعداد Modal
    setupModal() {
        const modal = document.getElementById('modal');
        const closeBtn = modal.querySelector('.modal-close');

        closeBtn.addEventListener('click', () => {
            this.closeModal();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    // فتح Modal
    openModal(title, content) {
        const modal = document.getElementById('modal');
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = content;
        modal.classList.add('active');
    }

    // إغلاق Modal
    closeModal() {
        document.getElementById('modal').classList.remove('active');
    }
}

// تهيئة التطبيق عند تحميل الصفحة
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new DentalClinicApp();
});
