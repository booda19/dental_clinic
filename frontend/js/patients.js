// إدارة صفحة المرضى
class PatientsManager {
    constructor() {
        this.pageContainer = document.getElementById('patients-page');
    }

    async loadPatients() {
        this.showLoading();
        try {
            const { patients } = await PatientsAPI.getAll();
            this.renderPatientsList(patients);
        } catch (error) {
            console.error('Error loading patients:', error);
            this.pageContainer.innerHTML = '<div class="error-message">حدث خطأ أثناء تحميل بيانات المرضى</div>';
        }
    }

    showLoading() {
        this.pageContainer.innerHTML = '<div class="loading-container"><div class="loading"></div></div>';
    }

    renderPatientsList(patients) {
        const html = `
            <div class="page-header">
                <h2>إدارة المرضى</h2>
                <div class="actions">
                    <button class="btn btn-primary" onclick="patientsManager.openAddModal()">
                        <span class="icon">➕</span> إضافة مريض جديد
                    </button>
                    </div>
            </div>

            <div class="search-bar">
                <input type="text" id="patient-search" class="form-control" placeholder="بحث عن مريض بالاسم أو الهاتف..." onkeyup="patientsManager.handleSearch(this.value)">
            </div>

            <div class="data-table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>الاسم</th>
                            <th>رقم الهاتف</th>
                            <th>تاريخ الميلاد</th>
                            <th>تاريخ التسجيل</th>
                            <th>إجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="patients-table-body">
                        ${patients.length ? this.generateRows(patients) : '<tr><td colspan="6" class="empty-state">لا يوجد مرضى مسجلين</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;
        this.pageContainer.innerHTML = html;
    }

    generateRows(patients) {
        return patients.map((patient, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${patient.name}</td>
                <td><a href="tel:${patient.phone}">${patient.phone}</a></td>
                <td>${patient.date_of_birth || '-'}</td>
                <td>${new Date(patient.created_at).toLocaleDateString('ar-EG')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-small btn-secondary" onclick="patientsManager.openEditModal(${patient.id})">✏️ تعديل</button>
                        <button class="btn btn-small btn-secondary" onclick="visitsManager.showPatientHistory(${patient.id})">📝 السجل</button>
                        <button class="btn btn-small btn-danger" onclick="patientsManager.deletePatient(${patient.id})">🗑️ حذف</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    async handleSearch(query) {
        const tbody = document.getElementById('patients-table-body');
        if (!query) {
            const { patients } = await PatientsAPI.getAll();
            tbody.innerHTML = this.generateRows(patients);
            return;
        }

        try {
            const { patients } = await PatientsAPI.search(query);
            tbody.innerHTML = patients.length ? this.generateRows(patients) : '<tr><td colspan="6" class="empty-state">لا توجد نتائج</td></tr>';
        } catch (error) {
            console.error('Search error:', error);
        }
    }

    openAddModal() {
        const formHtml = `
            <form id="add-patient-form" onsubmit="patientsManager.handleAddSubmit(event)">
                <div class="form-group">
                    <label>اسم المريض <span style="color:red">*</span></label>
                    <input type="text" name="name" class="form-control" required>
                </div>
                <div class="form-group">
                    <label>رقم الهاتف <span style="color:red">*</span></label>
                    <input type="tel" name="phone" class="form-control" required>
                </div>
                <div class="form-group">
                    <label>البريد الإلكتروني</label>
                    <input type="email" name="email" class="form-control">
                </div>
                <div class="form-group">
                    <label>تاريخ الميلاد</label>
                    <input type="date" name="date_of_birth" class="form-control">
                </div>
                <div class="form-group">
                    <label>ملاحظات طبية</label>
                    <textarea name="medical_notes" class="form-control"></textarea>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%">حفظ البيانات</button>
            </form>
        `;
        app.openModal('إضافة مريض جديد', formHtml);
    }

    async handleAddSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        try {
            await PatientsAPI.create(data);
            showNotification('تم إضافة المريض بنجاح');
            app.closeModal();
            this.loadPatients();
        } catch (error) {
            // Error handling is done in api.js
        }
    }

    async openEditModal(id) {
        try {
            const { patient } = await PatientsAPI.getById(id);
            const formHtml = `
                <form id="edit-patient-form" onsubmit="patientsManager.handleEditSubmit(event, ${id})">
                    <div class="form-group">
                        <label>اسم المريض <span style="color:red">*</span></label>
                        <input type="text" name="name" class="form-control" value="${patient.name}" required>
                    </div>
                    <div class="form-group">
                        <label>رقم الهاتف <span style="color:red">*</span></label>
                        <input type="tel" name="phone" class="form-control" value="${patient.phone}" required>
                    </div>
                    <div class="form-group">
                        <label>البريد الإلكتروني</label>
                        <input type="email" name="email" class="form-control" value="${patient.email || ''}">
                    </div>
                    <div class="form-group">
                        <label>تاريخ الميلاد</label>
                        <input type="date" name="date_of_birth" class="form-control" value="${patient.date_of_birth || ''}">
                    </div>
                    <div class="form-group">
                        <label>ملاحظات طبية</label>
                        <textarea name="medical_notes" class="form-control">${patient.medical_notes || ''}</textarea>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width:100%">تحديث البيانات</button>
                </form>
            `;
            app.openModal('تعديل بيانات المريض', formHtml);
        } catch (error) {
            console.error('Error fetching patient:', error);
        }
    }

    async handleEditSubmit(e, id) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        try {
            await PatientsAPI.update(id, data);
            showNotification('تم تحديث بيانات المريض بنجاح');
            app.closeModal();
            this.loadPatients();
        } catch (error) {
            // Error handling
        }
    }

    async deletePatient(id) {
        if (confirm('هل أنت متأكد من حذف هذا المريض؟ سيتم حذف جميع مواعيده وزياراته!')) {
            try {
                await PatientsAPI.delete(id);
                showNotification('تم حذف المريض بنجاح');
                this.loadPatients();
            } catch (error) {
                // Error handling
            }
        }
    }
}

// تهيئة المدير
const patientsManager = new PatientsManager();
window.patientsManager = patientsManager;
