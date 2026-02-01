// ========================================
// グローバル変数
// ========================================
let products = [];
let warehouses = [];
let inventory = [];
let transactions = [];
let charts = {};

// ========================================
// 初期化
// ========================================
document.addEventListener('DOMContentLoaded', async () => {
    initializeNavigation();
    initializeModals();
    initializeEventListeners();
    await loadAllData();
    renderDashboard();
});

// ========================================
// データ読み込み
// ========================================
async function loadAllData() {
    try {
        await Promise.all([
            loadProducts(),
            loadWarehouses(),
            loadInventory(),
            loadTransactions()
        ]);
    } catch (error) {
        console.error('データ読み込みエラー:', error);
        showNotification('データの読み込みに失敗しました', 'danger');
    }
}

async function loadProducts() {
    try {
        const response = await fetch('tables/products_pro?limit=10000');
        const data = await response.json();
        products = data.data || [];
    } catch (error) {
        console.error('商品データ読み込みエラー:', error);
        products = [];
    }
}

async function loadWarehouses() {
    try {
        const response = await fetch('tables/warehouses?limit=1000');
        const data = await response.json();
        warehouses = data.data || [];
    } catch (error) {
        console.error('拠点データ読み込みエラー:', error);
        warehouses = [];
    }
}

async function loadInventory() {
    try {
        const response = await fetch('tables/inventory_pro?limit=10000');
        const data = await response.json();
        inventory = data.data || [];
    } catch (error) {
        console.error('在庫データ読み込みエラー:', error);
        inventory = [];
    }
}

async function loadTransactions() {
    try {
        const response = await fetch('tables/stock_transactions?limit=10000');
        const data = await response.json();
        transactions = data.data || [];
        // 日付でソート（新しい順）
        transactions.sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date));
    } catch (error) {
        console.error('取引履歴読み込みエラー:', error);
        transactions = [];
    }
}

// ========================================
// ナビゲーション
// ========================================
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');
    const pageTitle = document.getElementById('pageTitle');
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.sidebar');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = item.dataset.page;
            
            // ナビゲーションアクティブ状態更新
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            // ページ切り替え
            pages.forEach(page => page.classList.remove('active'));
            const target = document.getElementById(`${targetPage}Page`);
            if (target) {
                target.classList.add('active');
                pageTitle.textContent = item.querySelector('span').textContent;
                
                // ページ別レンダリング
                switch (targetPage) {
                    case 'dashboard':
                        renderDashboard();
                        break;
                    case 'products':
                        renderProducts();
                        break;
                    case 'warehouses':
                        renderWarehouses();
                        break;
                    case 'inventory':
                        renderInventory();
                        break;
                    case 'transactions':
                        renderTransactions();
                        break;
                    case 'analytics':
                        renderAnalytics();
                        break;
                }
            }
            
            // モバイルでサイドバーを閉じる
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('active');
            }
        });
    });

    // メニュートグル
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }
}

// ========================================
// モーダル管理
// ========================================
function initializeModals() {
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.modal-close');
    
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').classList.remove('active');
        });
    });
    
    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// ========================================
// イベントリスナー
// ========================================
function initializeEventListeners() {
    // 商品管理
    document.getElementById('addProductBtn').addEventListener('click', () => {
        openProductModal();
    });
    document.getElementById('productForm').addEventListener('submit', handleProductSubmit);
    document.getElementById('productSearch').addEventListener('input', renderProducts);
    document.getElementById('categoryFilter').addEventListener('change', renderProducts);

    // 拠点管理
    document.getElementById('addWarehouseBtn').addEventListener('click', () => {
        openWarehouseModal();
    });
    document.getElementById('warehouseForm').addEventListener('submit', handleWarehouseSubmit);
    document.getElementById('warehouseSearch').addEventListener('input', renderWarehouses);

    // 在庫管理
    document.getElementById('stockChangeBtn').addEventListener('click', () => {
        openStockModal();
    });
    document.getElementById('stockForm').addEventListener('submit', handleStockSubmit);
    document.getElementById('inventorySearch').addEventListener('input', renderInventory);
    document.getElementById('warehouseFilterInventory').addEventListener('change', renderInventory);
    document.getElementById('stockProduct').addEventListener('change', updateCurrentStock);
    document.getElementById('stockWarehouse').addEventListener('change', updateCurrentStock);

    // 取引履歴
    document.getElementById('transactionSearch').addEventListener('input', renderTransactions);
    document.getElementById('transactionTypeFilter').addEventListener('change', renderTransactions);
    document.getElementById('warehouseFilterTransaction').addEventListener('change', renderTransactions);

    // CSV
    document.getElementById('exportBtn').addEventListener('click', exportToCSV);
    document.getElementById('importBtn').addEventListener('click', () => {
        openModal('importModal');
    });
    document.getElementById('importForm').addEventListener('submit', handleImportCSV);

    // 分析フィルター
    document.getElementById('analysisMonth').addEventListener('change', renderAnalytics);
    document.getElementById('analysisWarehouse').addEventListener('change', renderAnalytics);
}

// ========================================
// ダッシュボード
// ========================================
function renderDashboard() {
    renderDashboardStats();
    renderAlerts();
    renderRecentTransactions();
}

function renderDashboardStats() {
    // 統計計算
    const totalProducts = products.length;
    const totalWarehouses = warehouses.filter(w => w.status === '稼働中').length;
    const totalStock = inventory.reduce((sum, inv) => sum + (inv.quantity || 0), 0);
    const totalValue = inventory.reduce((sum, inv) => {
        const product = products.find(p => p.id === inv.product_id);
        return sum + (product ? (inv.quantity || 0) * (product.unit_price || 0) : 0);
    }, 0);

    document.getElementById('totalProducts').textContent = totalProducts.toLocaleString();
    document.getElementById('totalWarehouses').textContent = totalWarehouses;
    document.getElementById('totalStock').textContent = totalStock.toLocaleString();
    document.getElementById('totalValue').textContent = `¥${totalValue.toLocaleString()}`;
}

function renderAlerts() {
    const alertsList = document.getElementById('alertsList');
    const alerts = [];

    // 在庫アラート生成
    products.forEach(product => {
        const totalStock = inventory
            .filter(inv => inv.product_id === product.id)
            .reduce((sum, inv) => sum + (inv.quantity || 0), 0);
        
        if (totalStock <= product.min_stock_level) {
            alerts.push({
                product: product,
                stock: totalStock,
                isDanger: totalStock === 0
            });
        }
    });

    if (alerts.length === 0) {
        alertsList.innerHTML = '<p class="text-muted text-center">在庫アラートはありません</p>';
        return;
    }

    alertsList.innerHTML = alerts.slice(0, 5).map(alert => `
        <div class="alert-item ${alert.isDanger ? 'danger' : ''}">
            <div class="alert-info">
                <div class="alert-name">${escapeHtml(alert.product.name)}</div>
                <div class="alert-detail">在庫数: ${alert.stock} / 最小在庫: ${alert.product.min_stock_level}</div>
            </div>
            <span class="alert-badge ${alert.isDanger ? 'status-badge danger' : 'status-badge warning'}">
                ${alert.isDanger ? '在庫切れ' : '在庫不足'}
            </span>
        </div>
    `).join('');
}

function renderRecentTransactions() {
    const transactionsList = document.getElementById('recentTransactions');
    const recent = transactions.slice(0, 10);

    if (recent.length === 0) {
        transactionsList.innerHTML = '<p class="text-muted text-center">取引履歴がありません</p>';
        return;
    }

    transactionsList.innerHTML = recent.map(txn => {
        const iconClass = {
            '入庫': 'in',
            '出庫': 'out',
            '調整': 'adjust',
            '移動': 'move'
        }[txn.transaction_type] || 'adjust';

        const icon = {
            '入庫': 'fa-arrow-down',
            '出庫': 'fa-arrow-up',
            '調整': 'fa-wrench',
            '移動': 'fa-exchange-alt'
        }[txn.transaction_type] || 'fa-wrench';

        return `
            <div class="transaction-item">
                <div class="transaction-icon ${iconClass}">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="transaction-info">
                    <div class="transaction-name">${escapeHtml(txn.product_name)}</div>
                    <div class="transaction-detail">
                        ${escapeHtml(txn.warehouse_name)} - ${txn.transaction_type} ${txn.quantity}個
                    </div>
                    <div class="transaction-time">${formatDateTime(txn.transaction_date)}</div>
                </div>
            </div>
        `;
    }).join('');
}

// ========================================
// 商品管理
// ========================================
function renderProducts() {
    const tbody = document.querySelector('#productsTable tbody');
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;

    // カテゴリーフィルター更新
    updateCategoryFilter();

    // フィルタリング
    let filtered = products.filter(product => {
        const matchSearch = !searchTerm || 
            product.name.toLowerCase().includes(searchTerm) ||
            product.sku.toLowerCase().includes(searchTerm);
        const matchCategory = !categoryFilter || product.category === categoryFilter;
        return matchSearch && matchCategory;
    });

    tbody.innerHTML = filtered.map(product => {
        const totalStock = inventory
            .filter(inv => inv.product_id === product.id)
            .reduce((sum, inv) => sum + (inv.quantity || 0), 0);

        return `
            <tr>
                <td>${escapeHtml(product.sku)}</td>
                <td><strong>${escapeHtml(product.name)}</strong></td>
                <td>${escapeHtml(product.category)}</td>
                <td>¥${(product.unit_price || 0).toLocaleString()}</td>
                <td>${totalStock.toLocaleString()}</td>
                <td>${product.min_stock_level}</td>
                <td>${escapeHtml(product.supplier || '-')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-icon btn-outline" onclick="editProduct('${product.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-icon btn-danger" onclick="deleteProduct('${product.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function updateCategoryFilter() {
    const select = document.getElementById('categoryFilter');
    const categories = [...new Set(products.map(p => p.category))].sort();
    const currentValue = select.value;
    
    select.innerHTML = '<option value="">全カテゴリー</option>' +
        categories.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
    
    if (categories.includes(currentValue)) {
        select.value = currentValue;
    }
}

function openProductModal(productId = null) {
    const modal = document.getElementById('productModal');
    const form = document.getElementById('productForm');
    const title = document.getElementById('productModalTitle');
    
    form.reset();
    
    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            title.textContent = '商品編集';
            document.getElementById('productId').value = product.id;
            document.getElementById('productSku').value = product.sku;
            document.getElementById('productName').value = product.name;
            document.getElementById('productCategory').value = product.category;
            document.getElementById('productPrice').value = product.unit_price;
            document.getElementById('productMinStock').value = product.min_stock_level;
            document.getElementById('productSupplier').value = product.supplier || '';
            document.getElementById('productDescription').value = product.description || '';
        }
    } else {
        title.textContent = '商品追加';
        document.getElementById('productId').value = '';
    }
    
    openModal('productModal');
}

async function handleProductSubmit(e) {
    e.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const data = {
        sku: document.getElementById('productSku').value,
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        unit_price: parseFloat(document.getElementById('productPrice').value),
        min_stock_level: parseInt(document.getElementById('productMinStock').value),
        supplier: document.getElementById('productSupplier').value,
        description: document.getElementById('productDescription').value
    };
    
    try {
        if (productId) {
            // 更新
            const response = await fetch(`tables/products_pro/${productId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) throw new Error('更新失敗');
            
            showNotification('商品を更新しました', 'success');
        } else {
            // 新規作成
            data.id = generateId();
            const response = await fetch('tables/products_pro', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) throw new Error('作成失敗');
            
            showNotification('商品を追加しました', 'success');
        }
        
        await loadProducts();
        renderProducts();
        closeModal('productModal');
    } catch (error) {
        console.error('商品保存エラー:', error);
        showNotification('商品の保存に失敗しました', 'danger');
    }
}

async function deleteProduct(productId) {
    if (!confirm('この商品を削除してもよろしいですか？')) return;
    
    try {
        const response = await fetch(`tables/products_pro/${productId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('削除失敗');
        
        showNotification('商品を削除しました', 'success');
        await loadProducts();
        renderProducts();
    } catch (error) {
        console.error('商品削除エラー:', error);
        showNotification('商品の削除に失敗しました', 'danger');
    }
}

window.editProduct = (id) => openProductModal(id);
window.deleteProduct = deleteProduct;

// ========================================
// 拠点管理
// ========================================
function renderWarehouses() {
    const grid = document.getElementById('warehousesGrid');
    const searchTerm = document.getElementById('warehouseSearch').value.toLowerCase();
    
    const filtered = warehouses.filter(warehouse => {
        return !searchTerm || 
            warehouse.name.toLowerCase().includes(searchTerm) ||
            warehouse.location.toLowerCase().includes(searchTerm);
    });

    // 拠点フィルター更新
    updateWarehouseFilters();

    grid.innerHTML = filtered.map(warehouse => {
        const statusClass = {
            '稼働中': 'success',
            'メンテナンス': 'warning',
            '閉鎖': 'danger'
        }[warehouse.status] || 'info';

        const warehouseStock = inventory
            .filter(inv => inv.warehouse_id === warehouse.id)
            .reduce((sum, inv) => sum + (inv.quantity || 0), 0);

        return `
            <div class="warehouse-card">
                <div class="warehouse-header">
                    <div>
                        <div class="warehouse-name">${escapeHtml(warehouse.name)}</div>
                        <div class="warehouse-location">
                            <i class="fas fa-map-marker-alt"></i> ${escapeHtml(warehouse.location)}
                        </div>
                    </div>
                    <span class="status-badge ${statusClass}">${escapeHtml(warehouse.status)}</span>
                </div>
                <div class="warehouse-info">
                    <div class="warehouse-info-item">
                        <i class="fas fa-user"></i>
                        <span>${escapeHtml(warehouse.manager)}</span>
                    </div>
                    <div class="warehouse-info-item">
                        <i class="fas fa-phone"></i>
                        <span>${escapeHtml(warehouse.phone || '-')}</span>
                    </div>
                    <div class="warehouse-info-item">
                        <i class="fas fa-box"></i>
                        <span>在庫数: ${warehouseStock.toLocaleString()} / 収容: ${warehouse.capacity.toLocaleString()}</span>
                    </div>
                </div>
                <div class="warehouse-actions">
                    <button class="btn btn-outline btn-icon" onclick="editWarehouse('${warehouse.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-icon" onclick="deleteWarehouse('${warehouse.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateWarehouseFilters() {
    const selects = [
        'warehouseFilterInventory',
        'warehouseFilterTransaction',
        'stockWarehouse',
        'analysisWarehouse'
    ];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        const currentValue = select.value;
        const baseOptions = selectId === 'stockWarehouse' ? 
            '<option value="">選択してください</option>' :
            '<option value="">全拠点</option>';
        
        select.innerHTML = baseOptions +
            warehouses.map(w => `<option value="${w.id}">${escapeHtml(w.name)}</option>`).join('');
        
        if (warehouses.find(w => w.id === currentValue)) {
            select.value = currentValue;
        }
    });
}

function openWarehouseModal(warehouseId = null) {
    const modal = document.getElementById('warehouseModal');
    const form = document.getElementById('warehouseForm');
    const title = document.getElementById('warehouseModalTitle');
    
    form.reset();
    
    if (warehouseId) {
        const warehouse = warehouses.find(w => w.id === warehouseId);
        if (warehouse) {
            title.textContent = '拠点編集';
            document.getElementById('warehouseId').value = warehouse.id;
            document.getElementById('warehouseName').value = warehouse.name;
            document.getElementById('warehouseLocation').value = warehouse.location;
            document.getElementById('warehouseManager').value = warehouse.manager;
            document.getElementById('warehousePhone').value = warehouse.phone || '';
            document.getElementById('warehouseCapacity').value = warehouse.capacity;
            document.getElementById('warehouseStatus').value = warehouse.status;
        }
    } else {
        title.textContent = '拠点追加';
        document.getElementById('warehouseId').value = '';
        document.getElementById('warehouseStatus').value = '稼働中';
    }
    
    openModal('warehouseModal');
}

async function handleWarehouseSubmit(e) {
    e.preventDefault();
    
    const warehouseId = document.getElementById('warehouseId').value;
    const data = {
        name: document.getElementById('warehouseName').value,
        location: document.getElementById('warehouseLocation').value,
        manager: document.getElementById('warehouseManager').value,
        phone: document.getElementById('warehousePhone').value,
        capacity: parseInt(document.getElementById('warehouseCapacity').value),
        status: document.getElementById('warehouseStatus').value
    };
    
    try {
        if (warehouseId) {
            // 更新
            const response = await fetch(`tables/warehouses/${warehouseId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) throw new Error('更新失敗');
            
            showNotification('拠点を更新しました', 'success');
        } else {
            // 新規作成
            data.id = generateId('wh');
            const response = await fetch('tables/warehouses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) throw new Error('作成失敗');
            
            showNotification('拠点を追加しました', 'success');
        }
        
        await loadWarehouses();
        renderWarehouses();
        closeModal('warehouseModal');
    } catch (error) {
        console.error('拠点保存エラー:', error);
        showNotification('拠点の保存に失敗しました', 'danger');
    }
}

async function deleteWarehouse(warehouseId) {
    if (!confirm('この拠点を削除してもよろしいですか？')) return;
    
    try {
        const response = await fetch(`tables/warehouses/${warehouseId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('削除失敗');
        
        showNotification('拠点を削除しました', 'success');
        await loadWarehouses();
        renderWarehouses();
    } catch (error) {
        console.error('拠点削除エラー:', error);
        showNotification('拠点の削除に失敗しました', 'danger');
    }
}

window.editWarehouse = (id) => openWarehouseModal(id);
window.deleteWarehouse = deleteWarehouse;

// ========================================
// 在庫管理
// ========================================
function renderInventory() {
    const tbody = document.querySelector('#inventoryTable tbody');
    const searchTerm = document.getElementById('inventorySearch').value.toLowerCase();
    const warehouseFilter = document.getElementById('warehouseFilterInventory').value;

    // 商品選択肢更新
    updateProductSelect();

    // フィルタリング
    let filtered = inventory.filter(inv => {
        const product = products.find(p => p.id === inv.product_id);
        const warehouse = warehouses.find(w => w.id === inv.warehouse_id);
        
        const matchSearch = !searchTerm || 
            (product && product.name.toLowerCase().includes(searchTerm));
        const matchWarehouse = !warehouseFilter || inv.warehouse_id === warehouseFilter;
        
        return matchSearch && matchWarehouse && product && warehouse;
    });

    tbody.innerHTML = filtered.map(inv => {
        const product = products.find(p => p.id === inv.product_id);
        const warehouse = warehouses.find(w => w.id === inv.warehouse_id);
        
        if (!product || !warehouse) return '';

        const stockValue = inv.quantity * product.unit_price;
        let status = 'success';
        let statusText = '正常';
        
        if (inv.quantity === 0) {
            status = 'danger';
            statusText = '在庫切れ';
        } else if (inv.quantity <= product.min_stock_level) {
            status = 'warning';
            statusText = '在庫不足';
        }

        return `
            <tr>
                <td><strong>${escapeHtml(product.name)}</strong></td>
                <td>${escapeHtml(product.sku)}</td>
                <td>${escapeHtml(warehouse.name)}</td>
                <td><strong>${inv.quantity.toLocaleString()}</strong></td>
                <td>¥${product.unit_price.toLocaleString()}</td>
                <td>¥${stockValue.toLocaleString()}</td>
                <td><span class="status-badge ${status}">${statusText}</span></td>
                <td>${formatDateTime(inv.last_updated)}</td>
                <td>
                    <button class="btn btn-icon btn-primary" onclick="quickStockChange('${inv.id}')">
                        <i class="fas fa-exchange-alt"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function updateProductSelect() {
    const select = document.getElementById('stockProduct');
    const currentValue = select.value;
    
    select.innerHTML = '<option value="">選択してください</option>' +
        products.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.sku)})</option>`).join('');
    
    if (products.find(p => p.id === currentValue)) {
        select.value = currentValue;
    }
}

function openStockModal(inventoryId = null) {
    const modal = document.getElementById('stockModal');
    const form = document.getElementById('stockForm');
    
    form.reset();
    document.getElementById('stockInventoryId').value = inventoryId || '';
    document.getElementById('currentStock').textContent = '-';
    document.getElementById('stockOperator').value = '管理者';
    
    if (inventoryId) {
        const inv = inventory.find(i => i.id === inventoryId);
        if (inv) {
            document.getElementById('stockProduct').value = inv.product_id;
            document.getElementById('stockWarehouse').value = inv.warehouse_id;
            updateCurrentStock();
        }
    }
    
    openModal('stockModal');
}

function updateCurrentStock() {
    const productId = document.getElementById('stockProduct').value;
    const warehouseId = document.getElementById('stockWarehouse').value;
    const currentStockEl = document.getElementById('currentStock');
    
    if (!productId || !warehouseId) {
        currentStockEl.textContent = '-';
        return;
    }
    
    const inv = inventory.find(i => i.product_id === productId && i.warehouse_id === warehouseId);
    currentStockEl.textContent = inv ? inv.quantity.toLocaleString() : '0';
}

async function handleStockSubmit(e) {
    e.preventDefault();
    
    const productId = document.getElementById('stockProduct').value;
    const warehouseId = document.getElementById('stockWarehouse').value;
    const transactionType = document.getElementById('stockType').value;
    const quantity = parseInt(document.getElementById('stockQuantity').value);
    const operator = document.getElementById('stockOperator').value;
    const note = document.getElementById('stockNote').value;
    
    if (!productId || !warehouseId) {
        showNotification('商品と拠点を選択してください', 'warning');
        return;
    }
    
    try {
        // 現在の在庫取得
        let inv = inventory.find(i => i.product_id === productId && i.warehouse_id === warehouseId);
        const stockBefore = inv ? inv.quantity : 0;
        let stockAfter = stockBefore;
        
        // 在庫計算
        switch (transactionType) {
            case '入庫':
                stockAfter = stockBefore + quantity;
                break;
            case '出庫':
                stockAfter = stockBefore - quantity;
                if (stockAfter < 0) {
                    showNotification('在庫が不足しています', 'danger');
                    return;
                }
                break;
            case '調整':
                stockAfter = quantity;
                break;
            case '移動':
                stockAfter = stockBefore - quantity;
                if (stockAfter < 0) {
                    showNotification('在庫が不足しています', 'danger');
                    return;
                }
                break;
        }
        
        // 在庫更新
        const invData = {
            product_id: productId,
            warehouse_id: warehouseId,
            quantity: stockAfter,
            last_updated: new Date().toISOString()
        };
        
        if (inv) {
            await fetch(`tables/inventory_pro/${inv.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(invData)
            });
        } else {
            invData.id = generateId('inv');
            await fetch('tables/inventory_pro', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(invData)
            });
        }
        
        // 取引履歴記録
        const product = products.find(p => p.id === productId);
        const warehouse = warehouses.find(w => w.id === warehouseId);
        
        const txnData = {
            id: generateId('txn'),
            product_id: productId,
            product_name: product.name,
            warehouse_id: warehouseId,
            warehouse_name: warehouse.name,
            transaction_type: transactionType,
            quantity: quantity,
            stock_before: stockBefore,
            stock_after: stockAfter,
            operator: operator,
            note: note,
            transaction_date: new Date().toISOString()
        };
        
        await fetch('tables/stock_transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(txnData)
        });
        
        showNotification('在庫を更新しました', 'success');
        await Promise.all([loadInventory(), loadTransactions()]);
        renderInventory();
        renderDashboard();
        closeModal('stockModal');
    } catch (error) {
        console.error('在庫更新エラー:', error);
        showNotification('在庫の更新に失敗しました', 'danger');
    }
}

window.quickStockChange = (invId) => openStockModal(invId);

// ========================================
// 取引履歴
// ========================================
function renderTransactions() {
    const tbody = document.querySelector('#transactionsTable tbody');
    const searchTerm = document.getElementById('transactionSearch').value.toLowerCase();
    const typeFilter = document.getElementById('transactionTypeFilter').value;
    const warehouseFilter = document.getElementById('warehouseFilterTransaction').value;

    // フィルタリング
    let filtered = transactions.filter(txn => {
        const matchSearch = !searchTerm || 
            txn.product_name.toLowerCase().includes(searchTerm) ||
            txn.warehouse_name.toLowerCase().includes(searchTerm);
        const matchType = !typeFilter || txn.transaction_type === typeFilter;
        const matchWarehouse = !warehouseFilter || txn.warehouse_id === warehouseFilter;
        
        return matchSearch && matchType && matchWarehouse;
    });

    tbody.innerHTML = filtered.map(txn => {
        const badgeClass = {
            '入庫': 'success',
            '出庫': 'danger',
            '調整': 'info',
            '移動': 'warning'
        }[txn.transaction_type] || 'info';

        return `
            <tr>
                <td>${formatDateTime(txn.transaction_date)}</td>
                <td><span class="status-badge ${badgeClass}">${txn.transaction_type}</span></td>
                <td><strong>${escapeHtml(txn.product_name)}</strong></td>
                <td>${escapeHtml(txn.warehouse_name)}</td>
                <td><strong>${txn.quantity.toLocaleString()}</strong></td>
                <td>${txn.stock_before.toLocaleString()}</td>
                <td>${txn.stock_after.toLocaleString()}</td>
                <td>${escapeHtml(txn.operator)}</td>
                <td>${escapeHtml(txn.note || '-')}</td>
            </tr>
        `;
    }).join('');
}

// ========================================
// 分析・集計
// ========================================
function renderAnalytics() {
    updateAnalysisFilters();
    renderMonthlyChart();
    renderCategoryChart();
    renderTopProductsChart();
    renderWarehouseChart();
}

function updateAnalysisFilters() {
    // 月フィルター生成
    const monthSelect = document.getElementById('analysisMonth');
    const months = [...new Set(transactions.map(t => {
        const date = new Date(t.transaction_date);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }))].sort().reverse();
    
    const currentMonth = monthSelect.value;
    monthSelect.innerHTML = '<option value="">全期間</option>' +
        months.map(m => `<option value="${m}">${m}</option>`).join('');
    
    if (months.includes(currentMonth)) {
        monthSelect.value = currentMonth;
    }
}

function renderMonthlyChart() {
    const canvas = document.getElementById('monthlyChart');
    const ctx = canvas.getContext('2d');
    
    if (charts.monthly) {
        charts.monthly.destroy();
    }
    
    // 月別集計
    const monthlyData = {};
    transactions.forEach(txn => {
        const date = new Date(txn.transaction_date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { 入庫: 0, 出庫: 0, 調整: 0, 移動: 0 };
        }
        monthlyData[monthKey][txn.transaction_type] = (monthlyData[monthKey][txn.transaction_type] || 0) + txn.quantity;
    });
    
    const labels = Object.keys(monthlyData).sort();
    
    charts.monthly = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '入庫',
                    data: labels.map(l => monthlyData[l].入庫),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4
                },
                {
                    label: '出庫',
                    data: labels.map(l => monthlyData[l].出庫),
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function renderCategoryChart() {
    const canvas = document.getElementById('categoryChart');
    const ctx = canvas.getContext('2d');
    
    if (charts.category) {
        charts.category.destroy();
    }
    
    // カテゴリー別在庫集計
    const categoryData = {};
    inventory.forEach(inv => {
        const product = products.find(p => p.id === inv.product_id);
        if (product) {
            categoryData[product.category] = (categoryData[product.category] || 0) + inv.quantity;
        }
    });
    
    const labels = Object.keys(categoryData);
    const data = Object.values(categoryData);
    
    charts.category = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
                    '#10b981', '#3b82f6', '#f97316', '#06b6d4'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

function renderTopProductsChart() {
    const canvas = document.getElementById('topProductsChart');
    const ctx = canvas.getContext('2d');
    
    if (charts.topProducts) {
        charts.topProducts.destroy();
    }
    
    // 商品別取引量集計
    const productData = {};
    transactions.forEach(txn => {
        if (txn.transaction_type === '出庫') {
            productData[txn.product_name] = (productData[txn.product_name] || 0) + txn.quantity;
        }
    });
    
    // トップ10
    const sorted = Object.entries(productData)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    
    charts.topProducts = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(s => s[0]),
            datasets: [{
                label: '出庫数量',
                data: sorted.map(s => s[1]),
                backgroundColor: 'rgba(99, 102, 241, 0.8)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

function renderWarehouseChart() {
    const canvas = document.getElementById('warehouseChart');
    const ctx = canvas.getContext('2d');
    
    if (charts.warehouse) {
        charts.warehouse.destroy();
    }
    
    // 拠点別在庫集計
    const warehouseData = {};
    inventory.forEach(inv => {
        const warehouse = warehouses.find(w => w.id === inv.warehouse_id);
        if (warehouse) {
            warehouseData[warehouse.name] = (warehouseData[warehouse.name] || 0) + inv.quantity;
        }
    });
    
    const labels = Object.keys(warehouseData);
    const data = Object.values(warehouseData);
    
    charts.warehouse = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '在庫数',
                data: data,
                backgroundColor: 'rgba(139, 92, 246, 0.8)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// ========================================
// CSV機能
// ========================================
function exportToCSV() {
    const csvData = [
        ['SKU', '商品名', 'カテゴリー', '単価', '総在庫数', '最小在庫', '仕入れ先', '説明']
    ];
    
    products.forEach(product => {
        const totalStock = inventory
            .filter(inv => inv.product_id === product.id)
            .reduce((sum, inv) => sum + inv.quantity, 0);
        
        csvData.push([
            product.sku,
            product.name,
            product.category,
            product.unit_price,
            totalStock,
            product.min_stock_level,
            product.supplier || '',
            product.description || ''
        ]);
    });
    
    const csvContent = csvData.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `商品データ_${formatDate(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    showNotification('CSVファイルをエクスポートしました', 'success');
}

async function handleImportCSV(e) {
    e.preventDefault();
    
    const fileInput = document.getElementById('csvFile');
    const file = fileInput.files[0];
    
    if (!file) {
        showNotification('ファイルを選択してください', 'warning');
        return;
    }
    
    try {
        const text = await file.text();
        const lines = text.split('\n').filter(line => line.trim());
        
        // ヘッダー行をスキップ
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.replace(/^"|"$/g, '').trim());
            
            if (values.length >= 6) {
                const data = {
                    id: generateId('prod'),
                    sku: values[0],
                    name: values[1],
                    category: values[2],
                    unit_price: parseFloat(values[3]) || 0,
                    min_stock_level: parseInt(values[5]) || 0,
                    supplier: values[6] || '',
                    description: values[7] || ''
                };
                
                await fetch('tables/products_pro', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
            }
        }
        
        showNotification(`${lines.length - 1}件の商品をインポートしました`, 'success');
        await loadProducts();
        renderProducts();
        closeModal('importModal');
    } catch (error) {
        console.error('CSVインポートエラー:', error);
        showNotification('CSVのインポートに失敗しました', 'danger');
    }
}

// ========================================
// ユーティリティ関数
// ========================================
function generateId(prefix = 'prod') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatDate(date) {
    return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    // 簡易通知（実装簡略化）
    alert(message);
}