// تكوين الـ API
const API_BASE_URL = 'http://localhost:3000/api';

// أداة helper لإجراء طلبات HTTP
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'حدث خطأ في الطلب');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        showNotification(error.message, 'error');
        throw error;
    }
}

// API للمرضى
const PatientsAPI = {
    getAll: () => apiRequest('/patients'),
    getById: (id) => apiRequest(`/patients/${id}`),
    search: (query) => apiRequest(`/patients/search/${query}`),
    create: (data) => apiRequest('/patients', {
        method: 'POST',
        body: JSON.stringify(data)
    }),
    update: (id, data) => apiRequest(`/patients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    }),
    delete: (id) => apiRequest(`/patients/${id}`, {
        method: 'DELETE'
    })
};

// API للمواعيد
const AppointmentsAPI = {
    getAll: () => apiRequest('/appointments'),
    getByDate: (date) => apiRequest(`/appointments/date/${date}`),
    getByPatient: (patientId) => apiRequest(`/appointments/patient/${patientId}`),
    getByStatus: (status) => apiRequest(`/appointments/status/${status}`),
    create: (data) => apiRequest('/appointments', {
        method: 'POST',
        body: JSON.stringify(data)
    }),
    update: (id, data) => apiRequest(`/appointments/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    }),
    updateStatus: (id, status) => apiRequest(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
    }),
    delete: (id) => apiRequest(`/appointments/${id}`, {
        method: 'DELETE'
    })
};

// API للخدمات
const ServicesAPI = {
    getAll: () => apiRequest('/services'),
    getActive: () => apiRequest('/services/active'),
    getById: (id) => apiRequest(`/services/${id}`),
    create: (data) => apiRequest('/services', {
        method: 'POST',
        body: JSON.stringify(data)
    }),
    update: (id, data) => apiRequest(`/services/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    }),
    toggle: (id) => apiRequest(`/services/${id}/toggle`, {
        method: 'PATCH'
    }),
    delete: (id) => apiRequest(`/services/${id}`, {
        method: 'DELETE'
    })
};

// API للزيارات
const VisitsAPI = {
    getAll: () => apiRequest('/visits'),
    getByPatient: (patientId) => apiRequest(`/visits/patient/${patientId}`),
    getById: (id) => apiRequest(`/visits/${id}`),
    create: (data) => apiRequest('/visits', {
        method: 'POST',
        body: JSON.stringify(data)
    }),
    update: (id, data) => apiRequest(`/visits/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    }),
    delete: (id) => apiRequest(`/visits/${id}`, {
        method: 'DELETE'
    }),
    getStats: () => apiRequest('/visits/stats/summary')
};

// API للوحة التحكم
const DashboardAPI = {
    getStats: () => apiRequest('/dashboard')
};

// دالة لإظهار الإشعارات
function showNotification(message, type = 'success') {
    // إنشاء عنصر الإشعار
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? '#4facfe' : '#f5576c'};
        color: white;
        padding: 1rem 2rem;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        z-index: 10000;
        animation: slideDown 0.3s ease;
        font-family: 'Cairo', sans-serif;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    // إزالة الإشعار بعد 3 ثوان
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// إضافة الأنيميشن للإشعارات
if (!document.querySelector('#notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        @keyframes slideDown {
            from {
                opacity: 0;
                transform: translate(-50%, -100%);
            }
            to {
                opacity: 1;
                transform: translate(-50%, 0);
            }
        }
        @keyframes slideUp {
            from {
                opacity: 1;
                transform: translate(-50%, 0);
            }
            to {
                opacity: 0;
                transform: translate(-50%, -100%);
            }
        }
    `;
    document.head.appendChild(style);
}
