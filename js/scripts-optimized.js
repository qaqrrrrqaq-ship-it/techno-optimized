const products = [
    {id: 1, name: "Смартфон XTech Pro", price: 29990, image: "images/product1-large.jpg"},
    {id: 2, name: "Ноутбук GameBook Ultra", price: 89990, image: "images/product2-large.jpg"},
    {id: 3, name: "Наушники AudioMax", price: 12990, image: "images/product3-large.jpg"},
    {id: 4, name: "Планшет TabPro", price: 45990, image: "images/product4-large.jpg"},
    {id: 5, name: "Умные часы WatchSmart", price: 19990, image: "images/product5-large.jpg"},
    {id: 6, name: "Экшн-камера ActionPro", price: 24990, image: "images/product6-large.jpg"}
];

const cart = {
    items: [],
    total: 0,
    count: 0,
    element: null,
    isVisible: false,

    init() {
        this.createCartElement();
        this.loadFromStorage();
        this.updateDisplay();
        this.setupEvents();
    },

    createCartElement() {
        if (document.getElementById('shopping-cart')) return;

        const cartHTML = `
            <div id="shopping-cart" class="cart-sidebar">
                <div class="cart-header">
                    <h3>Корзина</h3>
                    <button class="close-cart" onclick="cart.toggle()">&times;</button>
                </div>
                <div class="cart-items-list"></div>
                <div class="cart-footer">
                    <div class="cart-total">Итого: <span id="cart-total-amount">0</span> ₽</div>
                    <button class="checkout-btn" onclick="cart.checkout()">Оформить заказ</button>
                </div>
            </div>
            <div class="cart-overlay" onclick="cart.toggle()"></div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', cartHTML);
        this.element = document.getElementById('shopping-cart');
        
        if (!document.getElementById('cart-styles')) {
            const style = document.createElement('style');
            style.id = 'cart-styles';
            style.textContent = `
                .cart-sidebar { position:fixed; right:-400px; top:0; width:400px; height:100vh; background:white; box-shadow:-5px 0 15px rgba(0,0,0,0.1); z-index:9999; transition:right 0.3s; display:flex; flex-direction:column; }
                .cart-sidebar.active { right:0; }
                .cart-overlay { position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.5); z-index:9998; opacity:0; visibility:hidden; transition:all 0.3s; }
                .cart-overlay.active { opacity:1; visibility:visible; }
                .cart-header { padding:20px; border-bottom:1px solid #eee; display:flex; justify-content:space-between; }
                .close-cart { background:none; border:none; font-size:24px; cursor:pointer; }
                .cart-items-list { flex:1; overflow-y:auto; padding:20px; }
                .cart-footer { padding:20px; border-top:1px solid #eee; }
                .checkout-btn { width:100%; padding:15px; background:#007bff; color:white; border:none; border-radius:5px; cursor:pointer; }
                .cart-item { display:flex; gap:15px; margin-bottom:20px; padding:10px; border:1px solid #eee; border-radius:5px; }
                .cart-item-image { width:60px; height:60px; object-fit:cover; border-radius:5px; }
                .cart-item-details { flex:1; }
                .cart-item-price { color:#e74c3c; font-weight:bold; }
                .quantity-controls { display:flex; align-items:center; gap:10px; margin-top:5px; }
                .quantity-controls button { width:30px; height:30px; background:#f8f9fa; border:1px solid #ddd; border-radius:3px; cursor:pointer; }
                .remove-item { background:none; border:none; font-size:20px; color:#999; cursor:pointer; }
                .remove-item:hover { color:#e74c3c; }
            `;
            document.head.appendChild(style);
        }
    },

    add(productId) {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        const existingItem = this.items.find(item => item.id === productId);
        
        if (existingItem) {
            existingItem.quantity++;
        } else {
            this.items.push({...product, quantity: 1});
        }
        
        this.updateDisplay();
        this.saveToStorage();
        this.showNotification('Товар добавлен в корзину');
        this.animateIcon();
    },

    remove(productId) {
        this.items = this.items.filter(item => item.id !== productId);
        this.updateDisplay();
        this.saveToStorage();
    },

    updateQuantity(productId, newQuantity) {
        const item = this.items.find(item => item.id === productId);
        if (item) {
            if (newQuantity <= 0) {
                this.remove(productId);
            } else {
                item.quantity = newQuantity;
                this.updateDisplay();
                this.saveToStorage();
            }
        }
    },

    updateDisplay() {
        this.count = this.items.reduce((sum, item) => sum + item.quantity, 0);
        this.total = this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        const counter = document.querySelector('.cart-counter');
        if (counter) {
            counter.textContent = this.count;
            counter.style.display = this.count > 0 ? 'block' : 'none';
        }
        
        const totalElement = document.getElementById('cart-total-amount');
        if (totalElement) {
            totalElement.textContent = this.formatPrice(this.total);
        }
        
        this.renderItems();
    },

    renderItems() {
        const itemsList = document.querySelector('.cart-items-list');
        if (!itemsList) return;
        
        if (this.items.length === 0) {
            itemsList.innerHTML = '<p style="text-align:center; color:#999;">Корзина пуста</p>';
            return;
        }
        
        itemsList.innerHTML = this.items.map(item => `
            <div class="cart-item" data-id="${item.id}">
                <img src="${item.image}" alt="${item.name}" class="cart-item-image">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">${this.formatPrice(item.price)} ₽</p>
                    <div class="quantity-controls">
                        <button onclick="cart.updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="cart.updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                    </div>
                </div>
                <button class="remove-item" onclick="cart.remove(${item.id})">×</button>
            </div>
        `).join('');
    },

    toggle() {
        if (!this.element) return;
        const overlay = document.querySelector('.cart-overlay');
        this.element.classList.toggle('active');
        overlay.classList.toggle('active');
        this.isVisible = !this.isVisible;
        document.body.style.overflow = this.isVisible ? 'hidden' : '';
    },

    checkout() {
        if (this.items.length === 0) {
            alert('Корзина пуста!');
            return;
        }
        
        alert(`Оформление заказа\nТоваров: ${this.count}\nСумма: ${this.formatPrice(this.total)} ₽`);
        this.items = [];
        this.updateDisplay();
        this.saveToStorage();
        this.toggle();
        this.showNotification('Заказ оформлен! Спасибо за покупку');
    },

    saveToStorage() {
        try {
            localStorage.setItem('cart', JSON.stringify(this.items));
        } catch (e) {
            console.error('Ошибка сохранения корзины');
        }
    },

    loadFromStorage() {
        try {
            const saved = localStorage.getItem('cart');
            if (saved) {
                this.items = JSON.parse(saved);
            }
        } catch (e) {
            console.error('Ошибка загрузки корзины');
        }
    },

    showNotification(message) {
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed; top: 20px; right: 20px; background: #28a745; 
            color: white; padding: 15px 20px; border-radius: 5px; 
            z-index: 10000; font-weight: bold; transform: translateX(100%);
            transition: transform 0.3s;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => { notification.style.transform = 'translateX(0)'; }, 10);
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    },

    animateIcon() {
        const icon = document.querySelector('.cart-icon');
        if (icon) {
            icon.style.transform = 'scale(1.2)';
            setTimeout(() => icon.style.transform = 'scale(1)', 200);
        }
    },

    formatPrice(price) {
        return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }
};

function scrollToProducts() {
    const productsSection = document.getElementById('products');
    if (productsSection) {
        productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function initAnimations() {
    const animatedElements = document.querySelectorAll('[data-animation]');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const animation = entry.target.dataset.animation;
                entry.target.classList.add(animation);
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0) scale(1)';
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

function initParallax() {
    let ticking = false;
    const hero = document.querySelector('.hero-image');
    if (!hero) return;

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                const scrollTop = window.pageYOffset;
                hero.style.transform = `translateY(${scrollTop * 0.3}px)`;
                ticking = false;
            });
            ticking = true;
        }
    });
}

function initHeaderScroll() {
    let ticking = false;
    const header = document.querySelector('.header');
    if (!header) return;

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                const scrollTop = window.pageYOffset;
                if (scrollTop > 100) {
                    header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
                    header.style.backdropFilter = 'blur(10px)';
                } else {
                    header.style.backgroundColor = '#ffffff';
                    header.style.backdropFilter = 'none';
                }
                ticking = false;
            });
            ticking = true;
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('Сайт загружен и оптимизирован');
    
    cart.init();
    initAnimations();
    initParallax();
    initHeaderScroll();
    
    if (!document.querySelector('.cart-counter')) {
        const cartIcon = document.createElement('div');
        cartIcon.className = 'cart-counter';
        cartIcon.style.cssText = `
            position: fixed; top: 20px; right: 20px; background: #007bff;
            color: white; width: 30px; height: 30px; border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            font-weight: bold; cursor: pointer; z-index: 1000;
            box-shadow: 0 2px 10px rgba(0,123,255,0.3);
        `;
        cartIcon.textContent = '0';
        cartIcon.onclick = () => cart.toggle();
        document.body.appendChild(cartIcon);
    }
});

window.addToCart = (productId) => cart.add(productId);