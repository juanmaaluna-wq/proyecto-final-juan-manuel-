// Sistema de Administración FitZone
class AdminPanel {
    constructor() {
        this.currentSection = 'dashboard';
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.loadData();
        this.animateCounters();
    }

    checkAuth() {
        // Verificar si el usuario es administrador
        const session = JSON.parse(
            localStorage.getItem('fitzone_session') || 
            sessionStorage.getItem('fitzone_session') || 
            '{}'
        );
        
        const isAdmin = session.role === 'admin';
        
        if (!isAdmin) {
            // Redirigir al login si no es admin
            alert('Acceso denegado. Solo administradores pueden acceder a este panel.');
            window.location.href = 'login.html';
            return;
        }
        
        // Actualizar nombre del administrador en el header
        const adminNameElement = document.querySelector('.admin-name');
        if (adminNameElement && session.firstName) {
            adminNameElement.textContent = session.firstName;
        }
    }

    bindEvents() {
        // Navegación del sidebar
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.showSection(section);
            });
        });

        // Toggle sidebar
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                document.querySelector('.admin-sidebar').classList.toggle('collapsed');
            });
        }

        // Mobile menu
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        if (mobileMenuBtn) {
            mobileMenuBtn.addEventListener('click', () => {
                document.querySelector('.admin-sidebar').classList.toggle('mobile-open');
            });
        }

        // Cerrar sesión
        const logoutBtn = document.getElementById('adminLogout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
                    sessionStorage.removeItem('fitzone_session');
                    window.location.href = 'login.html';
                }
            });
        }

        // Botones de agregar
        this.bindAddButtons();

        // Filtros de pedidos
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filterOrders(btn.dataset.filter);
            });
        });

        // Modal
        const modalClose = document.getElementById('modalClose');
        if (modalClose) {
            modalClose.addEventListener('click', () => this.closeModal());
        }

        // Cerrar modal al hacer clic fuera
        const modal = document.getElementById('adminModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeModal();
            });
        }

        // Búsqueda
        const searchInput = document.getElementById('adminSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.search(e.target.value);
            });
        }
    }

    bindAddButtons() {
        const buttons = {
            'addUserBtn': () => this.showAddUserModal(),
            'addPlanBtn': () => this.showAddPlanModal(),
            'addProductBtn': () => this.showAddProductModal(),
            'addExerciseBtn': () => this.showAddExerciseModal()
        };

        Object.entries(buttons).forEach(([id, handler]) => {
            const btn = document.getElementById(id);
            if (btn) btn.addEventListener('click', handler);
        });
    }

    showSection(sectionId) {
        // Ocultar todas las secciones
        document.querySelectorAll('.admin-section').forEach(section => {
            section.classList.remove('active');
        });

        // Mostrar la sección seleccionada
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.add('active');
        }

        // Actualizar navegación
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionId}"]`)?.classList.add('active');

        // Actualizar título
        const titles = {
            'dashboard': 'Dashboard',
            'users': 'Gestión de Usuarios',
            'plans': 'Gestión de Planes',
            'products': 'Gestión de Productos',
            'orders': 'Gestión de Pedidos',
            'exercises': 'Gestión de Ejercicios',
            'settings': 'Configuración'
        };
        document.getElementById('pageTitle').textContent = titles[sectionId] || 'Dashboard';

        this.currentSection = sectionId;

        // Cerrar sidebar en móvil
        if (window.innerWidth <= 768) {
            document.querySelector('.admin-sidebar').classList.remove('mobile-open');
        }
    }

    loadData() {
        this.loadUsers();
        this.loadProducts();
        this.loadOrders();
    }

    loadUsers() {
        const users = JSON.parse(localStorage.getItem('fitzone_users') || '[]');
        const tbody = document.getElementById('usersTableBody');
        
        if (!tbody) return;

        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">No hay usuarios registrados</td></tr>';
            return;
        }

        tbody.innerHTML = users.map((user, index) => `
            <tr>
                <td>#${index + 1}</td>
                <td>${user.firstName} ${user.lastName}</td>
                <td>${user.email}</td>
                <td><span class="badge badge--${user.role === 'admin' ? 'purple' : 'blue'}">${user.role === 'admin' ? 'Admin' : 'Usuario'}</span></td>
                <td><span class="status-badge active">Activo</span></td>
                <td>${new Date(user.registeredDate).toLocaleDateString()}</td>
                <td>
                    <button class="btn-action btn-action--view" onclick="admin.viewUser('${user.id}')">Ver</button>
                    <button class="btn-action btn-action--edit" onclick="admin.editUser('${user.id}')">Editar</button>
                    <button class="btn-action btn-action--delete" onclick="admin.deleteUser('${user.id}')">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    loadProducts() {
        const products = [
            { id: 1, name: 'Proteína Whey Premium', category: 'Suplementos', price: 45.99, stock: 50, status: 'active', image: 'https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?w=100' },
            { id: 2, name: 'Creatina Monohidrato', category: 'Suplementos', price: 29.99, stock: 35, status: 'active', image: 'https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?w=100' },
            { id: 3, name: 'Guantes de Entrenamiento', category: 'Accesorios', price: 19.99, stock: 20, status: 'active', image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=100' },
            { id: 4, name: 'Colchoneta Yoga Premium', category: 'Equipamiento', price: 34.99, stock: 15, status: 'active', image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=100' },
            { id: 5, name: 'Bandas de Resistencia', category: 'Equipamiento', price: 24.99, stock: 0, status: 'inactive', image: 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=100' }
        ];

        const tbody = document.getElementById('productsTableBody');
        if (!tbody) return;

        tbody.innerHTML = products.map(product => `
            <tr>
                <td><img src="${product.image}" alt="${product.name}" class="product-img"></td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>$${product.price}</td>
                <td>${product.stock > 0 ? product.stock : '<span style="color: #dc3545;">Agotado</span>'}</td>
                <td><span class="status-badge ${product.status}">${product.status === 'active' ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                    <button class="btn-action btn-action--edit" onclick="admin.editProduct(${product.id})">Editar</button>
                    <button class="btn-action btn-action--delete" onclick="admin.deleteProduct(${product.id})">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    loadOrders() {
        const orders = [
            { id: 'ORD-001', customer: 'Juan Pérez', products: 'Proteína Whey, Creatina', total: 75.98, status: 'completed', date: '2024-03-10' },
            { id: 'ORD-002', customer: 'María García', products: 'Guantes, Colchoneta', total: 54.98, status: 'pending', date: '2024-03-11' },
            { id: 'ORD-003', customer: 'Carlos López', products: 'Bandas de Resistencia', total: 24.99, status: 'pending', date: '2024-03-11' },
            { id: 'ORD-004', customer: 'Ana Martínez', products: 'Proteína Whey', total: 45.99, status: 'completed', date: '2024-03-09' },
            { id: 'ORD-005', customer: 'Luis Rodríguez', products: 'Creatina, BCAA', total: 64.98, status: 'cancelled', date: '2024-03-08' }
        ];

        const tbody = document.getElementById('ordersTableBody');
        if (!tbody) return;

        tbody.innerHTML = orders.map(order => {
            const statusText = {
                'completed': 'Completado',
                'pending': 'Pendiente',
                'cancelled': 'Cancelado'
            };

            return `
                <tr data-status="${order.status}">
                    <td><strong>${order.id}</strong></td>
                    <td>${order.customer}</td>
                    <td>${order.products}</td>
                    <td><strong>$${order.total}</strong></td>
                    <td><span class="status-badge ${order.status}">${statusText[order.status]}</span></td>
                    <td>${new Date(order.date).toLocaleDateString()}</td>
                    <td>
                        <button class="btn-action btn-action--view" onclick="admin.viewOrder('${order.id}')">Ver</button>
                        ${order.status === 'pending' ? `<button class="btn-action btn-action--edit" onclick="admin.completeOrder('${order.id}')">Completar</button>` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    filterOrders(filter) {
        const rows = document.querySelectorAll('#ordersTableBody tr');
        rows.forEach(row => {
            if (filter === 'all') {
                row.style.display = '';
            } else {
                const status = row.dataset.status;
                row.style.display = status === filter ? '' : 'none';
            }
        });
    }

    animateCounters() {
        const counters = document.querySelectorAll('[data-count]');
        counters.forEach(counter => {
            const target = parseInt(counter.dataset.count);
            const duration = 2000;
            const increment = target / (duration / 16);
            let current = 0;

            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                }
                counter.textContent = Math.floor(current);
            }, 16);
        });
    }

    // Modales
    showAddUserModal() {
        const modalBody = document.getElementById('modalBody');
        document.getElementById('modalTitle').textContent = 'Agregar Usuario';
        
        modalBody.innerHTML = `
            <form id="addUserForm" class="settings-form">
                <div class="form-group">
                    <label>Nombre</label>
                    <input type="text" class="form-control" name="firstName" required>
                </div>
                <div class="form-group">
                    <label>Apellido</label>
                    <input type="text" class="form-control" name="lastName" required>
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" class="form-control" name="email" required>
                </div>
                <div class="form-group">
                    <label>Teléfono</label>
                    <input type="tel" class="form-control" name="phone" required>
                </div>
                <div class="form-group">
                    <label>Plan</label>
                    <select class="form-control" name="plan">
                        <option value="basico">Básico</option>
                        <option value="premium">Premium</option>
                        <option value="elite">Elite</option>
                    </select>
                </div>
                <button type="submit" class="btn-primary">Agregar Usuario</button>
            </form>
        `;

        document.getElementById('addUserForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addUser(new FormData(e.target));
        });

        this.openModal();
    }

    showAddPlanModal() {
        const modalBody = document.getElementById('modalBody');
        document.getElementById('modalTitle').textContent = 'Crear Plan';
        
        modalBody.innerHTML = `
            <form id="addPlanForm" class="settings-form">
                <div class="form-group">
                    <label>Nombre del Plan</label>
                    <input type="text" class="form-control" name="name" required>
                </div>
                <div class="form-group">
                    <label>Precio Mensual</label>
                    <input type="number" class="form-control" name="price" step="0.01" required>
                </div>
                <div class="form-group">
                    <label>Descripción</label>
                    <textarea class="form-control" name="description" rows="3" required></textarea>
                </div>
                <div class="form-group">
                    <label>Características (una por línea)</label>
                    <textarea class="form-control" name="features" rows="5" required></textarea>
                </div>
                <button type="submit" class="btn-primary">Crear Plan</button>
            </form>
        `;

        document.getElementById('addPlanForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addPlan(new FormData(e.target));
        });

        this.openModal();
    }

    showAddProductModal() {
        const modalBody = document.getElementById('modalBody');
        document.getElementById('modalTitle').textContent = 'Agregar Producto';
        
        modalBody.innerHTML = `
            <form id="addProductForm" class="settings-form">
                <div class="form-group">
                    <label>Nombre del Producto</label>
                    <input type="text" class="form-control" name="name" required>
                </div>
                <div class="form-group">
                    <label>Categoría</label>
                    <select class="form-control" name="category">
                        <option value="supplements">Suplementos</option>
                        <option value="accessories">Accesorios</option>
                        <option value="equipment">Equipamiento</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Precio</label>
                    <input type="number" class="form-control" name="price" step="0.01" required>
                </div>
                <div class="form-group">
                    <label>Stock</label>
                    <input type="number" class="form-control" name="stock" required>
                </div>
                <div class="form-group">
                    <label>Descripción</label>
                    <textarea class="form-control" name="description" rows="3" required></textarea>
                </div>
                <div class="form-group">
                    <label>URL de Imagen</label>
                    <input type="url" class="form-control" name="image" required>
                </div>
                <button type="submit" class="btn-primary">Agregar Producto</button>
            </form>
        `;

        document.getElementById('addProductForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProduct(new FormData(e.target));
        });

        this.openModal();
    }

    showAddExerciseModal() {
        const modalBody = document.getElementById('modalBody');
        document.getElementById('modalTitle').textContent = 'Agregar Ejercicio';
        
        modalBody.innerHTML = `
            <form id="addExerciseForm" class="settings-form">
                <div class="form-group">
                    <label>Nombre del Ejercicio</label>
                    <input type="text" class="form-control" name="name" required>
                </div>
                <div class="form-group">
                    <label>Nivel</label>
                    <select class="form-control" name="level">
                        <option value="beginner">Principiante</option>
                        <option value="intermediate">Intermedio</option>
                        <option value="advanced">Avanzado</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Grupo Muscular</label>
                    <input type="text" class="form-control" name="muscle" placeholder="Ej: Piernas, Pecho, Espalda" required>
                </div>
                <div class="form-group">
                    <label>Series x Repeticiones</label>
                    <input type="text" class="form-control" name="reps" placeholder="Ej: 3 series x 12 reps" required>
                </div>
                <div class="form-group">
                    <label>Descripción</label>
                    <textarea class="form-control" name="description" rows="3" required></textarea>
                </div>
                <div class="form-group">
                    <label>URL de Imagen</label>
                    <input type="url" class="form-control" name="image" required>
                </div>
                <button type="submit" class="btn-primary">Agregar Ejercicio</button>
            </form>
        `;

        document.getElementById('addExerciseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExercise(new FormData(e.target));
        });

        this.openModal();
    }

    // Acciones CRUD
    addUser(formData) {
        const users = JSON.parse(localStorage.getItem('fitzone_users') || '[]');
        const newUser = {
            id: Date.now().toString(),
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            plan: formData.get('plan'),
            registeredDate: new Date().toISOString()
        };
        
        users.push(newUser);
        localStorage.setItem('fitzone_users', JSON.stringify(users));
        
        this.closeModal();
        this.loadUsers();
        this.showToast('Usuario agregado exitosamente', 'success');
    }

    addProduct(formData) {
        this.closeModal();
        this.showToast('Producto agregado exitosamente', 'success');
        setTimeout(() => this.loadProducts(), 500);
    }

    addPlan(formData) {
        this.closeModal();
        this.showToast('Plan creado exitosamente', 'success');
    }

    addExercise(formData) {
        this.closeModal();
        this.showToast('Ejercicio agregado exitosamente', 'success');
    }

    deleteUser(userId) {
        if (confirm('¿Estás seguro de que quieres eliminar este usuario?')) {
            let users = JSON.parse(localStorage.getItem('fitzone_users') || '[]');
            users = users.filter(u => u.id !== userId);
            localStorage.setItem('fitzone_users', JSON.stringify(users));
            this.loadUsers();
            this.showToast('Usuario eliminado', 'info');
        }
    }

    deleteProduct(productId) {
        if (confirm('¿Estás seguro de que quieres eliminar este producto?')) {
            this.showToast('Producto eliminado', 'info');
            setTimeout(() => this.loadProducts(), 500);
        }
    }

    viewUser(userId) {
        this.showToast('Abriendo perfil de usuario...', 'info');
    }

    editUser(userId) {
        this.showToast('Abriendo editor de usuario...', 'info');
    }

    editProduct(productId) {
        this.showToast('Abriendo editor de producto...', 'info');
    }

    viewOrder(orderId) {
        this.showToast('Abriendo detalles del pedido...', 'info');
    }

    completeOrder(orderId) {
        if (confirm('¿Marcar este pedido como completado?')) {
            this.showToast('Pedido completado', 'success');
            setTimeout(() => this.loadOrders(), 500);
        }
    }

    search(query) {
        // Implementar búsqueda según la sección actual
        console.log('Buscando:', query);
    }

    openModal() {
        document.getElementById('adminModal').classList.add('show');
    }

    closeModal() {
        document.getElementById('adminModal').classList.remove('show');
    }

    showToast(message, type) {
        if (typeof window.showToast === 'function') {
            window.showToast(message, type);
        } else {
            alert(message);
        }
    }
}

// Inicializar panel de administración
document.addEventListener('DOMContentLoaded', function() {
    window.admin = new AdminPanel();
});
