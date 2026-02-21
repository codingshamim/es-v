/**
 * ES FITT E-commerce Store - Mock Functions
 * Handles Cart, Checkout, and Order Flow
 */

// ============================================
// MOCK DATA
// ============================================

const MOCK_PRODUCTS = [
    {
        id: 1,
        name: "Mens Premium T-Shirt - Explicit",
        nameBn: "মেন্স প্রিমিয়াম টি-শার্ট - এক্সপ্লিসিট",
        price: 720,
        originalPrice: 899,
        image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=200&h=200&fit=crop",
        color: "হলুদ",
        colorEn: "Yellow",
        size: "L",
        stock: 15,
        discount: 20
    },
    {
        id: 2,
        name: "Classic Striped T-Shirt",
        nameBn: "ক্লাসিক স্ট্রাইপড টি-শার্ট",
        price: 799,
        originalPrice: 999,
        image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=200&h=200&fit=crop",
        color: "কালো",
        colorEn: "Black",
        size: "XL",
        stock: 8,
        discount: 20
    },
    {
        id: 3,
        name: "Casual Comfort Tee",
        nameBn: "ক্যাজুয়াল কমফোর্ট টি",
        price: 750,
        originalPrice: 850,
        image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=200&h=200&fit=crop",
        color: "সাদা",
        colorEn: "White",
        size: "M",
        stock: 22,
        discount: 12
    },
    {
        id: 4,
        name: "Urban Street Style Tee",
        nameBn: "আরবান স্ট্রিট স্টাইল টি",
        price: 850,
        originalPrice: 1099,
        image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=200&h=200&fit=crop",
        color: "নেভি",
        colorEn: "Navy",
        size: "L",
        stock: 5,
        discount: 23
    }
];

const MOCK_COUPONS = {
    'ESFITT10': { discount: 10, type: 'percent', minOrder: 500 },
    'SAVE50': { discount: 50, type: 'fixed', minOrder: 1000 },
    'FIRST20': { discount: 20, type: 'percent', minOrder: 0 },
    'FREESHIP': { discount: 60, type: 'shipping', minOrder: 1500 }
};

// ============================================
// CART MANAGEMENT
// ============================================

class Cart {
    constructor() {
        this.items = [];
        this.coupon = null;
        this.deliveryCharge = 60;
        this.loadFromStorage();
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem('esfitt_cart');
            if (saved) {
                const data = JSON.parse(saved);
                this.items = data.items || [];
                this.coupon = data.coupon || null;
            } else {
                // Initialize with some demo items
                this.initDemoCart();
            }
        } catch (e) {
            console.error('Error loading cart:', e);
            this.initDemoCart();
        }
    }

    initDemoCart() {
        this.items = [
            { ...MOCK_PRODUCTS[0], quantity: 2 },
            { ...MOCK_PRODUCTS[1], quantity: 1 },
            { ...MOCK_PRODUCTS[2], quantity: 1 }
        ];
        this.saveToStorage();
    }

    saveToStorage() {
        localStorage.setItem('esfitt_cart', JSON.stringify({
            items: this.items,
            coupon: this.coupon
        }));
    }

    addItem(product, quantity = 1) {
        const existingIndex = this.items.findIndex(item => 
            item.id === product.id && item.size === product.size && item.color === product.color
        );

        if (existingIndex > -1) {
            this.items[existingIndex].quantity += quantity;
        } else {
            this.items.push({ ...product, quantity });
        }
        
        this.saveToStorage();
        this.dispatchUpdate();
        return true;
    }

    removeItem(itemId, size, color) {
        this.items = this.items.filter(item => 
            !(item.id === itemId && item.size === size && item.color === color)
        );
        this.saveToStorage();
        this.dispatchUpdate();
    }

    updateQuantity(itemId, size, color, quantity) {
        const item = this.items.find(item => 
            item.id === itemId && item.size === size && item.color === color
        );
        
        if (item) {
            if (quantity <= 0) {
                this.removeItem(itemId, size, color);
            } else {
                item.quantity = Math.min(quantity, item.stock);
                this.saveToStorage();
                this.dispatchUpdate();
            }
        }
    }

    applyCoupon(code) {
        const coupon = MOCK_COUPONS[code.toUpperCase()];
        if (!coupon) {
            return { success: false, message: 'কুপন কোড সঠিক নয়' };
        }
        
        const subtotal = this.getSubtotal();
        if (subtotal < coupon.minOrder) {
            return { 
                success: false, 
                message: `ন্যূনতম অর্ডার ৳${coupon.minOrder} প্রয়োজন` 
            };
        }
        
        this.coupon = { code: code.toUpperCase(), ...coupon };
        this.saveToStorage();
        this.dispatchUpdate();
        return { success: true, message: 'কুপন সফলভাবে প্রয়োগ করা হয়েছে!' };
    }

    removeCoupon() {
        this.coupon = null;
        this.saveToStorage();
        this.dispatchUpdate();
    }

    getSubtotal() {
        return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    getOriginalTotal() {
        return this.items.reduce((total, item) => total + (item.originalPrice * item.quantity), 0);
    }

    getProductDiscount() {
        return this.getOriginalTotal() - this.getSubtotal();
    }

    getCouponDiscount() {
        if (!this.coupon) return 0;
        
        const subtotal = this.getSubtotal();
        
        switch (this.coupon.type) {
            case 'percent':
                return Math.round(subtotal * this.coupon.discount / 100);
            case 'fixed':
                return this.coupon.discount;
            case 'shipping':
                return 0; // Handled separately
            default:
                return 0;
        }
    }

    getDeliveryCharge() {
        if (this.coupon && this.coupon.type === 'shipping') {
            return 0;
        }
        return this.deliveryCharge;
    }

    getTotalDiscount() {
        return this.getProductDiscount() + this.getCouponDiscount();
    }

    getTotal() {
        return this.getSubtotal() - this.getCouponDiscount() + this.getDeliveryCharge();
    }

    getItemCount() {
        return this.items.reduce((count, item) => count + item.quantity, 0);
    }

    isEmpty() {
        return this.items.length === 0;
    }

    clear() {
        this.items = [];
        this.coupon = null;
        this.saveToStorage();
        this.dispatchUpdate();
    }

    dispatchUpdate() {
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: this }));
    }
}

// ============================================
// CHECKOUT MANAGEMENT
// ============================================

class Checkout {
    constructor(cart) {
        this.cart = cart;
        this.shippingInfo = this.loadShippingInfo();
        this.paymentMethod = 'cod'; // cod, bkash, nagad, card
    }

    loadShippingInfo() {
        try {
            const saved = localStorage.getItem('esfitt_shipping');
            return saved ? JSON.parse(saved) : {
                name: '',
                phone: '',
                email: '',
                address: '',
                city: 'dhaka',
                area: '',
                postcode: ''
            };
        } catch (e) {
            return {};
        }
    }

    saveShippingInfo(info) {
        this.shippingInfo = { ...this.shippingInfo, ...info };
        localStorage.setItem('esfitt_shipping', JSON.stringify(this.shippingInfo));
    }

    setPaymentMethod(method) {
        this.paymentMethod = method;
    }

    validateShippingInfo() {
        const required = ['name', 'phone', 'address', 'city'];
        const missing = required.filter(field => !this.shippingInfo[field]);
        
        if (missing.length > 0) {
            return { valid: false, message: 'অনুগ্রহ করে সকল প্রয়োজনীয় তথ্য পূরণ করুন' };
        }
        
        // Validate phone number
        const phone = this.shippingInfo.phone.replace(/\D/g, '');
        if (phone.length !== 11) {
            return { valid: false, message: 'সঠিক ফোন নম্বর দিন (১১ ডিজিট)' };
        }
        
        return { valid: true };
    }

    async processOrder() {
        const validation = this.validateShippingInfo();
        if (!validation.valid) {
            return { success: false, message: validation.message };
        }

        if (this.cart.isEmpty()) {
            return { success: false, message: 'কার্ট খালি আছে' };
        }

        // Simulate API call
        return new Promise((resolve) => {
            setTimeout(() => {
                const orderId = 'ES-2024-' + Math.floor(10000 + Math.random() * 90000);
                
                // Save order to localStorage
                const order = {
                    id: orderId,
                    items: [...this.cart.items],
                    subtotal: this.cart.getSubtotal(),
                    discount: this.cart.getTotalDiscount(),
                    couponDiscount: this.cart.getCouponDiscount(),
                    delivery: this.cart.getDeliveryCharge(),
                    total: this.cart.getTotal(),
                    shipping: { ...this.shippingInfo },
                    payment: this.paymentMethod,
                    status: 'confirmed',
                    date: new Date().toISOString(),
                    estimatedDelivery: this.getEstimatedDelivery()
                };
                
                localStorage.setItem('esfitt_last_order', JSON.stringify(order));
                
                // Clear cart
                this.cart.clear();
                
                resolve({ success: true, orderId, order });
            }, 1500); // Simulate network delay
        });
    }

    getEstimatedDelivery() {
        const today = new Date();
        const start = new Date(today);
        start.setDate(start.getDate() + 3);
        const end = new Date(today);
        end.setDate(end.getDate() + 5);
        
        return {
            start: start.toISOString(),
            end: end.toISOString()
        };
    }
}

// ============================================
// ORDER MANAGEMENT
// ============================================

class Order {
    constructor() {
        this.currentOrder = this.loadLastOrder();
    }

    loadLastOrder() {
        try {
            const saved = localStorage.getItem('esfitt_last_order');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            return null;
        }
    }

    getLastOrder() {
        return this.currentOrder;
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        const options = { day: 'numeric', month: 'long', year: 'numeric' };
        return date.toLocaleDateString('bn-BD', options);
    }

    formatDateRange(start, end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        const options = { day: 'numeric', month: 'long' };
        
        return `${startDate.toLocaleDateString('bn-BD', options)} - ${endDate.toLocaleDateString('bn-BD', { ...options, year: 'numeric' })}`;
    }
}

// ============================================
// UI HELPERS
// ============================================

const UI = {
    formatPrice(amount) {
        return '৳' + amount.toLocaleString('bn-BD');
    },

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `fixed bottom-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl text-white text-sm font-medium z-[100] transform transition-all duration-300 translate-y-full opacity-0 ${
            type === 'success' ? 'bg-accent-green' : 
            type === 'error' ? 'bg-red-500' : 
            'bg-accent-teal'
        }`;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.remove('translate-y-full', 'opacity-0');
        }, 10);

        setTimeout(() => {
            toast.classList.add('translate-y-full', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    showModal(options) {
        const { title, message, confirmText = 'নিশ্চিত করুন', cancelText = 'বাতিল', onConfirm, onCancel, type = 'warning' } = options;
        
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="absolute inset-0 bg-black/60 backdrop-blur-sm modal-backdrop"></div>
            <div class="relative bg-white dark:bg-[#111111] rounded-2xl max-w-sm w-full p-6 transform scale-95 opacity-0 transition-all duration-300 modal-content border border-gray-200 dark:border-[#222222]">
                <div class="text-center">
                    <div class="w-16 h-16 mx-auto rounded-full ${
                        type === 'warning' ? 'bg-amber-100 dark:bg-amber-900/30' :
                        type === 'danger' ? 'bg-red-100 dark:bg-red-900/30' :
                        'bg-accent-teal/10'
                    } flex items-center justify-center mb-4">
                        ${type === 'warning' ? `
                            <svg class="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                            </svg>
                        ` : type === 'danger' ? `
                            <svg class="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                        ` : `
                            <svg class="w-8 h-8 text-accent-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                        `}
                    </div>
                    <h3 class="text-lg font-bold text-black dark:text-white mb-2 font-bengali">${title}</h3>
                    <p class="text-sm text-gray-500 dark:text-gray-400 mb-6 font-bengali">${message}</p>
                </div>
                <div class="flex gap-3">
                    <button class="flex-1 py-3 border border-gray-200 dark:border-[#333333] text-black dark:text-white rounded-xl font-medium text-sm hover:bg-gray-100 dark:hover:bg-[#1a1a1a] transition-colors modal-cancel font-bengali">
                        ${cancelText}
                    </button>
                    <button class="flex-1 py-3 ${
                        type === 'danger' ? 'bg-red-500 hover:bg-red-600' : 'bg-white dark:bg-white hover:bg-gray-100'
                    } ${type === 'danger' ? 'text-white' : 'text-black'} rounded-xl font-medium text-sm transition-colors modal-confirm font-bengali border ${type === 'danger' ? 'border-red-500' : 'border-gray-200'}">
                        ${confirmText}
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        setTimeout(() => {
            modal.querySelector('.modal-content').classList.remove('scale-95', 'opacity-0');
        }, 10);
        
        const closeModal = () => {
            modal.querySelector('.modal-content').classList.add('scale-95', 'opacity-0');
            setTimeout(() => {
                modal.remove();
                document.body.style.overflow = '';
            }, 300);
        };
        
        modal.querySelector('.modal-backdrop').addEventListener('click', () => {
            closeModal();
            onCancel && onCancel();
        });
        
        modal.querySelector('.modal-cancel').addEventListener('click', () => {
            closeModal();
            onCancel && onCancel();
        });
        
        modal.querySelector('.modal-confirm').addEventListener('click', () => {
            closeModal();
            onConfirm && onConfirm();
        });
    },

    showLoading(message = 'প্রসেসিং...') {
        const loader = document.createElement('div');
        loader.id = 'global-loader';
        loader.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm';
        loader.innerHTML = `
            <div class="bg-white dark:bg-[#111111] rounded-2xl p-8 text-center border border-gray-200 dark:border-[#222222]">
                <div class="w-12 h-12 border-4 border-accent-teal border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p class="text-sm text-gray-500 dark:text-gray-400 font-bengali">${message}</p>
            </div>
        `;
        document.body.appendChild(loader);
        document.body.style.overflow = 'hidden';
    },

    hideLoading() {
        const loader = document.getElementById('global-loader');
        if (loader) {
            loader.remove();
            document.body.style.overflow = '';
        }
    },

    updateCartBadge(count) {
        const badges = document.querySelectorAll('.cart-badge');
        badges.forEach(badge => {
            if (count > 0) {
                badge.textContent = count > 99 ? '99+' : count;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        });
    }
};

// ============================================
// INITIALIZE GLOBAL INSTANCES
// ============================================

const cart = new Cart();
const checkout = new Checkout(cart);
const order = new Order();

// Update cart badge on page load
document.addEventListener('DOMContentLoaded', () => {
    UI.updateCartBadge(cart.getItemCount());
});

// Listen for cart updates
window.addEventListener('cartUpdated', (e) => {
    UI.updateCartBadge(e.detail.getItemCount());
});

// Export for use in HTML
window.EStore = {
    cart,
    checkout,
    order,
    UI,
    MOCK_PRODUCTS,
    MOCK_COUPONS
};
