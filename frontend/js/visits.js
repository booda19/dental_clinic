// إدارة صفحة الزيارات
class VisitsManager {
    constructor() {
        this.pageContainer = document.getElementById('visits-page');
    }

    async loadVisits() {
        this.showLoading();
        try {
            const { visits } = await VisitsAPI.getAll();
            this.renderVisitsList(visits);
        } catch (error) {
            console.error('Error loading visits:', error);
            this.pageContainer.innerHTML = '<div class="error-message">حدث خطأ أثناء تحميل سجل الزيارات</div>';
        }
    }

    showLoading() {
        this.pageContainer.innerHTML = '<div class="loading-container"><div class="loading"></div></div>';
    }

    renderVisitsList(visits) {
        const html = `
            <div class="page-header">
                <h2>سجل زيارات المرضى</h2>
                <div class="actions">
                    <button class="btn btn-primary" onclick="visitsManager.openAddModal()">
                        <span class="icon">📝</span> تسجيل زيارة جديدة
                    </button>
                    </div>
            </div>

            <div class="data-table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>التاريخ</th>
                            <th>المريض</th>
                            <th>الخدمة</th>
                            <th>التشخيص</th>
                            <th>التكلفة</th>
                            <th>إجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="visits-table-body">
                        ${visits.length ? this.generateRows(visits) : '<tr><td colspan="6" class="empty-state">لا توجد زيارات مسجلة</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;
        this.pageContainer.innerHTML = html;
    }

    generateRows(visits) {
        return visits.map(visit => `
            <tr>
                <td>${new Date(visit.visit_date).toLocaleDateString('ar-EG')}</td>
                <td>${visit.patient_name || '-'}</td>
                <td>${visit.service_name || '-'}</td>
                <td>${visit.diagnosis || '-'}</td>
                <td style="color: #00f2fe; font-weight:bold">${visit.cost || 0} ريال</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-small btn-secondary" onclick="visitsManager.viewDetails(${visit.id})">👁️ التفاصيل</button>
                        <button class="btn btn-small btn-danger" onclick="visitsManager.deleteVisit(${visit.id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    async openAddModal(appointmentId = null) {
        try {
            // Load required data in parallel
            const [patientsData, servicesData, appointmentData] = await Promise.all([
                PatientsAPI.getAll(),
                ServicesAPI.getActive(),
                appointmentId ? AppointmentsAPI.getAll() : Promise.resolve({ appointments: [] }) // Simple workaround, better to add getById
            ]);

            const patients = patientsData.patients;
            const services = servicesData.services;

            // Find appointment details if provided
            let selectedPatientId = '';
            let selectedAppointment = null;

            if (appointmentId && appointmentData.appointments) {
                selectedAppointment = appointmentData.appointments.find(a => a.id == appointmentId);
                if (selectedAppointment) {
                    selectedPatientId = selectedAppointment.patient_id;
                }
            }

            const formHtml = `
                <form id="add-visit-form" onsubmit="visitsManager.handleAddSubmit(event)">
                    <input type="hidden" name="appointment_id" value="${appointmentId || ''}">
                    
                    <div class="form-group">
                        <label>المريض <span style="color:red">*</span></label>
                        <select name="patient_id" class="form-control" required ${appointmentId ? 'disabled' : ''}>
                            <option value="">اختر المريض...</option>
                            ${patients.map(p => `<option value="${p.id}" ${p.id == selectedPatientId ? 'selected' : ''}>${p.name}</option>`).join('')}
                        </select>
                        ${appointmentId ? `<input type="hidden" name="patient_id" value="${selectedPatientId}">` : ''}
                    </div>

                    <div class="form-group" style="display:flex; gap:15px">
                        <div style="flex:1">
                            <label>تاريخ الزيارة <span style="color:red">*</span></label>
                            <input type="date" name="visit_date" class="form-control" required value="${new Date().toISOString().split('T')[0]}">
                        </div>
                        <div style="flex:1">
                            <label>الخدمة المقدمة</label>
                            <select name="service_id" class="form-control" onchange="visitsManager.updateCost(this)">
                                <option value="" data-price="0">اختر الخدمة...</option>
                                ${services.map(s => `<option value="${s.id}" data-price="${s.price}">${s.name} - ${s.price} ريال</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    <div class="form-group">
                        <label>التشخيص</label>
                        <textarea name="diagnosis" class="form-control" rows="2"></textarea>
                    </div>

                    <div class="form-group">
                        <label>العلاج/الإجراءات</label>
                        <textarea name="treatment" class="form-control" rows="2"></textarea>
                    </div>
                    
                     <div class="form-group">
                        <label>ملاحظات إضافية</label>
                        <textarea name="notes" class="form-control" rows="2">${selectedAppointment ? 'من موعد: ' + (selectedAppointment.notes || '') : ''}</textarea>
                    </div>

                    <div class="form-group">
                        <label>التكلفة النهائية (ريال)</label>
                        <input type="number" name="cost" id="visit-cost" class="form-control" value="0" step="0.01">
                    </div>

                    <button type="submit" class="btn btn-primary" style="width:100%">حفظ الزيارة</button>
                </form>
            `;
            app.openModal('تسجيل زيارة جديدة', formHtml);
        } catch (error) {
            console.error(error);
            showNotification('خطأ في تحميل البيانات', 'error');
        }
    }

    updateCost(selectElement) {
        const option = selectElement.options[selectElement.selectedIndex];
        const price = option.getAttribute('data-price');
        document.getElementById('visit-cost').value = price || 0;
    }

    async handleAddSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        try {
            await VisitsAPI.create(data);
            showNotification('تم تسجيل الزيارة بنجاح');
            app.closeModal();
            this.loadVisits();
        } catch (error) {
            // Error handling
        }
    }

    async viewDetails(id) {
        try {
            const { visit } = await VisitsAPI.getById(id);
            const content = `
                <div style="line-height: 1.8;">
                    <p><strong>المريض:</strong> ${visit.patient_name}</p>
                    <p><strong>التاريخ:</strong> ${visit.visit_date}</p>
                    <p><strong>الخدمة:</strong> ${visit.service_name || 'غير محدد'}</p>
                    <hr style="border-color: var(--border-color); margin: 10px 0;">
                    <p><strong>التشخيص:</strong><br> ${visit.diagnosis || 'لا يوجد'}</p>
                    <p><strong>العلاج:</strong><br> ${visit.treatment || 'لا يوجد'}</p>
                    <p><strong>ملاحظات:</strong><br> ${visit.notes || 'لا يوجد'}</p>
                    <hr style="border-color: var(--border-color); margin: 10px 0;">
                    <p><strong>التكلفة:</strong> <span style="font-size:1.2rem; color: #4facfe">${visit.cost} ريال</span></p>
                </div>
            `;
            app.openModal('تفاصيل الزيارة', content);
        } catch (error) {
            showNotification('لا يمكن تحميل التفاصيل', 'error');
        }
    }

    async showPatientHistory(patientId) {
        try {
            const { visits } = await VisitsAPI.getByPatient(patientId);
            const { patient } = await PatientsAPI.getById(patientId);

            const tableHtml = visits.length ? `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>التاريخ</th>
                            <th>الخدمة</th>
                            <th>التشخيص</th>
                            <th>التكلفة</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${visits.map(v => `
                            <tr>
                                <td>${v.visit_date}</td>
                                <td>${v.service_name || '-'}</td>
                                <td>${v.diagnosis || '-'}</td>
                                <td>${v.cost} ريال</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            ` : '<p class="empty-state">لا يوجد سجل زيارات لهذا المريض</p>';

            app.openModal(`سجل زيارات: ${patient.name}`, tableHtml);
        } catch (error) {
            console.error(error);
        }
    }

    async deleteVisit(id) {
        if (confirm('هل أنت متأكد من حذف هذا السجل؟')) {
            try {
                await VisitsAPI.delete(id);
                showNotification('تم حذف الزيارة');
                this.loadVisits();
            } catch (error) {
                // Error handling
            }
        }
    }
}

const visitsManager = new VisitsManager();
window.visitsManager = visitsManager;
