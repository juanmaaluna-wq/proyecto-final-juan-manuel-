/**
 * server.js — FitZone Node.js Server
 *
 * Responsabilidades:
 *  1. Proxy hacia la API Laravel (reenvía peticiones del frontend)
 *  2. WebSockets con Socket.IO (notificaciones en tiempo real)
 *  3. Rate limiting y seguridad básica
 */

require('dotenv').config();

const express    = require('express');
const http       = require('http');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const { Server } = require('socket.io');
const axios      = require('axios');

const app    = express();
const server = http.createServer(app);

const PORT           = process.env.PORT || 4000;
const LARAVEL_API    = process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',');

// ─── MIDDLEWARES ─────────────────────────────────────────────────────────────

app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan('dev'));
app.use(express.json());

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error(`CORS bloqueado para: ${origin}`));
        }
    },
    credentials: true,
}));

// Rate limiting global
app.use(rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 200,
    message: { error: 'Demasiadas solicitudes. Intenta más tarde.' },
}));

// Rate limiting estricto para auth
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { error: 'Demasiados intentos de autenticación.' },
});

// ─── SOCKET.IO ───────────────────────────────────────────────────────────────

const io = new Server(server, {
    cors: {
        origin: ALLOWED_ORIGINS,
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

// Mapa de usuarios conectados: userId → socketId
const connectedUsers = new Map();

io.on('connection', (socket) => {
    console.log(`[WS] Cliente conectado: ${socket.id}`);

    // El cliente se identifica con su userId
    socket.on('identify', (userId) => {
        connectedUsers.set(String(userId), socket.id);
        console.log(`[WS] Usuario ${userId} identificado → socket ${socket.id}`);
    });

    socket.on('disconnect', () => {
        for (const [userId, sid] of connectedUsers.entries()) {
            if (sid === socket.id) {
                connectedUsers.delete(userId);
                break;
            }
        }
        console.log(`[WS] Cliente desconectado: ${socket.id}`);
    });
});

/**
 * Enviar notificación a un usuario específico
 */
function notifyUser(userId, event, data) {
    const socketId = connectedUsers.get(String(userId));
    if (socketId) {
        io.to(socketId).emit(event, data);
    }
}

/**
 * Broadcast a todos los admins conectados
 */
function notifyAdmins(event, data) {
    io.emit(`admin:${event}`, data);
}

// ─── PROXY HELPER ────────────────────────────────────────────────────────────

/**
 * Reenvía una petición al API de Laravel y devuelve la respuesta.
 */
async function proxyToLaravel(req, res, path, method = null) {
    try {
        const response = await axios({
            method: method || req.method,
            url:    `${LARAVEL_API}${path}`,
            data:   req.body,
            params: req.query,
            headers: {
                'Content-Type':  'application/json',
                'Accept':        'application/json',
                // Reenviar token de autenticación si existe
                ...(req.headers.authorization
                    ? { Authorization: req.headers.authorization }
                    : {}),
            },
            validateStatus: () => true, // No lanzar error en 4xx/5xx
        });

        return res.status(response.status).json(response.data);
    } catch (err) {
        console.error(`[Proxy] Error → ${LARAVEL_API}${path}:`, err.message);
        return res.status(502).json({ error: 'Error de conexión con el servidor principal.' });
    }
}

// ─── RUTAS DE AUTENTICACIÓN ───────────────────────────────────────────────────

app.post('/api/auth/register', authLimiter, async (req, res) => {
    const response = await axios({
        method: 'POST',
        url:    `${LARAVEL_API}/register`,
        data:   req.body,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        validateStatus: () => true,
    });

    // Notificar a admins sobre nuevo registro
    if (response.status === 201) {
        notifyAdmins('new_user', {
            message: `Nuevo usuario registrado: ${req.body.email}`,
            time:    new Date().toISOString(),
        });
    }

    return res.status(response.status).json(response.data);
});

app.post('/api/auth/login',  authLimiter, (req, res) => proxyToLaravel(req, res, '/login'));
app.post('/api/auth/logout', (req, res) => proxyToLaravel(req, res, '/logout'));
app.get('/api/auth/me',      (req, res) => proxyToLaravel(req, res, '/me'));

// ─── RUTAS PÚBLICAS ───────────────────────────────────────────────────────────

app.get('/api/plans',              (req, res) => proxyToLaravel(req, res, '/plans'));
app.get('/api/plans/:id',          (req, res) => proxyToLaravel(req, res, `/plans/${req.params.id}`));

app.get('/api/products',           (req, res) => proxyToLaravel(req, res, '/products'));
app.get('/api/products/:id',       (req, res) => proxyToLaravel(req, res, `/products/${req.params.id}`));
app.get('/api/products/category/:cat', (req, res) => proxyToLaravel(req, res, `/products/category/${req.params.cat}`));

// ─── RUTAS PROTEGIDAS (requieren token) ──────────────────────────────────────

app.get('/api/exercises',          (req, res) => proxyToLaravel(req, res, '/exercises'));
app.get('/api/exercises/:id',      (req, res) => proxyToLaravel(req, res, `/exercises/${req.params.id}`));

app.get('/api/orders',             (req, res) => proxyToLaravel(req, res, '/orders'));
app.post('/api/orders',            (req, res) => proxyToLaravel(req, res, '/orders'));
app.get('/api/orders/:id',         (req, res) => proxyToLaravel(req, res, `/orders/${req.params.id}`));

// ─── PAGOS ────────────────────────────────────────────────────────────────────

app.post('/api/payments/initiate', async (req, res) => {
    const response = await axios({
        method: 'POST',
        url:    `${LARAVEL_API}/payments/initiate`,
        data:   req.body,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}),
        },
        validateStatus: () => true,
    });

    return res.status(response.status).json(response.data);
});

app.get('/api/payments/:reference/status', (req, res) =>
    proxyToLaravel(req, res, `/payments/${req.params.reference}/status`)
);

// Webhook de Wompi — reenviar a Laravel y emitir evento WS
app.post('/api/payments/webhook', async (req, res) => {
    const response = await axios({
        method: 'POST',
        url:    `${LARAVEL_API}/payments/webhook`,
        data:   req.body,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        validateStatus: () => true,
    });

    // Emitir evento en tiempo real si la transacción fue actualizada
    const tx = req.body?.data?.transaction;
    if (tx) {
        const event = `payment:${tx.status?.toLowerCase()}`;
        io.emit(event, { reference: tx.reference, status: tx.status, id: tx.id });
        console.log(`[WS] Emitido: ${event} → ref: ${tx.reference}`);
    }

    return res.status(response.status).json(response.data);
});

// ─── RUTAS ADMIN ──────────────────────────────────────────────────────────────

app.get('/api/admin/stats',        (req, res) => proxyToLaravel(req, res, '/admin/stats'));
app.get('/api/admin/users',        (req, res) => proxyToLaravel(req, res, '/admin/users'));
app.put('/api/admin/users/:id',    (req, res) => proxyToLaravel(req, res, `/admin/users/${req.params.id}`));
app.delete('/api/admin/users/:id', (req, res) => proxyToLaravel(req, res, `/admin/users/${req.params.id}`));

app.post('/api/admin/plans',       (req, res) => proxyToLaravel(req, res, '/admin/plans'));
app.put('/api/admin/plans/:id',    (req, res) => proxyToLaravel(req, res, `/admin/plans/${req.params.id}`));
app.delete('/api/admin/plans/:id', (req, res) => proxyToLaravel(req, res, `/admin/plans/${req.params.id}`));

app.post('/api/admin/products',       (req, res) => proxyToLaravel(req, res, '/admin/products'));
app.put('/api/admin/products/:id',    (req, res) => proxyToLaravel(req, res, `/admin/products/${req.params.id}`));
app.delete('/api/admin/products/:id', (req, res) => proxyToLaravel(req, res, `/admin/products/${req.params.id}`));

app.get('/api/admin/orders',          (req, res) => proxyToLaravel(req, res, '/admin/orders'));
app.put('/api/admin/orders/:id',      async (req, res) => {
    const response = await axios({
        method: 'PUT',
        url:    `${LARAVEL_API}/admin/orders/${req.params.id}`,
        data:   req.body,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}),
        },
        validateStatus: () => true,
    });

    // Notificar al usuario dueño del pedido
    if (response.status === 200 && response.data?.user_id) {
        notifyUser(response.data.user_id, 'order:updated', {
            orderId:   req.params.id,
            status:    response.data.status,
            reference: response.data.reference,
        });
    }

    return res.status(response.status).json(response.data);
});

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
    res.json({
        status:    'ok',
        server:    'FitZone Node.js',
        timestamp: new Date().toISOString(),
        laravel:   LARAVEL_API,
        connected_users: connectedUsers.size,
    });
});

// ─── 404 ──────────────────────────────────────────────────────────────────────

app.use((req, res) => {
    res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.path}` });
});

// ─── INICIAR SERVIDOR ─────────────────────────────────────────────────────────

server.listen(PORT, () => {
    console.log(`\n  FitZone Node.js Server`);
    console.log(`  HTTP  → http://localhost:${PORT}`);
    console.log(`  WS    → ws://localhost:${PORT}`);
    console.log(`  Proxy → ${LARAVEL_API}\n`);
});
