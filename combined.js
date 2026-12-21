// Express serves this function body as a classic browser script so HTML event handlers can access its globals.
function browserSource() {
// js/utils.js
/* ============================================
   KHATABOOK AI — Utility Functions
   ============================================ */

const Utils = {
    // Format currency
    currency(amount, symbol = '₹') {
        if (amount === null || amount === undefined) return `${symbol} 0.00`;
        const num = parseFloat(amount);
        const formatted = Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return `${symbol} ${num < 0 ? '-' : ''}${formatted}`;
    },

    // Short currency (42.8K, 1.2L, 3.5Cr)
    currencyShort(amount) {
        const num = Math.abs(parseFloat(amount));
        if (num >= 10000000) return `₹ ${(num / 10000000).toFixed(1)}Cr`;
        if (num >= 100000) return `₹ ${(num / 100000).toFixed(1)}L`;
        if (num >= 1000) return `₹ ${(num / 1000).toFixed(1)}K`;
        return `₹ ${num.toFixed(0)}`;
    },

    // Format date
    formatDate(date, format = 'short') {
        const d = new Date(date);
        if (isNaN(d)) return '—';
        const options = format === 'short'
            ? { day: 'numeric', month: 'short', year: 'numeric' }
            : { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };
        return d.toLocaleDateString('en-IN', options);
    },

    // Relative time (2 days ago, just now)
    timeAgo(date) {
        const now = new Date();
        const d = new Date(date);
        const diff = Math.floor((now - d) / 1000);
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
        return Utils.formatDate(date);
    },

    // Days until
    daysUntil(date) {
        const now = new Date();
        const d = new Date(date);
        const diff = Math.ceil((d - now) / (1000 * 60 * 60 * 24));
        return diff;
    },

    // Generate initials
    initials(name) {
        if (!name) return '?';
        return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    },

    // Generate unique ID
    uid() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    },

    // Debounce
    debounce(fn, delay = 300) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), delay);
        };
    },

    // Truncate text
    truncate(str, len = 30) {
        if (!str) return '';
        return str.length > len ? str.slice(0, len) + '...' : str;
    },

    // Trust level from score
    trustLevel(score) {
        if (score >= 90) return { label: 'Excellent', color: 'var(--secondary-container)', stars: 5 };
        if (score >= 70) return { label: 'High', color: 'var(--secondary-fixed-dim)', stars: 4 };
        if (score >= 50) return { label: 'Medium', color: 'var(--primary)', stars: 3 };
        if (score >= 25) return { label: 'Low', color: 'var(--primary-container)', stars: 2 };
        return { label: 'Risky', color: 'var(--error)', stars: 1 };
    },

    // Category icon map
    categoryIcon(cat) {
        const map = {
            food: 'restaurant', travel: 'flight', fuel: 'local_gas_station',
            rent: 'home', business: 'business', shopping: 'shopping_bag',
            utilities: 'bolt', salary: 'payments', subscriptions: 'subscriptions',
            entertainment: 'movie', health: 'health_and_safety', education: 'school',
            groceries: 'shopping_cart', other: 'more_horiz',
        };
        return map[cat] || 'circle';
    },

    // Category color map
    categoryColor(cat) {
        const map = {
            food: '#ff6b6b', travel: '#4ecdc4', fuel: '#f39c12',
            rent: '#9b59b6', business: '#3498db', shopping: '#e74c3c',
            utilities: '#1abc9c', salary: '#00e290', subscriptions: '#e67e22',
            entertainment: '#e84393', health: '#00b894', education: '#6c5ce7',
            groceries: '#fdcb6e', other: '#636e72',
        };
        return map[cat] || '#636e72';
    },

    // Percentage
    percent(value, total) {
        if (!total) return 0;
        return Math.round((value / total) * 100);
    },

    // Sleep
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    // Sanitize HTML
    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },
};

// Make available globally
window.Utils = Utils;

;
// js/store.js
/* ============================================
   KHATABOOK AI — Client-Side Data Store
   LocalStorage-backed reactive store for offline-first
   ============================================ */

const Store = {
    _data: {},
    _listeners: {},

    init() {
        // Load from localStorage
        const keys = ['user', 'borrowTransactions', 'expenses', 'employees', 'salaryPayments',
            'customers', 'creditEntries', 'savingsGoals', 'notifications', 'settings'];
        keys.forEach(key => {
            const saved = localStorage.getItem(`kb_${key}`);
            this._data[key] = saved ? JSON.parse(saved) : this._defaults(key);
        });

        // Seed demo data if first visit
        if (!localStorage.getItem('kb_initialized')) {
            this._seedDemoData();
            localStorage.setItem('kb_initialized', 'true');
        }
    },

    _defaults(key) {
        const defaults = {
            user: { name: 'Arjun Mehta', phone: '9876543210', role: 'shopkeeper', trustScore: 82, businessName: 'Mehta General Store', language: 'en' },
            borrowTransactions: [],
            expenses: [],
            employees: [],
            salaryPayments: [],
            customers: [],
            creditEntries: [],
            savingsGoals: [],
            notifications: [],
            settings: { darkMode: true, notifications: true, language: 'en', currency: 'INR' },
        };
        return defaults[key] || null;
    },

    get(key) { return this._data[key]; },

    set(key, value) {
        this._data[key] = value;
        localStorage.setItem(`kb_${key}`, JSON.stringify(value));
        this._notify(key, value);
    },

    // Add item to array store
    add(key, item) {
        if (!item.id) item.id = Utils.uid();
        if (!item.createdAt) item.createdAt = new Date().toISOString();
        const arr = this.get(key) || [];
        arr.unshift(item);
        this.set(key, arr);
        return item;
    },

    // Update item in array
    update(key, id, updates) {
        const arr = this.get(key) || [];
        const idx = arr.findIndex(i => i.id === id);
        if (idx >= 0) {
            arr[idx] = { ...arr[idx], ...updates, updatedAt: new Date().toISOString() };
            this.set(key, arr);
            return arr[idx];
        }
        return null;
    },

    // Delete item
    remove(key, id) {
        const arr = (this.get(key) || []).filter(i => i.id !== id);
        this.set(key, arr);
    },

    // Find by ID
    findById(key, id) {
        return (this.get(key) || []).find(i => i.id === id);
    },

    // Subscribe to changes
    on(key, callback) {
        if (!this._listeners[key]) this._listeners[key] = [];
        this._listeners[key].push(callback);
    },

    _notify(key, value) {
        (this._listeners[key] || []).forEach(cb => cb(value));
    },

    // Aggregation helpers
    sum(key, field, filter) {
        let arr = this.get(key) || [];
        if (filter) arr = arr.filter(filter);
        return arr.reduce((sum, item) => sum + (parseFloat(item[field]) || 0), 0);
    },

    count(key, filter) {
        let arr = this.get(key) || [];
        if (filter) arr = arr.filter(filter);
        return arr.length;
    },

    _seedDemoData() {
        const now = new Date();
        const daysAgo = (d) => new Date(now - d * 86400000).toISOString();

        // Borrow/Lend transactions
        this.set('borrowTransactions', [
            { id: 'bt1', type: 'lend', counterpartyName: 'Rahul Verma', counterpartyPhone: '9876000001', amount: 15000, pendingAmount: 8000, description: 'Business loan', dueDate: daysAgo(-15), status: 'partial', createdAt: daysAgo(30) },
            { id: 'bt2', type: 'lend', counterpartyName: 'Priya Singh', counterpartyPhone: '9876000002', amount: 5000, pendingAmount: 5000, description: 'Personal loan', dueDate: daysAgo(-5), status: 'pending', createdAt: daysAgo(14) },
            { id: 'bt3', type: 'borrow', counterpartyName: 'Vikram Patel', counterpartyPhone: '9876000003', amount: 20000, pendingAmount: 20000, description: 'Shop renovation', dueDate: daysAgo(-30), status: 'pending', createdAt: daysAgo(7) },
            { id: 'bt4', type: 'lend', counterpartyName: 'Aisha Khan', amount: 3000, pendingAmount: 0, description: 'Emergency', status: 'completed', createdAt: daysAgo(45) },
            { id: 'bt5', type: 'borrow', counterpartyName: 'Suresh Iyer', amount: 8000, pendingAmount: 4000, description: 'Stock purchase', dueDate: daysAgo(-10), status: 'partial', createdAt: daysAgo(20) },
        ]);

        // Expenses
        const expCats = ['food', 'fuel', 'rent', 'utilities', 'shopping', 'groceries', 'business', 'entertainment'];
        const expenses = [];
        for (let i = 0; i < 35; i++) {
            expenses.push({
                id: `exp${i}`, type: Math.random() > 0.2 ? 'expense' : 'income',
                amount: Math.floor(Math.random() * 3000) + 50,
                category: expCats[Math.floor(Math.random() * expCats.length)],
                description: ['Groceries', 'Petrol', 'Electricity bill', 'Tea & snacks', 'Shop supplies', 'Customer payment received', 'Online order'][Math.floor(Math.random() * 7)],
                date: daysAgo(Math.floor(Math.random() * 60)),
                paymentMethod: ['cash', 'upi', 'card'][Math.floor(Math.random() * 3)],
                createdAt: daysAgo(Math.floor(Math.random() * 60)),
            });
        }
        this.set('expenses', expenses);

        // Employees
        this.set('employees', [
            { id: 'emp1', name: 'Ravi Kumar', phone: '9800000001', role: 'Sales Assistant', salary: 15000, salaryType: 'monthly', joinDate: daysAgo(365), isActive: true, trustScore: 88 },
            { id: 'emp2', name: 'Meena Devi', phone: '9800000002', role: 'Cashier', salary: 12000, salaryType: 'monthly', joinDate: daysAgo(200), isActive: true, trustScore: 92 },
            { id: 'emp3', name: 'Ajay Thakur', phone: '9800000003', role: 'Delivery Boy', salary: 600, salaryType: 'daily', joinDate: daysAgo(90), isActive: true, trustScore: 70 },
        ]);

        // Salary Payments
        this.set('salaryPayments', [
            { id: 'sp1', employeeId: 'emp1', employeeName: 'Ravi Kumar', totalAmount: 15000, pendingAmount: 7000, period: 'May 2026', status: 'partial', installments: [{ amount: 8000, paidDate: daysAgo(5), method: 'cash' }], createdAt: daysAgo(10) },
            { id: 'sp2', employeeId: 'emp2', employeeName: 'Meena Devi', totalAmount: 12000, pendingAmount: 12000, period: 'May 2026', status: 'pending', installments: [], createdAt: daysAgo(8) },
            { id: 'sp3', employeeId: 'emp3', employeeName: 'Ajay Thakur', totalAmount: 18000, pendingAmount: 0, period: 'April 2026', status: 'paid', installments: [{ amount: 18000, paidDate: daysAgo(25), method: 'upi' }], createdAt: daysAgo(35) },
        ]);

        // Customers
        this.set('customers', [
            { id: 'cust1', name: 'Rajesh Sharma', phone: '9700000001', balance: 4850, totalCredit: 12400, totalPaid: 7550, trustScore: 78, trustLevel: 'high', isActive: true, lastTransactionDate: daysAgo(1), subscriptions: [{ itemName: 'Milk', rate: 60, unit: 'L', isActive: true }] },
            { id: 'cust2', name: 'Anita Kumari', phone: '9700000002', balance: 1280, totalCredit: 8900, totalPaid: 7620, trustScore: 95, trustLevel: 'excellent', isActive: true, lastTransactionDate: daysAgo(0) },
            { id: 'cust3', name: 'Mohan Lal', phone: '9700000003', balance: 7200, totalCredit: 15000, totalPaid: 7800, trustScore: 45, trustLevel: 'low', isActive: true, lastTransactionDate: daysAgo(8) },
            { id: 'cust4', name: 'Sunita Devi', phone: '9700000004', balance: 320, totalCredit: 4200, totalPaid: 3880, trustScore: 88, trustLevel: 'high', isActive: true, lastTransactionDate: daysAgo(3) },
        ]);

        // Credit entries
        const creditEntries = [];
        const items = ['Milk', 'Bread', 'Rice 5kg', 'Oil 1L', 'Sugar 1kg', 'Tea 250g', 'Soap', 'Biscuits'];
        for (let i = 0; i < 25; i++) {
            const isCredit = Math.random() > 0.3;
            const custIdx = Math.floor(Math.random() * 4);
            creditEntries.push({
                id: `ce${i}`, customerId: `cust${custIdx + 1}`,
                customerName: ['Rajesh Sharma', 'Anita Kumari', 'Mohan Lal', 'Sunita Devi'][custIdx],
                type: isCredit ? 'credit' : 'payment',
                items: isCredit ? [{ name: items[Math.floor(Math.random() * items.length)], quantity: Math.ceil(Math.random() * 3), rate: Math.floor(Math.random() * 200) + 20, total: 0 }] : [],
                totalAmount: Math.floor(Math.random() * 800) + 40,
                date: daysAgo(Math.floor(Math.random() * 30)),
                createdAt: daysAgo(Math.floor(Math.random() * 30)),
            });
        }
        this.set('creditEntries', creditEntries);

        // Savings Goals
        this.set('savingsGoals', [
            { id: 'sg1', title: 'New Display Counter', targetAmount: 25000, savedAmount: 12500, icon: 'store', color: '#00ffa3', isCompleted: false, contributions: [] },
            { id: 'sg2', title: 'Emergency Fund', targetAmount: 50000, savedAmount: 35000, icon: 'shield', color: '#ffcf9c', isCompleted: false, contributions: [] },
        ]);

        // Notifications
        this.set('notifications', [
            { id: 'n1', title: 'Payment Overdue', message: 'Rahul Verma\'s payment of ₹8,000 is overdue by 5 days.', type: 'overdue', isRead: false, createdAt: daysAgo(0) },
            { id: 'n2', title: 'Salary Due', message: 'Meena Devi\'s salary of ₹12,000 is pending for May.', type: 'reminder', isRead: false, createdAt: daysAgo(1) },
            { id: 'n3', title: 'AI Insight', message: 'Your fuel expenses increased 34% this month. Consider alternatives.', type: 'ai_insight', isRead: true, createdAt: daysAgo(2) },
        ]);
    },

    // Clear all data
    clearAll() {
        Object.keys(localStorage).filter(k => k.startsWith('kb_')).forEach(k => localStorage.removeItem(k));
        this._data = {};
        this.init();
    },
};

window.Store = Store;

;
// js/api.js
/* ============================================
   KHATABOOK AI — API Client with Auth + Offline Fallback
   ============================================ */

const API = {
    baseUrl: '/api',
    isOnline: true,

    getToken() {
        return localStorage.getItem('kb_token');
    },

    setToken(token) {
        localStorage.setItem('kb_token', token);
    },

    clearToken() {
        localStorage.removeItem('kb_token');
    },

    async request(endpoint, options = {}) {
        const token = this.getToken();
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = { ...options, headers };
        if (options.body && typeof options.body === 'object') {
            config.body = JSON.stringify(options.body);
        }

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, config);
            const data = await response.json();

            if (response.status === 401) {
                // Token expired or invalid — clear it and show login
                this.clearToken();
                this.isOnline = false;
                return this.fallback(endpoint, options);
            }

            if (!response.ok) {
                throw new Error(data.message || 'Something went wrong');
            }

            this.isOnline = true;
            return data;
        } catch (error) {
            if (error.message && !error.message.includes('fetch')) {
                throw error; // Re-throw validation/business errors
            }
            console.warn('[API] Fetch failed, falling back to local Store:', error.message);
            this.isOnline = false;
            return this.fallback(endpoint, options);
        }
    },

    // Auth helpers
    async login(phone, password) {
        const res = await fetch(`${this.baseUrl}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Login failed');
        this.setToken(data.data.token);
        // Sync user to store
        const user = data.data.user;
        Store.set('user', {
            name: user.name,
            phone: user.phone,
            businessName: user.businessName || '',
            language: user.language || 'en',
            trustScore: user.trustScore || 75,
            upiId: user.upiId || '',
            _id: user._id,
        });
        this.isOnline = true;
        return data;
    },

    async register(name, phone, password, businessName) {
        const res = await fetch(`${this.baseUrl}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, phone, password, businessName, role: 'shopkeeper' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Registration failed');
        this.setToken(data.data.token);
        const user = data.data.user;
        Store.set('user', {
            name: user.name,
            phone: user.phone,
            businessName: user.businessName || '',
            language: user.language || 'en',
            trustScore: user.trustScore || 75,
            upiId: user.upiId || '',
            _id: user._id,
        });
        this.isOnline = true;
        return data;
    },

    logout() {
        this.clearToken();
        localStorage.removeItem('kb_initialized');
        location.reload();
    },

    // Offline client logic map
    fallback(endpoint, options) {
        const method = options.method || 'GET';
        const getBody = () => {
            if (!options.body) return {};
            return typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
        };

        const [pathname, queryString] = endpoint.split('?');
        const urlParams = new URLSearchParams(queryString || '');
        const typeFilter = urlParams.get('type') || 'all';
        const searchFilter = urlParams.get('search') || '';

        // 1. Authentication
        if (pathname.startsWith('/auth/me')) {
            return { success: true, data: Store.get('user') };
        }
        if (pathname.startsWith('/auth/profile')) {
            const updates = getBody();
            const user = { ...Store.get('user'), ...updates };
            Store.set('user', user);
            return { success: true, data: user };
        }

        // 2. Borrow & Lend
        if (pathname.startsWith('/borrow/summary')) {
            const activeLent = Store.sum('borrowTransactions', 'pendingAmount', t => t.type === 'lend' && t.status !== 'completed');
            const activeBorrowed = Store.sum('borrowTransactions', 'pendingAmount', t => t.type === 'borrow' && t.status !== 'completed');
            const totalLent = Store.sum('borrowTransactions', 'amount', t => t.type === 'lend');
            const totalBorrowed = Store.sum('borrowTransactions', 'amount', t => t.type === 'borrow');
            return {
                success: true,
                data: {
                    activeLent: { amount: activeLent, count: Store.count('borrowTransactions', t => t.type === 'lend' && t.status !== 'completed') },
                    activeBorrowed: { amount: activeBorrowed, count: Store.count('borrowTransactions', t => t.type === 'borrow' && t.status !== 'completed') },
                    totalLent: { amount: totalLent, count: Store.count('borrowTransactions', t => t.type === 'lend') },
                    totalBorrowed: { amount: totalBorrowed, count: Store.count('borrowTransactions', t => t.type === 'borrow') },
                    netPosition: activeLent - activeBorrowed,
                }
            };
        }
        if (pathname === '/borrow' && method === 'GET') {
            let data = Store.get('borrowTransactions') || [];
            if (typeFilter && typeFilter !== 'all') {
                data = data.filter(t => t.type === typeFilter);
            }
            if (searchFilter) {
                const s = searchFilter.toLowerCase();
                data = data.filter(t => 
                    (t.counterpartyName && t.counterpartyName.toLowerCase().includes(s)) ||
                    (t.counterpartyPhone && t.counterpartyPhone.toLowerCase().includes(s)) ||
                    (t.description && t.description.toLowerCase().includes(s))
                );
            }
            return { success: true, data };
        }
        if (pathname === '/borrow' && method === 'POST') {
            const body = getBody();
            const created = Store.add('borrowTransactions', {
                ...body,
                pendingAmount: body.amount,
                status: 'pending',
            });
            return { success: true, data: created };
        }
        if (pathname.match(/^\/borrow\/[a-zA-Z0-9_-]+\/repay$/) && method === 'POST') {
            const transactionId = pathname.split('/')[2];
            const body = getBody();
            const transaction = Store.findById('borrowTransactions', transactionId);
            if (transaction) {
                const newPending = Math.max(0, transaction.pendingAmount - body.amount);
                const status = newPending === 0 ? 'completed' : 'partial';
                Store.update('borrowTransactions', transactionId, { pendingAmount: newPending, status });
                Store.add('expenses', {
                    type: transaction.type === 'lend' ? 'income' : 'expense',
                    amount: body.amount,
                    category: 'business',
                    description: `Repayment from ${transaction.counterpartyName}`,
                    date: new Date().toISOString(),
                    paymentMethod: body.method || 'cash',
                });
                return { success: true, data: { transaction: Store.findById('borrowTransactions', transactionId) } };
            }
        }

        // 3. Expenses & Savings
        if (pathname.startsWith('/expenses/summary')) {
            const expenses = Store.get('expenses') || [];
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const thisMonthExpenses = expenses.filter(e => e.type === 'expense' && new Date(e.date) >= startOfMonth);
            const lastMonthExpenses = expenses.filter(e => e.type === 'expense' && new Date(e.date) >= startOfLastMonth && new Date(e.date) < startOfMonth);
            const thisMonthTotal = thisMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
            const lastMonthTotal = lastMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
            const changePercent = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal * 100).toFixed(1) : 0;
            const byCategoryMap = {};
            thisMonthExpenses.forEach(e => {
                byCategoryMap[e.category] = (byCategoryMap[e.category] || 0) + e.amount;
            });
            const byCategory = Object.keys(byCategoryMap).map(cat => ({ _id: cat, total: byCategoryMap[cat] })).sort((a, b) => b.total - a.total);
            return { success: true, data: { thisMonth: thisMonthTotal, lastMonth: lastMonthTotal, changePercent, byCategory, transactionCount: thisMonthExpenses.length } };
        }
        if (pathname === '/expenses' && method === 'GET') {
            let data = Store.get('expenses') || [];
            if (typeFilter && typeFilter !== 'all') {
                data = data.filter(e => e.type === typeFilter);
            }
            if (searchFilter) {
                const s = searchFilter.toLowerCase();
                data = data.filter(e => 
                    (e.description && e.description.toLowerCase().includes(s)) ||
                    (e.category && e.category.toLowerCase().includes(s))
                );
            }
            return { success: true, data };
        }
        if (pathname === '/expenses' && method === 'POST') {
            const body = getBody();
            const created = Store.add('expenses', { ...body, date: body.date || new Date().toISOString() });
            return { success: true, data: created };
        }
        if (pathname.match(/^\/expenses\/[a-zA-Z0-9_-]+$/) && method === 'DELETE') {
            const id = pathname.split('/')[2];
            Store.remove('expenses', id);
            return { success: true, message: 'Deleted' };
        }

        // 4. Employees & Payroll
        if (pathname.startsWith('/employees/payroll-summary')) {
            const pendingAmount = Store.sum('salaryPayments', 'pendingAmount', p => p.status !== 'paid');
            const pendingCount = Store.count('salaryPayments', p => p.status !== 'paid');
            const paidAmount = Store.sum('salaryPayments', 'totalAmount', p => p.status === 'paid');
            const totalEmployees = Store.count('employees', e => e.isActive);
            return { success: true, data: { pendingAmount, pendingCount, paidAmount, paidCount: Store.count('salaryPayments', p => p.status === 'paid'), totalEmployees } };
        }
        if (pathname === '/employees' && method === 'GET') {
            let data = Store.get('employees') || [];
            if (searchFilter) {
                const s = searchFilter.toLowerCase();
                data = data.filter(emp => 
                    (emp.name && emp.name.toLowerCase().includes(s)) ||
                    (emp.role && emp.role.toLowerCase().includes(s))
                );
            }
            return { success: true, data };
        }
        if (pathname === '/employees' && method === 'POST') {
            const body = getBody();
            const created = Store.add('employees', { ...body, isActive: true, trustScore: 75 });
            return { success: true, data: created };
        }
        if (pathname.match(/^\/employees\/[a-zA-Z0-9_-]+\/salary$/) && method === 'POST') {
            const empId = pathname.split('/')[2];
            const emp = Store.findById('employees', empId);
            const body = getBody();
            const totalAmount = body.amount || emp.salary;
            const created = Store.add('salaryPayments', {
                employeeId: empId,
                employeeName: emp.name,
                totalAmount,
                pendingAmount: totalAmount,
                period: body.period,
                status: 'pending',
                installments: [],
            });
            return { success: true, data: created };
        }
        if (pathname === '/employees/salaries' && method === 'GET') {
            return { success: true, data: Store.get('salaryPayments') };
        }
        if (pathname.match(/^\/employees\/salaries\/[a-zA-Z0-9_-]+\/pay$/) && method === 'POST') {
            const salaryId = pathname.split('/')[3];
            const body = getBody();
            const salary = Store.findById('salaryPayments', salaryId);
            if (salary) {
                const newPending = Math.max(0, salary.pendingAmount - body.amount);
                const status = newPending === 0 ? 'paid' : 'partial';
                Store.update('salaryPayments', salaryId, { pendingAmount: newPending, status });
                Store.add('expenses', {
                    type: 'expense',
                    amount: body.amount,
                    category: 'salary',
                    description: `Salary paid: ${salary.employeeName}`,
                    date: new Date().toISOString(),
                    paymentMethod: body.method || 'upi',
                });
                return { success: true, data: Store.findById('salaryPayments', salaryId) };
            }
        }

        // 5. Customer Credit / Shop Khata
        if (pathname.startsWith('/customers/summary')) {
            const totalOutstanding = Store.sum('customers', 'balance', c => c.isActive);
            const totalCustomers = Store.count('customers', c => c.isActive);
            const topDebtors = (Store.get('customers') || []).filter(c => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 5);
            return { success: true, data: { totalOutstanding, totalCustomers, topDebtors } };
        }
        if (pathname === '/customers' && method === 'GET') {
            let data = Store.get('customers') || [];
            if (searchFilter) {
                const s = searchFilter.toLowerCase();
                data = data.filter(c => 
                    (c.name && c.name.toLowerCase().includes(s)) ||
                    (c.phone && c.phone.toLowerCase().includes(s))
                );
            }
            return { success: true, data };
        }
        if (pathname === '/customers' && method === 'POST') {
            const body = getBody();
            const created = Store.add('customers', { ...body, balance: 0, totalCredit: 0, totalPaid: 0, trustScore: 75, trustLevel: 'medium', isActive: true });
            return { success: true, data: created };
        }
        if (pathname.match(/^\/customers\/[a-zA-Z0-9_-]+\/entry$/) && method === 'POST') {
            const customerId = pathname.split('/')[2];
            const body = getBody();
            const customer = Store.findById('customers', customerId);
            if (customer) {
                const isCredit = body.type === 'credit';
                const amt = parseFloat(body.totalAmount);
                Store.update('customers', customerId, {
                    balance: isCredit ? customer.balance + amt : customer.balance - amt,
                    totalCredit: isCredit ? customer.totalCredit + amt : customer.totalCredit,
                    totalPaid: isCredit ? customer.totalPaid : customer.totalPaid + amt,
                    lastTransactionDate: new Date().toISOString(),
                });
                const entry = Store.add('creditEntries', {
                    customerId,
                    customerName: customer.name,
                    type: body.type,
                    items: body.items || [],
                    totalAmount: amt,
                    notes: body.notes,
                    date: new Date().toISOString(),
                });
                return { success: true, data: { entry, customer: Store.findById('customers', customerId) } };
            }
        }
        if (pathname === '/customers/entries' && method === 'GET') {
            return { success: true, data: Store.get('creditEntries') };
        }
        if (pathname.match(/^\/customers\/[a-zA-Z0-9_-]+\/invoice$/)) {
            const customerId = pathname.split('/')[2];
            const customer = Store.findById('customers', customerId);
            const entries = (Store.get('creditEntries') || []).filter(e => e.customerId === customerId);
            return { success: true, data: { customer, entries, currentBalance: customer ? customer.balance : 0, generatedAt: new Date().toISOString() } };
        }

        // Savings goals
        if (pathname === '/expenses/savings' && method === 'GET') {
            return { success: true, data: Store.get('savingsGoals') };
        }
        if (pathname === '/expenses/savings' && method === 'POST') {
            const body = getBody();
            const created = Store.add('savingsGoals', { ...body, savedAmount: 0, isCompleted: false, contributions: [] });
            return { success: true, data: created };
        }
        if (pathname.match(/^\/expenses\/savings\/[a-zA-Z0-9_-]+\/contribute$/) && method === 'POST') {
            const goalId = pathname.split('/')[3];
            const body = getBody();
            const goal = Store.findById('savingsGoals', goalId);
            if (goal) {
                const newSaved = goal.savedAmount + body.amount;
                Store.update('savingsGoals', goalId, { savedAmount: newSaved, isCompleted: newSaved >= goal.targetAmount });
                Store.add('expenses', {
                    type: 'expense',
                    amount: body.amount,
                    category: 'rent',
                    description: `Savings allocation: ${goal.title}`,
                    date: new Date().toISOString(),
                });
                return { success: true, data: Store.findById('savingsGoals', goalId) };
            }
        }

        // Reports / Monthly summary (offline fallback)
        if (pathname === '/reports/monthly' && method === 'GET') {
            const expenses = Store.get('expenses') || [];
            const borrowTxns = Store.get('borrowTransactions') || [];
            const customers = Store.get('customers') || [];
            const salaries = Store.get('salaryPayments') || [];
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const monthLabel = startOfMonth.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

            const thisMonthExp = expenses.filter(e => e.type === 'expense' && new Date(e.date) >= startOfMonth);
            const thisMonthInc = expenses.filter(e => e.type === 'income' && new Date(e.date) >= startOfMonth);
            const totalExpenses = thisMonthExp.reduce((s, e) => s + e.amount, 0);
            const totalIncome = thisMonthInc.reduce((s, e) => s + e.amount, 0);
            const lentPending = borrowTxns.filter(t => t.type === 'lend' && t.status !== 'completed').reduce((s, t) => s + t.pendingAmount, 0);
            const borrowedPending = borrowTxns.filter(t => t.type === 'borrow' && t.status !== 'completed').reduce((s, t) => s + t.pendingAmount, 0);
            const totalOutstanding = customers.filter(c => c.isActive).reduce((s, c) => s + c.balance, 0);
            const pendingSalaries = salaries.filter(s => s.status !== 'paid').reduce((s, p) => s + p.pendingAmount, 0);

            const catMap = {};
            thisMonthExp.forEach(e => { catMap[e.category] = (catMap[e.category] || 0) + e.amount; });
            const topCategories = Object.entries(catMap).map(([_id, total]) => ({ _id, total })).sort((a, b) => b.total - a.total).slice(0, 5);

            return {
                success: true,
                data: {
                    month: monthLabel,
                    summary: { totalExpenses, totalIncome, cashFlow: totalIncome - totalExpenses, netPosition: lentPending - borrowedPending, lentPending, borrowedPending, totalOutstanding, pendingSalaries, newTransactions: 0, newCustomers: 0 },
                    topCategories,
                }
            };
        }

        // Remind endpoints — offline just show a toast message
        if (pathname.startsWith('/reports/remind/')) {
            return { success: true, simulated: true };
        }

        // Notifications from DB — fall back to local store
        if (pathname === '/reports/notifications' && method === 'GET') {
            const notifications = Store.get('notifications') || [];
            return { success: true, data: notifications, unreadCount: notifications.filter(n => !n.isRead).length };
        }
        if (pathname === '/reports/notifications/read' && method === 'PUT') {
            const notifications = (Store.get('notifications') || []).map(n => ({ ...n, isRead: true }));
            Store.set('notifications', notifications);
            return { success: true };
        }

        return { success: false, message: 'Offline fallback handler missing for: ' + endpoint };
    },
};

window.API = API;

;
// js/components.js
/* ============================================
   KHATABOOK AI — Reusable UI Components
   ============================================ */

const UI = {
    // Toast Notification System
    toast(message, type = 'info', duration = 4000) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check_circle';
        if (type === 'error') icon = 'cancel';
        if (type === 'warning') icon = 'warning';

        toast.innerHTML = `
            <span class="material-symbols-outlined text-${type}">${icon}</span>
            <div style="flex:1">${message}</div>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease both';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    // Modal Manager
    modal({ title, content, actions = [] }) {
        const backdrop = document.getElementById('modalBackdrop');
        const modal = document.getElementById('modalContent');
        if (!backdrop || !modal) return;

        backdrop.classList.add('active');
        
        let actionsHtml = '';
        if (actions && actions.length > 0) {
            actionsHtml = `
                <div style="display:flex;justify-content:flex-end;gap:12px;margin-top:28px;border-top:1px solid rgba(255,255,255,0.06);padding-top:20px">
                    ${actions.map(btn => `
                        <button class="btn btn-${btn.type || 'ghost'} ${btn.class || ''}" id="${btn.id}">
                            ${btn.icon ? `<span class="material-symbols-outlined" style="font-size:16px">${btn.icon}</span>` : ''}
                            ${btn.label}
                        </button>
                    `).join('')}
                </div>
            `;
        }

        modal.innerHTML = `
            <div class="modal-header">
                <h3 class="modal-title">${title}</h3>
                <button id="modalClose" style="display:flex;align-items:center">
                    <span class="material-symbols-outlined text-muted hover:text-primary" style="font-size:24px">close</span>
                </button>
            </div>
            <div class="modal-body">${content}</div>
            ${actionsHtml}
        `;

        // Bind events
        document.getElementById('modalClose').onclick = () => this.closeModal();
        backdrop.onclick = (e) => {
            if (e.target === backdrop) this.closeModal();
        };

        actions.forEach(btn => {
            const el = document.getElementById(btn.id);
            if (el && btn.onClick) {
                el.onclick = (e) => btn.onClick(e, this.closeModal.bind(this));
            }
        });
    },

    closeModal() {
        const backdrop = document.getElementById('modalBackdrop');
        if (backdrop) backdrop.classList.remove('active');
    },

    // Dynamic Sparkline Mini Chart
    sparkline(canvasId, dataPoints, color = 'var(--secondary-container)') {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        if (!dataPoints || dataPoints.length === 0) return;

        const max = Math.max(...dataPoints);
        const min = Math.min(...dataPoints);
        const range = max - min || 1;
        const width = rect.width;
        const height = rect.height;
        const stepX = width / (dataPoints.length - 1);

        ctx.clearRect(0, 0, width, height);

        // Draw line
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        dataPoints.forEach((val, i) => {
            const x = i * stepX;
            const y = height - 4 - ((val - min) / range) * (height - 8);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Draw gradient area underneath
        ctx.lineTo((dataPoints.length - 1) * stepX, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, color.replace(')', ', 0.15)'));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fill();
    },

    // Quick Entry Dialog Modal (Triggered globally)
    showQuickEntryModal() {
        const content = `
            <div style="display:flex;flex-direction:column;gap:16px">
                <div>
                    <label class="text-label text-muted" style="display:block;margin-bottom:8px">Select Transaction Context</label>
                    <select id="quickModuleSelect" style="width:100%">
                        <option value="borrow">Borrow & Lend Ledger</option>
                        <option value="expense">Expense Tracker</option>
                        <option value="employee">Employer / Salary Payment</option>
                        <option value="credit">Shop Credit (Customer Due)</option>
                    </select>
                </div>
                <div id="quickFormContainer">
                    <!-- Loaded dynamically based on select option -->
                </div>
            </div>
        `;

        this.modal({
            title: 'Quick Entry Portal',
            content,
            actions: [
                {
                    id: 'btnQuickSubmit',
                    label: 'Commit Transaction',
                    type: 'primary',
                    icon: 'done',
                    onClick: (e, close) => {
                        const module = document.getElementById('quickModuleSelect').value;
                        this.handleSubmitQuickEntry(module, close);
                    }
                }
            ]
        });

        // Initialize form change handler
        const select = document.getElementById('quickModuleSelect');
        select.onchange = () => this.renderQuickForm(select.value);
        this.renderQuickForm('borrow');
    },

    renderQuickForm(module) {
        const container = document.getElementById('quickFormContainer');
        if (!container) return;

        let html = '';
        if (module === 'borrow') {
            html = `
                <div style="display:flex;flex-direction:column;gap:12px;margin-top:8px">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                        <div>
                            <label class="text-label text-muted">Type</label>
                            <select id="quickBorrowType">
                                <option value="lend">I Lent Money</option>
                                <option value="borrow">I Borrowed Money</option>
                            </select>
                        </div>
                        <div>
                            <label class="text-label text-muted">Amount (₹)</label>
                            <input type="number" id="quickBorrowAmount" placeholder="0.00" required>
                        </div>
                    </div>
                    <div>
                        <label class="text-label text-muted">Counterparty Name</label>
                        <input type="text" id="quickBorrowName" placeholder="e.g. Ramesh" required>
                    </div>
                    <div>
                        <label class="text-label text-muted">Notes / Purpose</label>
                        <input type="text" id="quickBorrowNotes" placeholder="Reason for transaction...">
                    </div>
                </div>
            `;
        } else if (module === 'expense') {
            html = `
                <div style="display:flex;flex-direction:column;gap:12px;margin-top:8px">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                        <div>
                            <label class="text-label text-muted">Type</label>
                            <select id="quickExpenseType">
                                <option value="expense">Expense (-)</option>
                                <option value="income">Income (+)</option>
                            </select>
                        </div>
                        <div>
                            <label class="text-label text-muted">Amount (₹)</label>
                            <input type="number" id="quickExpenseAmount" placeholder="0.00" required>
                        </div>
                    </div>
                    <div>
                        <label class="text-label text-muted">Category</label>
                        <select id="quickExpenseCategory">
                            ${Object.keys(Utils.categoryIcon('food') ? {food:1,travel:1,fuel:1,rent:1,business:1,shopping:1,utilities:1,salary:1,subscriptions:1,groceries:1,other:1} : {}).map(cat => `
                                <option value="${cat}">${cat.toUpperCase()}</option>
                            `).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="text-label text-muted">Description</label>
                        <input type="text" id="quickExpenseDesc" placeholder="e.g., Shop repairs, tea, stock purchase">
                    </div>
                </div>
            `;
        } else if (module === 'employee') {
            const employees = Store.get('employees') || [];
            html = `
                <div style="display:flex;flex-direction:column;gap:12px;margin-top:8px">
                    <div>
                        <label class="text-label text-muted">Select Employee</label>
                        <select id="quickSalaryEmp">
                            ${employees.map(emp => `<option value="${emp.id}">${emp.name} (${emp.role})</option>`).join('')}
                        </select>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                        <div>
                            <label class="text-label text-muted">Amount (₹)</label>
                            <input type="number" id="quickSalaryAmount" placeholder="Leave empty for base salary">
                        </div>
                        <div>
                            <label class="text-label text-muted">Period</label>
                            <input type="text" id="quickSalaryPeriod" value="${new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}">
                        </div>
                    </div>
                </div>
            `;
        } else if (module === 'credit') {
            const customers = Store.get('customers') || [];
            html = `
                <div style="display:flex;flex-direction:column;gap:12px;margin-top:8px">
                    <div>
                        <label class="text-label text-muted">Customer Name</label>
                        <select id="quickCreditCust">
                            ${customers.map(c => `<option value="${c.id}">${c.name} (Due: ${Utils.currency(c.balance)})</option>`).join('')}
                        </select>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                        <div>
                            <label class="text-label text-muted">Entry Type</label>
                            <select id="quickCreditType">
                                <option value="credit">Give Credit (Got Items)</option>
                                <option value="payment">Receive Payment (Paid Due)</option>
                            </select>
                        </div>
                        <div>
                            <label class="text-label text-muted">Total Amount (₹)</label>
                            <input type="number" id="quickCreditAmount" placeholder="0.00" required>
                        </div>
                    </div>
                    <div>
                        <label class="text-label text-muted">Items List / Details</label>
                        <input type="text" id="quickCreditNotes" placeholder="e.g. Rice bag, Milk packet 2L">
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
    },

    async handleSubmitQuickEntry(module, close) {
        try {
            if (module === 'borrow') {
                const amount = parseFloat(document.getElementById('quickBorrowAmount').value);
                const counterpartyName = document.getElementById('quickBorrowName').value.trim();
                const type = document.getElementById('quickBorrowType').value;
                const description = document.getElementById('quickBorrowNotes').value.trim();

                if (!amount || !counterpartyName) throw new Error('Please fill in required fields');

                await API.request('/borrow', {
                    method: 'POST',
                    body: { type, counterpartyName, amount, description }
                });
                
                this.toast('Ledger entry committed successfully', 'success');
            } else if (module === 'expense') {
                const amount = parseFloat(document.getElementById('quickExpenseAmount').value);
                const type = document.getElementById('quickExpenseType').value;
                const category = document.getElementById('quickExpenseCategory').value;
                const description = document.getElementById('quickExpenseDesc').value.trim();

                if (!amount) throw new Error('Amount is required');

                await API.request('/expenses', {
                    method: 'POST',
                    body: { type, amount, category, description }
                });

                this.toast('Expense recorded', 'success');
            } else if (module === 'employee') {
                const employeeId = document.getElementById('quickSalaryEmp').value;
                const amount = document.getElementById('quickSalaryAmount').value ? parseFloat(document.getElementById('quickSalaryAmount').value) : null;
                const period = document.getElementById('quickSalaryPeriod').value.trim();

                if (!employeeId || !period) throw new Error('Missing salary parameters');

                await API.request(`/employees/${employeeId}/salary`, {
                    method: 'POST',
                    body: { amount, period }
                });

                this.toast('Salary disbusment cycle opened', 'success');
            } else if (module === 'credit') {
                const customerId = document.getElementById('quickCreditCust').value;
                const type = document.getElementById('quickCreditType').value;
                const totalAmount = parseFloat(document.getElementById('quickCreditAmount').value);
                const notes = document.getElementById('quickCreditNotes').value.trim();

                if (!customerId || !totalAmount) throw new Error('Details are required');

                await API.request(`/customers/${customerId}/entry`, {
                    method: 'POST',
                    body: { type, totalAmount, notes }
                });

                this.toast('Shop credit ledger updated', 'success');
            }

            close();
            // Refresh current router page view to update UI elements dynamically
            if (window.Router) window.Router.refresh();
        } catch (error) {
            this.toast(error.message, 'error');
        }
    },

    // ── Notifications Panel ──
    showNotificationsPanel() {
        const notifications = Store.get('notifications') || [];

        const content = `
            <div style="display:flex;flex-direction:column;gap:12px;max-height:400px;overflow-y:auto;">
                ${notifications.length > 0 ? notifications.map(n => `
                    <div style="display:flex;gap:14px;align-items:start;padding:14px;border-radius:12px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);">
                        <span class="material-symbols-outlined" style="font-size:22px;color:${
                            n.type === 'overdue' ? 'var(--error)' :
                            n.type === 'ai_insight' ? 'var(--primary)' :
                            'var(--secondary-container)'
                        };flex-shrink:0;">
                            ${n.type === 'overdue' ? 'warning' : n.type === 'ai_insight' ? 'auto_awesome' : 'notifications'}
                        </span>
                        <div style="flex:1;">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                                <span style="font-size:13px;font-weight:600;color:var(--on-surface);">${n.title}</span>
                                <span style="font-size:10px;color:var(--on-surface-variant);font-family:var(--font-mono);">${Utils.timeAgo(n.createdAt)}</span>
                            </div>
                            <p style="font-size:12px;color:var(--on-surface-variant);line-height:1.5;">${n.message}</p>
                        </div>
                        ${!n.isRead ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--secondary-container);flex-shrink:0;margin-top:4px;"></span>' : ''}
                    </div>
                `).join('') : `
                    <div style="text-align:center;padding:40px 0;">
                        <span class="material-symbols-outlined text-muted" style="font-size:40px;display:block;margin-bottom:12px;">notifications_off</span>
                        <p class="text-body-sm text-muted">No notifications yet.</p>
                    </div>
                `}
            </div>
        `;

        this.modal({
            title: `Notifications (${notifications.filter(n => !n.isRead).length} unread)`,
            content,
            actions: notifications.length > 0 ? [
                {
                    id: 'btnMarkAllRead',
                    label: 'Mark All Read',
                    type: 'ghost',
                    onClick: (e, close) => {
                        const updated = notifications.map(n => ({ ...n, isRead: true }));
                        Store.set('notifications', updated);
                        this.updateNotifBadge();
                        this.toast('All notifications marked as read', 'success');
                        close();
                    }
                }
            ] : []
        });

        // Mark all as read after viewing
        const updated = notifications.map(n => ({ ...n, isRead: true }));
        Store.set('notifications', updated);
        this.updateNotifBadge();
    },

    // Update the red badge count on the bell icon
    updateNotifBadge() {
        const notifications = Store.get('notifications') || [];
        const unread = notifications.filter(n => !n.isRead).length;
        const badge = document.getElementById('notifBadge');
        if (badge) {
            if (unread > 0) {
                badge.textContent = unread > 9 ? '9+' : unread;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    },

    // ── Profile Quick Menu ──
    showProfileMenu() {
        const user = Store.get('user') || {};
        const initials = Utils.initials(user.name || 'U');

        const content = `
            <div style="display:flex;flex-direction:column;gap:16px;">
                <!-- Profile header -->
                <div style="display:flex;gap:16px;align-items:center;padding:16px;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.06);">
                    <div class="avatar avatar-lg" style="background:rgba(255,207,156,0.1);color:var(--primary);font-size:20px;font-weight:700;">
                        ${initials}
                    </div>
                    <div>
                        <div style="font-size:16px;font-weight:700;color:var(--on-surface);">${user.name || 'Business Owner'}</div>
                        <div style="font-size:12px;color:var(--on-surface-variant);margin-top:2px;">${user.businessName || 'My Business'}</div>
                        <div style="font-size:11px;font-family:var(--font-mono);color:var(--secondary-container);margin-top:4px;">📱 ${user.phone || '—'}</div>
                    </div>
                </div>

                <!-- Trust score -->
                <div style="padding:12px 16px;background:rgba(0,255,163,0.03);border:1px solid rgba(0,255,163,0.08);border-radius:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <span style="font-size:11px;font-family:var(--font-mono);color:var(--on-surface-variant);text-transform:uppercase;letter-spacing:0.08em;">Trust Score</span>
                        <span style="font-size:13px;font-weight:700;color:var(--secondary-container);">${user.trustScore || 75}/100</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-bar-fill" style="width:${user.trustScore || 75}%;"></div>
                    </div>
                </div>

                <!-- Quick links -->
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <button class="btn btn-ghost btn-full" id="btnGoSettings" style="justify-content:flex-start;gap:12px;">
                        <span class="material-symbols-outlined" style="font-size:18px;">settings</span>
                        Profile & Settings
                    </button>
                    <button class="btn btn-ghost btn-full" id="btnGoAnalytics" style="justify-content:flex-start;gap:12px;">
                        <span class="material-symbols-outlined" style="font-size:18px;">analytics</span>
                        View Analytics
                    </button>
                    <button class="btn btn-danger btn-full" id="btnProfileLogout" style="justify-content:flex-start;gap:12px;margin-top:4px;">
                        <span class="material-symbols-outlined" style="font-size:18px;">logout</span>
                        Sign Out
                    </button>
                </div>
            </div>
        `;

        this.modal({ title: 'My Profile', content });

        document.getElementById('btnGoSettings').onclick = () => {
            this.closeModal();
            location.hash = '#settings';
        };
        document.getElementById('btnGoAnalytics').onclick = () => {
            this.closeModal();
            location.hash = '#analytics';
        };
        document.getElementById('btnProfileLogout').onclick = () => {
            if (confirm('Sign out of your account?')) {
                API.logout();
            }
        };
    },

    // ── Support Modal ──
    showSupportModal() {
        const content = `
            <div style="display:flex;flex-direction:column;gap:20px;">
                <!-- FAQ items -->
                <div style="display:flex;flex-direction:column;gap:10px;">
                    ${[
                        { q: 'How do I add a new transaction?', a: 'Use the "Quick Entry" button in the sidebar, or go to the relevant page (Borrow, Expenses, etc.) and fill the form on the right side.' },
                        { q: 'How does the voice input work?', a: 'Tap the mic button on the Home page. Speak clearly in English, e.g. "Lent 500 to Ramesh" or "Expense 200 for food". Works best in Chrome.' },
                        { q: 'Is my data saved permanently?', a: 'Yes — all data is saved to MongoDB Atlas cloud database when you are logged in. Offline mode saves to your browser only.' },
                        { q: 'How do I settle a loan repayment?', a: 'Go to Borrow & Lend page, find the transaction, and click the "Settle" button to record a repayment.' },
                        { q: 'How do I pay employee salary?', a: 'Go to Payroll page, click "Disburse Payout" on an employee card to create a salary cycle, then use "Pay" to record installments.' },
                    ].map(item => `
                        <details style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px 16px;cursor:pointer;">
                            <summary style="font-size:13px;font-weight:600;color:var(--on-surface);list-style:none;display:flex;justify-content:space-between;align-items:center;">
                                ${item.q}
                                <span class="material-symbols-outlined" style="font-size:18px;color:var(--on-surface-variant);">expand_more</span>
                            </summary>
                            <p style="font-size:12px;color:var(--on-surface-variant);margin-top:10px;line-height:1.6;">${item.a}</p>
                        </details>
                    `).join('')}
                </div>

                <div style="padding:16px;background:rgba(0,255,163,0.02);border:1px solid rgba(0,255,163,0.08);border-radius:10px;text-align:center;">
                    <span class="material-symbols-outlined text-secondary" style="font-size:28px;display:block;margin-bottom:8px;">support_agent</span>
                    <p style="font-size:12px;color:var(--on-surface-variant);line-height:1.5;">Need more help? Contact support at<br>
                    <a href="mailto:support@khatabook.ai" style="color:var(--secondary-container);">support@khatabook.ai</a></p>
                </div>
            </div>
        `;

        this.modal({ title: 'Help & Support', content });
    },
};

window.UI = UI;

;
// js/pages/home.js
/* ============================================
   KHATABOOK AI — Home Dashboard Page Component
   ============================================ */

const HomePage = {
    async render() {
        let borrowSummary = { activeLent: { amount: 0 }, activeBorrowed: { amount: 0 }, netPosition: 0 };
        let expenseSummary = { thisMonth: 0, transactionCount: 0 };
        let payrollSummary = { pendingAmount: 0 };
        let shopSummary = { totalOutstanding: 0 };
        let monthlyReport = null;

        try {
            const [resBorrow, resExpense, resPayroll, resShop, resReport] = await Promise.all([
                API.request('/borrow/summary'),
                API.request('/expenses/summary'),
                API.request('/employees/payroll-summary'),
                API.request('/customers/summary'),
                API.request('/reports/monthly'),
            ]);
            if (resBorrow.success) borrowSummary = resBorrow.data;
            if (resExpense.success) expenseSummary = resExpense.data;
            if (resPayroll.success) payrollSummary = resPayroll.data;
            if (resShop.success) shopSummary = resShop.data;
            if (resReport.success) monthlyReport = resReport.data;
        } catch (e) {
            console.error('Error fetching dashboard summary:', e);
        }

        const user = Store.get('user') || { name: 'Business Owner', trustScore: 78 };
        const notifications = Store.get('notifications') || [];
        const unreadNotifs = notifications.filter(n => !n.isRead).slice(0, 3);

        return `
            <div class="animate-fade-in">
                <!-- Welcome Section -->
                <div class="page-header show-desktop" style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 32px;">
                    <div>
                        <div class="status-indicator">
                            <span class="status-dot"></span>
                            <span class="text-label text-secondary">OS Node Status: Synchronized</span>
                        </div>
                        <h1 class="text-display-mobile">Financial Operating System</h1>
                        <p class="text-body-sm text-muted">A premium AI ecosystem running local transactions for ${user.businessName || 'Informal Sector Merchant'}.</p>
                    </div>
                    <!-- Node Trust Metric Container -->
                    <div class="glass-panel" style="padding: 16px 24px; display:flex; gap:16px; align-items:center;">
                        <div>
                            <span class="text-label text-muted" style="display:block; margin-bottom: 4px;">Node Trust Profile</span>
                            <span class="text-title text-secondary" style="font-weight:700;">Score: ${user.trustScore}/100</span>
                        </div>
                        <div class="trust-stars">
                            ${`<span class="material-symbols-outlined filled">star</span>`.repeat(Math.round(user.trustScore/20))}
                            ${`<span class="material-symbols-outlined empty">star</span>`.repeat(5 - Math.round(user.trustScore/20))}
                        </div>
                    </div>
                </div>

                <!-- 4 MAIN MODULES BENTO LAYOUT -->
                <h3 class="text-label text-muted" style="margin-bottom: 16px;">Core Engines</h3>
                <div class="grid grid-4" style="margin-bottom: 32px;">
                    <!-- Module 1: Borrow & Lend -->
                    <div class="glass-panel card-accent-left stagger-1" style="padding: 24px; cursor:pointer;" onclick="location.hash='#borrow'">
                        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: 20px;">
                            <span class="material-symbols-outlined text-primary" style="font-size:32px;">account_balance_wallet</span>
                            <span class="badge badge-warning">Ledger</span>
                        </div>
                        <h4 class="text-title" style="margin-bottom: 4px;">Borrow & Lend</h4>
                        <span class="text-label text-muted" style="display:block; margin-bottom: 16px;">Fin-Relations</span>
                        <div style="display:flex; justify-content:space-between;">
                            <div>
                                <span class="text-label text-muted" style="font-size:10px;">LENT (RECEIVABLE)</span>
                                <span class="text-data text-secondary" style="display:block; font-weight:700;">${Utils.currencyShort(borrowSummary.activeLent.amount)}</span>
                            </div>
                            <div>
                                <span class="text-label text-muted" style="font-size:10px;">BORROWED (PAYABLE)</span>
                                <span class="text-data text-error" style="display:block; font-weight:700;">${Utils.currencyShort(borrowSummary.activeBorrowed.amount)}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Module 2: Expenses & Savings -->
                    <div class="glass-panel card-accent-left accent-green stagger-2" style="padding: 24px; cursor:pointer;" onclick="location.hash='#expenses'">
                        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: 20px;">
                            <span class="material-symbols-outlined text-secondary" style="font-size:32px;">query_stats</span>
                            <span class="badge badge-success">Analytics</span>
                        </div>
                        <h4 class="text-title" style="margin-bottom: 4px;">Expenses & Savings</h4>
                        <span class="text-label text-muted" style="display:block; margin-bottom: 16px;">Spending metrics</span>
                        <div>
                            <span class="text-label text-muted" style="font-size:10px;">SPENT (THIS MONTH)</span>
                            <span class="text-data text-primary" style="display:block; font-weight:700; font-size:18px;">${Utils.currency(expenseSummary.thisMonth)}</span>
                        </div>
                    </div>

                    <!-- Module 3: Employee Payments -->
                    <div class="glass-panel card-accent-left stagger-3" style="padding: 24px; cursor:pointer;" onclick="location.hash='#employees'">
                        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: 20px;">
                            <span class="material-symbols-outlined text-primary" style="font-size:32px;">groups</span>
                            <span class="badge badge-info">Workforce</span>
                        </div>
                        <h4 class="text-title" style="margin-bottom: 4px;">Personnel Payroll</h4>
                        <span class="text-label text-muted" style="display:block; margin-bottom: 16px;">Salaries & Contracts</span>
                        <div>
                            <span class="text-label text-muted" style="font-size:10px;">PENDING SETTLEMENT</span>
                            <span class="text-data text-error" style="display:block; font-weight:700; font-size:18px;">${Utils.currency(payrollSummary.pendingAmount)}</span>
                        </div>
                    </div>

                    <!-- Module 4: Customer Credit / Shop Khata -->
                    <div class="glass-panel card-accent-left accent-green stagger-4" style="padding: 24px; cursor:pointer;" onclick="location.hash='#credit'">
                        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: 20px;">
                            <span class="material-symbols-outlined text-secondary" style="font-size:32px;">storefront</span>
                            <span class="badge badge-success">Digital Khata</span>
                        </div>
                        <h4 class="text-title" style="margin-bottom: 4px;">Shop Credits</h4>
                        <span class="text-label text-muted" style="display:block; margin-bottom: 16px;">Kirana Ledger Entries</span>
                        <div>
                            <span class="text-label text-muted" style="font-size:10px;">TOTAL OUTSTANDING DUE</span>
                            <span class="text-data text-primary" style="display:block; font-weight:700; font-size:18px;">${Utils.currency(shopSummary.totalOutstanding)}</span>
                        </div>
                    </div>
                </div>

                <!-- Monthly Report Card -->
                ${monthlyReport ? `
                <div class="glass-panel" style="padding:28px;margin-bottom:32px;border-color:rgba(0,255,163,0.1);background:rgba(0,255,163,0.01);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
                        <div style="display:flex;gap:12px;align-items:center;">
                            <span class="material-symbols-outlined text-secondary" style="font-size:28px;">calendar_month</span>
                            <div>
                                <h3 class="text-headline" style="font-size:18px;">Month in Review — ${monthlyReport.month}</h3>
                                <span class="text-body-sm text-muted">Auto-generated financial summary</span>
                            </div>
                        </div>
                        <button class="btn btn-ghost btn-sm" onclick="location.hash='#analytics'">Full Analytics →</button>
                    </div>
                    <div class="grid grid-4" style="gap:16px;">
                        <div style="padding:16px;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.05);">
                            <span class="text-label text-muted" style="font-size:9px;display:block;margin-bottom:6px;">CASH FLOW</span>
                            <span class="text-data" style="font-size:18px;font-weight:700;color:${monthlyReport.summary.cashFlow >= 0 ? 'var(--secondary-container)' : 'var(--error)'};">
                                ${monthlyReport.summary.cashFlow >= 0 ? '+' : ''}${Utils.currencyShort(monthlyReport.summary.cashFlow)}
                            </span>
                            <span class="text-body-sm text-muted" style="font-size:10px;display:block;margin-top:2px;">Income − Expenses</span>
                        </div>
                        <div style="padding:16px;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.05);">
                            <span class="text-label text-muted" style="font-size:9px;display:block;margin-bottom:6px;">TOTAL EXPENSES</span>
                            <span class="text-data text-error" style="font-size:18px;font-weight:700;">${Utils.currencyShort(monthlyReport.summary.totalExpenses)}</span>
                            <span class="text-body-sm text-muted" style="font-size:10px;display:block;margin-top:2px;">${monthlyReport.topCategories[0] ? `Top: ${monthlyReport.topCategories[0]._id}` : 'No expenses'}</span>
                        </div>
                        <div style="padding:16px;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.05);">
                            <span class="text-label text-muted" style="font-size:9px;display:block;margin-bottom:6px;">NET LENDING POSITION</span>
                            <span class="text-data" style="font-size:18px;font-weight:700;color:${monthlyReport.summary.netPosition >= 0 ? 'var(--secondary-container)' : 'var(--error)'};">
                                ${Utils.currencyShort(monthlyReport.summary.netPosition)}
                            </span>
                            <span class="text-body-sm text-muted" style="font-size:10px;display:block;margin-top:2px;">Lent − Borrowed</span>
                        </div>
                        <div style="padding:16px;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.05);">
                            <span class="text-label text-muted" style="font-size:9px;display:block;margin-bottom:6px;">OUTSTANDING CREDIT</span>
                            <span class="text-data text-primary" style="font-size:18px;font-weight:700;">${Utils.currencyShort(monthlyReport.summary.totalOutstanding)}</span>
                            <span class="text-body-sm text-muted" style="font-size:10px;display:block;margin-top:2px;">${monthlyReport.summary.newCustomers} new customers</span>
                        </div>
                    </div>
                    ${monthlyReport.topCategories.length > 0 ? `
                    <div style="margin-top:16px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.05);">
                        <span class="text-label text-muted" style="font-size:9px;display:block;margin-bottom:10px;">TOP EXPENSE CATEGORIES</span>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            ${monthlyReport.topCategories.slice(0,5).map(cat => `
                                <div style="display:flex;align-items:center;gap:6px;padding:6px 12px;background:rgba(255,255,255,0.03);border-radius:20px;border:1px solid rgba(255,255,255,0.06);">
                                    <span class="material-symbols-outlined" style="font-size:14px;color:${Utils.categoryColor(cat._id)};">${Utils.categoryIcon(cat._id)}</span>
                                    <span style="font-size:11px;font-family:var(--font-mono);text-transform:capitalize;">${cat._id}</span>
                                    <span style="font-size:11px;font-weight:700;color:var(--primary);">${Utils.currencyShort(cat.total)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>` : ''}
                </div>` : ''}

                <!-- Secondary layout: Active Alerts & Realtime Actions -->
                <div class="grid grid-12">
                    <!-- Left Bento Box: AI Alerts Feed -->
                    <div class="glass-panel col-span-8" style="padding: 32px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 24px;">
                            <h3 class="text-headline">Realtime Action Buffer</h3>
                            <span class="material-symbols-outlined text-muted" style="cursor:pointer;" onclick="location.hash='#analytics'">auto_awesome</span>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:16px;">
                            ${unreadNotifs.length > 0 ? unreadNotifs.map(notif => `
                                <div class="glass-panel" style="padding: 16px 20px; display:flex; gap:16px; align-items:start; background: rgba(255,255,255,0.02);">
                                    <span class="material-symbols-outlined text-${notif.type === 'overdue' ? 'error' : 'primary'}" style="font-size:24px;">
                                        ${notif.type === 'overdue' ? 'warning' : 'auto_awesome'}
                                    </span>
                                    <div style="flex:1">
                                        <h5 class="text-title" style="font-size:14px; font-weight:600; margin-bottom:4px;">${notif.title}</h5>
                                        <p class="text-body-sm text-muted" style="font-size:13px; line-height:1.4;">${notif.message}</p>
                                    </div>
                                    <span class="text-label text-muted" style="font-size:10px;">${Utils.timeAgo(notif.createdAt)}</span>
                                </div>
                            `).join('') : `
                                <div style="padding:48px 0; text-align:center;">
                                    <span class="material-symbols-outlined text-muted" style="font-size:40px; margin-bottom:12px; display:block;">done_all</span>
                                    <p class="text-body-sm text-muted">All clear! No urgent financial alerts at this block.</p>
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Right Bento Box: AI Quick Voice Entry Terminal & Actions -->
                    <div class="glass-panel col-span-4" style="padding: 32px; display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <h3 class="text-headline" style="margin-bottom: 8px;">Voice Interface</h3>
                            <p class="text-body-sm text-muted" style="margin-bottom: 24px;">Authorize entries hands-free using deep natural speech extraction.</p>
                            
                            <!-- Voice Input Micro-panel -->
                            <div class="glass-panel" style="padding: 24px; text-align:center; background: rgba(0,255,163,0.01); border-color: rgba(0,255,163,0.05); margin-bottom:24px;">
                                <div class="avatar animate-pulse-glow" id="btnVoiceMic" style="width:64px; height:64px; background: rgba(0,255,163,0.08); border-color: var(--secondary-container); color: var(--secondary-container); margin: 0 auto 16px; cursor:pointer;">
                                    <span class="material-symbols-outlined" style="font-size:28px;">mic</span>
                                </div>
                                <span class="text-label text-secondary" style="font-size:10px; display:block; margin-bottom:4px;">Tap mic and speak</span>
                                <span class="text-body-sm text-muted" id="voiceStatus" style="font-size:12px;">e.g. "Lent 500 to Ramesh" or "Expense 200 for food"</span>
                            </div>
                        </div>

                        <button class="btn btn-secondary btn-full" onclick="UI.showQuickEntryModal()">
                            <span class="material-symbols-outlined">add</span>
                            Quick Entry Form
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        const btnMic = document.getElementById('btnVoiceMic');
        const voiceStatus = document.getElementById('voiceStatus');
        if (!btnMic) return;

        let lastTranscript = '';

        btnMic.onclick = () => {
            if (VoiceInput.isListening) {
                VoiceInput.stop();
                return;
            }

            if (!VoiceInput.isSupported()) {
                UI.toast('Speech recognition not supported. Use Chrome browser.', 'error');
                return;
            }

            // Listening state
            btnMic.style.background = 'rgba(255,207,156,0.12)';
            btnMic.style.borderColor = 'var(--primary)';
            btnMic.style.color = 'var(--primary)';
            voiceStatus.textContent = '🎙 Listening... speak now';

            VoiceInput.start(
                // onResult
                (transcript, isFinal) => {
                    lastTranscript = transcript;
                    voiceStatus.textContent = `"${transcript}"`;

                    if (isFinal) {
                        btnMic.style.background = '';
                        btnMic.style.borderColor = '';
                        btnMic.style.color = '';

                        const parsed = VoiceInput.parseVoiceCommand(transcript);
                        if (parsed.parsed) {
                            voiceStatus.textContent = `Parsed: ${transcript}`;
                            HomePage._handleVoiceTransaction(parsed);
                        } else {
                            voiceStatus.textContent = `Heard: "${transcript}" — couldn't parse`;
                            UI.toast(`Heard: "${transcript}" — try saying "lent 500 to Ramesh" or "expense 200 for food"`, 'warning', 6000);
                        }
                    }
                },
                // onError
                (errMsg) => {
                    btnMic.style.background = '';
                    btnMic.style.borderColor = '';
                    btnMic.style.color = '';
                    voiceStatus.textContent = errMsg;
                    UI.toast(errMsg, 'error');
                },
                // onEnd
                () => {
                    btnMic.style.background = '';
                    btnMic.style.borderColor = '';
                    btnMic.style.color = '';
                    if (!lastTranscript) {
                        voiceStatus.textContent = 'No speech detected. Try again.';
                    }
                }
            );
        };
    },

    async _handleVoiceTransaction(parsed) {
        try {
            if (parsed.module === 'borrow') {
                if (!parsed.name) {
                    UI.toast(`Heard amount ₹${parsed.amount} but no name. Say "lent 500 to Ramesh"`, 'warning', 5000);
                    return;
                }
                await API.request('/borrow', {
                    method: 'POST',
                    body: {
                        type: parsed.type,
                        counterpartyName: parsed.name,
                        amount: parsed.amount,
                        description: `Voice entry: ${parsed.raw}`,
                    }
                });
                UI.toast(`✓ ${parsed.type === 'lend' ? 'Lent' : 'Borrowed'} ₹${parsed.amount} ${parsed.name ? 'with ' + parsed.name : ''} saved`, 'success');
            } else if (parsed.module === 'expense') {
                await API.request('/expenses', {
                    method: 'POST',
                    body: {
                        type: parsed.type,
                        amount: parsed.amount,
                        category: parsed.category || 'other',
                        description: `Voice entry: ${parsed.raw}`,
                        date: new Date().toISOString(),
                        paymentMethod: 'cash',
                    }
                });
                UI.toast(`✓ ${parsed.type === 'expense' ? 'Expense' : 'Income'} ₹${parsed.amount} saved`, 'success');
            } else {
                UI.toast(`Heard ₹${parsed.amount} — couldn't determine type. Try "lent", "expense", "borrowed"`, 'warning', 5000);
                return;
            }
            window.Router.refresh();
        } catch (err) {
            UI.toast('Failed to save voice entry: ' + err.message, 'error');
        }
    }
};

window.HomePage = HomePage;

;
// js/pages/borrow.js
/* ============================================
   KHATABOOK AI — Borrow & Lend Ledger Page Component
   ============================================ */

const BorrowPage = {
    _searchQuery: '',
    _filterType: 'all',

    async render() {
        let transactions = [];
        let summary = { activeLent: { amount: 0, count: 0 }, activeBorrowed: { amount: 0, count: 0 }, netPosition: 0 };

        try {
            const params = new URLSearchParams();
            if (this._searchQuery) params.set('search', this._searchQuery);
            if (this._filterType !== 'all') params.set('type', this._filterType);

            const resTrans = await API.request(`/borrow?${params}`);
            if (resTrans.success) transactions = resTrans.data;

            const resSum = await API.request('/borrow/summary');
            if (resSum.success) summary = resSum.data;
        } catch (e) {
            console.error('Error rendering BorrowPage:', e);
        }

        return `
            <div class="animate-fade-in">
                <div class="grid grid-3" style="margin-bottom:32px;">
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block;margin-bottom:8px;">Active Receivables (Lent)</span>
                        <span class="text-data-lg text-secondary">${Utils.currency(summary.activeLent.amount)}</span>
                        <span class="text-body-sm text-muted" style="display:block;margin-top:4px;">Across ${summary.activeLent.count || 0} active loans</span>
                    </div>
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block;margin-bottom:8px;">Active Payables (Borrowed)</span>
                        <span class="text-data-lg text-error">${Utils.currency(summary.activeBorrowed.amount)}</span>
                        <span class="text-body-sm text-muted" style="display:block;margin-top:4px;">Across ${summary.activeBorrowed.count || 0} pending commitments</span>
                    </div>
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block;margin-bottom:8px;">Net Capital Position</span>
                        <span class="text-data-lg ${summary.netPosition >= 0 ? 'text-secondary' : 'text-error'}">${Utils.currency(summary.netPosition)}</span>
                        <span class="text-body-sm text-muted" style="display:block;margin-top:4px;">Net asset worth</span>
                    </div>
                </div>

                <div class="grid grid-12">
                    <div class="glass-panel col-span-8" style="padding:32px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
                            <h3 class="text-headline">Ledger Feed</h3>
                            <button class="btn btn-secondary btn-sm" id="btnNewTransaction">
                                <span class="material-symbols-outlined">add</span> Create Entry
                            </button>
                        </div>

                        <!-- Search + Filter -->
                        <div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
                            <div style="flex:1;min-width:180px;position:relative;">
                                <span class="material-symbols-outlined" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:18px;color:var(--on-surface-variant);">search</span>
                                <input type="text" id="borrowSearch" placeholder="Search name, phone, notes..."
                                    value="${this._searchQuery}"
                                    style="padding-left:40px;background:rgba(255,255,255,0.04);border-color:rgba(255,255,255,0.1);">
                            </div>
                            <div style="display:flex;gap:6px;">
                                ${['all','lend','borrow'].map(f => `
                                    <button class="btn btn-sm ${this._filterType === f ? 'btn-primary' : 'btn-ghost'}" id="filterBtn_${f}">
                                        ${f === 'all' ? 'All' : f === 'lend' ? 'Lent' : 'Borrowed'}
                                    </button>`).join('')}
                            </div>
                        </div>

                        <div style="overflow-x:auto">
                            <table style="width:100%;border-collapse:collapse;text-align:left;">
                                <thead>
                                    <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
                                        <th class="text-label text-muted" style="padding:12px 8px;">Counterparty</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;">Type</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;text-align:right;">Amount</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;text-align:right;">Pending</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;text-align:center;">Due Date</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;text-align:right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${transactions.length > 0 ? transactions.map(t => {
                                        const isLend = t.type === 'lend';
                                        const isOverdue = t.dueDate && Utils.daysUntil(t.dueDate) < 0 && t.status !== 'completed';
                                        const tid = t._id || t.id;
                                        return `
                                        <tr style="border-bottom:1px solid rgba(255,255,255,0.04);" class="hover-row">
                                            <td style="padding:16px 8px;">
                                                <div style="display:flex;align-items:center;gap:12px;">
                                                    <div class="avatar avatar-sm">${Utils.initials(t.counterpartyName)}</div>
                                                    <div>
                                                        <span style="font-size:14px;font-weight:600;display:block;">${t.counterpartyName}</span>
                                                        <span class="text-muted" style="font-size:12px;">${t.counterpartyPhone || 'No Phone'}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style="padding:16px 8px;">
                                                <span class="badge ${isLend ? 'badge-success' : 'badge-danger'}">${isLend ? 'Lent' : 'Borrowed'}</span>
                                            </td>
                                            <td style="padding:16px 8px;text-align:right;font-weight:600;">${Utils.currency(t.amount)}</td>
                                            <td style="padding:16px 8px;text-align:right;font-weight:600;color:${isLend ? 'var(--secondary-container)' : 'var(--error)'}">
                                                ${Utils.currency(t.pendingAmount)}
                                            </td>
                                            <td style="padding:16px 8px;text-align:center;font-size:12px;font-family:var(--font-mono);">
                                                ${t.dueDate ? `<span class="${isOverdue ? 'text-error' : 'text-muted'}">${Utils.formatDate(t.dueDate)}${isOverdue ? '<br><span style="font-size:10px;">(Overdue)</span>' : ''}</span>` : '—'}
                                            </td>
                                            <td style="padding:16px 8px;text-align:right;">
                                                <div style="display:flex;gap:6px;justify-content:flex-end;">
                                                    ${t.status !== 'completed' ? `
                                                        <button class="btn btn-primary btn-sm btnRepayAction" data-id="${tid}" data-name="${t.counterpartyName}" data-pending="${t.pendingAmount}">Settle</button>
                                                    ` : `<span class="material-symbols-outlined text-success" style="font-size:20px;">check_circle</span>`}
                                                    ${t.counterpartyPhone && t.status !== 'completed' ? `
                                                        <button class="btn btn-ghost btn-sm btnSendReminder" data-id="${tid}" title="Send WhatsApp reminder">
                                                            <span class="material-symbols-outlined" style="font-size:15px;">send</span>
                                                        </button>` : ''}
                                                </div>
                                            </td>
                                        </tr>`;
                                    }).join('') : `
                                        <tr><td colspan="6" style="padding:48px 0;text-align:center;">
                                            <span class="material-symbols-outlined text-muted" style="font-size:40px;display:block;margin-bottom:12px;">receipt_long</span>
                                            <p class="text-body-sm text-muted">${this._searchQuery ? `No results for "${this._searchQuery}"` : 'No transactions found.'}</p>
                                        </td></tr>`}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="glass-panel col-span-4" style="padding:32px;">
                        <h3 class="text-headline" style="margin-bottom:8px;">New Entry</h3>
                        <p class="text-body-sm text-muted" style="margin-bottom:24px;">Log a new lending/borrowing agreement.</p>
                        <form id="ledgerForm" style="display:flex;flex-direction:column;gap:16px;">
                            <div>
                                <label class="text-label text-muted">Counterparty Name</label>
                                <input type="text" id="cpName" placeholder="Enter name" required>
                            </div>
                            <div>
                                <label class="text-label text-muted">Mobile Phone (for WhatsApp reminders)</label>
                                <input type="tel" id="cpPhone" placeholder="10-digit number">
                            </div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                                <div>
                                    <label class="text-label text-muted">Type</label>
                                    <select id="cpType">
                                        <option value="lend">I Lent (+)</option>
                                        <option value="borrow">I Borrowed (-)</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="text-label text-muted">Amount (₹)</label>
                                    <input type="number" id="cpAmount" placeholder="0.00" required>
                                </div>
                            </div>
                            <div>
                                <label class="text-label text-muted">Due Date</label>
                                <input type="date" id="cpDueDate">
                            </div>
                            <div>
                                <label class="text-label text-muted">Purpose / Notes</label>
                                <input type="text" id="cpDesc" placeholder="e.g. Shop fittings, stock">
                            </div>
                            <button type="submit" class="btn btn-primary btn-full" style="margin-top:8px;">Commit Entry</button>
                        </form>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        const searchInput = document.getElementById('borrowSearch');
        if (searchInput) {
            searchInput.oninput = Utils.debounce((e) => {
                BorrowPage._searchQuery = e.target.value.trim();
                window.Router.refresh();
            }, 400);
        }

        ['all', 'lend', 'borrow'].forEach(f => {
            const btn = document.getElementById(`filterBtn_${f}`);
            if (btn) btn.onclick = () => { BorrowPage._filterType = f; window.Router.refresh(); };
        });

        const form = document.getElementById('ledgerForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                try {
                    await API.request('/borrow', {
                        method: 'POST',
                        body: {
                            type: document.getElementById('cpType').value,
                            counterpartyName: document.getElementById('cpName').value.trim(),
                            counterpartyPhone: document.getElementById('cpPhone').value.trim(),
                            amount: parseFloat(document.getElementById('cpAmount').value),
                            dueDate: document.getElementById('cpDueDate').value,
                            description: document.getElementById('cpDesc').value.trim(),
                        }
                    });
                    UI.toast('Ledger transaction committed', 'success');
                    window.Router.refresh();
                } catch (err) { UI.toast(err.message, 'error'); }
            };
        }

        document.querySelectorAll('.btnRepayAction').forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                const pending = parseFloat(btn.getAttribute('data-pending'));
                UI.modal({
                    title: 'Settle Debt Entry',
                    content: `
                        <div style="display:flex;flex-direction:column;gap:16px;">
                            <p class="text-body-sm text-muted">Repayment for <strong>${name}</strong> — outstanding: <strong>${Utils.currency(pending)}</strong></p>
                            <div><label class="text-label text-muted">Amount (₹)</label>
                            <input type="number" id="repayAmt" value="${pending}" max="${pending}" min="1"></div>
                            <div><label class="text-label text-muted">Payment Mode</label>
                            <select id="repayMethod">
                                <option value="cash">Cash</option>
                                <option value="upi">UPI</option>
                                <option value="bank">Bank Transfer</option>
                            </select></div>
                        </div>`,
                    actions: [{ id: 'btnRepaySubmit', label: 'Post Repayment', type: 'primary',
                        onClick: async (e, close) => {
                            const amount = parseFloat(document.getElementById('repayAmt').value);
                            const method = document.getElementById('repayMethod').value;
                            if (!amount || amount <= 0 || amount > pending) { UI.toast('Invalid amount', 'error'); return; }
                            try {
                                await API.request(`/borrow/${id}/repay`, { method: 'POST', body: { amount, method } });
                                UI.toast('Repayment posted', 'success');
                                close(); window.Router.refresh();
                            } catch (err) { UI.toast(err.message, 'error'); }
                        }
                    }]
                });
            };
        });

        document.querySelectorAll('.btnSendReminder').forEach(btn => {
            btn.onclick = async () => {
                const id = btn.getAttribute('data-id');
                btn.disabled = true;
                try {
                    const res = await API.request(`/reports/remind/transaction/${id}`, { method: 'POST' });
                    UI.toast(res.simulated ? '📱 Reminder logged (add Twilio to send real WhatsApp)' : '✅ WhatsApp reminder sent!', 'success', 5000);
                } catch (err) { UI.toast('Failed to send reminder', 'error'); }
                finally { btn.disabled = false; }
            };
        });

        const btnNew = document.getElementById('btnNewTransaction');
        if (btnNew) btnNew.onclick = () => document.getElementById('cpName')?.focus();
    }
};

window.BorrowPage = BorrowPage;

;
// js/pages/expenses.js
/* ============================================
   KHATABOOK AI — Expenditure & Savings Page Component
   ============================================ */

const ExpensesPage = {
    _searchQuery: '',
    _filterType: 'all',

    async render() {
        let expenses = [];
        let summary = { thisMonth: 0, lastMonth: 0, changePercent: 0, byCategory: [], transactionCount: 0 };
        let savingsGoals = [];

        try {
            const params = new URLSearchParams();
            if (this._searchQuery) params.set('search', this._searchQuery);
            if (this._filterType !== 'all') params.set('type', this._filterType);

            const resExp = await API.request(`/expenses?${params}`);
            if (resExp.success) expenses = resExp.data;

            const resSum = await API.request('/expenses/summary');
            if (resSum.success) summary = resSum.data;

            const resSav = await API.request('/expenses/savings');
            if (resSav.success) savingsGoals = resSav.data;
        } catch (e) {
            console.error('Error rendering ExpensesPage:', e);
        }

        return `
            <div class="animate-fade-in">
                <!-- Page Top Metrics -->
                <div class="grid grid-3" style="margin-bottom:32px;">
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Month Spend Outflow</span>
                        <span class="text-data-lg text-primary">${Utils.currency(summary.thisMonth)}</span>
                        <div style="display:flex; align-items:center; gap:6px; margin-top:4px;">
                            <span class="badge ${parseFloat(summary.changePercent) <= 0 ? 'badge-success' : 'badge-danger'}">
                                ${summary.changePercent}%
                            </span>
                            <span class="text-body-sm text-muted">vs last month</span>
                        </div>
                    </div>
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Active Savings Goals</span>
                        <span class="text-data-lg text-secondary">${savingsGoals.length} Active</span>
                        <span class="text-body-sm text-muted" style="display:block; margin-top:4px;">Allocated towards targets</span>
                    </div>
                    <div class="glass-panel" style="padding:24px; display:flex; flex-direction:column; justify-content:center;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">AI Budget Outlook</span>
                        <span class="text-title text-secondary" style="font-weight:700;">Optimized</span>
                        <span class="text-body-sm text-muted" style="margin-top:2px;">Target savings efficiency: 84%</span>
                    </div>
                </div>

                <div class="grid grid-12">
                    <!-- Left: Expenses Feed -->
                    <div class="glass-panel col-span-8" style="padding:32px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
                            <h3 class="text-headline">Expenditure Records</h3>
                            <button class="btn btn-secondary btn-sm" id="btnNewExpense">
                                <span class="material-symbols-outlined">add</span> Log Expense
                            </button>
                        </div>

                        <!-- Search + Filter Bar -->
                        <div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
                            <div style="flex:1;min-width:180px;position:relative;">
                                <span class="material-symbols-outlined" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:18px;color:var(--on-surface-variant);">search</span>
                                <input type="text" id="expenseSearch" placeholder="Search description, category..."
                                    value="${this._searchQuery}"
                                    style="padding-left:40px;background:rgba(255,255,255,0.04);border-color:rgba(255,255,255,0.1);">
                            </div>
                            <div style="display:flex;gap:6px;">
                                ${['all','expense','income'].map(f => `
                                    <button class="btn btn-sm ${this._filterType === f ? 'btn-primary' : 'btn-ghost'}" id="expFilterBtn_${f}">
                                        ${f === 'all' ? 'All' : f === 'expense' ? 'Expenses' : 'Income'}
                                    </button>`).join('')}
                            </div>
                        </div>
                        <div style="overflow-x:auto">
                            <table style="width:100%; border-collapse:collapse; text-align:left;">
                                <thead>
                                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
                                        <th class="text-label text-muted" style="padding:12px 8px;">Date</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;">Category</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;">Description</th>
                                        <th class="text-label text-muted" style="padding:12px 8px;">Method</th>
                                        <th class="text-label text-muted" style="padding:12px 8px; text-align:right;">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${expenses.length > 0 ? expenses.map(e => `
                                        <tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
                                            <td style="padding:14px 8px; font-family:var(--font-mono); font-size:12px; color:var(--on-surface-variant);">
                                                ${Utils.formatDate(e.date)}
                                            </td>
                                            <td style="padding:14px 8px; display:flex; align-items:center; gap:8px;">
                                                <span class="material-symbols-outlined" style="color:${Utils.categoryColor(e.category)}; font-size:18px;">
                                                    ${Utils.categoryIcon(e.category)}
                                                </span>
                                                <span style="text-transform:capitalize; font-size:13px;">${e.category}</span>
                                            </td>
                                            <td style="padding:14px 8px; font-size:13px;">${e.description || '—'}</td>
                                            <td style="padding:14px 8px; font-family:var(--font-mono); font-size:11px; text-transform:uppercase; color:var(--on-surface-variant);">
                                                ${e.paymentMethod || 'cash'}
                                            </td>
                                            <td style="padding:14px 8px; text-align:right; font-weight:600; color:${e.type === 'expense' ? 'var(--on-surface)' : 'var(--secondary-container)'}">
                                                ${e.type === 'expense' ? '-' : '+'}${Utils.currency(e.amount)}
                                            </td>
                                        </tr>
                                    `).join('') : `
                                        <tr>
                                            <td colspan="5" style="padding:48px 0; text-align:center;">
                                                <p class="text-body-sm text-muted">No transaction logs in buffer.</p>
                                            </td>
                                        </tr>
                                    `}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Right Bento: Savings Goals & Add form -->
                    <div class="col-span-4" style="display:flex; flex-direction:column; gap:24px;">
                        <!-- Savings targets widget -->
                        <div class="glass-panel" style="padding:32px;">
                            <h3 class="text-headline" style="margin-bottom:20px;">Savings Targets</h3>
                            <div style="display:flex; flex-direction:column; gap:20px;">
                                ${savingsGoals.length > 0 ? savingsGoals.map(goal => {
                                    const percent = Utils.percent(goal.savedAmount, goal.targetAmount);
                                    return `
                                        <div>
                                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                                <div style="display:flex; gap:10px; align-items:center;">
                                                    <span class="material-symbols-outlined" style="color:${goal.color};">${goal.icon || 'savings'}</span>
                                                    <span class="text-title" style="font-size:13px; font-weight:600;">${goal.title}</span>
                                                </div>
                                                <span class="text-label" style="color:${goal.color}; font-size:11px;">${percent}%</span>
                                            </div>
                                            <div class="progress-bar" style="margin-bottom:8px;">
                                                <div class="progress-bar-fill" style="width:${percent}%; background:${goal.color}; box-shadow: 0 0 10px ${goal.color}40;"></div>
                                            </div>
                                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                                <span class="text-body-sm text-muted" style="font-size:11px;">
                                                    ${Utils.currency(goal.savedAmount)} of ${Utils.currency(goal.targetAmount)}
                                                </span>
                                                <button class="btn btn-ghost btn-sm btnAddSavings" data-id="${goal._id || goal.id}" style="padding:4px 10px; font-size:10px;">
                                                    Allocate
                                                </button>
                                            </div>
                                        </div>
                                    `;
                                }).join('') : `
                                    <p class="text-body-sm text-muted" style="text-align:center;">No targets defined.</p>
                                `}
                            </div>
                        </div>

                        <!-- Add target Form -->
                        <div class="glass-panel" style="padding:32px;">
                            <h3 class="text-headline" style="margin-bottom:16px;">New Target</h3>
                            <form id="goalForm" style="display:flex; flex-direction:column; gap:12px;">
                                <div>
                                    <label class="text-label text-muted">Target Title</label>
                                    <input type="text" id="goalTitle" placeholder="e.g. Display Counter" required>
                                </div>
                                <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                                    <div>
                                        <label class="text-label text-muted">Amount (₹)</label>
                                        <input type="number" id="goalAmount" placeholder="0.00" required>
                                    </div>
                                    <div>
                                        <label class="text-label text-muted">Theme Color</label>
                                        <select id="goalColor">
                                            <option value="#00ffa3">Emerald</option>
                                            <option value="#ffcf9c">Amber</option>
                                            <option value="#ffb4ab">Rose</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" class="btn btn-secondary btn-full" style="margin-top:8px;">
                                    Create Target
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        // Search with debounce
        const searchInput = document.getElementById('expenseSearch');
        if (searchInput) {
            searchInput.oninput = Utils.debounce((e) => {
                ExpensesPage._searchQuery = e.target.value.trim();
                window.Router.refresh();
            }, 400);
        }

        // Filter buttons
        ['all', 'expense', 'income'].forEach(f => {
            const btn = document.getElementById(`expFilterBtn_${f}`);
            if (btn) btn.onclick = () => { ExpensesPage._filterType = f; window.Router.refresh(); };
        });

        // Log expense form dialog trigger
        const btnNew = document.getElementById('btnNewExpense');
        if (btnNew) {
            btnNew.onclick = () => {
                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                            <div>
                                <label class="text-label text-muted">Flow Type</label>
                                <select id="expType">
                                    <option value="expense">Outflow (Expense)</option>
                                    <option value="income">Inflow (Income)</option>
                                </select>
                            </div>
                            <div>
                                <label class="text-label text-muted">Amount (₹)</label>
                                <input type="number" id="expAmount" placeholder="0.00" required>
                            </div>
                        </div>
                        <div>
                            <label class="text-label text-muted">Category</label>
                            <select id="expCategory">
                                <option value="food">Food & Snacks</option>
                                <option value="fuel">Fuel & Logistics</option>
                                <option value="rent">Rent / Premises</option>
                                <option value="utilities">Electricity & Water</option>
                                <option value="shopping">Office Supplies</option>
                                <option value="groceries">Raw Materials</option>
                                <option value="business">syndicate operational</option>
                                <option value="other">Other general</option>
                            </select>
                        </div>
                        <div>
                            <label class="text-label text-muted">Payment Mode</label>
                            <select id="expMethod">
                                <option value="cash">Cash Outlay</option>
                                <option value="upi">UPI instant transfer</option>
                                <option value="card">Business Debit Card</option>
                            </select>
                        </div>
                        <div>
                            <label class="text-label text-muted">Description / Details</label>
                            <input type="text" id="expDesc" placeholder="Describe outlay...">
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Record Outlay',
                    content,
                    actions: [
                        {
                            id: 'btnExpSubmit',
                            label: 'Commit Record',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const type = document.getElementById('expType').value;
                                const amount = parseFloat(document.getElementById('expAmount').value);
                                const category = document.getElementById('expCategory').value;
                                const paymentMethod = document.getElementById('expMethod').value;
                                const description = document.getElementById('expDesc').value.trim();

                                if (!amount || amount <= 0) {
                                    UI.toast('Please input a valid transaction sum', 'error');
                                    return;
                                }

                                try {
                                    await API.request('/expenses', {
                                        method: 'POST',
                                        body: { type, amount, category, paymentMethod, description }
                                    });
                                    UI.toast('Outflow record committed', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        }

        // Add savings target form
        const goalForm = document.getElementById('goalForm');
        if (goalForm) {
            goalForm.onsubmit = async (e) => {
                e.preventDefault();
                const title = document.getElementById('goalTitle').value.trim();
                const targetAmount = parseFloat(document.getElementById('goalAmount').value);
                const color = document.getElementById('goalColor').value;

                try {
                    await API.request('/expenses/savings', {
                        method: 'POST',
                        body: { title, targetAmount, color }
                    });
                    UI.toast('Savings goal created', 'success');
                    window.Router.refresh();
                } catch (err) {
                    UI.toast(err.message, 'error');
                }
            };
        }

        // Savings allocations handler
        const savingsBtns = document.querySelectorAll('.btnAddSavings');
        savingsBtns.forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <p class="text-body-sm text-muted">Input amount to allocate from cash reserve to this goal budget.</p>
                        <div>
                            <label class="text-label text-muted">Allocation Sum (₹)</label>
                            <input type="number" id="allocAmount" placeholder="e.g. 500" min="1" required>
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Allocate Savings Budget',
                    content,
                    actions: [
                        {
                            id: 'btnAllocSubmit',
                            label: 'Post Allocation',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const amount = parseFloat(document.getElementById('allocAmount').value);
                                if (!amount || amount <= 0) {
                                    UI.toast('Please input a valid positive amount', 'error');
                                    return;
                                }

                                try {
                                    await API.request(`/expenses/savings/${id}/contribute`, {
                                        method: 'POST',
                                        body: { amount }
                                    });
                                    UI.toast('Savings budget allocated', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        });
    }
};

window.ExpensesPage = ExpensesPage;

;
// js/pages/employees.js
/* ============================================
   KHATABOOK AI — Personnel & Payroll Page Component
   ============================================ */

const EmployeesPage = {
    async render() {
        let employees = [];
        let salaries = [];
        let summary = { pendingAmount: 0, pendingCount: 0, paidAmount: 0, totalEmployees: 0 };

        try {
            const resEmp = await API.request('/employees');
            if (resEmp.success) employees = resEmp.data;

            const resSal = await API.request('/employees/salaries');
            if (resSal.success) salaries = resSal.data;

            const resSum = await API.request('/employees/payroll-summary');
            if (resSum.success) summary = resSum.data;
        } catch (e) {
            console.error('Error rendering EmployeesPage:', e);
        }

        return `
            <div class="animate-fade-in">
                <!-- Header Stats Cards -->
                <div class="grid grid-3" style="margin-bottom:32px;">
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Pending Payroll Settlement</span>
                        <span class="text-data-lg text-error">${Utils.currency(summary.pendingAmount)}</span>
                        <span class="text-body-sm text-muted" style="display:block; margin-top:4px;">Across ${summary.pendingCount} cycles</span>
                    </div>
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Settled (This Cycle)</span>
                        <span class="text-data-lg text-secondary">${Utils.currency(summary.paidAmount)}</span>
                        <span class="text-body-sm text-muted" style="display:block; margin-top:4px;">Disbursed workforce payout</span>
                    </div>
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Syndicate Headcount</span>
                        <span class="text-data-lg text-primary">${summary.totalEmployees} Members</span>
                        <span class="text-body-sm text-muted" style="display:block; margin-top:4px;">Verified active employees</span>
                    </div>
                </div>

                <div class="grid grid-12">
                    <!-- Left: Personnel Roster -->
                    <div class="glass-panel col-span-8" style="padding:32px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
                            <h3 class="text-headline">Workforce Roster</h3>
                            <button class="btn btn-secondary btn-sm" id="btnNewEmployee">
                                <span class="material-symbols-outlined">person_add</span> Onboard Employee
                            </button>
                        </div>

                        <!-- Personnel Grid Cards -->
                        <div class="grid grid-2">
                            ${employees.length > 0 ? employees.map(emp => {
                                const trust = Utils.trustLevel(emp.trustScore || 85);
                                return `
                                    <div class="glass-panel" style="padding:20px; display:flex; flex-direction:column; gap:16px;">
                                        <div style="display:flex; justify-content:space-between; align-items:start;">
                                            <div style="display:flex; gap:12px; align-items:center;">
                                                <div class="avatar">${Utils.initials(emp.name)}</div>
                                                <div>
                                                    <h4 class="text-title" style="font-size:15px; font-weight:600;">${emp.name}</h4>
                                                    <span class="text-label text-muted" style="font-size:10px;">${emp.role || 'Personnel'}</span>
                                                </div>
                                            </div>
                                            <span class="badge badge-success" style="font-size:10px;">ACTIVE</span>
                                        </div>

                                        <div style="display:flex; justify-content:space-between; border-top:1px solid rgba(255,255,255,0.04); padding-top:12px;">
                                            <div>
                                                <span class="text-label text-muted" style="font-size:9px;">Monthly Wage</span>
                                                <span class="text-data" style="display:block; font-weight:700;">${Utils.currency(emp.salary)}</span>
                                            </div>
                                            <div style="text-align:right;">
                                                <span class="text-label text-muted" style="font-size:9px;">Trust Level</span>
                                                <span class="text-data" style="display:block; color:${trust.color}; font-weight:700;">${trust.label}</span>
                                            </div>
                                        </div>

                                        <div style="display:flex; gap:8px;">
                                            <button class="btn btn-primary btn-sm btnTriggerPayroll btn-full" data-id="${emp._id || emp.id}" data-name="${emp.name}" data-salary="${emp.salary}">
                                                Disburse Payout
                                            </button>
                                        </div>
                                    </div>
                                `;
                            }).join('') : `
                                <div class="col-span-2" style="padding:48px 0; text-align:center;">
                                    <p class="text-body-sm text-muted">No employees onboarded to roster.</p>
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Right Bento: Active Payroll Cycles Feed -->
                    <div class="glass-panel col-span-4" style="padding:32px;">
                        <h3 class="text-headline" style="margin-bottom:20px;">Payroll Output Timeline</h3>
                        
                        <div style="display:flex; flex-direction:column; gap:16px;">
                            ${salaries.length > 0 ? salaries.map(sal => {
                                const isPending = sal.status !== 'paid';
                                return `
                                    <div class="glass-panel" style="padding:16px; background: rgba(255,255,255,0.01);">
                                        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom:12px;">
                                            <div>
                                                <span class="text-title" style="font-size:13px; font-weight:600; display:block;">${sal.employeeName || (sal.employeeId && sal.employeeId.name) || 'Employee'}</span>
                                                <span class="text-label text-muted" style="font-size:9px;">Cycle: ${sal.period}</span>
                                            </div>
                                            <span class="badge ${isPending ? 'badge-warning' : 'badge-success'}" style="font-size:9px;">
                                                ${sal.status.toUpperCase()}
                                            </span>
                                        </div>
                                        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid rgba(255,255,255,0.04); padding-top:10px;">
                                            <div>
                                                <span class="text-label text-muted" style="font-size:9px;">Outstanding balance</span>
                                                <span class="text-data text-error" style="display:block; font-weight:700;">${Utils.currency(sal.pendingAmount)}</span>
                                            </div>
                                            ${isPending ? `
                                                <button class="btn btn-secondary btn-sm btnPayInstallment" data-id="${sal._id || sal.id}" data-name="${sal.employeeName || (sal.employeeId && sal.employeeId.name) || 'Employee'}" data-pending="${sal.pendingAmount}">
                                                    Pay
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('') : `
                                <p class="text-body-sm text-muted" style="text-align:center; padding:32px 0;">No active disbursements recorded.</p>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        // Form dialog to Onboard new Employee
        const btnNew = document.getElementById('btnNewEmployee');
        if (btnNew) {
            btnNew.onclick = () => {
                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <div>
                            <label class="text-label text-muted">Full Legal Name</label>
                            <input type="text" id="empName" placeholder="e.g. Ramesh Kumar" required>
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                            <div>
                                <label class="text-label text-muted">Role Designation</label>
                                <input type="text" id="empRole" placeholder="e.g. Sales Associate" required>
                            </div>
                            <div>
                                <label class="text-label text-muted">Mobile Number</label>
                                <input type="tel" id="empPhone" placeholder="10-digit phone">
                            </div>
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                            <div>
                                <label class="text-label text-muted">Base Salary (₹)</label>
                                <input type="number" id="empSalary" placeholder="15000" required>
                            </div>
                            <div>
                                <label class="text-label text-muted">UPI ID for settlements</label>
                                <input type="text" id="empUpi" placeholder="upi@ybl">
                            </div>
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Onboard Syndicate Personnel',
                    content,
                    actions: [
                        {
                            id: 'btnOnboardSubmit',
                            label: 'Authorise Onboarding',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const name = document.getElementById('empName').value.trim();
                                const role = document.getElementById('empRole').value.trim();
                                const phone = document.getElementById('empPhone').value.trim();
                                const salary = parseFloat(document.getElementById('empSalary').value);
                                const upiId = document.getElementById('empUpi').value.trim();

                                if (!name || !salary) {
                                    UI.toast('Please check onboarding parameters', 'error');
                                    return;
                                }

                                try {
                                    await API.request('/employees', {
                                        method: 'POST',
                                        body: { name, role, phone, salary, upiId }
                                    });
                                    UI.toast('Personnel successfully onboarded', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        }

        // Trigger payroll payout dialog
        const payBtns = document.querySelectorAll('.btnTriggerPayroll');
        payBtns.forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                const baseSalary = btn.getAttribute('data-salary');

                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <p class="text-body-sm text-muted">Approve disbursement cycle entry for <strong>${name}</strong>.</p>
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div>
                                <label class="text-label text-muted">Base Payout (₹)</label>
                                <input type="number" id="salAmt" value="${baseSalary}" required>
                            </div>
                            <div>
                                <label class="text-label text-muted">Month Cycle</label>
                                <input type="text" id="salPeriod" value="${new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}" required>
                            </div>
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Initiate Wage Settlement',
                    content,
                    actions: [
                        {
                            id: 'btnPayrollSubmit',
                            label: 'Disburse Cycle',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const amount = parseFloat(document.getElementById('salAmt').value);
                                const period = document.getElementById('salPeriod').value.trim();

                                if (!amount || !period) {
                                    UI.toast('Please check salary values', 'error');
                                    return;
                                }

                                try {
                                    await API.request(`/employees/${id}/salary`, {
                                        method: 'POST',
                                        body: { amount, period }
                                    });
                                    UI.toast('Disbursement cycle created', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        });

        // Pay installment payout handler
        const instBtns = document.querySelectorAll('.btnPayInstallment');
        instBtns.forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                const pending = parseFloat(btn.getAttribute('data-pending'));

                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <p class="text-body-sm text-muted">Post a partial or complete installment payout for <strong>${name}</strong>. Out of outstanding amount of <strong>${Utils.currency(pending)}</strong>.</p>
                        <div>
                            <label class="text-label text-muted">Wage payout (₹)</label>
                            <input type="number" id="instAmt" value="${pending}" max="${pending}" min="1" required>
                        </div>
                        <div>
                            <label class="text-label text-muted">Payment Type</label>
                            <select id="instMethod">
                                <option value="upi">UPI Auto-Disbursement</option>
                                <option value="cash">Direct Cash handover</option>
                                <option value="bank">Direct Account Ledger Credit</option>
                            </select>
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Disburse Installment Sum',
                    content,
                    actions: [
                        {
                            id: 'btnDisburseSubmit',
                            label: 'Authorise Payment',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const amount = parseFloat(document.getElementById('instAmt').value);
                                const method = document.getElementById('instMethod').value;

                                if (!amount || amount <= 0 || amount > pending) {
                                    UI.toast('Please enter a valid installment size', 'error');
                                    return;
                                }

                                try {
                                    await API.request(`/employees/salaries/${id}/pay`, {
                                        method: 'POST',
                                        body: { amount, method }
                                    });
                                    UI.toast('Installment disbursed and updated in payroll ledger', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        });
    }
};

window.EmployeesPage = EmployeesPage;

;
// js/pages/credit.js
/* ============================================
   KHATABOOK AI — Shop Credit & Digital Khata Page Component
   ============================================ */

const CreditPage = {
    _searchQuery: '',

    async render() {
        let customers = [];
        let summary = { totalOutstanding: 0, totalCustomers: 0, topDebtors: [] };

        try {
            const params = new URLSearchParams();
            if (this._searchQuery) params.set('search', this._searchQuery);

            const resCust = await API.request(`/customers?${params}`);
            if (resCust.success) customers = resCust.data;

            const resSum = await API.request('/customers/summary');
            if (resSum.success) summary = resSum.data;
        } catch (e) {
            console.error('Error rendering CreditPage:', e);
        }

        return `
            <div class="animate-fade-in">
                <!-- Summary Stats Ribbon -->
                <div class="grid grid-3" style="margin-bottom:32px;">
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Total Outstanding Credit</span>
                        <span class="text-data-lg text-primary">${Utils.currency(summary.totalOutstanding)}</span>
                        <span class="text-body-sm text-muted" style="display:block; margin-top:4px;">Across ${summary.totalCustomers} customer khatas</span>
                    </div>
                    <div class="glass-panel" style="padding:24px;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Repayment Reliability</span>
                        <span class="text-data-lg text-secondary">92.4%</span>
                        <span class="text-body-sm text-muted" style="display:block; margin-top:4px;">Average syndicate trust profile</span>
                    </div>
                    <div class="glass-panel" style="padding:24px; display:flex; flex-direction:column; justify-content:center;">
                        <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Khata Cycles Buffer</span>
                        <span class="text-title text-secondary" style="font-weight:700;">Local Buffer Clear</span>
                        <span class="text-body-sm text-muted" style="margin-top:2px;">All logs synced to base node</span>
                    </div>
                </div>

                <div class="grid grid-12">
                    <!-- Left: Customer Accounts Feed -->
                    <div class="glass-panel col-span-8" style="padding:32px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
                            <h3 class="text-headline">Active Khata Accounts</h3>
                            <button class="btn btn-secondary btn-sm" id="btnNewCustomer">
                                <span class="material-symbols-outlined">person_add</span> Create Khata
                            </button>
                        </div>

                        <!-- Search Bar -->
                        <div style="position:relative;margin-bottom:20px;">
                            <span class="material-symbols-outlined" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:18px;color:var(--on-surface-variant);">search</span>
                            <input type="text" id="customerSearch" placeholder="Search by name, phone, address..."
                                value="${this._searchQuery}"
                                style="padding-left:40px;background:rgba(255,255,255,0.04);border-color:rgba(255,255,255,0.1);">
                        </div>
                        <div style="display:flex; flex-direction:column; gap:16px;">
                            ${customers.length > 0 ? customers.map(cust => {
                                const trust = Utils.trustLevel(cust.trustScore || 75);
                                return `
                                    <div class="glass-panel card-accent-left ${cust.balance > 5000 ? 'accent-red' : 'accent-green'}" style="padding:24px; display:flex; justify-content:space-between; align-items:center;">
                                        <div style="display:flex; gap:16px; align-items:center;">
                                            <div class="avatar">${Utils.initials(cust.name)}</div>
                                            <div>
                                                <h4 class="text-title" style="font-size:16px; font-weight:600;">${cust.name}</h4>
                                                <div style="display:flex; gap:12px; align-items:center; margin-top:4px;">
                                                    <span class="text-label text-muted" style="font-size:10px;">${cust.phone || 'No mobile'}</span>
                                                    <span style="color:${trust.color}; font-size:11px; font-family:var(--font-mono); font-weight:700;">
                                                        TRUST: ${trust.label.toUpperCase()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div style="display:flex; gap:32px; align-items:center;">
                                            <div style="text-align:right;">
                                                <span class="text-label text-muted" style="font-size:10px; display:block; margin-bottom:2px;">BALANCE DUE</span>
                                                <span class="text-data-lg ${cust.balance > 0 ? 'text-error' : 'text-secondary'}" style="font-size:22px;">
                                                    ${Utils.currency(cust.balance)}
                                                </span>
                                            </div>
                                            <div style="display:flex; gap:8px;">
                                                <button class="btn btn-primary btn-sm btnAddCreditEntry" data-id="${cust.id || cust._id}" data-name="${cust.name}" data-balance="${cust.balance}">
                                                    Log Entry
                                                </button>
                                                <button class="btn btn-ghost btn-sm btnViewInvoice" data-id="${cust.id || cust._id}" data-name="${cust.name}" title="View invoice">
                                                    <span class="material-symbols-outlined" style="font-size:16px;">receipt</span>
                                                </button>
                                                ${cust.phone && cust.balance > 0 ? `
                                                <button class="btn btn-ghost btn-sm btnSendCustReminder" data-id="${cust.id || cust._id}" title="Send WhatsApp reminder">
                                                    <span class="material-symbols-outlined" style="font-size:16px;">send</span>
                                                </button>` : ''}
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('') : `
                                <div style="padding:48px 0; text-align:center;">
                                    <p class="text-body-sm text-muted">No active customer credit accounts found.</p>
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Right Bento: OCR Scan & Fast Input panel -->
                    <div class="glass-panel col-span-4" style="padding:32px; display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <h3 class="text-headline" style="margin-bottom:8px;">AI Bill Parser</h3>
                            <p class="text-body-sm text-muted" style="margin-bottom:24px;">Scan paper diaries, handwritten lists, or receipts to automatically extract credit lines.</p>
                            
                            <div class="glass-panel" style="padding:32px 24px; text-align:center; border-style:dashed; background:rgba(255,255,255,0.01); margin-bottom:24px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px;">
                                <span class="material-symbols-outlined text-muted" style="font-size:48px; display:block;">document_scanner</span>
                                <div>
                                    <span class="text-title" style="font-size:14px; font-weight:600; display:block;">Drop Handwritten Bill</span>
                                    <span class="text-body-sm text-muted" style="font-size:12px; margin-top:2px; display:block;">Supports camera inputs & photo scans</span>
                                </div>
                                <button class="btn btn-ghost btn-sm" id="btnScanTrigger" style="padding:8px 16px; font-size:10px;">
                                    Upload Receipt
                                </button>
                            </div>
                        </div>

                        <div class="glass-panel" style="padding:16px; background: rgba(0,255,163,0.01); border-color: rgba(0,255,163,0.1);">
                            <span class="text-label text-secondary" style="font-size:9px; display:block; margin-bottom:6px;">Sync Status</span>
                            <p class="text-body-sm text-muted" style="font-size:12px; line-height:1.4;">Automated WhatsApp alerts schedule set to trigger invoices every 1st of month.</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        // Search with debounce
        const searchInput = document.getElementById('customerSearch');
        if (searchInput) {
            searchInput.oninput = Utils.debounce((e) => {
                CreditPage._searchQuery = e.target.value.trim();
                window.Router.refresh();
            }, 400);
        }

        // Create new customer khata account
        const btnNew = document.getElementById('btnNewCustomer');
        if (btnNew) {
            btnNew.onclick = () => {
                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <div>
                            <label class="text-label text-muted">Customer Name</label>
                            <input type="text" id="custName" placeholder="e.g. Rajesh Sharma" required>
                        </div>
                        <div>
                            <label class="text-label text-muted">WhatsApp Phone Number</label>
                            <input type="tel" id="custPhone" placeholder="10-digit number">
                        </div>
                        <div>
                            <label class="text-label text-muted">Locality / Address</label>
                            <input type="text" id="custAddress" placeholder="e.g. Ward 4, Block B">
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Onboard Customer Khata',
                    content,
                    actions: [
                        {
                            id: 'btnCustSubmit',
                            label: 'Create Account',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const name = document.getElementById('custName').value.trim();
                                const phone = document.getElementById('custPhone').value.trim();
                                const address = document.getElementById('custAddress').value.trim();

                                if (!name) {
                                    UI.toast('Name is required', 'error');
                                    return;
                                }

                                try {
                                    await API.request('/customers', {
                                        method: 'POST',
                                        body: { name, phone, address }
                                    });
                                    UI.toast('Customer Khata created', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        }

        // Add credit entry / payment entry dialog
        const entryBtns = document.querySelectorAll('.btnAddCreditEntry');
        entryBtns.forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                const balance = parseFloat(btn.getAttribute('data-balance'));

                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <p class="text-body-sm text-muted">Add a credit or repayment entry for <strong>${name}</strong>.</p>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                            <div>
                                <label class="text-label text-muted">Type</label>
                                <select id="entryType">
                                    <option value="credit">Give Credit (+ Due)</option>
                                    <option value="payment">Receive Payment (- Due)</option>
                                </select>
                            </div>
                            <div>
                                <label class="text-label text-muted">Amount (₹)</label>
                                <input type="number" id="entryAmount" placeholder="0.00" required>
                            </div>
                        </div>
                        <div>
                            <label class="text-label text-muted">Items List / Description</label>
                            <input type="text" id="entryNotes" placeholder="e.g. Rice 5kg, Oil packet, Tea box">
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'Add Khata Entry',
                    content,
                    actions: [
                        {
                            id: 'btnEntrySubmit',
                            label: 'Post Entry',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const type = document.getElementById('entryType').value;
                                const totalAmount = parseFloat(document.getElementById('entryAmount').value);
                                const notes = document.getElementById('entryNotes').value.trim();

                                if (!totalAmount || totalAmount <= 0) {
                                    UI.toast('Please input a valid amount', 'error');
                                    return;
                                }

                                try {
                                    await API.request(`/customers/${id}/entry`, {
                                        method: 'POST',
                                        body: { type, totalAmount, notes }
                                    });
                                    UI.toast('Credit entry logged', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        });

        // OCR Scanner Mock Pipeline
        const btnScan = document.getElementById('btnScanTrigger');
        if (btnScan) {
            btnScan.onclick = async () => {
                UI.toast('Scanning receipt details using AI core...', 'info');
                await Utils.sleep(2500);

                const mockData = {
                    customerName: 'Anita Kumari',
                    amount: 850,
                    items: 'Sugar 5kg, Tea packets 2x, Soap packets 4x',
                };

                const content = `
                    <div style="display:flex; flex-direction:column; gap:16px;">
                        <p class="text-body-sm text-muted">AI parsed bill successfully. Verify and log to Khata ledger:</p>
                        <div>
                            <label class="text-label text-muted">Matched Customer</label>
                            <input type="text" value="${mockData.customerName}" disabled>
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                            <div>
                                <label class="text-label text-muted">Extracted Total (₹)</label>
                                <input type="number" id="ocrAmount" value="${mockData.amount}">
                            </div>
                            <div>
                                <label class="text-label text-muted">Type</label>
                                <input type="text" value="Credit (+)" disabled>
                            </div>
                        </div>
                        <div>
                            <label class="text-label text-muted">Extracted Items</label>
                            <input type="text" id="ocrNotes" value="${mockData.items}">
                        </div>
                    </div>
                `;

                UI.modal({
                    title: 'AI OCR Extracted Bill',
                    content,
                    actions: [
                        {
                            id: 'btnOcrSubmit',
                            label: 'Accept & Log Entry',
                            type: 'primary',
                            onClick: async (e, close) => {
                                const totalAmount = parseFloat(document.getElementById('ocrAmount').value);
                                const notes = document.getElementById('ocrNotes').value;
                                
                                // Hardcoded match to Anita Kumari (cust2) for mock validation
                                try {
                                    await API.request('/customers/cust2/entry', {
                                        method: 'POST',
                                        body: { type: 'credit', totalAmount, notes }
                                    });
                                    UI.toast('Bill parsed and logged to Anita Kumari\'s Khata', 'success');
                                    close();
                                    window.Router.refresh();
                                } catch (err) {
                                    UI.toast(err.message, 'error');
                                }
                            }
                        }
                    ]
                });
            };
        }

        // WhatsApp reminder for customers
        document.querySelectorAll('.btnSendCustReminder').forEach(btn => {
            btn.onclick = async () => {
                const id = btn.getAttribute('data-id');
                btn.disabled = true;
                try {
                    const res = await API.request(`/reports/remind/customer/${id}`, { method: 'POST' });
                    UI.toast(res.simulated ? '📱 Reminder logged (add Twilio to send real WhatsApp)' : '✅ WhatsApp reminder sent!', 'success', 5000);
                } catch (err) { UI.toast('Failed to send reminder', 'error'); }
                finally { btn.disabled = false; }
            };
        });

        // View invoice/invoice details modal
        const invoiceBtns = document.querySelectorAll('.btnViewInvoice');
        invoiceBtns.forEach(btn => {
            btn.onclick = async () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');

                try {
                    UI.toast('Compiling Invoice Statement...', 'info');
                    await Utils.sleep(1000);
                    
                    const res = await API.request(`/customers/${id}/invoice`);
                    if (res.success) {
                        const inv = res.data;
                        const content = `
                            <div style="display:flex; flex-direction:column; gap:16px; font-family:var(--font-mono);">
                                <div style="text-align:center; border-bottom:1px dashed rgba(255,255,255,0.1); padding-bottom:16px; margin-bottom:12px;">
                                    <h4 class="text-title" style="font-weight:700;">INVOICE STATEMENT</h4>
                                    <span style="font-size:11px; color:var(--on-surface-variant);">Generated: ${Utils.formatDate(inv.generatedAt, 'full')}</span>
                                </div>
                                <div style="display:flex; justify-content:space-between; font-size:12px;">
                                    <span>Billed To:</span>
                                    <strong>${inv.customer.name} (${inv.customer.phone || 'N/A'})</strong>
                                </div>
                                <div style="border-bottom:1px solid rgba(255,255,255,0.06); padding-bottom:8px; margin-bottom:8px;"></div>
                                
                                <div style="display:flex; flex-direction:column; gap:8px;">
                                    ${inv.entries.length > 0 ? inv.entries.map(e => `
                                        <div style="display:flex; justify-content:space-between; font-size:11px;">
                                            <span>${Utils.formatDate(e.date)} - ${Utils.truncate(e.notes || 'Items purchased')}</span>
                                            <span>${Utils.currency(e.totalAmount)}</span>
                                        </div>
                                    `).join('') : `
                                        <div style="text-align:center; font-size:12px; color:var(--on-surface-variant);">No active credit entries in the period</div>
                                    `}
                                </div>

                                <div style="border-bottom:1px dashed rgba(255,255,255,0.1); padding-bottom:16px; margin-bottom:12px;"></div>
                                
                                <div style="display:flex; justify-content:space-between; font-size:14px; font-weight:700;">
                                    <span>Current Balance Due:</span>
                                    <span class="text-error">${Utils.currency(inv.currentBalance)}</span>
                                </div>
                            </div>
                        `;

                        UI.modal({
                            title: `Invoice: ${name}`,
                            content,
                            actions: [
                                {
                                    id: 'btnSendWhatsapp',
                                    label: 'WhatsApp Invoice',
                                    type: 'secondary',
                                    icon: 'send',
                                    onClick: async (e, close) => {
                                        e.target.disabled = true;
                                        e.target.textContent = 'Sending...';
                                        try {
                                            const r = await API.request(`/whatsapp/remind/customer/${id}`, { method: 'POST' });
                                            UI.toast(r.simulated
                                                ? '📋 Invoice reminder logged (simulation — add Twilio to send real WhatsApp)'
                                                : `✅ WhatsApp invoice sent to ${name}!`, 'success', 6000);
                                        } catch (err) {
                                            UI.toast('Failed: ' + err.message, 'error');
                                        }
                                        close();
                                    }
                                }
                            ]
                        });
                    }
                } catch (err) {
                    UI.toast(err.message, 'error');
                }
            };
        });
    }
};

window.CreditPage = CreditPage;

;
// js/pages/analytics.js
/* ============================================
   KHATABOOK AI — Analytics & AI Insights Page Component
   ============================================ */

const AnalyticsPage = {
    async render() {
        const user = Store.get('user') || { name: 'Business Owner', trustScore: 78 };
        const notifications = Store.get('notifications') || [];
        const insights = notifications.filter(n => n.type === 'ai_insight');

        return `
            <div class="animate-fade-in">
                <!-- Page Top Bento Header -->
                <div class="grid grid-3" style="margin-bottom:32px;">
                    <div class="glass-panel" style="padding:24px; display:flex; flex-direction:column; justify-content:space-between; height:180px;">
                        <div>
                            <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Financial Health Score</span>
                            <span class="text-data-lg text-secondary">A+ Optimized</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-bar-fill" style="width: 92%;"></div>
                        </div>
                        <span class="text-body-sm text-muted" style="font-size:11px; margin-top:4px; display:block;">92% overall efficiency rate</span>
                    </div>

                    <div class="glass-panel" style="padding:24px; height:180px; display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <span class="text-label text-muted" style="display:block; margin-bottom:8px;">Syndicate Credit Flow</span>
                            <span class="text-data-lg text-primary">₹ 42,850.00</span>
                        </div>
                        <span class="text-body-sm text-muted" style="font-size:11px;">Active debt cycle turnover: 12.4 days avg</span>
                    </div>

                    <div class="glass-panel" style="padding:24px; height:180px; display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <span class="text-label text-muted" style="display:block; margin-bottom:8px;">AI Cashflow Outlook</span>
                            <span class="text-title text-secondary" style="font-weight:700;">Positive Buffer</span>
                        </div>
                        <p class="text-body-sm text-muted" style="font-size:11px;">No liquidity shortage forecasted in next 30 days block.</p>
                    </div>
                </div>

                <div class="grid grid-12">
                    <!-- Left: Mini Sparklines and Stats Bento -->
                    <div class="glass-panel col-span-8" style="padding:32px; display:flex; flex-direction:column; gap:24px;">
                        <h3 class="text-headline">Realtime Syndicate Metrics</h3>
                        
                        <div class="grid grid-2">
                            <div class="glass-panel" style="padding:20px; display:flex; justify-content:space-between; align-items:center;">
                                <div>
                                    <span class="text-label text-muted" style="font-size:10px; display:block; margin-bottom:4px;">Weekly Revenue Outlay</span>
                                    <span class="text-data" style="font-size:20px; font-weight:700; display:block; margin-bottom:6px;">₹ 14,840.00</span>
                                    <span class="text-body-sm text-secondary" style="font-size:11px; font-weight:600;">+14% vs last week</span>
                                </div>
                                <canvas id="sparklineRevenue" style="width:100px; height:45px;"></canvas>
                            </div>

                            <div class="glass-panel" style="padding:20px; display:flex; justify-content:space-between; align-items:center;">
                                <div>
                                    <span class="text-label text-muted" style="font-size:10px; display:block; margin-bottom:4px;">Debt Outstanding Index</span>
                                    <span class="text-data text-error" style="font-size:20px; font-weight:700; display:block; margin-bottom:6px;">₹ 48,290.00</span>
                                    <span class="text-body-sm text-error" style="font-size:11px; font-weight:600;">+4.2% (Accrued)</span>
                                </div>
                                <canvas id="sparklineDebt" style="width:100px; height:45px;"></canvas>
                            </div>
                        </div>

                        <!-- Cashflow Analytics Chart Visual -->
                        <div class="glass-panel" style="padding:24px; text-align:center; height: 260px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:16px;">
                            <span class="material-symbols-outlined text-muted" style="font-size:48px;">stacked_line_chart</span>
                            <div>
                                <span class="text-title" style="font-size:14px; font-weight:600; display:block;">Cashflow Projection Matrix</span>
                                <span class="text-body-sm text-muted" style="font-size:12px; max-width:320px; display:block; margin: 4px auto 0;">Realtime projection charts are automatically compiling inside the client local buffer.</span>
                            </div>
                        </div>
                    </div>

                    <!-- Right Bento: Deep AI Insights Compilation -->
                    <div class="glass-panel col-span-4" style="padding:32px;">
                        <div style="display:flex; gap:10px; align-items:center; margin-bottom:20px;">
                            <span class="material-symbols-outlined text-primary">auto_awesome</span>
                            <h3 class="text-headline">AI Insights</h3>
                        </div>

                        <div style="display:flex; flex-direction:column; gap:16px;">
                            ${insights.length > 0 ? insights.map(ins => `
                                <div class="glass-panel" style="padding:16px; background: rgba(255,207,156,0.01); border-color: rgba(255,207,156,0.08);">
                                    <h4 class="text-title" style="font-size:13px; font-weight:600; color:var(--primary); margin-bottom:6px;">${ins.title}</h4>
                                    <p class="text-body-sm text-muted" style="font-size:12px; line-height:1.4;">${ins.message}</p>
                                </div>
                            `).join('') : `
                                <div class="glass-panel" style="padding:16px; background: rgba(255,207,156,0.01); border-color: rgba(255,207,156,0.08);">
                                    <h4 class="text-title" style="font-size:13px; font-weight:600; color:var(--primary); margin-bottom:6px;">Weekly Credit Flow Outlook</h4>
                                    <p class="text-body-sm text-muted" style="font-size:12px; line-height:1.4;">Your weekend sales metrics are performing at peak indices. Customer Rajesh Sharma has cleared outstanding dues on time, enhancing trust reliability metrics by 8.4%.</p>
                                </div>
                                <div class="glass-panel" style="padding:16px; background: rgba(0,255,163,0.01); border-color: rgba(0,255,163,0.08);">
                                    <h4 class="text-title" style="font-size:13px; font-weight:600; color:var(--secondary-container); margin-bottom:6px;">Workforce Wage Efficiency</h4>
                                    <p class="text-body-sm text-muted" style="font-size:12px; line-height:1.4;">Wage disbursement cycle scheduled for May 2026 is fully capitalized. Local cash reserve buffer is optimized to clear salary payments cycle within 2 days.</p>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        // Draw sparklines
        UI.sparkline('sparklineRevenue', [1000, 1500, 1200, 2400, 1800, 2900, 3100], 'var(--secondary-container)');
        UI.sparkline('sparklineDebt', [4500, 4800, 4300, 5200, 4700, 5600, 4850], 'var(--error)');
    }
};

window.AnalyticsPage = AnalyticsPage;

;
// js/pages/settings.js
/* ============================================
   KHATABOOK AI — Settings Page Component
   ============================================ */

const SettingsPage = {
    _waStatus: null,

    async render() {
        const user = Store.get('user') || { name: 'Business Owner', phone: '9876543210', businessName: '', language: 'en' };

        // Fetch WhatsApp status from backend
        let waStatus = { configured: false, mode: 'simulation', message: 'Checking...' };
        try {
            const res = await API.request('/whatsapp/status');
            if (res.success) { waStatus = res.data; SettingsPage._waStatus = res.data; }
        } catch (e) { /* offline */ }

        const statusColor = waStatus.configured ? '#00ffa3' : '#f6ad55';
        const statusIcon = waStatus.configured ? 'check_circle' : 'warning';
        const statusLabel = waStatus.configured ? 'LIVE — Twilio Active' : 'SIMULATION MODE';

        return `
            <div class="animate-fade-in">
                <div class="grid grid-12" style="gap:24px;">

                    <!-- Left: Profile Form -->
                    <div class="glass-panel col-span-8" style="padding:32px;">
                        <h3 class="text-headline" style="margin-bottom:24px;">Profile Settings</h3>
                        <form id="profileForm" style="display:flex;flex-direction:column;gap:20px;">
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                                <div>
                                    <label class="text-label text-muted">Owner Name</label>
                                    <input type="text" id="profName" value="${user.name}" required>
                                </div>
                                <div>
                                    <label class="text-label text-muted">Phone (login, cannot change)</label>
                                    <input type="text" id="profPhone" value="${user.phone}" disabled style="opacity:0.5;cursor:not-allowed;">
                                </div>
                            </div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                                <div>
                                    <label class="text-label text-muted">Business Name</label>
                                    <input type="text" id="profBizName" value="${user.businessName || ''}" placeholder="e.g. Mehta General Store">
                                </div>
                                <div>
                                    <label class="text-label text-muted">Language</label>
                                    <select id="profLang">
                                        <option value="en" ${user.language==='en'?'selected':''}>English</option>
                                        <option value="hi" ${user.language==='hi'?'selected':''}>Hindi (हिन्दी)</option>
                                        <option value="ta" ${user.language==='ta'?'selected':''}>Tamil (தமிழ்)</option>
                                        <option value="te" ${user.language==='te'?'selected':''}>Telugu (తెలుగు)</option>
                                        <option value="kn" ${user.language==='kn'?'selected':''}>Kannada (ಕನ್ನಡ)</option>
                                        <option value="ml" ${user.language==='ml'?'selected':''}>Malayalam (മലയാളം)</option>
                                        <option value="bn" ${user.language==='bn'?'selected':''}>Bengali (বাংলা)</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label class="text-label text-muted">UPI ID (for invoice payment links)</label>
                                <input type="text" id="profUpi" value="${user.upiId || ''}" placeholder="merchant@upi">
                            </div>
                            <button type="submit" class="btn btn-primary" style="align-self:flex-start;">
                                Save Profile
                            </button>
                        </form>
                    </div>

                    <!-- Right column -->
                    <div class="col-span-4" style="display:flex;flex-direction:column;gap:20px;">

                        <!-- WhatsApp Status Card -->
                        <div class="glass-panel" style="padding:24px;border-color:${statusColor}22;background:${statusColor}05;">
                            <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
                                <span class="material-symbols-outlined" style="color:${statusColor};font-size:22px;">${statusIcon}</span>
                                <div>
                                    <span style="font-size:11px;font-family:var(--font-mono);color:${statusColor};font-weight:700;">${statusLabel}</span>
                                    <h4 class="text-title" style="font-size:15px;font-weight:700;margin:0;">WhatsApp Engine</h4>
                                </div>
                            </div>
                            <p class="text-body-sm text-muted" style="font-size:12px;line-height:1.5;margin-bottom:16px;">${waStatus.message}</p>
                            <button class="btn btn-secondary btn-full btn-sm" id="btnTestWA" style="margin-bottom:8px;">
                                <span class="material-symbols-outlined" style="font-size:15px;">send</span>
                                Send Test Message to My Number
                            </button>
                            <button class="btn btn-ghost btn-full btn-sm" id="btnSetupWA">
                                <span class="material-symbols-outlined" style="font-size:15px;">settings</span>
                                ${waStatus.configured ? 'Reconfigure Twilio' : 'Setup Twilio Credentials'}
                            </button>
                        </div>

                        <!-- WhatsApp Automation Toggles -->
                        <div class="glass-panel" style="padding:24px;">
                            <h4 class="text-title" style="font-weight:700;margin-bottom:6px;">Auto Notifications</h4>
                            <p class="text-body-sm text-muted" style="font-size:11px;margin-bottom:18px;">Daily cron at 9:00 AM IST automatically sends these.</p>
                            <div style="display:flex;flex-direction:column;gap:14px;">
                                <label style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;">
                                    <div>
                                        <span style="font-size:13px;font-weight:600;display:block;">Overdue Loan Reminders</span>
                                        <span class="text-muted" style="font-size:11px;">Alerts borrowers with pending dues</span>
                                    </div>
                                    <div class="toggle-switch" id="toggleLoan" data-active="true"></div>
                                </label>
                                <label style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;">
                                    <div>
                                        <span style="font-size:13px;font-weight:600;display:block;">Salary Payment Alerts</span>
                                        <span class="text-muted" style="font-size:11px;">Notifies employees of pending salary</span>
                                    </div>
                                    <div class="toggle-switch" id="toggleSalary" data-active="false"></div>
                                </label>
                                <label style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;">
                                    <div>
                                        <span style="font-size:13px;font-weight:600;display:block;">Customer Khata Reminders</span>
                                        <span class="text-muted" style="font-size:11px;">Reminds customers with high balance</span>
                                    </div>
                                    <div class="toggle-switch" id="toggleKhata" data-active="true"></div>
                                </label>
                                <label style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;">
                                    <div>
                                        <span style="font-size:13px;font-weight:600;display:block;">Monthly Report (1st of month)</span>
                                        <span class="text-muted" style="font-size:11px;">Sends your financial summary</span>
                                    </div>
                                    <div class="toggle-switch" id="toggleMonthly" data-active="true"></div>
                                </label>
                            </div>
                            <button class="btn btn-ghost btn-full btn-sm" id="btnRunReminders" style="margin-top:16px;">
                                <span class="material-symbols-outlined" style="font-size:15px;">play_arrow</span>
                                Run Reminders Now (Test)
                            </button>
                        </div>

                        <!-- System -->
                        <div class="glass-panel" style="padding:24px;">
                            <h4 class="text-title" style="font-weight:700;margin-bottom:16px;">System</h4>
                            <button class="btn btn-secondary btn-full" id="btnLogout" style="margin-bottom:8px;">
                                <span class="material-symbols-outlined" style="font-size:16px;">logout</span> Sign Out
                            </button>
                            <button class="btn btn-ghost btn-full" id="btnResetSystem" style="border-color:rgba(255,80,80,0.3);color:#ff5050;">
                                Reset Local Data
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    afterRender() {
        // Inject toggle CSS if not present
        if (!document.getElementById('toggleStyle')) {
            const s = document.createElement('style');
            s.id = 'toggleStyle';
            s.textContent = `
                .toggle-switch{width:40px;height:22px;border-radius:11px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);position:relative;transition:background .2s;flex-shrink:0;cursor:pointer;}
                .toggle-switch[data-active="true"]{background:var(--primary);border-color:var(--primary);}
                .toggle-switch::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .2s;}
                .toggle-switch[data-active="true"]::after{transform:translateX(18px);}
            `;
            document.head.appendChild(s);
        }

        // Toggle interactions
        document.querySelectorAll('.toggle-switch').forEach(el => {
            el.onclick = () => {
                const next = el.dataset.active !== 'true';
                el.dataset.active = next;
                UI.toast(next ? 'Notification enabled' : 'Notification disabled', 'success');
            };
        });

        // Profile save
        const form = document.getElementById('profileForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                try {
                    const res = await API.request('/auth/profile', {
                        method: 'PUT',
                        body: {
                            name: document.getElementById('profName').value.trim(),
                            businessName: document.getElementById('profBizName').value.trim(),
                            language: document.getElementById('profLang').value,
                            upiId: document.getElementById('profUpi').value.trim(),
                        }
                    });
                    if (res.success) {
                        const u = res.data;
                        Store.set('user', { ...Store.get('user'), name: u.name, businessName: u.businessName, language: u.language, upiId: u.upiId });
                    }
                    UI.toast('Profile saved ✓', 'success');
                } catch (err) { UI.toast(err.message, 'error'); }
            };
        }

        // Test WhatsApp message
        const btnTest = document.getElementById('btnTestWA');
        if (btnTest) {
            btnTest.onclick = async () => {
                btnTest.disabled = true;
                btnTest.textContent = 'Sending...';
                try {
                    const res = await API.request('/whatsapp/test', { method: 'POST' });
                    if (res.simulated) {
                        UI.toast('📋 Message logged to server console (simulation mode). Add Twilio credentials to send real WhatsApp.', 'info', 7000);
                    } else {
                        UI.toast(`✅ Test WhatsApp sent to your number!`, 'success', 5000);
                    }
                } catch (err) { UI.toast('Error: ' + err.message, 'error'); }
                finally {
                    btnTest.disabled = false;
                    btnTest.innerHTML = '<span class="material-symbols-outlined" style="font-size:15px;">send</span> Send Test Message to My Number';
                }
            };
        }

        // Setup Twilio credentials modal
        const btnSetup = document.getElementById('btnSetupWA');
        if (btnSetup) {
            btnSetup.onclick = () => SettingsPage._showTwilioSetupModal();
        }

        // Run reminders now
        const btnRun = document.getElementById('btnRunReminders');
        if (btnRun) {
            btnRun.onclick = async () => {
                btnRun.disabled = true;
                try {
                    await API.request('/whatsapp/run-reminders', { method: 'POST' });
                    UI.toast('⚡ Reminder job triggered! Check server console for results.', 'success', 6000);
                } catch (err) { UI.toast('Failed: ' + err.message, 'error'); }
                finally { btnRun.disabled = false; }
            };
        }

        // Logout
        const btnLogout = document.getElementById('btnLogout');
        if (btnLogout) {
            btnLogout.onclick = () => { if (confirm('Sign out?')) API.logout(); };
        }

        // Reset
        const btnReset = document.getElementById('btnResetSystem');
        if (btnReset) {
            btnReset.onclick = () => {
                if (confirm('Reset all local data?')) {
                    Store.clearAll();
                    UI.toast('Local data cleared', 'success');
                    location.hash = '#home';
                }
            };
        }
    },

    _showTwilioSetupModal() {
        UI.modal({
            title: '📱 WhatsApp — Green API Setup',
            content: `
                <div style="display:flex;flex-direction:column;gap:16px;">
                    <div style="padding:14px;background:rgba(0,255,163,0.05);border:1px solid rgba(0,255,163,0.2);border-radius:10px;">
                        <p style="font-size:12px;line-height:1.8;color:var(--on-surface-variant);margin:0;">
                            <strong style="color:var(--secondary-container);">Step 1:</strong> Go to <a href="https://green-api.com" target="_blank" style="color:var(--secondary-container);">green-api.com</a> → Sign up (free)<br>
                            <strong style="color:var(--secondary-container);">Step 2:</strong> Create a new <em>Instance</em> — choose the free plan<br>
                            <strong style="color:var(--secondary-container);">Step 3:</strong> In your instance, click <strong>Scan QR</strong> and scan with your WhatsApp<br>
                            <strong style="color:var(--secondary-container);">Step 4:</strong> Copy your <strong>idInstance</strong> and <strong>apiTokenInstance</strong><br>
                            <strong style="color:var(--secondary-container);">Step 5:</strong> Paste them into your <code style="background:rgba(255,255,255,0.08);padding:1px 5px;border-radius:4px;">.env</code> file and restart
                        </p>
                    </div>

                    <div style="background:rgba(0,0,0,0.3);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:16px;font-family:var(--font-mono);font-size:12px;line-height:2.2;">
                        <span style="color:#9cdcfe;">GREENAPI_INSTANCE_ID</span>=<span style="color:#ce9178;">1101234567</span><br>
                        <span style="color:#9cdcfe;">GREENAPI_TOKEN</span>=<span style="color:#ce9178;">your_apiTokenInstance_here</span>
                    </div>

                    <div style="display:flex;gap:10px;padding:12px;background:rgba(246,173,85,0.05);border:1px solid rgba(246,173,85,0.15);border-radius:8px;align-items:flex-start;">
                        <span class="material-symbols-outlined" style="color:#f6ad55;font-size:18px;margin-top:1px;">info</span>
                        <p style="font-size:11px;color:var(--on-surface-variant);margin:0;line-height:1.6;">
                            <strong>Free tier:</strong> 500 messages/month. No business verification. Uses your own WhatsApp number. Messages appear from your personal number.
                        </p>
                    </div>
                </div>
            `,
            actions: [
                {
                    id: 'btnOpenGreenAPI',
                    label: 'Open Green API →',
                    type: 'primary',
                    onClick: (e, close) => {
                        window.open('https://console.green-api.com', '_blank');
                        close();
                    }
                }
            ]
        });
    }
};

window.SettingsPage = SettingsPage;

;
// js/router.js
const PlanCalculations = {
    loan({ principal, rate, months }) {
        const monthlyRate = rate / 1200;
        const payment = monthlyRate
            ? principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate))
            : principal / months;
        let balance = principal;
        let interest = 0;
        const rows = [];
        for (let month = 1; month <= months; month++) {
            const opening = balance;
            const charge = opening * monthlyRate;
            interest += charge;
            const actual = month === months ? opening + charge : payment;
            balance = Math.max(0, opening + charge - actual);
            rows.push([month, opening, charge, actual, balance]);
        }
        return { values: { payment, interest, paid: principal + interest }, rows };
    },
    flat({ principal, rate, months, fee }) {
        const monthlyInterest = principal * rate / 1200;
        const instalment = principal / months;
        const payment = instalment + monthlyInterest;
        const interest = monthlyInterest * months;
        const rows = [];
        for (let month = 1; month <= months; month++) {
            const balance = principal * (months - month) / months;
            rows.push([month, instalment, monthlyInterest, payment, balance]);
        }
        return { values: { payment, interest, cost: interest + fee }, rows };
    },
    savings({ opening, deposit, rate, months }) {
        let balance = opening;
        const rows = [];
        for (let month = 1; month <= months; month++) {
            const start = balance;
            const interest = start * rate / 1200;
            balance += interest + deposit;
            rows.push([month, start, interest, deposit, balance]);
        }
        const contributed = opening + deposit * months;
        return { values: { balance, contributed, earned: balance - contributed }, rows };
    },
    goal({ target, opening, months }) {
        const gap = Math.max(0, target - opening);
        const deposit = Math.ceil(gap * 100 / months - 1e-8) / 100;
        let saved = opening;
        const rows = [];
        for (let month = 1; month <= months; month++) {
            const start = saved;
            const contribution = Math.min(deposit, Math.max(0, target - start));
            saved += contribution;
            rows.push([month, start, contribution, saved, Math.max(0, target - saved)]);
        }
        const progress = Math.min(100, opening * 100 / target);
        return { values: { gap, deposit, progress }, rows };
    },
    runway({ opening, income, expenses, months }) {
        const net = income - expenses;
        const rows = [];
        let short = 'None in forecast';
        for (let month = 1; month <= months; month++) {
            const start = opening + net * (month - 1);
            const balance = opening + net * month;
            if (balance < -0.000001 && short === 'None in forecast') short = 'Month ' + month;
            rows.push([month, start, income, expenses, balance]);
        }
        return { values: { net, closing: opening + net * months, short }, rows };
    },
    margin({ purchase, handling, margin, units }) {
        const cost = purchase + handling;
        const price = Math.ceil(cost * 10000 / (100 - margin) - 1e-8) / 100;
        const profit = price - cost;
        const rows = this.salesVolumes(units).map(([label, count]) => [
            label, count, price * count, cost * count, profit * count
        ]);
        return { values: { price, profit, total: profit * units }, rows };
    },
    salesVolumes(units) {
        return [50, 75, 100, 125, 150].map(percent => [
            percent + '% of expected', Math.round(units * percent / 100)
        ]);
    },
    breakeven({ fixed, price, variable, units }) {
        const contribution = price - variable;
        let minimum = 'Unreachable';
        if (fixed === 0) minimum = '0 units';
        else if (contribution > 0) minimum = Math.ceil(fixed / contribution - 1e-10) + ' units';
        const profit = units * contribution - fixed;
        const rows = this.salesVolumes(units).map(([label, count]) => [
            label, count, price * count, fixed + variable * count, contribution * count - fixed
        ]);
        return { values: { contribution, minimum, profit }, rows };
    },
    discount({ price, cost, first, second }) {
        const offers = [['Listed price', 0], ['Offer A', first], ['Offer B', second]];
        const rows = offers.map(([label, rate]) => {
            const discounted = price * (100 - rate) / 100;
            return [label, price - discounted, discounted, cost, discounted - cost];
        });
        const firstPrice = rows[1][2];
        const secondPrice = rows[2][2];
        return { values: { firstPrice, secondPrice, difference: firstPrice - secondPrice }, rows };
    },
    inventory({ stock, incoming, daily, lead, safety, cover }) {
        const available = stock + incoming;
        const trigger = daily * lead + safety;
        const order = Math.max(0, trigger + daily * cover - available);
        const wait = available <= trigger ? 'Today' : daily === 0
            ? 'No demand' : Math.ceil((available - trigger) / daily) + ' days';
        const rows = [];
        let balance = available;
        for (let day = 1; day <= Math.max(1, lead + cover); day++) {
            const start = balance;
            const fulfilled = Math.min(start, daily);
            balance -= fulfilled;
            rows.push([day, start, daily, fulfilled, balance]);
        }
        return { values: { trigger, order, wait }, rows };
    },
    payroll({ staff, days, daily, hours, hourly }) {
        const regular = staff * days * daily;
        const overtime = staff * hours * hourly;
        const rows = [
            ['Regular wages', staff, days, daily, regular],
            ['Overtime', staff, hours, hourly, overtime]
        ];
        return { values: { regular, overtime, total: regular + overtime }, rows };
    },
    collections({ opening, rate, months }) {
        let remaining = opening;
        const rows = [];
        for (let month = 1; month <= months; month++) {
            const start = remaining;
            const collected = start * rate / 100;
            remaining -= collected;
            rows.push([month, start, collected, opening - remaining, remaining]);
        }
        const collected = opening - remaining;
        const recovered = opening ? collected / opening * 100 : 0;
        return { values: { collected, remaining, recovered }, rows };
    },
    purchase({ units, priceA, priceB, freightA, freightB }) {
        const offers = [['A', priceA, freightA], ['B', priceB, freightB]];
        const rows = offers.map(([name, price, freight]) => {
            const goods = units * price;
            const landed = goods + freight;
            return ['Supplier ' + name, goods, freight, landed, landed / units];
        });
        const [a, b] = rows.map(row => Math.round(row[3] * 100));
        const choice = a === b ? 'Equal cost' : a < b ? 'Supplier A' : 'Supplier B';
        const saving = Math.abs(a - b) / 100;
        return { values: { choice, saving, unit: Math.min(a, b) / (100 * units) }, rows };
    }
};

const PlanningPage = {
    render() {
        return document.getElementById('planning-template').innerHTML;
    },
    afterRender() {
        const root = document.querySelector('.planning-page');
        const choice = root.querySelector('#planner-choice');
        const sheets = [...root.querySelectorAll('[data-plan]')];
        const results = new WeakMap();
        const baselines = new WeakMap();
        const numeric = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
        const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
        const format = (value, unit) => {
            if (unit === '₹') return money.format(value);
            if (unit === '%') return numeric.format(value) + '%';
            if (unit === 'units') return numeric.format(value) + ' units';
            return typeof value === 'number' ? numeric.format(value) : value;
        };
        function updateComparison(sheet) {
            const comparison = sheet.querySelector('.plan-comparison');
            const baseline = baselines.get(sheet);
            comparison.hidden = !baseline;
            if (!baseline) return;
            const latest = results.get(sheet).values;
            const body = comparison.querySelector('tbody');
            body.replaceChildren();
            for (const output of sheet.querySelectorAll('output')) {
                const key = output.dataset.output;
                const unit = output.dataset.format;
                const previous = baseline[key];
                const current = latest[key];
                const delta = current - previous;
                let change;
                if (typeof current !== 'number') {
                    change = current === previous ? 'Unchanged' : 'Changed';
                } else if (unit === '%') {
                    change = numeric.format(delta) + ' pp';
                } else {
                    change = format(delta, unit);
                }
                const row = body.insertRow();
                const label = output.parentElement.querySelector('h3').textContent;
                for (const value of [label, format(previous, unit), format(current, unit), change]) {
                    row.insertCell().textContent = value;
                }
            }
        }
        function calculate(sheet) {
            const form = sheet.querySelector('form');
            if (!form.checkValidity()) return;
            const inputs = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, Number(value)]));
            const result = PlanCalculations[sheet.dataset.plan](inputs);
            results.set(sheet, result);
            for (const output of sheet.querySelectorAll('output')) {
                output.textContent = format(result.values[output.dataset.output], output.dataset.format);
            }
            const fragment = document.createDocumentFragment();
            for (const row of result.rows) {
                const tr = document.createElement('tr');
                for (const value of row) {
                    const td = document.createElement('td');
                    td.textContent = format(value);
                    tr.append(td);
                }
                fragment.append(tr);
            }
            sheet.querySelector('tbody').replaceChildren(fragment);
            sheet.querySelector('[data-export]').disabled = false;
            sheet.querySelector('[data-baseline]').disabled = false;
            updateComparison(sheet);
            sheet.querySelector('.plan-status').textContent = 'Calculated using the inputs above.';
        }
        function exportRows(sheet) {
            const result = results.get(sheet);
            if (!result) return;
            const headers = [...sheet.querySelectorAll('.plan-breakdown th')].map(th => th.textContent);
            const csvCell = value => {
                const text = typeof value === 'number' ? String(Number(value.toFixed(2))) : String(value);
                return '"' + text.replaceAll('"', '""') + '"';
            };
            const csv = [headers, ...result.rows].map(row => row.map(csvCell).join(',')).join('\r\n');
            const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = 'khatabook-' + sheet.dataset.plan + '.csv';
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        for (const sheet of sheets) {
            const form = sheet.querySelector('form');
            const compareButton = document.createElement('button');
            compareButton.type = 'button';
            compareButton.className = 'btn btn-ghost';
            compareButton.dataset.baseline = '';
            compareButton.textContent = 'Pin result to compare';
            form.querySelector('.plan-actions').append(compareButton);
            const comparison = document.createElement('section');
            comparison.className = 'plan-comparison';
            comparison.hidden = true;
            comparison.innerHTML = `
                <div class="plan-table-heading">
                    <h3>Scenario comparison</h3>
                    <button type="button" class="btn btn-ghost">Clear comparison</button>
                </div>
                <p>Change the inputs and calculate again to compare against your pinned result.</p>
                <div class="plan-table-scroll" role="region" aria-label="Scenario comparison" tabindex="0">
                    <table>
                        <thead><tr>
                            <th scope="col">Measure</th>
                            <th scope="col">Pinned</th>
                            <th scope="col">Current</th>
                            <th scope="col">Change</th>
                        </tr></thead>
                        <tbody></tbody>
                    </table>
                </div>`;
            sheet.querySelector('.plan-breakdown').after(comparison);
            compareButton.addEventListener('click', () => {
                baselines.set(sheet, { ...results.get(sheet).values });
                updateComparison(sheet);
            });
            comparison.querySelector('button').addEventListener('click', () => {
                baselines.delete(sheet);
                updateComparison(sheet);
                compareButton.focus();
            });
            form.addEventListener('submit', event => {
                event.preventDefault();
                calculate(sheet);
            });
            form.addEventListener('input', () => {
                sheet.querySelector('.plan-status').textContent = 'Inputs changed. Calculate to update the results.';
                sheet.querySelector('[data-export]').disabled = true;
                compareButton.disabled = true;
            });
            form.addEventListener('reset', () => queueMicrotask(() => calculate(sheet)));
            sheet.querySelector('[data-export]').addEventListener('click', () => exportRows(sheet));
        }
        function selectSheet() {
            for (const sheet of sheets) {
                sheet.hidden = sheet.dataset.plan !== choice.value;
                if (!sheet.hidden && !results.has(sheet)) calculate(sheet);
            }
        }
        choice.addEventListener('change', selectSheet);
        selectSheet();
    }
};

const Router = {
    routes: {
        'home': HomePage,
        'borrow': BorrowPage,
        'expenses': ExpensesPage,
        'employees': EmployeesPage,
        'credit': CreditPage,
        'analytics': AnalyticsPage,
        'planning': PlanningPage,
        'settings': SettingsPage,
    },
    init() {
        window.addEventListener('hashchange', () => this.handleRouting());
        this.handleRouting();
    },
    async handleRouting() {
        const hash = window.location.hash.substring(1) || 'home';
        const page = this.routes[hash];
        const container = document.getElementById('mainContent');
        if (!container) return;
        if (page) {
            // Update Navigation active states globally
            this.updateActiveNav(hash);
            container.innerHTML = await page.render();
            if (page.afterRender) {
                page.afterRender();
            }
            const topbarTitle = document.getElementById('topbarTitle');
            if (topbarTitle) {
                const titleMap = {
                    'home': 'System Control Dashboard',
                    'borrow': 'Borrow & Lend Ledger Ledger',
                    'expenses': 'Expenses & Outflows Tracking',
                    'employees': 'Personnel Roster & Payroll Cycles',
                    'credit': 'Kirana Customer Credit Accounts',
                    'analytics': 'AI Cashflow Analytics Engine',
                    'planning': 'Planning tools',
                    'settings': 'Platform & Profile Configurations',
                };
                topbarTitle.textContent = titleMap[hash] || 'Dashboard';
            }
        } else {
            container.innerHTML = `
                <div style="padding: 100px; text-align:center;">
                    <h2 class="text-display-mobile" style="margin-bottom:16px;">Node Link Missing</h2>
                    <p class="text-body-sm text-muted" style="margin-bottom:24px;">The specified address hash link does not map to any active operational ledger.</p>
                    <a href="#home" class="btn btn-primary">Return Home</a>
                </div>
            `;
        }
    },
    updateActiveNav(hash) {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            if (item.getAttribute('data-page') === hash) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        }
    );
        const bottomItems = document.querySelectorAll('.bottom-nav-item');
        bottomItems.forEach(item => {
            if (item.getAttribute('data-page') === hash) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        }
    );
        const sidebar = document.getElementById('sidebar');
        if (sidebar) sidebar.classList.remove('open');
    },
    refresh() {
        this.handleRouting();
    }
};
window.Router = Router;
;
// js/app.js
/* ============================================
   KHATABOOK AI — Global Application Engine Init
   ============================================ */

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Initialise local Data Store
    Store.init();

    // 2. Check auth — show login if no token
    const token = API.getToken();
    if (!token) {
        showAuthModal();
        return; // Don't init router until logged in
    }

    // 3. Boot the app
    bootApp();
});

function bootApp() {
    // Initialise Client-side Router
    Router.init();

    // Bind global event triggers
    const btnExecute = document.getElementById('btnExecuteTransaction');
    if (btnExecute) {
        btnExecute.onclick = () => UI.showQuickEntryModal();
    }

    // Mobile menu drawer toggles
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.onclick = (e) => {
            e.stopPropagation();
            sidebar.classList.toggle('open');
        };
        document.addEventListener('click', (e) => {
            if (!sidebar.contains(e.target) && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
            }
        });
    }

    // ── Topbar: AI Insights button ──
    const btnAi = document.getElementById('btnAiInsights');
    if (btnAi) {
        btnAi.onclick = () => location.hash = '#analytics';
    }

    // ── Topbar: Notifications button ──
    const btnNotif = document.getElementById('btnNotifications');
    if (btnNotif) {
        btnNotif.onclick = () => UI.showNotificationsPanel();
    }

    // ── Mobile topbar: Notifications ──
    const btnMobileNotif = document.getElementById('btnMobileNotifications');
    if (btnMobileNotif) {
        btnMobileNotif.onclick = () => UI.showNotificationsPanel();
    }

    // ── Topbar: Profile / Avatar ──
    const userAvatar = document.getElementById('userAvatar');
    if (userAvatar) {
        userAvatar.onclick = () => UI.showProfileMenu();
    }

    // ── Mobile topbar: Profile ──
    const btnMobileProfile = document.getElementById('btnMobileProfile');
    if (btnMobileProfile) {
        btnMobileProfile.onclick = () => location.hash = '#settings';
    }

    // ── Sidebar: Support ──
    const btnSupport = document.getElementById('btnSupport');
    if (btnSupport) {
        btnSupport.onclick = (e) => {
            e.preventDefault();
            UI.showSupportModal();
        };
    }

    // Update notification badge count
    UI.updateNotifBadge();

    // Cursor glow radial mouse tracking
    document.addEventListener('mousemove', (e) => {
        const glow = document.getElementById('cursorGlow');
        if (glow) {
            glow.style.setProperty('--mx', `${e.clientX}px`);
            glow.style.setProperty('--my', `${e.clientY}px`);
        }
    });

    // Kinetic Particle Background
    initKineticBackground();
}

/* ============================================
   AUTH MODAL — Login / Register
   ============================================ */
function showAuthModal() {
    const backdrop = document.getElementById('modalBackdrop');
    const modal = document.getElementById('modalContent');
    if (!backdrop || !modal) return;

    backdrop.classList.add('active');
    // Prevent closing by clicking backdrop
    backdrop.onclick = null;

    renderLoginForm(modal);
    initKineticBackground();
}

function renderLoginForm(modal) {
    modal.innerHTML = `
        <div class="modal-header">
            <h3 class="modal-title">Welcome to Khatabook AI</h3>
        </div>
        <div class="modal-body">
            <p class="text-body-sm text-muted" style="margin-bottom:20px;">Sign in to sync your data to the cloud database.</p>
            <form id="loginForm" style="display:flex;flex-direction:column;gap:14px;">
                <div>
                    <label class="text-label text-muted">Phone Number</label>
                    <input type="tel" id="loginPhone" placeholder="10-digit mobile number" maxlength="10" required>
                </div>
                <div>
                    <label class="text-label text-muted">Password</label>
                    <input type="password" id="loginPassword" placeholder="Your password" required>
                </div>
                <div id="loginError" style="color:var(--error);font-size:12px;display:none;"></div>
                <button type="submit" class="btn btn-primary btn-full" id="btnLoginSubmit">
                    Sign In
                </button>
            </form>
            <div style="text-align:center;margin-top:16px;">
                <span class="text-body-sm text-muted">No account? </span>
                <button class="btn btn-ghost btn-sm" id="btnGoRegister" style="padding:4px 8px;font-size:13px;">Create Account</button>
            </div>
            <div style="text-align:center;margin-top:8px;">
                <button class="btn btn-ghost btn-sm" id="btnOfflineMode" style="padding:4px 8px;font-size:11px;color:var(--on-surface-variant);">
                    Continue Offline (local data only)
                </button>
            </div>
        </div>
    `;

    document.getElementById('loginForm').onsubmit = async (e) => {
        e.preventDefault();
        const phone = document.getElementById('loginPhone').value.trim();
        const password = document.getElementById('loginPassword').value;
        const errEl = document.getElementById('loginError');
        const btn = document.getElementById('btnLoginSubmit');

        btn.disabled = true;
        btn.textContent = 'Signing in...';
        errEl.style.display = 'none';

        try {
            await API.login(phone, password);
            document.getElementById('modalBackdrop').classList.remove('active');
            bootApp();
        } catch (err) {
            errEl.textContent = err.message;
            errEl.style.display = 'block';
            btn.disabled = false;
            btn.textContent = 'Sign In';
        }
    };

    document.getElementById('btnGoRegister').onclick = () => renderRegisterForm(modal);
    document.getElementById('btnOfflineMode').onclick = () => {
        // Use a fake token marker so we skip auth screen next time
        localStorage.setItem('kb_token', 'offline');
        document.getElementById('modalBackdrop').classList.remove('active');
        bootApp();
    };
}

function renderRegisterForm(modal) {
    modal.innerHTML = `
        <div class="modal-header">
            <h3 class="modal-title">Create Your Account</h3>
        </div>
        <div class="modal-body">
            <form id="registerForm" style="display:flex;flex-direction:column;gap:14px;">
                <div>
                    <label class="text-label text-muted">Your Name</label>
                    <input type="text" id="regName" placeholder="e.g. Arjun Mehta" required>
                </div>
                <div>
                    <label class="text-label text-muted">Phone Number</label>
                    <input type="tel" id="regPhone" placeholder="10-digit mobile number" maxlength="10" required>
                </div>
                <div>
                    <label class="text-label text-muted">Business Name</label>
                    <input type="text" id="regBiz" placeholder="e.g. Mehta General Store">
                </div>
                <div>
                    <label class="text-label text-muted">Password (min 6 characters)</label>
                    <input type="password" id="regPassword" placeholder="Create a password" minlength="6" required>
                </div>
                <div id="regError" style="color:var(--error);font-size:12px;display:none;"></div>
                <button type="submit" class="btn btn-primary btn-full" id="btnRegSubmit">
                    Create Account
                </button>
            </form>
            <div style="text-align:center;margin-top:16px;">
                <span class="text-body-sm text-muted">Already have an account? </span>
                <button class="btn btn-ghost btn-sm" id="btnGoLogin" style="padding:4px 8px;font-size:13px;">Sign In</button>
            </div>
        </div>
    `;

    document.getElementById('registerForm').onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value.trim();
        const phone = document.getElementById('regPhone').value.trim();
        const businessName = document.getElementById('regBiz').value.trim();
        const password = document.getElementById('regPassword').value;
        const errEl = document.getElementById('regError');
        const btn = document.getElementById('btnRegSubmit');

        btn.disabled = true;
        btn.textContent = 'Creating account...';
        errEl.style.display = 'none';

        try {
            await API.register(name, phone, password, businessName);
            document.getElementById('modalBackdrop').classList.remove('active');
            bootApp();
        } catch (err) {
            errEl.textContent = err.message;
            errEl.style.display = 'block';
            btn.disabled = false;
            btn.textContent = 'Create Account';
        }
    };

    document.getElementById('btnGoLogin').onclick = () => renderLoginForm(modal);
}

/* ============================================
   VOICE INPUT — Real Web Speech API
   ============================================ */
window.VoiceInput = {
    recognition: null,
    isListening: false,

    isSupported() {
        return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    },

    start(onResult, onError, onEnd) {
        if (!this.isSupported()) {
            onError('Speech recognition is not supported in this browser. Try Chrome.');
            return;
        }
        if (this.isListening) return;

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'en-IN';
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 1;
        this.recognition.continuous = false;

        this.isListening = true;

        this.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            onResult(transcript, event.results[event.results.length - 1].isFinal);
        };

        this.recognition.onerror = (event) => {
            this.isListening = false;
            onError(event.error === 'not-allowed'
                ? 'Microphone access denied. Please allow microphone in browser settings.'
                : `Voice error: ${event.error}`);
        };

        this.recognition.onend = () => {
            this.isListening = false;
            if (onEnd) onEnd();
        };

        this.recognition.start();
    },

    stop() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
        }
    },

    // Parse spoken text into a transaction
    parseVoiceCommand(text) {
        const lower = text.toLowerCase();
        const result = { raw: text, parsed: false };

        // Extract amount — look for number patterns
        const amountMatch = lower.match(/(?:rs\.?|₹|rupees?)?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rs\.?|₹|rupees?)?/i);
        if (amountMatch) {
            result.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
        }

        // Detect transaction type
        if (/\b(lent|lend|gave|given|loaned)\b/.test(lower)) {
            result.type = 'lend';
            result.module = 'borrow';
        } else if (/\b(borrowed|borrow|took|taken|received from)\b/.test(lower)) {
            result.type = 'borrow';
            result.module = 'borrow';
        } else if (/\b(expense|spent|paid for|bought|purchased)\b/.test(lower)) {
            result.type = 'expense';
            result.module = 'expense';
        } else if (/\b(income|received|earned|got paid)\b/.test(lower)) {
            result.type = 'income';
            result.module = 'expense';
        } else if (/\b(salary|wage|pay)\b/.test(lower)) {
            result.module = 'salary';
        } else if (/\b(credit|khata|due|udhaar)\b/.test(lower)) {
            result.module = 'credit';
        }

        // Extract name — look for "to/from/for NAME" patterns
        const nameMatch = lower.match(/(?:to|from|for)\s+([a-z]+(?:\s+[a-z]+)?)/i);
        if (nameMatch) {
            result.name = nameMatch[1].trim().replace(/\b\w/g, c => c.toUpperCase());
        }

        // Extract category keywords for expenses
        const catMap = {
            food: /\b(food|eat|restaurant|lunch|dinner|breakfast|tea|chai|snack)\b/,
            fuel: /\b(fuel|petrol|diesel|gas)\b/,
            rent: /\b(rent|lease)\b/,
            utilities: /\b(electricity|water|bill|utility)\b/,
            groceries: /\b(grocery|groceries|vegetables|sabzi|milk|rice|dal)\b/,
            business: /\b(business|shop|store|stock|inventory)\b/,
        };
        for (const [cat, regex] of Object.entries(catMap)) {
            if (regex.test(lower)) {
                result.category = cat;
                break;
            }
        }

        if (result.amount && (result.module || result.type)) {
            result.parsed = true;
        }

        return result;
    },
};

/* ============================================
   KINETIC PARTICLE BACKGROUND
   ============================================ */
function initKineticBackground() {
    const canvas = document.getElementById('kinetic-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    function resizeCanvas() {
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        ctx.scale(dpr, dpr);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const particles = [];
    const particleCount = 40;

    class Particle {
        constructor() { this.reset(true); }
        reset(randomY = false) {
            this.x = Math.random() * window.innerWidth;
            this.y = randomY ? Math.random() * window.innerHeight : -10;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = Math.random() * 0.4 + 0.1;
            this.size = Math.random() * 1.5 + 0.5;
            this.alpha = Math.random() * 0.4 + 0.15;
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            if (this.y > window.innerHeight || this.x < 0 || this.x > window.innerWidth) this.reset();
        }
        draw() {
            ctx.fillStyle = `rgba(246, 173, 85, ${this.alpha})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    for (let i = 0; i < particleCount; i++) particles.push(new Particle());

    function animate() {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        particles.forEach(p => { p.update(); p.draw(); });
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 140) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 - dist / 1750})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(animate);
    }
    animate();
}

}

// Each original CommonJS module keeps its own scope and cached exports.
const factories = {
    "query-specific.js": function (module, exports) {
require('dotenv').config({ path: require('node:path').join(__dirname, 'combined.env') });
const mongoose = require('mongoose');
const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
const User = loadModule("server/models/User.js");

async function test() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected!');

        console.log('\n--- FIND USER BY ID ---');
        const user = await User.findById('6a109e61f9395cad4bd8d868');
        console.log('User 6a109e61f9395cad4bd8d868:', user);

        console.log('\n--- FIND TRANSACTIONS FOR THIS USER ---');
        const txs = await BorrowTransaction.find({ userId: '6a109e61f9395cad4bd8d868' });
        console.log('Transactions count:', txs.length);
        console.log(JSON.stringify(txs, null, 2));

        console.log('\n--- FIND ALL USERS ---');
        const allUsers = await User.find({});
        console.log('All Users:', allUsers.map(u => ({ id: u._id, name: u.name, phone: u.phone })));

        await mongoose.disconnect();
    } catch (e) {
        console.error('Error:', e);
    }
}

test();

    },
    "server/config/constants.js": function (module, exports) {
module.exports = {
    ROLES: {
        USER: 'user',
        ADMIN: 'admin',
        SHOPKEEPER: 'shopkeeper',
        EMPLOYER: 'employer',
        EMPLOYEE: 'employee',
    },
    TRANSACTION_TYPES: {
        BORROW: 'borrow',
        LEND: 'lend',
        REPAYMENT: 'repayment',
    },
    TRANSACTION_STATUS: {
        PENDING: 'pending',
        PARTIAL: 'partial',
        COMPLETED: 'completed',
        OVERDUE: 'overdue',
        CANCELLED: 'cancelled',
    },
    EXPENSE_CATEGORIES: [
        'food', 'travel', 'fuel', 'rent', 'business',
        'shopping', 'utilities', 'salary', 'subscriptions',
        'entertainment', 'health', 'education', 'groceries', 'other'
    ],
    PAYMENT_STATUS: {
        PENDING: 'pending',
        PAID: 'paid',
        PARTIAL: 'partial',
        OVERDUE: 'overdue',
    },
    TRUST_LEVELS: {
        EXCELLENT: { min: 90, label: 'Excellent' },
        HIGH: { min: 70, label: 'High' },
        MEDIUM: { min: 50, label: 'Medium' },
        LOW: { min: 25, label: 'Low' },
        RISKY: { min: 0, label: 'Risky' },
    },
    LANGUAGES: ['en', 'ta', 'hi', 'kn', 'te', 'ml', 'bn'],
    CURRENCY: '₹',
};

    },
    "server/config/db.js": function (module, exports) {
const mongoose = require('mongoose');

// Disable command buffering globally — operations fail immediately if DB is not connected
// instead of silently hanging for 10 seconds before timing out.
mongoose.set('bufferCommands', false);

const connectDB = async () => {
    const connect = () => mongoose.connect(process.env.MONGODB_URI, {
            autoIndex: true,
            serverSelectionTimeoutMS: 10000, // 10s to handle Atlas cold-start
            socketTimeoutMS: 45000,
            connectTimeoutMS: 10000,
    });
    try {
        let conn;
        try {
            conn = await connect();
        } catch (error) {
            if (error.code !== 'ENOTFOUND' || error.syscall !== 'querySrv' ||
                !error.hostname?.endsWith('.mongodb.net')) throw error;
            console.info('[DB] Atlas DNS lookup failed. Retrying with public DNS.');
            require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
            conn = await connect();
        }
        console.log(`\n✅ [DB] MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`\n❌ [DB] Connection Failed: ${error.message}`);
        console.error('[DB] ⚠️  Check: 1) MongoDB Atlas IP Whitelist (add 0.0.0.0/0 for dev)');
        console.error('[DB] ⚠️  Check: 2) MONGODB_URI credentials in combined.env');
        console.error('[DB] ⚠️  Check: 3) Network connectivity to MongoDB Atlas cluster');
        if (process.env.NODE_ENV !== 'development') {
            process.exit(1);
        } else {
            console.warn('[DB] ⚡ Server running WITHOUT database — all API calls will fail until DB connects.');
        }
    }
};

module.exports = connectDB;

    },
    "server/controllers/authController.js": function (module, exports) {
const User = loadModule("server/models/User.js");
const { generateToken } = loadModule("server/utils/generateToken.js");
const seedUserData = loadModule("server/utils/seedUserData.js");

// Helper: detect Mongoose "buffering timed out" / "not connected" errors
function isDBOfflineError(error) {
    return (
        error.name === 'MongooseError' ||
        (error.message && (
            error.message.includes('buffering timed out') ||
            error.message.includes('Client must be connected') ||
            error.message.includes('not connected') ||
            error.message.includes('MongoNotConnectedError')
        ))
    );
}

// @desc    Register new user
// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
    try {
        const { name, phone, password, email, businessName, businessType, role, language } = req.body;

        const userExists = await User.findOne({ phone });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'User already exists with this phone' });
        }

        const user = await User.create({
            name, phone, password, email, businessName, businessType, role, language,
        });

        // Seed demo data for new user (runs async, doesn't block response)
        seedUserData(user._id).catch(err => console.error('[Seed] Error:', err.message));

        const token = generateToken(user._id);
        res.status(201).json({ success: true, data: { user, token } });
    } catch (error) {
        if (isDBOfflineError(error)) {
            return res.status(503).json({
                success: false,
                message: 'Database is not connected. Please check your MongoDB Atlas IP whitelist or connection string and restart the server.',
            });
        }
        next(error);
    }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
    try {
        const { phone, password } = req.body;

        if (!phone || !password) {
            return res.status(400).json({ success: false, message: 'Please provide phone and password' });
        }

        const user = await User.findOne({ phone });
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        user.lastLogin = new Date();
        await user.save();

        // Seed demo data if user has none (safe — checks before inserting)
        seedUserData(user._id).catch(err => console.error('[Seed] Error:', err.message));

        const token = generateToken(user._id);
        res.json({ success: true, data: { user, token } });
    } catch (error) {
        if (isDBOfflineError(error)) {
            return res.status(503).json({
                success: false,
                message: 'Database is not connected. Please check your MongoDB Atlas IP whitelist and restart the server.',
            });
        }
        next(error);
    }
};

// @desc    Get current user
// @route   GET /api/auth/me
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        res.json({ success: true, data: user });
    } catch (error) {
        if (isDBOfflineError(error)) {
            return res.status(503).json({ success: false, message: 'Database unavailable' });
        }
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
exports.updateProfile = async (req, res, next) => {
    try {
        const updates = {};
        const allowed = ['name', 'email', 'businessName', 'businessType', 'language', 'upiId', 'avatar', 'settings'];
        allowed.forEach(field => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });

        const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });

        // Also update local store user data
        res.json({ success: true, data: user });
    } catch (error) {
        if (isDBOfflineError(error)) {
            return res.status(503).json({ success: false, message: 'Database unavailable' });
        }
        next(error);
    }
};

    },
    "server/controllers/borrowController.js": function (module, exports) {
const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
const Repayment = loadModule("server/models/Repayment.js");
const User = loadModule("server/models/User.js");

// @desc    Create borrow/lend transaction
// @route   POST /api/borrow
exports.createTransaction = async (req, res, next) => {
    try {
        const {
            type, counterpartyName, counterpartyPhone, amount,
            description, dueDate, interestRate, interestType,
            isRecurring, recurringInterval, installments, tags, notes
        } = req.body;

        const transaction = await BorrowTransaction.create({
            userId: req.user._id,
            type,
            counterpartyName,
            counterpartyPhone,
            amount,
            pendingAmount: amount,
            description,
            dueDate,
            interestRate,
            interestType,
            isRecurring,
            recurringInterval,
            installments,
            tags,
            notes,
        });

        // Update user stats
        const statField = type === 'lend' ? 'stats.totalLent' : 'stats.totalBorrowed';
        await User.findByIdAndUpdate(req.user._id, { $inc: { [statField]: amount } });

        res.status(201).json({ success: true, data: transaction });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all transactions for user
// @route   GET /api/borrow
exports.getTransactions = async (req, res, next) => {
    try {
        const { type, status, search, page = 1, limit = 50 } = req.query;
        const query = { userId: req.user._id };
        if (type) query.type = type;
        if (status) query.status = status;
        if (search) {
            query.$or = [
                { counterpartyName: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { counterpartyPhone: { $regex: search, $options: 'i' } },
            ];
        }

        const transactions = await BorrowTransaction.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await BorrowTransaction.countDocuments(query);

        res.json({
            success: true,
            data: transactions,
            pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get transaction by ID
// @route   GET /api/borrow/:id
exports.getTransaction = async (req, res, next) => {
    try {
        const transaction = await BorrowTransaction.findOne({ _id: req.params.id, userId: req.user._id });
        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }
        const repayments = await Repayment.find({ transactionId: transaction._id }).sort({ createdAt: -1 });
        res.json({ success: true, data: { ...transaction.toObject(), repayments } });
    } catch (error) {
        next(error);
    }
};

// @desc    Record repayment
// @route   POST /api/borrow/:id/repay
exports.recordRepayment = async (req, res, next) => {
    try {
        const { amount, method, notes, proof } = req.body;
        const transaction = await BorrowTransaction.findOne({ _id: req.params.id, userId: req.user._id });

        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }
        if (amount > transaction.pendingAmount) {
            return res.status(400).json({ success: false, message: 'Amount exceeds pending balance' });
        }

        const repayment = await Repayment.create({
            transactionId: transaction._id,
            userId: req.user._id,
            amount, method, notes, proof,
        });

        transaction.pendingAmount -= amount;
        transaction.status = transaction.pendingAmount <= 0 ? 'completed' : 'partial';
        await transaction.save();

        // Update trust-related stats
        const isOnTime = !transaction.dueDate || new Date() <= transaction.dueDate;
        const statField = isOnTime ? 'stats.onTimePayments' : 'stats.latePayments';
        await User.findByIdAndUpdate(req.user._id, { $inc: { [statField]: 1 } });

        res.status(201).json({ success: true, data: { repayment, transaction } });
    } catch (error) {
        next(error);
    }
};

// @desc    Get dashboard summary
// @route   GET /api/borrow/summary
exports.getSummary = async (req, res, next) => {
    try {
        const userId = req.user._id;

        const [lentActive, borrowedActive, lentTotal, borrowedTotal] = await Promise.all([
            BorrowTransaction.aggregate([
                { $match: { userId, type: 'lend', status: { $in: ['pending', 'partial'] } } },
                { $group: { _id: null, total: { $sum: '$pendingAmount' }, count: { $sum: 1 } } }
            ]),
            BorrowTransaction.aggregate([
                { $match: { userId, type: 'borrow', status: { $in: ['pending', 'partial'] } } },
                { $group: { _id: null, total: { $sum: '$pendingAmount' }, count: { $sum: 1 } } }
            ]),
            BorrowTransaction.aggregate([
                { $match: { userId, type: 'lend' } },
                { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
            ]),
            BorrowTransaction.aggregate([
                { $match: { userId, type: 'borrow' } },
                { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
            ]),
        ]);

        res.json({
            success: true,
            data: {
                activeLent: { amount: lentActive[0]?.total || 0, count: lentActive[0]?.count || 0 },
                activeBorrowed: { amount: borrowedActive[0]?.total || 0, count: borrowedActive[0]?.count || 0 },
                totalLent: { amount: lentTotal[0]?.total || 0, count: lentTotal[0]?.count || 0 },
                totalBorrowed: { amount: borrowedTotal[0]?.total || 0, count: borrowedTotal[0]?.count || 0 },
                netPosition: (lentActive[0]?.total || 0) - (borrowedActive[0]?.total || 0),
            },
        });
    } catch (error) {
        next(error);
    }
};

    },
    "server/controllers/creditController.js": function (module, exports) {
const Customer = loadModule("server/models/Customer.js");
const CreditEntry = loadModule("server/models/CreditEntry.js");

exports.addCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.create({ ...req.body, shopkeeperId: req.user._id });
        res.status(201).json({ success: true, data: customer });
    } catch (error) { next(error); }
};

exports.getCustomers = async (req, res, next) => {
    try {
        const query = { shopkeeperId: req.user._id };
        if (req.query.isActive !== undefined) query.isActive = req.query.isActive === 'true';
        if (req.query.search) {
            query.$or = [
                { name: { $regex: req.query.search, $options: 'i' } },
                { phone: { $regex: req.query.search, $options: 'i' } },
                { address: { $regex: req.query.search, $options: 'i' } },
            ];
        }
        const sort = req.query.sort === 'balance' ? { balance: -1 } : { name: 1 };
        const customers = await Customer.find(query).sort(sort);
        res.json({ success: true, data: customers });
    } catch (error) { next(error); }
};

exports.getCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, shopkeeperId: req.user._id });
        if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
        const entries = await CreditEntry.find({ customerId: customer._id }).sort({ date: -1 }).limit(50);
        res.json({ success: true, data: { ...customer.toObject(), entries } });
    } catch (error) { next(error); }
};

exports.addCreditEntry = async (req, res, next) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, shopkeeperId: req.user._id });
        if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

        const { type, items, totalAmount, notes, paymentMethod } = req.body;
        const entry = await CreditEntry.create({
            shopkeeperId: req.user._id, customerId: customer._id,
            type, items, totalAmount, notes, paymentMethod,
        });

        if (type === 'credit') {
            customer.balance += totalAmount;
            customer.totalCredit += totalAmount;
        } else {
            customer.balance -= totalAmount;
            customer.totalPaid += totalAmount;
        }
        customer.lastTransactionDate = new Date();
        await customer.save();

        res.status(201).json({ success: true, data: { entry, customer } });
    } catch (error) { next(error); }
};

exports.getCreditEntries = async (req, res, next) => {
    try {
        const { customerId, startDate, endDate, page = 1, limit = 30 } = req.query;
        const query = { shopkeeperId: req.user._id };
        if (customerId) query.customerId = customerId;
        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }
        const entries = await CreditEntry.find(query).populate('customerId', 'name phone')
            .sort({ date: -1 }).skip((page - 1) * limit).limit(parseInt(limit));
        const total = await CreditEntry.countDocuments(query);
        res.json({ success: true, data: entries, pagination: { page: parseInt(page), total } });
    } catch (error) { next(error); }
};

exports.getShopSummary = async (req, res, next) => {
    try {
        const [totalOutstanding, totalCustomers, topDebtors] = await Promise.all([
            Customer.aggregate([
                { $match: { shopkeeperId: req.user._id, isActive: true } },
                { $group: { _id: null, total: { $sum: '$balance' }, count: { $sum: 1 } } }
            ]),
            Customer.countDocuments({ shopkeeperId: req.user._id, isActive: true }),
            Customer.find({ shopkeeperId: req.user._id, balance: { $gt: 0 } })
                .sort({ balance: -1 }).limit(5).select('name balance trustLevel'),
        ]);
        res.json({ success: true, data: {
            totalOutstanding: totalOutstanding[0]?.total || 0,
            totalCustomers, topDebtors,
        }});
    } catch (error) { next(error); }
};

exports.generateInvoice = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const customer = await Customer.findOne({ _id: req.params.id, shopkeeperId: req.user._id });
        if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

        const query = { customerId: customer._id, type: 'credit' };
        if (startDate) query.date = { $gte: new Date(startDate) };
        if (endDate) query.date = { ...query.date, $lte: new Date(endDate) };

        const entries = await CreditEntry.find(query).sort({ date: 1 });
        const totalAmount = entries.reduce((sum, e) => sum + e.totalAmount, 0);

        res.json({ success: true, data: {
            customer: { name: customer.name, phone: customer.phone },
            entries, totalAmount, currentBalance: customer.balance,
            generatedAt: new Date(),
        }});
    } catch (error) { next(error); }
};

    },
    "server/controllers/employeeController.js": function (module, exports) {
const Employee = loadModule("server/models/Employee.js");
const SalaryPayment = loadModule("server/models/SalaryPayment.js");

exports.addEmployee = async (req, res, next) => {
    try {
        const employee = await Employee.create({ ...req.body, employerId: req.user._id });
        res.status(201).json({ success: true, data: employee });
    } catch (error) { next(error); }
};

exports.getEmployees = async (req, res, next) => {
    try {
        const query = { employerId: req.user._id };
        if (req.query.isActive !== undefined) query.isActive = req.query.isActive === 'true';
        const employees = await Employee.find(query).sort({ name: 1 });
        res.json({ success: true, data: employees });
    } catch (error) { next(error); }
};

exports.updateEmployee = async (req, res, next) => {
    try {
        const employee = await Employee.findOneAndUpdate(
            { _id: req.params.id, employerId: req.user._id }, req.body, { new: true, runValidators: true }
        );
        if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
        res.json({ success: true, data: employee });
    } catch (error) { next(error); }
};

exports.createSalaryPayment = async (req, res, next) => {
    try {
        const employee = await Employee.findOne({ _id: req.params.id, employerId: req.user._id });
        if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
        const { amount, period, dueDate, method, bonus = 0, deductions = 0, notes } = req.body;
        const totalAmount = (amount || employee.salary) + bonus - deductions;
        const payment = await SalaryPayment.create({
            employerId: req.user._id, employeeId: employee._id,
            amount: amount || employee.salary, totalAmount, pendingAmount: totalAmount,
            period, dueDate, method, bonus, deductions, notes,
        });
        res.status(201).json({ success: true, data: payment });
    } catch (error) { next(error); }
};

exports.getSalaryPayments = async (req, res, next) => {
    try {
        const { status, employeeId, page = 1, limit = 20 } = req.query;
        const query = { employerId: req.user._id };
        if (status) query.status = status;
        if (employeeId) query.employeeId = employeeId;
        const payments = await SalaryPayment.find(query)
            .populate('employeeId', 'name role phone').sort({ createdAt: -1 })
            .skip((page - 1) * limit).limit(parseInt(limit));
        const total = await SalaryPayment.countDocuments(query);
        res.json({ success: true, data: payments, pagination: { page: parseInt(page), total } });
    } catch (error) { next(error); }
};

exports.paySalaryInstallment = async (req, res, next) => {
    try {
        const { amount, method, notes } = req.body;
        const payment = await SalaryPayment.findOne({ _id: req.params.id, employerId: req.user._id });
        if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
        payment.installments.push({ amount, paidDate: new Date(), method, notes });
        payment.pendingAmount -= amount;
        payment.status = payment.pendingAmount <= 0 ? 'paid' : 'partial';
        if (payment.status === 'paid') payment.paidDate = new Date();
        await payment.save();
        res.json({ success: true, data: payment });
    } catch (error) { next(error); }
};

exports.getPayrollSummary = async (req, res, next) => {
    try {
        const [pending, paid, totalEmployees] = await Promise.all([
            SalaryPayment.aggregate([
                { $match: { employerId: req.user._id, status: { $in: ['pending', 'partial'] } } },
                { $group: { _id: null, total: { $sum: '$pendingAmount' }, count: { $sum: 1 } } }
            ]),
            SalaryPayment.aggregate([
                { $match: { employerId: req.user._id, status: 'paid' } },
                { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
            ]),
            Employee.countDocuments({ employerId: req.user._id, isActive: true }),
        ]);
        res.json({ success: true, data: {
            pendingAmount: pending[0]?.total || 0, pendingCount: pending[0]?.count || 0,
            paidAmount: paid[0]?.total || 0, paidCount: paid[0]?.count || 0, totalEmployees,
        }});
    } catch (error) { next(error); }
};

    },
    "server/controllers/expenseController.js": function (module, exports) {
const Expense = loadModule("server/models/Expense.js");
const SavingsGoal = loadModule("server/models/SavingsGoal.js");

// @desc    Create expense/income
// @route   POST /api/expenses
exports.createExpense = async (req, res, next) => {
    try {
        const expense = await Expense.create({ ...req.body, userId: req.user._id });
        const statField = expense.type === 'expense' ? 'stats.totalExpenses' : 'stats.totalIncome';
        const User = loadModule("server/models/User.js");
        await User.findByIdAndUpdate(req.user._id, { $inc: { [statField]: expense.amount } });
        res.status(201).json({ success: true, data: expense });
    } catch (error) {
        next(error);
    }
};

// @desc    Get expenses
// @route   GET /api/expenses
exports.getExpenses = async (req, res, next) => {
    try {
        const { type, category, search, startDate, endDate, page = 1, limit = 50 } = req.query;
        const query = { userId: req.user._id };
        if (type) query.type = type;
        if (category) query.category = category;
        if (search) {
            query.$or = [
                { description: { $regex: search, $options: 'i' } },
                { category: { $regex: search, $options: 'i' } },
            ];
        }
        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const expenses = await Expense.find(query).sort({ date: -1 }).skip((page - 1) * limit).limit(parseInt(limit));
        const total = await Expense.countDocuments(query);

        res.json({ success: true, data: expenses, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
    } catch (error) {
        next(error);
    }
};

// @desc    Get expense summary/analytics
// @route   GET /api/expenses/summary
exports.getExpenseSummary = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

        const [thisMonth, lastMonth, byCategory] = await Promise.all([
            Expense.aggregate([
                { $match: { userId, type: 'expense', date: { $gte: startOfMonth } } },
                { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
            ]),
            Expense.aggregate([
                { $match: { userId, type: 'expense', date: { $gte: startOfLastMonth, $lt: startOfMonth } } },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ]),
            Expense.aggregate([
                { $match: { userId, type: 'expense', date: { $gte: startOfMonth } } },
                { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
                { $sort: { total: -1 } }
            ]),
        ]);

        const thisMonthTotal = thisMonth[0]?.total || 0;
        const lastMonthTotal = lastMonth[0]?.total || 0;
        const changePercent = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal * 100).toFixed(1) : 0;

        res.json({
            success: true,
            data: {
                thisMonth: thisMonthTotal,
                lastMonth: lastMonthTotal,
                changePercent,
                byCategory,
                transactionCount: thisMonth[0]?.count || 0,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
exports.deleteExpense = async (req, res, next) => {
    try {
        const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
        res.json({ success: true, message: 'Deleted' });
    } catch (error) {
        next(error);
    }
};

// === SAVINGS GOALS ===

// @desc    Create savings goal
// @route   POST /api/savings
exports.createSavingsGoal = async (req, res, next) => {
    try {
        const goal = await SavingsGoal.create({ ...req.body, userId: req.user._id });
        res.status(201).json({ success: true, data: goal });
    } catch (error) {
        next(error);
    }
};

// @desc    Get savings goals
// @route   GET /api/savings
exports.getSavingsGoals = async (req, res, next) => {
    try {
        const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ createdAt: -1 });
        res.json({ success: true, data: goals });
    } catch (error) {
        next(error);
    }
};

// @desc    Contribute to savings goal
// @route   POST /api/savings/:id/contribute
exports.contributeSavings = async (req, res, next) => {
    try {
        const { amount, note } = req.body;
        const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
        if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

        goal.savedAmount += amount;
        goal.contributions.push({ amount, note });
        if (goal.savedAmount >= goal.targetAmount) goal.isCompleted = true;
        await goal.save();

        res.json({ success: true, data: goal });
    } catch (error) {
        next(error);
    }
};

    },
    "server/controllers/reportController.js": function (module, exports) {
/* ============================================
   KHATABOOK AI — Reports & WhatsApp Controller
   ============================================ */

const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
const Expense = loadModule("server/models/Expense.js");
const Customer = loadModule("server/models/Customer.js");
const SalaryPayment = loadModule("server/models/SalaryPayment.js");
const Notification = loadModule("server/models/Notification.js");
const WhatsApp = loadModule("server/services/whatsappService.js");

// @desc    Get monthly summary report for current user
// @route   GET /api/reports/monthly?month=YYYY-MM
exports.getMonthlyReport = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const { month } = req.query;

        let startDate, endDate, monthLabel;

        if (month) {
            // e.g. "2026-04"
            const [year, mon] = month.split('-').map(Number);
            startDate = new Date(year, mon - 1, 1);
            endDate = new Date(year, mon, 0, 23, 59, 59);
            monthLabel = startDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
        } else {
            // Default: current month
            const now = new Date();
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
            monthLabel = startDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
        }

        const [
            expenseAgg, incomeAgg, expenseByCategory,
            borrowAgg, customerAgg, salaryAgg,
            newTransactions, newCustomers,
        ] = await Promise.all([
            // Total expenses this month
            Expense.aggregate([
                { $match: { userId, type: 'expense', date: { $gte: startDate, $lte: endDate } } },
                { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
            ]),
            // Total income this month
            Expense.aggregate([
                { $match: { userId, type: 'income', date: { $gte: startDate, $lte: endDate } } },
                { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
            ]),
            // Expenses by category
            Expense.aggregate([
                { $match: { userId, type: 'expense', date: { $gte: startDate, $lte: endDate } } },
                { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
                { $sort: { total: -1 } },
                { $limit: 5 },
            ]),
            // Active borrow/lend positions
            BorrowTransaction.aggregate([
                { $match: { userId, status: { $in: ['pending', 'partial'] } } },
                { $group: { _id: '$type', total: { $sum: '$pendingAmount' }, count: { $sum: 1 } } },
            ]),
            // Total customer outstanding
            Customer.aggregate([
                { $match: { shopkeeperId: userId, isActive: true } },
                { $group: { _id: null, total: { $sum: '$balance' }, count: { $sum: 1 } } },
            ]),
            // Pending salaries
            SalaryPayment.aggregate([
                { $match: { employerId: userId, status: { $in: ['pending', 'partial'] } } },
                { $group: { _id: null, total: { $sum: '$pendingAmount' }, count: { $sum: 1 } } },
            ]),
            // New transactions this month
            BorrowTransaction.countDocuments({ userId, createdAt: { $gte: startDate, $lte: endDate } }),
            // New customers this month
            Customer.countDocuments({ shopkeeperId: userId, createdAt: { $gte: startDate, $lte: endDate } }),
        ]);

        const totalExpenses = expenseAgg[0]?.total || 0;
        const totalIncome = incomeAgg[0]?.total || 0;
        const lentPending = borrowAgg.find(b => b._id === 'lend')?.total || 0;
        const borrowedPending = borrowAgg.find(b => b._id === 'borrow')?.total || 0;
        const netPosition = lentPending - borrowedPending;
        const totalOutstanding = customerAgg[0]?.total || 0;
        const pendingSalaries = salaryAgg[0]?.total || 0;
        const cashFlow = totalIncome - totalExpenses;

        res.json({
            success: true,
            data: {
                month: monthLabel,
                startDate,
                endDate,
                summary: {
                    totalExpenses,
                    totalIncome,
                    cashFlow,
                    netPosition,
                    lentPending,
                    borrowedPending,
                    totalOutstanding,
                    pendingSalaries,
                    newTransactions,
                    newCustomers,
                },
                topCategories: expenseByCategory,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Send WhatsApp reminder manually for a specific transaction
// @route   POST /api/reports/remind/transaction/:id
exports.sendTransactionReminder = async (req, res, next) => {
    try {
        const txn = await BorrowTransaction.findOne({
            _id: req.params.id,
            userId: req.user._id,
        });
        if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });
        if (!txn.counterpartyPhone) {
            return res.status(400).json({ success: false, message: 'No phone number for this counterparty' });
        }

        // Correctly compute upcoming vs overdue — do NOT clamp to 0
        const diffMs = txn.dueDate ? new Date() - new Date(txn.dueDate) : 0;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const isOverdue = diffDays > 0;
        const daysCount = Math.abs(diffDays);

        const result = await WhatsApp.sendPaymentReminder({
            toPhone: txn.counterpartyPhone,
            ownerName: req.user.businessName || req.user.name,
            counterpartyName: txn.counterpartyName,
            amount: txn.pendingAmount,
            isOverdue,
            daysCount,
            dueDate: txn.dueDate,
        });

        res.json({ success: true, data: result, simulated: result.simulated || false });
    } catch (error) {
        next(error);
    }
};

// @desc    Send WhatsApp reminder manually for a customer
// @route   POST /api/reports/remind/customer/:id
exports.sendCustomerReminder = async (req, res, next) => {
    try {
        const customer = await Customer.findOne({
            _id: req.params.id,
            shopkeeperId: req.user._id,
        });
        if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
        if (!customer.phone) {
            return res.status(400).json({ success: false, message: 'No phone number for this customer' });
        }

        const result = await WhatsApp.sendCustomerCreditReminder({
            toPhone: customer.phone,
            customerName: customer.name,
            shopName: req.user.businessName || req.user.name,
            balance: customer.balance,
        });

        res.json({ success: true, data: result, simulated: result.simulated || false });
    } catch (error) {
        next(error);
    }
};

// @desc    Get user notifications from DB
// @route   GET /api/reports/notifications
exports.getNotifications = async (req, res, next) => {
    try {
        const { limit = 20, unreadOnly } = req.query;
        const query = { userId: req.user._id };
        if (unreadOnly === 'true') query.isRead = false;

        const notifications = await Notification.find(query)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit));

        const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });

        res.json({ success: true, data: notifications, unreadCount });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark notifications as read
// @route   PUT /api/reports/notifications/read
exports.markNotificationsRead = async (req, res, next) => {
    try {
        const { ids } = req.body; // array of IDs, or empty to mark all
        const query = { userId: req.user._id };
        if (ids && ids.length > 0) query._id = { $in: ids };

        await Notification.updateMany(query, { isRead: true });
        res.json({ success: true, message: 'Notifications marked as read' });
    } catch (error) {
        next(error);
    }
};

    },
    "server/controllers/whatsappController.js": function (module, exports) {
/* ============================================
   KHATABOOK AI — WhatsApp Controller
   Endpoints for status, test, custom messages, manual reminders
   ============================================ */

const WhatsApp = loadModule("server/services/whatsappService.js");
const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
const Customer = loadModule("server/models/Customer.js");
const { runDailyReminders } = loadModule("server/services/reminderCron.js");

// @desc    Get WhatsApp integration status
// @route   GET /api/whatsapp/status
exports.getStatus = async (req, res) => {
    const configured = WhatsApp.isConfigured();
    res.json({
        success: true,
        data: {
            configured,
            provider: 'Green API',
            instanceId: configured ? process.env.GREENAPI_INSTANCE_ID : null,
            mode: configured ? 'live' : 'simulation',
            message: configured
                ? 'WhatsApp is active via Green API. Real messages will be sent.'
                : 'Green API credentials not set. Add GREENAPI_INSTANCE_ID and GREENAPI_TOKEN to .env.',
        }
    });
};

// @desc    Send a test WhatsApp message to the logged-in user's own number
// @route   POST /api/whatsapp/test
exports.sendTest = async (req, res, next) => {
    try {
        const user = req.user;
        if (!user.phone) {
            return res.status(400).json({ success: false, message: 'No phone number on your account.' });
        }
        const msg =
            `*Khatabook AI — Test Message* ✅\n\n` +
            `Hi ${user.name}, your WhatsApp integration is *LIVE and working!* 🎉\n\n` +
            `You will now receive:\n` +
            `🔔 Overdue loan reminders\n` +
            `💰 Salary payment alerts\n` +
            `🏪 Customer credit reminders\n` +
            `📊 Monthly financial reports\n\n` +
            `_Powered by Khatabook AI via Green API_`;

        const result = await WhatsApp.send(user.phone, msg);
        res.json({
            success: true,
            data: result,
            simulated: result.simulated || false,
            message: result.simulated
                ? 'Simulation mode — add GREENAPI credentials to .env to send real WhatsApp'
                : `Test message sent to +91${user.phone}`,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Send a custom WhatsApp message to any phone number
// @route   POST /api/whatsapp/send
exports.sendCustom = async (req, res, next) => {
    try {
        const { phone, message } = req.body;
        if (!phone || !message) {
            return res.status(400).json({ success: false, message: 'phone and message are required' });
        }
        if (message.length > 1600) {
            return res.status(400).json({ success: false, message: 'Message too long (max 1600 characters)' });
        }
        const result = await WhatsApp.send(phone, message);
        res.json({
            success: true,
            data: result,
            simulated: result.simulated || false,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Manually trigger reminder for a specific transaction
// @route   POST /api/whatsapp/remind/transaction/:id
exports.remindTransaction = async (req, res, next) => {
    try {
        const txn = await BorrowTransaction.findOne({ _id: req.params.id, userId: req.user._id });
        if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });
        if (!txn.counterpartyPhone) {
            return res.status(400).json({ success: false, message: 'No phone number for this person. Edit the transaction to add one.' });
        }

        // Calculate days: negative = upcoming, positive = overdue
        const diffMs = txn.dueDate ? new Date() - new Date(txn.dueDate) : 0;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const isOverdue = diffDays > 0;
        const daysCount = Math.abs(diffDays);

        const result = await WhatsApp.sendPaymentReminder({
            toPhone: txn.counterpartyPhone,
            ownerName: req.user.businessName || req.user.name,
            counterpartyName: txn.counterpartyName,
            amount: txn.pendingAmount,
            isOverdue,
            daysCount,
            dueDate: txn.dueDate,
        });
        res.json({ success: true, data: result, simulated: result.simulated || false });
    } catch (error) {
        next(error);
    }
};

// @desc    Manually trigger reminder for a customer
// @route   POST /api/whatsapp/remind/customer/:id
exports.remindCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, shopkeeperId: req.user._id });
        if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
        if (!customer.phone) {
            return res.status(400).json({ success: false, message: 'No phone number for this customer.' });
        }
        const result = await WhatsApp.sendCustomerCreditReminder({
            toPhone: customer.phone,
            customerName: customer.name,
            shopName: req.user.businessName || req.user.name,
            balance: customer.balance,
        });
        res.json({ success: true, data: result, simulated: result.simulated || false });
    } catch (error) {
        next(error);
    }
};

// @desc    Manually trigger all daily reminders right now (for testing)
// @route   POST /api/whatsapp/run-reminders
exports.runRemindersNow = async (req, res, next) => {
    try {
        // Run async — don't await so response is immediate
        runDailyReminders().catch(err => console.error('[WhatsApp] Manual reminder run error:', err.message));
        res.json({ success: true, message: 'Daily reminder job triggered. Check server logs for results.' });
    } catch (error) {
        next(error);
    }
};

    },
    "server/middleware/auth.js": function (module, exports) {
const jwt = require('jsonwebtoken');
const User = loadModule("server/models/User.js");

const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) {
                return res.status(401).json({ success: false, message: 'User not found' });
            }
            next();
        } catch (error) {
            return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
        }
    }
    if (!token) {
        return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ success: false, message: 'Not authorized for this action' });
        }
        next();
    };
};

module.exports = { protect, authorize };

    },
    "server/middleware/errorHandler.js": function (module, exports) {
const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        statusCode = 400;
        message = 'Resource not found';
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        statusCode = 400;
        const field = Object.keys(err.keyValue)[0];
        message = `Duplicate value for ${field}`;
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = Object.values(err.errors).map(e => e.message).join(', ');
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid token';
    }
    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token expired';
    }

    console.error(`[ERROR] ${statusCode}: ${message}`);

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

module.exports = errorHandler;

    },
    "server/models/BorrowTransaction.js": function (module, exports) {
const mongoose = require('mongoose');

const borrowTransactionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['borrow', 'lend'], required: true },
    counterpartyName: { type: String, required: true, trim: true },
    counterpartyPhone: { type: String, trim: true },
    counterpartyUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number, required: true, min: 0 },
    pendingAmount: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true },
    dueDate: { type: Date },
    status: { type: String, enum: ['pending', 'partial', 'completed', 'overdue', 'cancelled'], default: 'pending' },
    interestRate: { type: Number, default: 0, min: 0 },
    interestType: { type: String, enum: ['none', 'simple', 'compound'], default: 'none' },
    isRecurring: { type: Boolean, default: false },
    recurringInterval: { type: String, enum: ['weekly', 'monthly', 'quarterly', 'yearly'] },
    installments: [{
        amount: Number,
        dueDate: Date,
        status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' },
        paidDate: Date,
        paidAmount: Number,
    }],
    tags: [String],
    proof: { type: String },
    notes: { type: String },
    reminderSent: { type: Boolean, default: false },
    lastReminderDate: { type: Date },
}, { timestamps: true });

borrowTransactionSchema.index({ userId: 1, status: 1 });
borrowTransactionSchema.index({ userId: 1, type: 1 });
borrowTransactionSchema.index({ dueDate: 1 });

module.exports = mongoose.model('BorrowTransaction', borrowTransactionSchema);

    },
    "server/models/CreditEntry.js": function (module, exports) {
const mongoose = require('mongoose');

const creditEntrySchema = new mongoose.Schema({
    shopkeeperId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    type: { type: String, enum: ['credit', 'payment'], required: true },
    items: [{
        name: { type: String, required: true },
        quantity: { type: Number, default: 1 },
        rate: { type: Number, required: true },
        total: { type: Number, required: true },
    }],
    totalAmount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    notes: { type: String },
    paymentMethod: { type: String, enum: ['cash', 'upi', 'bank', 'other'] },
}, { timestamps: true });

creditEntrySchema.index({ customerId: 1, date: -1 });
creditEntrySchema.index({ shopkeeperId: 1, date: -1 });

module.exports = mongoose.model('CreditEntry', creditEntrySchema);

    },
    "server/models/Customer.js": function (module, exports) {
const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
    shopkeeperId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    balance: { type: Number, default: 0 },
    totalCredit: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
    trustScore: { type: Number, default: 75, min: 0, max: 100 },
    trustLevel: { type: String, enum: ['excellent', 'high', 'medium', 'low', 'risky'], default: 'medium' },
    isActive: { type: Boolean, default: true },
    avatar: { type: String },
    notes: { type: String },
    lastTransactionDate: { type: Date },
    subscriptions: [{
        itemName: String,
        rate: Number,
        unit: String,
        isActive: { type: Boolean, default: true },
    }],
}, { timestamps: true });

customerSchema.index({ shopkeeperId: 1, isActive: 1 });
customerSchema.index({ shopkeeperId: 1, balance: -1 });

module.exports = mongoose.model('Customer', customerSchema);

    },
    "server/models/Employee.js": function (module, exports) {
const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true },
    role: { type: String, trim: true },
    department: { type: String, trim: true },
    salary: { type: Number, required: true, min: 0 },
    salaryType: { type: String, enum: ['monthly', 'weekly', 'daily', 'hourly', 'contract'], default: 'monthly' },
    joinDate: { type: Date, default: Date.now },
    upiId: { type: String, trim: true },
    bankDetails: {
        accountNumber: String,
        ifsc: String,
        bankName: String,
    },
    trustScore: { type: Number, default: 75, min: 0, max: 100 },
    isActive: { type: Boolean, default: true },
    avatar: { type: String },
    notes: { type: String },
}, { timestamps: true });

employeeSchema.index({ employerId: 1, isActive: 1 });

module.exports = mongoose.model('Employee', employeeSchema);

    },
    "server/models/Expense.js": function (module, exports) {
const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['expense', 'income'], required: true },
    amount: { type: Number, required: true, min: 0 },
    category: {
        type: String,
        enum: ['food', 'travel', 'fuel', 'rent', 'business', 'shopping', 'utilities',
            'salary', 'subscriptions', 'entertainment', 'health', 'education', 'groceries', 'other'],
        required: true,
    },
    description: { type: String, trim: true },
    date: { type: Date, default: Date.now },
    isRecurring: { type: Boolean, default: false },
    recurringInterval: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'] },
    tags: [String],
    paymentMethod: { type: String, enum: ['cash', 'upi', 'card', 'bank', 'other'], default: 'cash' },
    attachments: [String],
}, { timestamps: true });

expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index({ userId: 1, category: 1 });
expenseSchema.index({ userId: 1, type: 1 });

module.exports = mongoose.model('Expense', expenseSchema);

    },
    "server/models/Notification.js": function (module, exports) {
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
        type: String,
        enum: ['reminder', 'payment', 'overdue', 'info', 'alert', 'ai_insight', 'monthly_report'],
        default: 'info',
    },
    icon: { type: String, default: 'notifications' },
    isRead: { type: Boolean, default: false },
    actionUrl: { type: String },
    relatedId: { type: mongoose.Schema.Types.ObjectId },
    relatedModel: { type: String },
    data: { type: mongoose.Schema.Types.Mixed }, // for monthly report payload
}, { timestamps: true });

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

    },
    "server/models/Repayment.js": function (module, exports) {
const mongoose = require('mongoose');

const repaymentSchema = new mongoose.Schema({
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'BorrowTransaction', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ['cash', 'upi', 'bank', 'other'], default: 'cash' },
    proof: { type: String },
    notes: { type: String, trim: true },
    receivedBy: { type: String, trim: true },
}, { timestamps: true });

repaymentSchema.index({ transactionId: 1 });
repaymentSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Repayment', repaymentSchema);

    },
    "server/models/SalaryPayment.js": function (module, exports) {
const mongoose = require('mongoose');

const salaryPaymentSchema = new mongoose.Schema({
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    pendingAmount: { type: Number, default: 0 },
    period: { type: String, required: true },
    status: { type: String, enum: ['pending', 'partial', 'paid', 'overdue'], default: 'pending' },
    paidDate: { type: Date },
    dueDate: { type: Date },
    method: { type: String, enum: ['cash', 'upi', 'bank', 'other'], default: 'cash' },
    installments: [{
        amount: Number,
        paidDate: Date,
        method: String,
        notes: String,
    }],
    bonus: { type: Number, default: 0 },
    deductions: { type: Number, default: 0 },
    notes: { type: String },
    proof: { type: String },
}, { timestamps: true });

salaryPaymentSchema.index({ employerId: 1, period: 1 });
salaryPaymentSchema.index({ employeeId: 1, status: 1 });

module.exports = mongoose.model('SalaryPayment', salaryPaymentSchema);

    },
    "server/models/SavingsGoal.js": function (module, exports) {
const mongoose = require('mongoose');

const savingsGoalSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    targetAmount: { type: Number, required: true, min: 0 },
    savedAmount: { type: Number, default: 0, min: 0 },
    deadline: { type: Date },
    category: { type: String, trim: true },
    icon: { type: String, default: 'savings' },
    color: { type: String, default: '#00ffa3' },
    isCompleted: { type: Boolean, default: false },
    contributions: [{
        amount: Number,
        date: { type: Date, default: Date.now },
        note: String,
    }],
}, { timestamps: true });

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema);

    },
    "server/models/User.js": function (module, exports) {
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true },
    email: { type: String, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    avatar: { type: String, default: '' },
    role: { type: String, enum: ['user', 'admin', 'shopkeeper', 'employer', 'employee'], default: 'user' },
    businessName: { type: String, trim: true },
    businessType: { type: String, trim: true },
    language: { type: String, default: 'en', enum: ['en', 'ta', 'hi', 'kn', 'te', 'ml', 'bn'] },
    upiId: { type: String, trim: true },
    trustScore: { type: Number, default: 75, min: 0, max: 100 },
    settings: {
        darkMode: { type: Boolean, default: true },
        notifications: { type: Boolean, default: true },
        whatsappAlerts: { type: Boolean, default: false },
        currency: { type: String, default: 'INR' },
    },
    stats: {
        totalLent: { type: Number, default: 0 },
        totalBorrowed: { type: Number, default: 0 },
        totalExpenses: { type: Number, default: 0 },
        totalIncome: { type: Number, default: 0 },
        onTimePayments: { type: Number, default: 0 },
        latePayments: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
}, { timestamps: true });

// Remove duplicate index declarations — unique:true on field already creates an index
// email sparse index is needed for optional unique email
userSchema.index({ email: 1 }, { sparse: true, unique: true });

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

module.exports = mongoose.model('User', userSchema);

    },
    "server/routes/authRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const { register, login, getMe, updateProfile } = loadModule("server/controllers/authController.js");

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;

    },
    "server/routes/borrowRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const c = loadModule("server/controllers/borrowController.js");

router.use(protect);
router.get('/summary', c.getSummary);
router.route('/').get(c.getTransactions).post(c.createTransaction);
router.get('/:id', c.getTransaction);
router.post('/:id/repay', c.recordRepayment);

module.exports = router;

    },
    "server/routes/creditRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const c = loadModule("server/controllers/creditController.js");

router.use(protect);
router.get('/summary', c.getShopSummary);
router.get('/entries', c.getCreditEntries);
router.route('/').get(c.getCustomers).post(c.addCustomer);
router.get('/:id', c.getCustomer);
router.post('/:id/entry', c.addCreditEntry);
router.get('/:id/invoice', c.generateInvoice);

module.exports = router;

    },
    "server/routes/employeeRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const c = loadModule("server/controllers/employeeController.js");

router.use(protect);
router.get('/payroll-summary', c.getPayrollSummary);
router.get('/salaries', c.getSalaryPayments);
router.post('/salaries/:id/pay', c.paySalaryInstallment);
router.route('/').get(c.getEmployees).post(c.addEmployee);
router.put('/:id', c.updateEmployee);
router.post('/:id/salary', c.createSalaryPayment);

module.exports = router;

    },
    "server/routes/expenseRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const c = loadModule("server/controllers/expenseController.js");

router.use(protect);
router.get('/summary', c.getExpenseSummary);
router.route('/').get(c.getExpenses).post(c.createExpense);
router.delete('/:id', c.deleteExpense);

// Savings goals
router.route('/savings').get(c.getSavingsGoals).post(c.createSavingsGoal);
router.post('/savings/:id/contribute', c.contributeSavings);

module.exports = router;

    },
    "server/routes/reportRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const c = loadModule("server/controllers/reportController.js");

router.use(protect);

router.get('/monthly', c.getMonthlyReport);
router.post('/remind/transaction/:id', c.sendTransactionReminder);
router.post('/remind/customer/:id', c.sendCustomerReminder);
router.get('/notifications', c.getNotifications);
router.put('/notifications/read', c.markNotificationsRead);

module.exports = router;

    },
    "server/routes/whatsappRoutes.js": function (module, exports) {
const express = require('express');
const router = express.Router();
const { protect } = loadModule("server/middleware/auth.js");
const c = loadModule("server/controllers/whatsappController.js");

router.use(protect);

router.get('/status', c.getStatus);
router.post('/test', c.sendTest);
router.post('/send', c.sendCustom);
router.post('/remind/transaction/:id', c.remindTransaction);
router.post('/remind/customer/:id', c.remindCustomer);
router.post('/run-reminders', c.runRemindersNow);

module.exports = router;

    },
    "server/server.js": function (module, exports) {
require('dotenv').config({ path: require('node:path').join(__dirname, 'combined.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const connectDB = loadModule("server/config/db.js");
const errorHandler = loadModule("server/middleware/errorHandler.js");

const app = express();

// Connect to database
connectDB();

// Security middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: 'Too many requests, please try again later' },
});
app.use('/api/', limiter);

// Static files
const clientFunction = browserSource.toString();
const clientScript = clientFunction.slice(clientFunction.indexOf('{') + 1, clientFunction.lastIndexOf('}'));
app.get('/combined.js', (req, res) => res.type('application/javascript').send(clientScript));
app.get('/combined.css', (req, res) => res.sendFile(path.join(__dirname, 'combined.css')));

// API Routes
app.use('/api/auth', loadModule("server/routes/authRoutes.js"));
app.use('/api/borrow', loadModule("server/routes/borrowRoutes.js"));
app.use('/api/expenses', loadModule("server/routes/expenseRoutes.js"));
app.use('/api/employees', loadModule("server/routes/employeeRoutes.js"));
app.use('/api/customers', loadModule("server/routes/creditRoutes.js"));
app.use('/api/reports', loadModule("server/routes/reportRoutes.js"));
app.use('/api/whatsapp', loadModule("server/routes/whatsappRoutes.js"));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Khatabook AI API is running', timestamp: new Date() });
});

// Manual seed endpoint (dev only — seeds demo data for logged-in user)
if (process.env.NODE_ENV === 'development') {
    app.post('/api/dev/seed', loadModule("server/middleware/auth.js").protect, async (req, res) => {
        try {
            const seedUserData = loadModule("server/utils/seedUserData.js");
            // Force seed by temporarily bypassing the check
            const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
            await BorrowTransaction.deleteMany({ userId: req.user._id });
            await loadModule("server/models/Expense.js").deleteMany({ userId: req.user._id });
            await loadModule("server/models/Employee.js").deleteMany({ employerId: req.user._id });
            await loadModule("server/models/SalaryPayment.js").deleteMany({ employerId: req.user._id });
            await loadModule("server/models/Customer.js").deleteMany({ shopkeeperId: req.user._id });
            await loadModule("server/models/CreditEntry.js").deleteMany({ shopkeeperId: req.user._id });
            await loadModule("server/models/SavingsGoal.js").deleteMany({ userId: req.user._id });
            await loadModule("server/models/Notification.js").deleteMany({ userId: req.user._id });
            await seedUserData(req.user._id);
            res.json({ success: true, message: 'Demo data seeded successfully' });
        } catch (err) {
            res.status(500).json({ success: false, message: err.message });
        }
    });
}

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'combined.html'));
});

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n⚡ Khatabook AI Server running on http://localhost:${PORT}`);
    console.log(`📊 API Health: http://localhost:${PORT}/api/health`);
    console.log(`🎨 Frontend: http://localhost:${PORT}\n`);

    // Start cron jobs after server is up
    const { startCronJobs } = loadModule("server/services/reminderCron.js");
    startCronJobs();
});

    },
    "server/services/reminderCron.js": function (module, exports) {
/* ============================================
   KHATABOOK AI — Daily Reminder Cron Job
   Runs at 9:00 AM IST every day
   ============================================ */

const cron = require('node-cron');
const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
const SalaryPayment = loadModule("server/models/SalaryPayment.js");
const Customer = loadModule("server/models/Customer.js");
const User = loadModule("server/models/User.js");
const Notification = loadModule("server/models/Notification.js");
const WhatsApp = loadModule("server/services/whatsappService.js");

// Helper: days between two dates
function daysBetween(date1, date2) {
    return Math.floor((date2 - date1) / (1000 * 60 * 60 * 24));
}

// ── Main reminder runner ──
async function runDailyReminders() {
    console.log('\n[Cron] Running daily reminders —', new Date().toLocaleString('en-IN'));

    try {
        const now = new Date();

        // ── 1. Overdue borrow/lend transactions ──
        const overdueTransactions = await BorrowTransaction.find({
            status: { $in: ['pending', 'partial'] },
            dueDate: { $lt: now },
        }).populate('userId', 'name phone businessName');

        let loanReminders = 0;
        for (const txn of overdueTransactions) {
            const daysOverdue = daysBetween(txn.dueDate, now);
            const owner = txn.userId;
            if (!owner) continue;

            // Create in-app notification
            await Notification.create({
                userId: owner._id,
                title: `Payment Overdue — ${txn.counterpartyName}`,
                message: `${txn.counterpartyName}'s ${txn.type === 'lend' ? 'repayment' : 'payment'} of ₹${txn.pendingAmount.toLocaleString('en-IN')} is overdue by ${daysOverdue} day${daysOverdue > 1 ? 's' : ''}.`,
                type: 'overdue',
                relatedId: txn._id,
                relatedModel: 'BorrowTransaction',
            });

            // Send WhatsApp to counterparty (if they have a phone)
            if (txn.counterpartyPhone && txn.type === 'lend') {
                await WhatsApp.sendOverdueReminder({
                    toPhone: txn.counterpartyPhone,
                    ownerName: owner.businessName || owner.name,
                    counterpartyName: txn.counterpartyName,
                    amount: txn.pendingAmount,
                    daysOverdue,
                });
                loanReminders++;
            }
        }

        // ── 2. Pending salary payments (overdue by > 5 days) ──
        const overdueSalaries = await SalaryPayment.find({
            status: { $in: ['pending', 'partial'] },
            createdAt: { $lt: new Date(now - 5 * 24 * 60 * 60 * 1000) },
        }).populate('employerId', 'name phone businessName')
          .populate('employeeId', 'name phone');

        let salaryReminders = 0;
        for (const sal of overdueSalaries) {
            const employer = sal.employerId;
            const employee = sal.employeeId;
            if (!employer) continue;

            // In-app notification for employer
            await Notification.create({
                userId: employer._id,
                title: `Salary Pending — ${employee?.name || 'Employee'}`,
                message: `${employee?.name || 'An employee'}'s salary of ₹${sal.pendingAmount.toLocaleString('en-IN')} for ${sal.period} is still pending.`,
                type: 'reminder',
                relatedId: sal._id,
                relatedModel: 'SalaryPayment',
            });

            // WhatsApp to employee
            if (employee?.phone) {
                await WhatsApp.sendSalaryDueReminder({
                    toPhone: employee.phone,
                    employeeName: employee.name,
                    amount: sal.pendingAmount,
                    period: sal.period,
                });
                salaryReminders++;
            }
        }

        // ── 3. High-balance customers (balance > ₹1000, no payment in 7+ days) ──
        const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
        const overdueCustomers = await Customer.find({
            balance: { $gt: 1000 },
            isActive: true,
            $or: [
                { lastTransactionDate: { $lt: sevenDaysAgo } },
                { lastTransactionDate: null },
            ],
        }).populate('shopkeeperId', 'name phone businessName');

        let customerReminders = 0;
        for (const cust of overdueCustomers) {
            const shopkeeper = cust.shopkeeperId;
            if (!shopkeeper) continue;

            // In-app notification for shopkeeper
            await Notification.create({
                userId: shopkeeper._id,
                title: `Customer Due — ${cust.name}`,
                message: `${cust.name} has an outstanding balance of ₹${cust.balance.toLocaleString('en-IN')} with no recent payment.`,
                type: 'overdue',
                relatedId: cust._id,
                relatedModel: 'Customer',
            });

            // WhatsApp to customer
            if (cust.phone) {
                await WhatsApp.sendCustomerCreditReminder({
                    toPhone: cust.phone,
                    customerName: cust.name,
                    shopName: shopkeeper.businessName || shopkeeper.name,
                    balance: cust.balance,
                });
                customerReminders++;
            }
        }

        console.log(`[Cron] Done — Loan reminders: ${loanReminders}, Salary reminders: ${salaryReminders}, Customer reminders: ${customerReminders}`);

    } catch (err) {
        console.error('[Cron] Error running daily reminders:', err.message);
    }
}

// ── Monthly Report (runs on 1st of every month at 8:00 AM IST) ──
async function runMonthlyReports() {
    console.log('\n[Cron] Running monthly reports —', new Date().toLocaleString('en-IN'));

    try {
        const now = new Date();
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        const monthName = lastMonth.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

        const users = await User.find({ isActive: true });

        for (const user of users) {
            const Expense = loadModule("server/models/Expense.js");
            const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");

            const [expenseData, incomeData, borrowData, customerData, salaryData] = await Promise.all([
                Expense.aggregate([
                    { $match: { userId: user._id, type: 'expense', date: { $gte: lastMonth, $lte: lastMonthEnd } } },
                    { $group: { _id: null, total: { $sum: '$amount' }, topCat: { $push: '$category' } } }
                ]),
                Expense.aggregate([
                    { $match: { userId: user._id, type: 'income', date: { $gte: lastMonth, $lte: lastMonthEnd } } },
                    { $group: { _id: null, total: { $sum: '$amount' } } }
                ]),
                BorrowTransaction.aggregate([
                    { $match: { userId: user._id, status: { $in: ['pending', 'partial'] } } },
                    { $group: { _id: '$type', total: { $sum: '$pendingAmount' } } }
                ]),
                Customer.aggregate([
                    { $match: { shopkeeperId: user._id, isActive: true } },
                    { $group: { _id: null, total: { $sum: '$balance' } } }
                ]),
                SalaryPayment.aggregate([
                    { $match: { employerId: user._id, status: { $in: ['pending', 'partial'] } } },
                    { $group: { _id: null, total: { $sum: '$pendingAmount' } } }
                ]),
            ]);

            const totalExpenses = expenseData[0]?.total || 0;
            const totalIncome = incomeData[0]?.total || 0;
            const lentPending = borrowData.find(b => b._id === 'lend')?.total || 0;
            const borrowedPending = borrowData.find(b => b._id === 'borrow')?.total || 0;
            const netPosition = lentPending - borrowedPending;
            const totalOutstanding = customerData[0]?.total || 0;
            const pendingSalaries = salaryData[0]?.total || 0;

            // Create in-app monthly report notification
            await Notification.create({
                userId: user._id,
                title: `📊 Monthly Report — ${monthName}`,
                message: `Net Position: ₹${netPosition.toLocaleString('en-IN')} | Expenses: ₹${totalExpenses.toLocaleString('en-IN')} | Income: ₹${totalIncome.toLocaleString('en-IN')} | Outstanding Credit: ₹${totalOutstanding.toLocaleString('en-IN')}`,
                type: 'monthly_report',
                data: { month: monthName, netPosition, totalExpenses, totalIncome, totalOutstanding, pendingSalaries, lentPending, borrowedPending },
            });

            // Send WhatsApp monthly report
            if (user.phone) {
                await WhatsApp.sendMonthlyReport({
                    toPhone: user.phone,
                    ownerName: user.name,
                    report: { month: monthName, netPosition, totalExpenses, totalIncome, totalOutstanding, pendingSalaries },
                });
            }
        }

        console.log(`[Cron] Monthly reports sent to ${users.length} users`);
    } catch (err) {
        console.error('[Cron] Error running monthly reports:', err.message);
    }
}

// ── Schedule jobs ──
function startCronJobs() {
    // Daily reminders at 9:00 AM IST (3:30 AM UTC)
    cron.schedule('30 3 * * *', runDailyReminders, {
        timezone: 'Asia/Kolkata',
    });

    // Monthly report on 1st of every month at 8:00 AM IST (2:30 AM UTC)
    cron.schedule('30 2 1 * *', runMonthlyReports, {
        timezone: 'Asia/Kolkata',
    });

    console.log('[Cron] Scheduled: Daily reminders at 9:00 AM IST, Monthly reports on 1st of month');
}

module.exports = { startCronJobs, runDailyReminders, runMonthlyReports };

    },
    "server/services/whatsappService.js": function (module, exports) {
/* ============================================
   KHATABOOK AI — WhatsApp Notification Service
   Provider: Green API (green-api.com)
   Free tier: 500 messages/month — no business verification needed.
   Setup: Register → Create instance → Scan QR with your WhatsApp.
   ============================================ */

const fetch = require('node-fetch');

const WhatsAppService = {

    // Check if Green API is configured
    isConfigured() {
        return !!(
            process.env.GREENAPI_INSTANCE_ID &&
            process.env.GREENAPI_TOKEN &&
            process.env.GREENAPI_INSTANCE_ID !== 'your_instance_id'
        );
    },

    // Format phone to Green API format: "916232XXXXXX@c.us"
    formatPhone(phone) {
        if (!phone) return null;
        const digits = phone.replace(/\D/g, '');
        if (digits.length === 10) return `91${digits}@c.us`;
        if (digits.length === 12 && digits.startsWith('91')) return `${digits}@c.us`;
        if (digits.length > 10) return `${digits}@c.us`;
        return null;
    },

    // Core send — uses Green API if configured, simulates otherwise
    async send(toPhone, message) {
        const chatId = this.formatPhone(toPhone);
        if (!chatId) {
            console.log(`[WhatsApp] No valid phone number, skipping.`);
            return { success: false, reason: 'no_phone' };
        }

        if (!this.isConfigured()) {
            console.log(`\n[WhatsApp SIMULATION] ─────────────────────`);
            console.log(`To:      ${chatId}`);
            console.log(`Message: ${message}`);
            console.log(`─────────────────────────────────────────\n`);
            return { success: true, simulated: true };
        }

        // Real Green API send
        const instanceId = process.env.GREENAPI_INSTANCE_ID;
        const token = process.env.GREENAPI_TOKEN;
        const url = `https://api.green-api.com/waInstance${instanceId}/sendMessage/${token}`;

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chatId, message }),
            });

            const data = await response.json();

            if (!response.ok || data.error) {
                throw new Error(data.error || `HTTP ${response.status}`);
            }

            console.log(`[WhatsApp] ✅ Sent to ${chatId} — idMessage: ${data.idMessage}`);
            return { success: true, idMessage: data.idMessage };
        } catch (err) {
            console.error(`[WhatsApp] ❌ Failed to send to ${chatId}:`, err.message);
            return { success: false, error: err.message };
        }
    },

    // ── Message Templates ──

    // Smart reminder — works for both upcoming AND overdue payments
    async sendPaymentReminder({ toPhone, ownerName, counterpartyName, amount, isOverdue, daysCount, dueDate }) {
        let dueLine;
        if (!dueDate) {
            dueLine = `There is an outstanding payment of *\u20b9${amount.toLocaleString('en-IN')}* pending.`;
        } else if (daysCount === 0) {
            dueLine = `You have an outstanding payment of *\u20b9${amount.toLocaleString('en-IN')}* that is *due today*.`;
        } else if (isOverdue) {
            dueLine = `You have an outstanding payment of *\u20b9${amount.toLocaleString('en-IN')}* that was due *${daysCount} day${daysCount > 1 ? 's' : ''} ago*.`;
        } else {
            dueLine = `You have an upcoming payment of *\u20b9${amount.toLocaleString('en-IN')}* due in *${daysCount} day${daysCount > 1 ? 's' : ''}*.`;
        }

        const msg =
            `*Khatabook AI Reminder* \ud83d\udd14\n\n` +
            `Hi ${counterpartyName},\n\n` +
            `This is a friendly reminder from *${ownerName}*.\n\n` +
            `${dueLine}\n\n` +
            `Please settle at your earliest convenience.\n\n` +
            `_Powered by Khatabook AI_`;
        return this.send(toPhone, msg);
    },

    // Legacy — used by cron job for overdue transactions
    async sendOverdueReminder({ toPhone, ownerName, counterpartyName, amount, daysOverdue }) {
        return this.sendPaymentReminder({
            toPhone, ownerName, counterpartyName, amount,
            isOverdue: daysOverdue > 0,
            daysCount: daysOverdue,
            dueDate: daysOverdue > 0 ? new Date(Date.now() - daysOverdue * 86400000) : null,
        });
    },

    async sendSalaryDueReminder({ toPhone, employeeName, amount, period }) {
        const msg =
            `*Khatabook AI — Payroll Alert* 💰\n\n` +
            `Hi ${employeeName},\n\n` +
            `Your salary of *₹${amount.toLocaleString('en-IN')}* for *${period}* ` +
            `is ready for disbursement.\n\n` +
            `Please contact your employer for payment.\n\n` +
            `_Powered by Khatabook AI_`;
        return this.send(toPhone, msg);
    },

    async sendCustomerCreditReminder({ toPhone, customerName, shopName, balance }) {
        const msg =
            `*${shopName} — Payment Reminder* 🏪\n\n` +
            `Hi ${customerName},\n\n` +
            `Your outstanding balance at *${shopName}* is *₹${balance.toLocaleString('en-IN')}*.\n\n` +
            `Kindly clear your dues at your earliest convenience.\n\n` +
            `Thank you for your business! 🙏\n\n` +
            `_Powered by Khatabook AI_`;
        return this.send(toPhone, msg);
    },

    async sendMonthlyReport({ toPhone, ownerName, report }) {
        const msg =
            `*Khatabook AI — Monthly Report* 📊\n\n` +
            `Hi ${ownerName}, here's your *${report.month}* summary:\n\n` +
            `💰 *Net Position:* ₹${report.netPosition.toLocaleString('en-IN')}\n` +
            `📤 *Total Expenses:* ₹${report.totalExpenses.toLocaleString('en-IN')}\n` +
            `📥 *Total Income:* ₹${report.totalIncome.toLocaleString('en-IN')}\n` +
            `🏪 *Outstanding Credit:* ₹${report.totalOutstanding.toLocaleString('en-IN')}\n` +
            `👥 *Pending Salaries:* ₹${report.pendingSalaries.toLocaleString('en-IN')}\n\n` +
            `_Powered by Khatabook AI_`;
        return this.send(toPhone, msg);
    },
};

module.exports = WhatsAppService;

    },
    "server/utils/generateToken.js": function (module, exports) {
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    });
};

module.exports = { generateToken };

    },
    "server/utils/seedUserData.js": function (module, exports) {
/* ============================================
   KHATABOOK AI — Seed demo data into MongoDB for a new user
   Called once after first login/register
   ============================================ */

const BorrowTransaction = loadModule("server/models/BorrowTransaction.js");
const Expense = loadModule("server/models/Expense.js");
const Employee = loadModule("server/models/Employee.js");
const SalaryPayment = loadModule("server/models/SalaryPayment.js");
const Customer = loadModule("server/models/Customer.js");
const CreditEntry = loadModule("server/models/CreditEntry.js");
const SavingsGoal = loadModule("server/models/SavingsGoal.js");
const Notification = loadModule("server/models/Notification.js");

async function seedUserData(userId) {
    const now = new Date();
    const daysAgo = (d) => new Date(now - d * 86400000);

    // Check if already seeded (has any borrow transactions)
    const existing = await BorrowTransaction.countDocuments({ userId });
    if (existing > 0) return; // already has data, skip

    // ── Borrow/Lend Transactions ──
    await BorrowTransaction.insertMany([
        {
            userId, type: 'lend', counterpartyName: 'Rahul Verma',
            counterpartyPhone: '9876000001', amount: 15000, pendingAmount: 8000,
            description: 'Business loan', dueDate: daysAgo(-15),
            status: 'partial', createdAt: daysAgo(30),
        },
        {
            userId, type: 'lend', counterpartyName: 'Priya Singh',
            counterpartyPhone: '9876000002', amount: 5000, pendingAmount: 5000,
            description: 'Personal loan', dueDate: daysAgo(-5),
            status: 'pending', createdAt: daysAgo(14),
        },
        {
            userId, type: 'borrow', counterpartyName: 'Vikram Patel',
            counterpartyPhone: '9876000003', amount: 20000, pendingAmount: 20000,
            description: 'Shop renovation', dueDate: daysAgo(-30),
            status: 'pending', createdAt: daysAgo(7),
        },
        {
            userId, type: 'lend', counterpartyName: 'Aisha Khan',
            amount: 3000, pendingAmount: 0,
            description: 'Emergency help', status: 'completed', createdAt: daysAgo(45),
        },
        {
            userId, type: 'borrow', counterpartyName: 'Suresh Iyer',
            counterpartyPhone: '9876000005', amount: 8000, pendingAmount: 4000,
            description: 'Stock purchase', dueDate: daysAgo(-10),
            status: 'partial', createdAt: daysAgo(20),
        },
        {
            userId, type: 'lend', counterpartyName: 'Deepak Nair',
            counterpartyPhone: '9876000006', amount: 2500, pendingAmount: 2500,
            description: 'Medical emergency', dueDate: daysAgo(-2),
            status: 'pending', createdAt: daysAgo(10),
        },
    ]);

    // ── Expenses ──
    const expCats = ['food', 'fuel', 'rent', 'utilities', 'shopping', 'groceries', 'business', 'entertainment'];
    const expDescs = ['Groceries from market', 'Petrol fill-up', 'Electricity bill', 'Tea & snacks', 'Shop supplies', 'Customer payment received', 'Online order', 'Rent payment', 'Mobile recharge'];
    const expenses = [];
    for (let i = 0; i < 35; i++) {
        expenses.push({
            userId,
            type: Math.random() > 0.25 ? 'expense' : 'income',
            amount: Math.floor(Math.random() * 3000) + 50,
            category: expCats[Math.floor(Math.random() * expCats.length)],
            description: expDescs[Math.floor(Math.random() * expDescs.length)],
            date: daysAgo(Math.floor(Math.random() * 60)),
            paymentMethod: ['cash', 'upi', 'card'][Math.floor(Math.random() * 3)],
        });
    }
    // Add fixed rent expense for this month
    expenses.push({ userId, type: 'expense', amount: 8000, category: 'rent', description: 'Monthly shop rent', date: daysAgo(2), paymentMethod: 'upi' });
    expenses.push({ userId, type: 'income', amount: 25000, category: 'business', description: 'Sales collection', date: daysAgo(5), paymentMethod: 'cash' });
    await Expense.insertMany(expenses);

    // ── Employees ──
    const emp1 = await Employee.create({ employerId: userId, name: 'Ravi Kumar', phone: '9800000001', role: 'Sales Assistant', salary: 15000, salaryType: 'monthly', joinDate: daysAgo(365), isActive: true, trustScore: 88 });
    const emp2 = await Employee.create({ employerId: userId, name: 'Meena Devi', phone: '9800000002', role: 'Cashier', salary: 12000, salaryType: 'monthly', joinDate: daysAgo(200), isActive: true, trustScore: 92 });
    const emp3 = await Employee.create({ employerId: userId, name: 'Ajay Thakur', phone: '9800000003', role: 'Delivery Boy', salary: 600, salaryType: 'daily', joinDate: daysAgo(90), isActive: true, trustScore: 70 });

    // ── Salary Payments ──
    await SalaryPayment.insertMany([
        {
            employerId: userId, employeeId: emp1._id,
            amount: 15000, totalAmount: 15000, pendingAmount: 7000,
            period: 'May 2026', status: 'partial',
            installments: [{ amount: 8000, paidDate: daysAgo(5), method: 'cash' }],
            createdAt: daysAgo(10),
        },
        {
            employerId: userId, employeeId: emp2._id,
            amount: 12000, totalAmount: 12000, pendingAmount: 12000,
            period: 'May 2026', status: 'pending',
            installments: [], createdAt: daysAgo(8),
        },
        {
            employerId: userId, employeeId: emp3._id,
            amount: 18000, totalAmount: 18000, pendingAmount: 0,
            period: 'April 2026', status: 'paid',
            installments: [{ amount: 18000, paidDate: daysAgo(25), method: 'upi' }],
            createdAt: daysAgo(35),
        },
    ]);

    // ── Customers ──
    const cust1 = await Customer.create({ shopkeeperId: userId, name: 'Rajesh Sharma', phone: '9700000001', balance: 4850, totalCredit: 12400, totalPaid: 7550, trustScore: 78, trustLevel: 'high', isActive: true, lastTransactionDate: daysAgo(1) });
    const cust2 = await Customer.create({ shopkeeperId: userId, name: 'Anita Kumari', phone: '9700000002', balance: 1280, totalCredit: 8900, totalPaid: 7620, trustScore: 95, trustLevel: 'excellent', isActive: true, lastTransactionDate: daysAgo(0) });
    const cust3 = await Customer.create({ shopkeeperId: userId, name: 'Mohan Lal', phone: '9700000003', balance: 7200, totalCredit: 15000, totalPaid: 7800, trustScore: 45, trustLevel: 'low', isActive: true, lastTransactionDate: daysAgo(8) });
    const cust4 = await Customer.create({ shopkeeperId: userId, name: 'Sunita Devi', phone: '9700000004', balance: 320, totalCredit: 4200, totalPaid: 3880, trustScore: 88, trustLevel: 'high', isActive: true, lastTransactionDate: daysAgo(3) });

    // ── Credit Entries ──
    const itemNames = ['Milk', 'Bread', 'Rice 5kg', 'Oil 1L', 'Sugar 1kg', 'Tea 250g', 'Soap', 'Biscuits'];
    const customers = [cust1, cust2, cust3, cust4];
    const creditEntries = [];
    for (let i = 0; i < 20; i++) {
        const cust = customers[Math.floor(Math.random() * customers.length)];
        const isCredit = Math.random() > 0.3;
        const itemName = itemNames[Math.floor(Math.random() * itemNames.length)];
        const rate = Math.floor(Math.random() * 200) + 20;
        const qty = Math.ceil(Math.random() * 3);
        creditEntries.push({
            shopkeeperId: userId,
            customerId: cust._id,
            type: isCredit ? 'credit' : 'payment',
            items: isCredit ? [{ name: itemName, quantity: qty, rate, total: rate * qty }] : [],
            totalAmount: isCredit ? rate * qty : Math.floor(Math.random() * 500) + 100,
            date: daysAgo(Math.floor(Math.random() * 30)),
            notes: isCredit ? `${itemName} x${qty}` : 'Cash payment received',
        });
    }
    await CreditEntry.insertMany(creditEntries);

    // ── Savings Goals ──
    await SavingsGoal.insertMany([
        { userId, title: 'New Display Counter', targetAmount: 25000, savedAmount: 12500, icon: 'store', color: '#00ffa3', isCompleted: false, contributions: [] },
        { userId, title: 'Emergency Fund', targetAmount: 50000, savedAmount: 35000, icon: 'shield', color: '#ffcf9c', isCompleted: false, contributions: [] },
    ]);

    // ── Notifications ──
    await Notification.insertMany([
        { userId, title: 'Payment Overdue', message: "Rahul Verma's payment of ₹8,000 is overdue by 5 days.", type: 'overdue', isRead: false, createdAt: daysAgo(0) },
        { userId, title: 'Salary Due', message: "Meena Devi's salary of ₹12,000 is pending for May.", type: 'reminder', isRead: false, createdAt: daysAgo(1) },
        { userId, title: 'AI Insight', message: 'Your fuel expenses increased 34% this month. Consider alternatives.', type: 'ai_insight', isRead: true, createdAt: daysAgo(2) },
    ]);

    console.log(`[Seed] Demo data seeded for user ${userId}`);
}

module.exports = seedUserData;

    }
};

const moduleCache = new Map();
function loadModule(id) {
    if (moduleCache.has(id)) return moduleCache.get(id).exports;
    const module = { exports: {} };
    moduleCache.set(id, module);
    factories[id](module, module.exports);
    return module.exports;
}
loadModule(process.argv.includes('--query') ? 'query-specific.js' : 'server/server.js');


// Customer Management module - handles customer records and khata operations.


// Transaction Management module - manages customer credit, debit and payment records.