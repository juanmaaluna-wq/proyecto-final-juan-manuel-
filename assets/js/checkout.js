/**
 * checkout.js — FitZone
 * Integración con Wompi (modo sandbox / pruebas)
 *
 * CONFIGURACIÓN:
 *   - Reemplaza WOMPI_PUBLIC_KEY con tu llave pública de sandbox (pub_test_...)
 *   - Reemplaza WOMPI_INTEGRITY_SECRET con tu secreto de integridad de sandbox
 *   - Ambas se obtienen en https://comercios.wompi.co → Desarrolladores
 *
 * NOTA DE SEGURIDAD:
 *   En producción, la firma de integridad (SHA-256) debe generarse en el servidor
 *   para no exponer el secreto en el frontend. Aquí se genera en el cliente
 *   únicamente porque es un entorno de pruebas/demo.
 */

// ─── CONFIGURACIÓN WOMPI SANDBOX ────────────────────────────────────────────
const WOMPI_PUBLIC_KEY      = 'pub_test_REEMPLAZA_CON_TU_LLAVE_PUBLICA';
const WOMPI_INTEGRITY_SECRET = 'test_integrity_REEMPLAZA_CON_TU_SECRETO';
const WOMPI_CURRENCY         = 'COP';   // Cambiar a 'USD' si usas Wompi Panamá
// ─────────────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async function () {

    // 1. Verificar sesión
    const session = JSON.parse(
        localStorage.getItem('fitzone_session') ||
        sessionStorage.getItem('fitzone_session') || 'null'
    );

    // 2. Cargar carrito
    const cartItems = JSON.parse(localStorage.getItem('fitzone_cart') || '[]');

    if (!cartItems.length) {
        window.location.href = '../index.html';
        return;
    }

    // 3. Pre-llenar datos del comprador si hay sesión
    if (session) {
        const users = JSON.parse(localStorage.getItem('fitzone_users') || '[]');
        const user  = users.find(u => u.email === session.email);
        if (user) {
            document.getElementById('buyerName').value  = `${user.firstName} ${user.lastName}`;
            document.getElementById('buyerEmail').value = user.email;
            document.getElementById('buyerPhone').value = user.phone || '';
        }
    }

    // 4. Renderizar resumen
    renderSummary(cartItems);

    // 5. Calcular total
    const totalUSD   = calcTotal(cartItems);
    const totalCents = Math.round(totalUSD * 100);   // Wompi usa centavos

    // 6. Generar referencia única
    const reference = generateReference();

    // 7. Generar firma de integridad (SHA-256)
    const signature = await generateSignature(reference, totalCents, WOMPI_CURRENCY, WOMPI_INTEGRITY_SECRET);

    // 8. Escuchar cambios en el formulario para actualizar el botón de Wompi
    const formFields = ['buyerName', 'buyerEmail', 'buyerPhone', 'buyerDoc'];
    formFields.forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            renderWompiButton(reference, totalCents, signature, session);
        });
    });

    // 9. Renderizar botón de Wompi
    renderWompiButton(reference, totalCents, signature, session);

    // 10. Verificar si venimos de una redirección de Wompi
    checkRedirectResult();
});

// ─── RESUMEN DEL PEDIDO ──────────────────────────────────────────────────────

function renderSummary(items) {
    const container = document.getElementById('summaryItems');
    let subtotal = 0;

    container.innerHTML = items.map(item => {
        const lineTotal = item.price * item.quantity;
        subtotal += lineTotal;
        const typeLabel = item.type === 'plan' ? '/mes' : '';
        return `
            <div class="summary-item">
                <div>
                    <p class="summary-item__name">${item.name}</p>
                    <p class="summary-item__qty">Cantidad: ${item.quantity}${typeLabel}</p>
                </div>
                <span class="summary-item__price">$${lineTotal.toFixed(2)}</span>
            </div>
        `;
    }).join('');

    document.getElementById('summarySubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('summaryTotal').textContent    = `$${subtotal.toFixed(2)}`;
}

function calcTotal(items) {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// ─── REFERENCIA ÚNICA ────────────────────────────────────────────────────────

function generateReference() {
    const ts     = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `FZ-${ts}-${random}`;
}

// ─── FIRMA DE INTEGRIDAD SHA-256 ─────────────────────────────────────────────

async function generateSignature(reference, amountInCents, currency, secret) {
    const text    = `${reference}${amountInCents}${currency}${secret}`;
    const encoded = new TextEncoder().encode(text);
    const buffer  = await crypto.subtle.digest('SHA-256', encoded);
    const bytes   = Array.from(new Uint8Array(buffer));
    return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ─── VALIDACIÓN DEL FORMULARIO ───────────────────────────────────────────────

function validateForm() {
    let valid = true;

    const fields = [
        { id: 'buyerName',  errId: 'errName',  label: 'El nombre es requerido' },
        { id: 'buyerEmail', errId: 'errEmail', label: 'El correo es requerido', isEmail: true },
        { id: 'buyerPhone', errId: 'errPhone', label: 'El teléfono es requerido' },
        { id: 'buyerDoc',   errId: 'errDoc',   label: 'El documento es requerido' },
    ];

    fields.forEach(f => {
        const input = document.getElementById(f.id);
        const err   = document.getElementById(f.errId);
        const val   = input.value.trim();

        if (!val) {
            err.textContent = f.label;
            input.classList.add('input-error');
            valid = false;
        } else if (f.isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
            err.textContent = 'Ingresa un correo válido';
            input.classList.add('input-error');
            valid = false;
        } else {
            err.textContent = '';
            input.classList.remove('input-error');
        }
    });

    return valid;
}

// ─── BOTÓN WOMPI (Widget programático) ───────────────────────────────────────

function renderWompiButton(reference, amountInCents, signature, session) {
    const container = document.getElementById('wompiButtonContainer');
    container.innerHTML = '';

    // URL de redirección tras el pago
    const redirectUrl = `${window.location.origin}${window.location.pathname}?ref=${reference}`;

    // Datos del comprador (si están disponibles)
    const name  = document.getElementById('buyerName').value.trim();
    const email = document.getElementById('buyerEmail').value.trim();
    const phone = document.getElementById('buyerPhone').value.trim();

    // Crear instancia del widget de Wompi
    const checkout = new WidgetCheckout({
        currency:      WOMPI_CURRENCY,
        amountInCents: amountInCents,
        reference:     reference,
        publicKey:     WOMPI_PUBLIC_KEY,
        redirectUrl:   redirectUrl,
        'signature:integrity': signature,
        customerData: {
            email:       email || undefined,
            fullName:    name  || undefined,
            phoneNumber: phone || undefined,
            phoneNumberPrefix: '+57',
        }
    });

    // Botón personalizado con estilo FitZone
    const btn = document.createElement('button');
    btn.type      = 'button';
    btn.id        = 'payBtn';
    btn.className = 'pay-btn';
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
            <line x1="1" y1="10" x2="23" y2="10"/>
        </svg>
        Pagar ahora
    `;

    btn.addEventListener('click', function () {
        if (!validateForm()) return;

        checkout.open(function (result) {
            const tx = result.transaction;
            showResult(tx, reference);
        });
    });

    container.appendChild(btn);

    // Inyectar estilos del botón si no existen
    if (!document.getElementById('payBtnStyle')) {
        const style = document.createElement('style');
        style.id = 'payBtnStyle';
        style.textContent = `
            .pay-btn {
                width: 100%;
                background: linear-gradient(135deg, #ff6b35 0%, #e55a2b 100%);
                color: white;
                border: none;
                padding: 16px 24px;
                border-radius: 10px;
                font-size: 16px;
                font-weight: 700;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                transition: all .25s ease;
                box-shadow: 0 4px 15px rgba(255,107,53,.35);
                letter-spacing: .3px;
            }
            .pay-btn svg { width: 20px; height: 20px; }
            .pay-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 25px rgba(255,107,53,.45);
            }
            .pay-btn:active { transform: translateY(0); }
        `;
        document.head.appendChild(style);
    }
}

// ─── RESULTADO DEL PAGO ───────────────────────────────────────────────────────

function showResult(transaction, reference) {
    const screen  = document.getElementById('resultScreen');
    const icon    = document.getElementById('resultIcon');
    const title   = document.getElementById('resultTitle');
    const message = document.getElementById('resultMessage');
    const refEl   = document.getElementById('resultRef');
    const retry   = document.getElementById('resultRetry');

    refEl.textContent = reference;

    const status = transaction ? transaction.status : 'ERROR';

    const states = {
        APPROVED: {
            icon:    '✓',
            cls:     'result-icon--success',
            title:   'Pago aprobado',
            msg:     'Tu pago fue procesado exitosamente. Recibirás un correo de confirmación con los detalles de tu membresía.',
            showRetry: false,
        },
        PENDING: {
            icon:    '⏳',
            cls:     'result-icon--pending',
            title:   'Pago en proceso',
            msg:     'Tu pago está siendo procesado. Te notificaremos cuando se confirme.',
            showRetry: false,
        },
        DECLINED: {
            icon:    '✕',
            cls:     'result-icon--error',
            title:   'Pago rechazado',
            msg:     'Tu pago fue rechazado. Verifica los datos de tu tarjeta e intenta de nuevo.',
            showRetry: true,
        },
        ERROR: {
            icon:    '!',
            cls:     'result-icon--error',
            title:   'Error en el pago',
            msg:     'Ocurrió un error al procesar tu pago. Por favor intenta de nuevo.',
            showRetry: true,
        },
        VOIDED: {
            icon:    '✕',
            cls:     'result-icon--error',
            title:   'Pago anulado',
            msg:     'La transacción fue anulada.',
            showRetry: true,
        },
    };

    const state = states[status] || states.ERROR;

    icon.className  = `result-icon ${state.cls}`;
    icon.textContent = state.icon;
    title.textContent   = state.title;
    message.textContent = state.msg;
    retry.style.display = state.showRetry ? 'block' : 'none';

    // Si fue aprobado, guardar en historial y limpiar carrito
    if (status === 'APPROVED') {
        saveOrder(transaction, reference);
        localStorage.removeItem('fitzone_cart');
    }

    screen.style.display = 'flex';

    // Botón de reintentar
    retry.addEventListener('click', function (e) {
        e.preventDefault();
        screen.style.display = 'none';
    });
}

// ─── VERIFICAR REDIRECCIÓN DESDE WOMPI ───────────────────────────────────────

async function checkRedirectResult() {
    const params = new URLSearchParams(window.location.search);
    const txId   = params.get('id');
    const ref    = params.get('ref');

    if (!txId) return;

    try {
        // Consultar estado de la transacción en la API de Wompi
        const res = await fetch(`https://api.wompi.co/v1/transactions/${txId}`);
        const data = await res.json();
        const tx   = data.data;

        showResult(tx, ref || tx.reference);

        // Limpiar URL
        window.history.replaceState({}, '', window.location.pathname);
    } catch (err) {
        console.error('Error consultando transacción:', err);
    }
}

// ─── GUARDAR ORDEN EN LOCALSTORAGE ───────────────────────────────────────────

function saveOrder(transaction, reference) {
    const session = JSON.parse(
        localStorage.getItem('fitzone_session') ||
        sessionStorage.getItem('fitzone_session') || 'null'
    );

    const orders = JSON.parse(localStorage.getItem('fitzone_orders') || '[]');
    const cart   = JSON.parse(localStorage.getItem('fitzone_cart') || '[]');

    orders.push({
        id:          transaction ? transaction.id : reference,
        reference:   reference,
        status:      transaction ? transaction.status : 'APPROVED',
        total:       calcTotal(cart),
        items:       cart,
        userEmail:   session ? session.email : 'guest',
        date:        new Date().toISOString(),
    });

    localStorage.setItem('fitzone_orders', JSON.stringify(orders));
}
