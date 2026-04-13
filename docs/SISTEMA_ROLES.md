# Sistema de Roles - FitZone

## Descripción General

El sistema de FitZone ahora incluye un sistema completo de roles que permite diferenciar entre usuarios regulares y administradores, proporcionando acceso a diferentes funcionalidades según el tipo de cuenta.

## Tipos de Roles

### 👤 Usuario Regular (user)
- Acceso completo al sitio web público
- Puede navegar por planes, productos y ejercicios
- Puede agregar items al carrito de compras
- Puede realizar compras y gestionar pedidos
- Acceso a su perfil personal
- No tiene acceso al panel de administración

### 👨‍💼 Administrador (admin)
- Todos los permisos de usuario regular
- Acceso completo al panel de administración
- Puede gestionar usuarios, planes, productos y pedidos
- Puede ver estadísticas y reportes
- Puede configurar el sistema
- Icono distintivo en el menú de usuario

## Registro de Usuarios

### Proceso de Registro

1. El usuario accede a `register.html`
2. Completa el formulario con sus datos personales
3. **Selecciona el tipo de cuenta** en el campo "Tipo de Cuenta":
   - Usuario Regular
   - Administrador
4. Acepta términos y condiciones
5. El sistema crea la cuenta con el rol seleccionado
6. Redirige automáticamente según el rol:
   - **Usuario Regular** → `index.html` (página principal)
   - **Administrador** → `admin.html` (panel de administración)

### Campos del Formulario de Registro

```javascript
{
    firstName: "Nombre",
    lastName: "Apellido",
    email: "correo@ejemplo.com",
    phone: "1234567890",
    password: "contraseña",
    confirmPassword: "contraseña",
    role: "user" | "admin",  // NUEVO CAMPO
    registeredDate: "2024-03-11T..."
}
```

## Inicio de Sesión

### Proceso de Login

1. El usuario accede a `login.html`
2. Ingresa email y contraseña
3. **Selecciona el rol** con el que desea iniciar sesión:
   - Usuario Regular
   - Administrador
4. El sistema verifica:
   - Credenciales correctas
   - **Rol coincide con el registrado**
5. Si todo es correcto, redirige según el rol:
   - **Usuario Regular** → `index.html`
   - **Administrador** → `admin.html`

### Validación de Roles

El sistema valida que el rol seleccionado en el login coincida con el rol registrado:

```javascript
if (user.role !== selectedRole) {
    showMessage('El rol seleccionado no coincide con tu cuenta', 'error');
    return;
}
```

## Sesión de Usuario

### Datos de Sesión

```javascript
{
    email: "usuario@ejemplo.com",
    name: "Nombre Completo",
    firstName: "Nombre",
    role: "user" | "admin",  // NUEVO CAMPO
    loggedIn: true,
    loginTime: "2024-03-11T..."
}
```

### Almacenamiento

- **localStorage**: Si el usuario marca "Recordarme"
- **sessionStorage**: Si no marca "Recordarme"

## Interfaz de Usuario

### Menú de Usuario

El menú desplegable muestra información diferente según el rol:

#### Usuario Regular
```
👤 [Nombre]
├── Mi Perfil
├── Mis Pedidos
├── Configuración
└── Cerrar Sesión
```

#### Administrador
```
👨‍💼 [Nombre] (Admin)
├── Mi Perfil
├── Mis Pedidos
├── Panel Admin  ← NUEVO
├── Configuración
└── Cerrar Sesión
```

### Indicadores Visuales

- **Icono de Usuario Regular**: 👤
- **Icono de Administrador**: 👨‍💼
- **Texto adicional**: "(Admin)" junto al nombre

## Panel de Administración

### Acceso

- URL: `admin.html`
- Solo accesible para usuarios con `role: "admin"`
- Verificación automática al cargar la página
- Redirección a login si no es administrador

### Verificación de Seguridad

```javascript
checkAuth() {
    const session = JSON.parse(
        localStorage.getItem('fitzone_session') || 
        sessionStorage.getItem('fitzone_session') || 
        '{}'
    );
    
    const isAdmin = session.role === 'admin';
    
    if (!isAdmin) {
        alert('Acceso denegado. Solo administradores pueden acceder.');
        window.location.href = 'login.html';
        return;
    }
}
```

## Funcionalidades por Rol

### Usuario Regular

✅ Navegar por el sitio
✅ Ver planes y productos
✅ Agregar al carrito
✅ Realizar compras
✅ Ver galería y ejercicios
✅ Gestionar perfil personal
❌ Acceder al panel admin
❌ Gestionar otros usuarios
❌ Ver estadísticas del sistema

### Administrador

✅ Todas las funcionalidades de usuario regular
✅ Acceder al panel de administración
✅ Ver dashboard con estadísticas
✅ Gestionar usuarios (CRUD)
✅ Gestionar planes (CRUD)
✅ Gestionar productos (CRUD)
✅ Gestionar pedidos
✅ Gestionar ejercicios
✅ Configurar el sistema
✅ Ver reportes y actividad

## Flujo de Trabajo

### Registro como Usuario Regular

1. Ir a `register.html`
2. Llenar formulario
3. Seleccionar "Usuario Regular"
4. Registrarse
5. → Redirige a `index.html`
6. Navegar y usar el sitio normalmente

### Registro como Administrador

1. Ir a `register.html`
2. Llenar formulario
3. Seleccionar "Administrador"
4. Registrarse
5. → Redirige a `admin.html`
6. Acceso completo al panel de administración

### Cambio de Rol

Para cambiar el rol de un usuario existente:

1. Acceder al panel de administración
2. Ir a "Gestión de Usuarios"
3. Editar el usuario deseado
4. Cambiar el campo `role`
5. Guardar cambios

## Seguridad

### Medidas Implementadas

1. **Verificación en Frontend**
   - Validación de rol en login
   - Verificación de sesión en cada página
   - Redirección automática si no autorizado

2. **Protección de Rutas**
   - Panel admin verifica rol al cargar
   - Mensajes de error claros
   - Redirección a login si no autorizado

3. **Almacenamiento Seguro**
   - Datos en localStorage/sessionStorage
   - Validación en cada operación
   - Cierre de sesión limpia

### Recomendaciones

⚠️ **Nota**: Este es un sistema de autenticación del lado del cliente para propósitos de demostración. En un entorno de producción real, se debe implementar:

- Autenticación del lado del servidor
- Tokens JWT o sesiones seguras
- Encriptación de contraseñas (bcrypt)
- Validación de permisos en el backend
- HTTPS obligatorio
- Rate limiting
- Protección CSRF

## Ejemplos de Uso

### Crear Usuario Administrador

```javascript
const adminUser = {
    id: Date.now(),
    firstName: "Admin",
    lastName: "FitZone",
    email: "admin@fitzone.com",
    phone: "1234567890",
    password: "admin123",
    role: "admin",  // ← Rol de administrador
    registeredDate: new Date().toISOString()
};
```

### Verificar Rol en Código

```javascript
const session = JSON.parse(localStorage.getItem('fitzone_session'));

if (session.role === 'admin') {
    // Mostrar opciones de administrador
    showAdminPanel();
} else {
    // Mostrar opciones de usuario regular
    showUserPanel();
}
```

### Redirigir Según Rol

```javascript
function redirectByRole(role) {
    if (role === 'admin') {
        window.location.href = 'admin.html';
    } else {
        window.location.href = 'index.html';
    }
}
```

## Archivos Modificados

### HTML
- `register.html` - Agregado selector de rol
- `login.html` - Agregado selector de rol

### JavaScript
- `auth.js` - Gestión completa de roles
- `admin.js` - Verificación de rol de administrador

### CSS
- `auth.css` - Estilos para selectores de rol

## Testing

### Casos de Prueba

1. ✅ Registrar usuario regular
2. ✅ Registrar administrador
3. ✅ Login como usuario regular
4. ✅ Login como administrador
5. ✅ Intentar acceder a admin sin permisos
6. ✅ Verificar redirección correcta
7. ✅ Verificar menú de usuario según rol
8. ✅ Cerrar sesión y verificar limpieza

## Soporte

Para cualquier duda o problema con el sistema de roles, consultar:
- `auth.js` - Lógica de autenticación
- `admin.js` - Lógica del panel admin
- Este documento - Documentación completa

---

**Última actualización**: Marzo 2024
**Versión**: 1.0.0
