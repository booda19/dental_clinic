// إدارة صفحة المواعيد
class AppointmentsManager {
    constructor() {
        this.pageContainer = document.getElementById('appointments-page');
    }

    async loadAppointments() {
        this.showLoading();
        try {
            const { appointments } = await AppointmentsAPI.getAll();
            this.renderAppointmentsList(appointments);
        } catch (error) {
            console.error('Error loading appointments:', error);
            this.pageContainer.innerHTML = '<div class="error-message">حدث خطأ أثناء تحميل المواعيد</div>';
        }
    }

    showLoading() {
        this.pageContainer.innerHTML = '<div class="loading-container"><div class="loading"></div></div>';
    }

    renderAppointmentsList(appointments) {
        const html = `
            <div class="page-header">
                <h2>إدارة المواعيد</h2>
                <div class="actions">
                    <button class="btn btn-primary" onclick="appointmentsManager.openBookModal()">
                        <span class="icon">📅</span> حجز موعد جديد
                    </button>
                </div>
            </div>

            <div class="filters-bar" style="margin-bottom: 20px; display: flex; gap: 10px;">
                <button class="btn btn-small btn-secondary" onclick="appointmentsManager.filterByStatus('all')">الكل</button>
                <button class="btn btn-small btn-secondary" onclick="appointmentsManager.filterByStatus('pending')">قيد الانتظار</button>
                <button class="btn btn-small btn-secondary" onclick="appointmentsManager.filterByStatus('confirmed')">مؤكد</button>
                <button class="btn btn-small btn-secondary" onclick="appointmentsManager.filterByStatus('completed')">مكتمل</button>
            </div>

            <div class="data-table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>المريض</th>
                            <th>التاريخ</th>
                            <th>الوقت</th>
                            <th>الحالة</th>
                            <th>ملاحظات</th>
                            <th>إجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="appointments-table-body">
                        ${appointments.length ? this.generateRows(appointments) : '<tr><td colspan="6" class="empty-state">لا توجد مواعيد</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;
        this.pageContainer.innerHTML = html;
    }

    generateRows(appointments) {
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

        return appointments.map(apt => `
            <tr>
                <td>${apt.patient_name || 'غير معروف'} <br><small>${apt.patient_phone || ''}</small></td>
                <td>${apt.appointment_date}</td>
                <td>${apt.appointment_time}</td>
                <td><span class="badge ${statusBadges[apt.status]}">${statusTexts[apt.status]}</span></td>
                <td>${apt.notes || '-'}</td>
                <td>
                    <div class="action-buttons">
                        ${apt.status === 'pending' ? `<button class="btn btn-small btn-success" onclick="appointmentsManager.updateStatus(${apt.id}, 'confirmed')">✅ تأكيد</button>` : ''}
                        ${apt.status === 'confirmed' ? `<button class="btn btn-small btn-primary" onclick="appointmentsManager.convertToVisit(${apt.id})">🦷 بدء الزيارة</button>` : ''}
                        ${apt.status !== 'cancelled' && apt.status !== 'completed' ? `<button class="btn btn-small btn-danger" onclick="appointmentsManager.updateStatus(${apt.id}, 'cancelled')">❌ إلغاء</button>` : ''}
                        <button class="btn btn-small btn-secondary" onclick="appointmentsManager.deleteAppointment(${apt.id})">🗑️ حذف</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    async filterByStatus(status) {
        const tbody = document.getElementById('appointments-table-body');
        try {
            let data;
            if (status === 'all') {
                data = await AppointmentsAPI.getAll();
            } else {
                data = await AppointmentsAPI.getByStatus(status);
            }
            tbody.innerHTML = data.appointments.length ? this.generateRows(data.appointments) : '<tr><td colspan="6" class="empty-state">لا توجد مواعيد بهذه الحالة</td></tr>';
        } catch (error) {
            console.error('Filter error:', error);
        }
    }

    async openBookModal() {
        // Fetch patients for the dropdown
        try {
            const { patients } = await PatientsAPI.getAll();

            const formHtml = `
                <form id="book-appointment-form" onsubmit="appointmentsManager.handleBookSubmit(event)">
                    <div class="form-group">
                        <label>المريض <span style="color:red">*</span></label>
                        <select name="patient_id" class="form-control" required>
                            <option value="">اختر المريض...</option>
                            ${patients.map(p => `<option value="${p.id}">${p.name} - ${p.phone}</option>`).join('')}
                        </select>
                        <small style="display:block; margin-top:5px"><a href="#" onclick="app.navigateTo('patients'); app.closeModal(); return false;">+ إضافة مريض جديد</a></small>
                    </div>
                    <div class="form-group">
                        <label>التاريخ <span style="color:red">*</span></label>
                        <input type="date" name="appointment_date" class="form-control" required min="${new Date().toISOString().split('T')[0]}">
                    </div>
                    <div class="form-group">
                        <label>الوقت <span style="color:red">*</span></label>
                        <input type="time" name="appointment_time" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label>ملاحظات</label>
                        <textarea name="notes" class="form-control"></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width:100%">حجز الموعد</button>
                </form>
            `;
            app.openModal('حجز موعد جديد', formHtml);
        } catch (error) {
            showNotification('لا يمكن تحميل قائمة المرضى', 'error');
        }
    }

    async handleBookSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.created_by = 'system';

        try {
            await AppointmentsAPI.create(data);
            showNotification('تم حجز الموعد بنجاح');
            app.closeModal();
            this.loadAppointments();
        } catch (error) {
            // Error handled in API
        }
    }

    async updateStatus(id, status) {
        try {
            await AppointmentsAPI.updateStatus(id, status);
            showNotification(`تم تغيير حالة الموعد إلى ${status === 'confirmed' ? 'مؤكد' : 'ملغي'}`);
            this.loadAppointments();
        } catch (error) {
            // Error handled in API
        }
    }

    async deleteAppointment(id) {
        if (confirm('هل أنت متأكد من حذف هذا الموعد نهائياً؟')) {
            try {
                await AppointmentsAPI.delete(id);
                showNotification('تم حذف الموعد بنجاح');
                this.loadAppointments();
            } catch (error) {
                // Error handled in API
            }
        }
    }

    // Convert appointment to a visit entry
    async convertToVisit(appointmentId) {
        // We'll redirect to visits page with pre-filled data, or open a visit modal
        // For simplicity, let's open the add visit modal and pre-fill data
        app.navigateTo('visits');
        // Small delay to let page load then open modal
        setTimeout(() => {
            visitsManager.openAddModal(appointmentId);
        }, 500);
    }
}

const appointmentsManager = new AppointmentsManager();
window.appointmentsManager = appointmentsManager;
