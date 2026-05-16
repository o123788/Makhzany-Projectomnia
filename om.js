let cartData = JSON.parse(localStorage.getItem('permanentCart')) || {}; 
const cartDropdown = document.getElementById('cart-dropdown');
const cartItems = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const checkoutBtn = document.getElementById('checkout');
const DB_PATH = 'inventory/consumer'; 
function cleanKey(name) {
    if (!name) return "";
    return name.trim().replace(/\s+/g, '_').replace(/[أإآ]/g, 'ا').replace(/[ة]/g, 'ه').replace(/[ى]/g, 'ي').replace(/[.#$\[\]]/g, "");
}
function saveCartToLocal() {
    localStorage.setItem('permanentCart', JSON.stringify(cartData));
}
function getStockColor(quantity) {
    if (quantity >= 75) return '#2ecc71'; 
    if (quantity >= 50) return '#3498db'; 
    if (quantity >= 25) return '#f1c40f'; 
    return '#e74c3c';
}
function updateCardUI(card, quantity) {
    let bar = card.querySelector('.stock-bar');
    if (!bar) {
        bar = document.createElement('div');
        bar.className = 'stock-bar';
        bar.style.cssText = "width: 100%; height: 12px; background: #eee; margin-top: 15px; overflow: hidden; border-radius: 6px;";
        bar.innerHTML = '<div class="stock-fill" style="height:100%; width:0%; transition: all 0.5s ease;"></div>';
        card.appendChild(bar);
    }
    const fill = bar.querySelector('.stock-fill');
    const displayPercent = Math.min(Math.max(quantity, 0), 100); 
    fill.style.width = displayPercent + "%";
    fill.style.backgroundColor = getStockColor(quantity);
    card.style.opacity = quantity <= 0 ? "0.5" : "1";
}
function updateCartUI() {
    if (!cartItems || !cartCount) return;
    cartItems.innerHTML = '';
    let totalItems = 0;
    const keys = Object.keys(cartData);

    if (keys.length === 0) {
        cartItems.innerHTML = '<li style="text-align:center; padding:15px; color:#999;">السلة فارغة</li>';
        cartCount.textContent = '0';
    } else {
        keys.forEach(name => {
            const qty = cartData[name];
            totalItems += qty;
            const li = document.createElement('li');
            li.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:12px; border-bottom:1px solid #f5f5f5; font-size:14px;";
            li.innerHTML = `
                <span style="font-weight:bold; color:#333; flex:1;">${name}</span>
                <div style="display:flex; align-items:center; gap:10px; background:#f8f9fa; padding:5px 10px; border-radius:20px;">
                 <button onclick="changeCartQty('${name}', -1)" style="border:none; background:#ff7675; color:white; width:24px;
                 height:24px; border-radius:50%; cursor:pointer; display:flex; align-items:center;
                  justify-content:center; font-size:18px;">-</button>
                    <span style="font-weight:bold; min-width:20px; text-align:center;">${qty}</span>
                    <button onclick="changeCartQty('${name}', 1)" style="border:none; background:#55efc4; color:white;
                     width:24px; height:24px; border-radius:50%; cursor:pointer; display:flex; align-items:center;
                      justify-content:center; font-size:18px;">+</button>
                </div>
            `;
            cartItems.appendChild(li);
        });
        cartCount.textContent = totalItems;
    }
}
window.changeCartQty = function(itemName, amount) {
    const card = Array.from(document.querySelectorAll('.card')).find(c => c.querySelector('.card-name')?.innerText.trim() === itemName);
    if (!card) return;
    let stock = parseInt(card.dataset.stock) || 0;
    if (amount > 0 && stock <= 0) {
        return Swal.fire('الكمية المتاحة انتهت', '', 'warning');
    }
    cartData[itemName] += amount;
    card.dataset.stock = stock - amount;
    if (cartData[itemName] <= 0) delete cartData[itemName];
    saveCartToLocal();
    updateCardUI(card, card.dataset.stock);
    updateCartUI();
};
function initSystem() {
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        updateCardUI(card, 0); 
        const nameOnCard = card.querySelector('.card-name')?.textContent.trim();
        if (nameOnCard) {
            card.onclick = () => addToCart(card, nameOnCard);
        }
    });
    if (typeof firebase !== 'undefined') {
        firebase.database().ref(DB_PATH).on('value', (snapshot) => {
            const cloudData = snapshot.val() || {};
            const cleanCloudData = {};
            for (let key in cloudData) { cleanCloudData[cleanKey(key)] = cloudData[key]; }

            cards.forEach(card => {
                const nameEl = card.querySelector('.card-name');
                if (!nameEl) return;
                const originalName = nameEl.innerText.trim();
                const fName = cleanKey(originalName);

                if (cleanCloudData[fName]) {
                    let data = cleanCloudData[fName];
                    let currentQty = (typeof data === 'object') ? data.quantity : data;
                    if (cartData[originalName]) currentQty -= cartData[originalName];
                    card.dataset.stock = Math.max(currentQty, 0);
                    updateCardUI(card, card.dataset.stock);
                }
            });
        });
    }
}
function addToCart(card, itemName) {
    let stock = parseInt(card.dataset.stock) || 0;
    if (stock <= 0) return Swal.fire('الكمية نافذة', '', 'error');

    cartData[itemName] = (cartData[itemName] || 0) + 1;
    card.dataset.stock = stock - 1;
    saveCartToLocal();
    updateCardUI(card, card.dataset.stock);
    updateCartUI();
}
if (checkoutBtn) {
    checkoutBtn.onclick = function() {
        if (Object.keys(cartData).length === 0) return Swal.fire('السلة فارغة', '', 'info');

        // جلب بيانات الشخص اللي سجل دخول من الـ userProfile
        const loggedUser = JSON.parse(localStorage.getItem('userProfile'));

        if (!loggedUser) {
            return Swal.fire('تنبيه', 'من فضلك سجل دخولك أولاً لتتمكن من إرسال الطلب', 'warning');
        }
        Swal.fire({
            title: 'تأكيد إرسال الطلب؟',
            text: `باسم: ${loggedUser.name} (${loggedUser.spec})`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'إرسال',
            cancelButtonText: 'تراجع'
        }).then((result) => {
            if (result.isConfirmed) {
                const updates = {};
                const orderKey = firebase.database().ref('allOrders').push().key;
                
                // 1. تحديث الكميات في المخزن
                for (let name in cartData) {
                    const fName = cleanKey(name);
                    const card = Array.from(document.querySelectorAll('.card')).find(c => c.querySelector('.card-name').innerText.trim() === name);
                    if (card) {
                        updates[`/${DB_PATH}/${fName}/quantity`] = parseInt(card.dataset.stock);
                    }
                }
                updates[`/allOrders/${orderKey}`] = {
                    id: orderKey,
                    senderName: loggedUser.name,     
                    senderMajor: loggedUser.spec,    
                    orderDetails: Object.entries(cartData).map(([n, q]) => `${n} (${q})`).join(' - '),
                    status: 'pending',
                    time: new Date().toLocaleString('ar-EG')
                };
                firebase.database().ref().update(updates).then(() => {
                    cartData = {}; 
                    localStorage.removeItem('permanentCart');
                    Swal.fire('تم الإرسال ✅', `شكراً لك يا ${loggedUser.name}، تم إرسال طلبك للأمين.`, 'success').then(() => location.reload());
                }).catch((error) => {
                    Swal.fire('خطأ!', error.message, 'error');
                });
            }
        });
    };
}
document.addEventListener('DOMContentLoaded', () => {
    initSystem();
    updateCartUI();
    const cartBtn = document.getElementById('cart');
    const closeCart = document.getElementById('close-cart');
    if (cartBtn && cartDropdown) {
        cartBtn.onclick = (e) => {
            if (e.target.id !== 'checkout' && !e.target.closest('#cart-items') && !e.target.closest('button')) {
                cartDropdown.style.display = cartDropdown.style.display === 'block' ? 'none' : 'block';
            }
        };
    }
    if (closeCart) {
        closeCart.onclick = (e) => {
            e.stopPropagation();
            cartDropdown.style.display = 'none';
        };
    }
});