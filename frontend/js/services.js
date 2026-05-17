// إدارة صفحة الخدمات
class ServicesManager {
    constructor() {
        this.pageContainer = document.getElementById('services-page');
    }

    async loadServices() {
        this.showLoading();
        try {
            const { services } = await ServicesAPI.getAll();
            this.renderServicesList(services);
        } catch (error) {
            console.error('Error loading services:', error);
            this.pageContainer.innerHTML = '<div class="error-message">حدث خطأ أثناء تحميل الخدمات</div>';
        }
    }

    showLoading() {
        this.pageContainer.innerHTML = '<div class="loading-container"><div class="loading"></div></div>';
    }

    renderServicesList(services) {
        const html = `
            <div class="page-header">
                <h2>إدارة الخدمات والأسعار</h2>
                <div class="actions">
                    <button class="btn btn-primary" onclick="servicesManager.openAddModal()">
                        <span class="icon">➕</span> إضافة خدمة جديدة
                    </button>
                </div>
            </div>

            <div class="services-grid">
                ${services.length ? services.map(service => this.createServiceCard(service)).join('') : '<div class="empty-state">لا توجد خدمات مسجلة</div>'}
            </div>
            
            <style>
                .services-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                    gap: 20px;
                }
                .service-card {
                    background: var(--bg-card);
                    border: 1px solid var(--border-color);
                    border-radius: var(--radius-md);
                    padding: 20px;
                    transition: var(--transition);
                    position: relative;
                    overflow: hidden;
                }
                .service-card:hover {
                    transform: translateY(-5px);
                    box-shadow: var(--shadow-md);
                }
                .service-card.inactive {
                    opacity: 0.7;
                    border-color: #444;
                }
                .service-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 15px;
                }
                .service-price {
                    font-size: 1.5rem;
                    font-weight: bold;
                    color: #4facfe;
                }
                .service-duration {
                    color: var(--text-secondary);
                    font-size: 0.9rem;
                    display: flex;
                    align-items: center;
                    gap: 5px;
                }
                .service-actions {
                    margin-top: 20px;
                    padding-top: 15px;
                    border-top: 1px solid var(--border-color);
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                }
                .status-toggle {
                    position: absolute;
                    top: 10px;
                    left: 10px;
                }
            </style>
        `;
        this.pageContainer.innerHTML = html;
    }

    createServiceCard(service) {
        return `
            <div class="service-card ${service.is_active ? '' : 'inactive'}">
                <div class="service-header">
                    <div>
                        <h3>${service.name}</h3>
                        <div class="service-duration">⏱️ ${service.duration} دقيقة</div>
                    </div>
                    <div class="service-price">${service.price} ريال</div>
                </div>
                <p style="color: var(--text-muted); min-height: 40px;">${service.description || 'لا يوجد وصف'}</p>
                
                <div class="service-actions">
                    <button class="btn btn-small btn-secondary" onclick="servicesManager.toggleStatus(${service.id})">
                        ${service.is_active ? 'تعطيل' : 'تفعيل'}
                    </button>
                    <button class="btn btn-small btn-secondary" onclick="servicesManager.openEditModal(${service.id})">✏️</button>
                    <button class="btn btn-small btn-danger" onclick="servicesManager.deleteService(${service.id})">🗑️</button>
                </div>
            </div>
        `;
    }

    openAddModal() {
        const formHtml = `
            <form id="add-service-form" onsubmit="servicesManager.handleAddSubmit(event)">
                <div class="form-group">
                    <label>اسم الخدمة <span style="color:red">*</span></label>
                    <input type="text" name="name" class="form-control" required>
                </div>
                <div class="form-group">
                    <label>الوصف</label>
                    <textarea name="description" class="form-control"></textarea>
                </div>
                <div class="form-group" style="display:flex; gap:15px">
                    <div style="flex:1">
                        <label>السعر (ريال) <span style="color:red">*</span></label>
                        <input type="number" name="price" class="form-control" required min="0" step="0.01">
                    </div>
                    <div style="flex:1">
                        <label>المدة (دقيقة)</label>
                        <input type="number" name="duration" class="form-control" value="30" min="5" step="5">
                    </div>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%">حفظ الخدمة</button>
            </form>
        `;
        app.openModal('إضافة خدمة جديدة', formHtml);
    }

    async handleAddSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.is_active = 1;

        try {
            await ServicesAPI.create(data);
            showNotification('تم إضافة الخدمة بنجاح');
            app.closeModal();
            this.loadServices();
        } catch (error) {
            // Error handling
        }
    }

    async openEditModal(id) {
        try {
            const { service } = await ServicesAPI.getById(id);
            const formHtml = `
                <form id="edit-service-form" onsubmit="servicesManager.handleEditSubmit(event, ${id})">
                    <div class="form-group">
                        <label>اسم الخدمة <span style="color:red">*</span></label>
                        <input type="text" name="name" class="form-control" value="${service.name}" required>
                    </div>
                    <div class="form-group">
                        <label>الوصف</label>
                        <textarea name="description" class="form-control">${service.description || ''}</textarea>
                    </div>
                    <div class="form-group" style="display:flex; gap:15px">
                        <div style="flex:1">
                            <label>السعر (ريال) <span style="color:red">*</span></label>
                            <input type="number" name="price" class="form-control" value="${service.price}" required min="0" step="0.01">
                        </div>
                        <div style="flex:1">
                            <label>المدة (دقيقة)</label>
                            <input type="number" name="duration" class="form-control" value="${service.duration}" min="5" step="5">
                        </div>
                    </div>
                    <div class="form-group">
                         <label>
                            <input type="checkbox" name="is_active" value="1" ${service.is_active ? 'checked' : ''}>
                            الخدمة نشطة
                         </label>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width:100%">تحديث الخدمة</button>
                </form>
            `;
            app.openModal('تعديل الخدمة', formHtml);
        } catch (error) {
            console.error('Error:', error);
        }
    }

    async handleEditSubmit(e, id) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        // Checkbox handling
        data.is_active = formData.get('is_active') ? 1 : 0;

        try {
            await ServicesAPI.update(id, data);
            showNotification('تم تحديث الخدمة بنجاح');
            app.closeModal();
            this.loadServices();
        } catch (error) {
            // Error handling
        }
    }

    async toggleStatus(id) {
        try {
            await ServicesAPI.toggle(id);
            this.loadServices();
        } catch (error) {
            // Error handling
        }
    }

    async deleteService(id) {
        if (confirm('هل أنت متأكد من حذف هذه الخدمة؟')) {
            try {
                await ServicesAPI.delete(id);
                showNotification('تم حذف الخدمة بنجاح');
                this.loadServices();
            } catch (error) {
                // Error handling
            }
        }
    }
}

const servicesManager = new ServicesManager();
window.servicesManager = servicesManager;
