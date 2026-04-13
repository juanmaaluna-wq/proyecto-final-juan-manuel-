// Menú hamburguesa para móvil
document.addEventListener('DOMContentLoaded', function() {
    const header = document.querySelector('.header .container');
    const nav = document.querySelector('.nav');
    const authButtons = document.querySelector('.auth-buttons');
    
    // Verificar si ya existe el botón 
    if (!document.querySelector('.hamburger')) {
        const hamburger = document.createElement('button');
        hamburger.className = 'hamburger';
        hamburger.setAttribute('aria-label', 'Menú');
        hamburger.innerHTML = `
            <span></span>
            <span></span>
            <span></span>
        `;
        
        // Insertar el botón después del logo
        const logo = document.querySelector('.logo');
        logo.after(hamburger);
        
        // Toggle del menú móvil
        hamburger.addEventListener('click', function() {
            this.classList.toggle('active');
            nav.classList.toggle('mobile-open');
            document.body.classList.toggle('menu-open');
        });
        
        // Cerrar menú al hacer click en un enlace
        const navLinks = document.querySelectorAll('.nav a');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                hamburger.classList.remove('active');
                nav.classList.remove('mobile-open');
                document.body.classList.remove('menu-open');
            });
        });
        
        // Cerrar menú al hacer click fuera
        document.addEventListener('click', function(e) {
            if (!nav.contains(e.target) && !hamburger.contains(e.target)) {
                hamburger.classList.remove('active');
                nav.classList.remove('mobile-open');
                document.body.classList.remove('menu-open');
            }
        });
    }
    
    // Scroll header effect
    let lastScroll = 0;
    window.addEventListener('scroll', function() {
        const header = document.querySelector('.header');
        const currentScroll = window.pageYOffset;
        
        if (currentScroll > 100) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        lastScroll = currentScroll;
    });
});
