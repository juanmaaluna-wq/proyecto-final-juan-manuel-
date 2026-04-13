# FitZone Backend

## Arquitectura

```
Frontend (HTML/JS)
       |
       v
Node.js :4000  ←── Proxy + WebSockets (Socket.IO)
       |
       v
Laravel :8000  ←── API REST + Sanctum Auth
       |
       v
MySQL  :3306   ←── Base de datos
```

---

## Requisitos

| Herramienta | Versión mínima |
|-------------|---------------|
| PHP         | 8.2+          |
| Composer    | 2.x           |
| Node.js     | 18+           |
| npm         | 9+            |
| MySQL       | 8.0+          |

---

## Instalación — Laravel

```bash
cd backend/laravel

# 1. Instalar dependencias PHP
composer install

# 2. Copiar variables de entorno
cp .env.example .env

# 3. Generar clave de aplicación
php artisan key:generate

# 4. Configurar base de datos en .env
#    DB_DATABASE=fitzone_db
#    DB_USERNAME=root
#    DB_PASSWORD=tu_password

# 5. Crear la base de datos en MySQL
mysql -u root -p -e "CREATE DATABASE fitzone_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 6. Ejecutar migraciones y seeders
php artisan migrate --seed

# 7. Iniciar servidor Laravel
php artisan serve --port=8000
```

---

## Instalación — Node.js

```bash
cd backend/node

# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno
cp .env.example .env

# 3. Iniciar servidor Node
npm run dev       # desarrollo (nodemon)
npm start         # producción
```

---

## Variables de entorno importantes

### Laravel (.env)
```
DB_DATABASE=fitzone_db
DB_USERNAME=root
DB_PASSWORD=

WOMPI_PUBLIC_KEY=pub_test_...
WOMPI_PRIVATE_KEY=prv_test_...
WOMPI_INTEGRITY_SECRET=test_integrity_...
WOMPI_EVENTS_SECRET=test_events_...
```

### Node.js (.env)
```
PORT=4000
LARAVEL_API_URL=http://localhost:8000/api/v1
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:5500
```

---

## Credenciales por defecto (seeder)

| Campo    | Valor              |
|----------|--------------------|
| Email    | admin@fitzone.com  |
| Password | Admin2024!         |
| Rol      | admin              |

---

## Endpoints principales

### Autenticación
| Método | Ruta                    | Descripción          |
|--------|-------------------------|----------------------|
| POST   | /api/auth/register      | Registro             |
| POST   | /api/auth/login         | Login                |
| POST   | /api/auth/logout        | Logout               |
| GET    | /api/auth/me            | Usuario actual       |

### Público
| Método | Ruta                    | Descripción          |
|--------|-------------------------|----------------------|
| GET    | /api/plans              | Listar planes        |
| GET    | /api/products           | Listar productos     |

### Autenticado
| Método | Ruta                    | Descripción          |
|--------|-------------------------|----------------------|
| GET    | /api/exercises          | Listar ejercicios    |
| GET    | /api/orders             | Mis pedidos          |
| POST   | /api/orders             | Crear pedido         |
| POST   | /api/payments/initiate  | Iniciar pago Wompi   |

### Admin
| Método | Ruta                    | Descripción          |
|--------|-------------------------|----------------------|
| GET    | /api/admin/stats        | Dashboard stats      |
| GET    | /api/admin/users        | Listar usuarios      |
| GET    | /api/admin/orders       | Todos los pedidos    |

---

## WebSockets (Socket.IO)

Conectar desde el frontend:

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000');

// Identificarse tras login
socket.emit('identify', userId);

// Escuchar notificaciones
socket.on('order:updated', (data) => {
    console.log('Pedido actualizado:', data);
});

socket.on('payment:approved', (data) => {
    console.log('Pago aprobado:', data);
});

// Solo admins
socket.on('admin:new_user', (data) => {
    console.log('Nuevo usuario:', data);
});
```

---

## Webhook Wompi

Configurar en el dashboard de Wompi:

```
URL: http://tu-dominio.com/api/payments/webhook
```

En desarrollo usar [ngrok](https://ngrok.com):

```bash
ngrok http 4000
# Copiar la URL https://xxxx.ngrok.io/api/payments/webhook
```
