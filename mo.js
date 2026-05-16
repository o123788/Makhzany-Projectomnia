// --- 1. الإعدادات العامة والمتغيرات ---
const cartData = {}; 
const cartDropdown = document.getElementById('cart-dropdown');
const cartItems = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const checkoutBtn = document.getElementById('checkout');

// دالة تنظيف الأسماء لضمان مطابقة Firebase مهما كانت المسافات في الـ HTML
function cleanNameForFirebase(name) {
    if (!name) return "";
    return name.trim().replace(/\./g, '').replace(/\s+/g, '_').replace(/[.$#[\\]]/g, "_");
}
// --- 2. نظام التلوين وواجهة الكارت ---
function getStockClass(percent) {
    if (percent > 75) return 'stock-high';
    if (percent > 50) return 'stock-medium-high';
    if (percent > 25) return 'stock-medium-low';
    if (percent > 0)  return 'stock-low';
    return 'stock-empty';
}

function updateCardUI(card) {
    const stock = parseInt(card.dataset.stock) || 0;
    const fill = card.querySelector('.stock-fill');
    if (fill) {
        const percent = Math.min(Math.max(stock, 0), 100);
        fill.style.width = percent + "%";
        fill.className = 'stock-fill ' + getStockClass(percent);
    }
    
    // تحديث نص المتاح إن وجد
    const statusSpan = card.querySelector('.item-status span');
    if (statusSpan) statusSpan.innerText = stock;

    card.style.opacity = stock <= 0 ? "0.5" : "1";
    card.style.pointerEvents = stock <= 0 ? "none" : "auto";
}

// --- 3. تهيئة النظام والمزامنة اللحظية (تفعيل آلي لجميع الأصناف) ---
function initSystem() {
    const cards = document.querySelectorAll('.card');
    
    cards.forEach(card => {
        const nameEl = card.querySelector('.card-name');
        if (!nameEl) return;
        const itemName = nameEl.textContent.trim();

        // إضافة شريط الحالة إذا لم يكن موجوداً
        if (!card.querySelector('.stock-bar')) {
            const bar = document.createElement('div');
            bar.className = 'stock-bar';
            bar.innerHTML = '<div class="stock-fill"></div>';
            card.appendChild(bar);
        }
        
        // ربط حدث الضغط للإضافة للسلة
        card.onclick = () => addToCart(card, itemName);
    });

    if (typeof firebase !== 'undefined') {
        // الاستماع لمسار permanentStock الخاص بالرئيس
        firebase.database().ref('permanentStock').on('value', (snapshot) => {
            const cloudData = snapshot.val() || {};
            const updates = {}; // لتفعيل الأصناف الجديدة تلقائياً

            cards.forEach(card => {
                const originalName = card.querySelector('.card-name').textContent.trim();
                const fName = cleanNameForFirebase(originalName);

                if (cloudData[fName]) {
                    // الصنف موجود ومفعل عند الرئيس
                    card.dataset.stock = cloudData[fName].quantity;
                    updateCardUI(card);
                } else {
                    // الصنف غير موجود -> تفعيله فوراً بـ 100
                    card.dataset.stock = 100;
                    updateCardUI(card);
                    
                    // تحضير البيانات لرفعها لـ Firebase لكي يراها الرئيس
                    updates[`/permanentStock/${fName}`] = {
                        name: originalName,
                        quantity: 100
                    };
                }
            });

            // رفع أي صنف جديد لـ Firebase ليتمكن الرئيس من تعديله لاحقاً
            if (Object.keys(updates).length > 0) {
                firebase.database().ref().update(updates);
            }
        });
    }
}

// --- 4. نظام السلة المتطور (+ و -) ---
function addToCart(card, itemName) {
    let stock = parseInt(card.dataset.stock);
    if (stock <= 0) return Swal.fire('نفذت الكمية', '', 'error');
    
    card.dataset.stock = stock - 1;
    cartData[itemName] = (cartData[itemName] || 0) + 1;
    updateCardUI(card);
    updateCartUI();
}

function updateCartUI() {
    if (!cartItems) return;
    cartItems.innerHTML = '';
    Object.keys(cartData).forEach(name => {
        const li = document.createElement('li');
        li.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:8px; border-bottom:1px solid #eee";
        li.innerHTML = `
            <span>${name}</span>
            <div>
                <button onclick="event.stopPropagation(); window.changeQty('${name.replace(/'/g, "\\'")}', -1)" style="background:#d63031; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer">➖</button>
                <span style="margin:0 10px; font-weight:bold">${cartData[name]}</span>
                <button onclick="event.stopPropagation(); window.changeQty('${name.replace(/'/g, "\\'")}', 1)" style="background:#00b894; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer">➕</button>
            </div>`;
        cartItems.appendChild(li);
    });
    cartCount.textContent = Object.values(cartData).reduce((a, b) => a + b, 0);
}

window.changeQty = function(name, amount) {
    const card = Array.from(document.querySelectorAll('.card')).find(c => c.querySelector('.card-name')?.textContent.trim() === name);
    if (!card) return;
    
    let stock = parseInt(card.dataset.stock);
    if (amount > 0 && stock <= 0) return Swal.fire('المخزن لا يكفي', '', 'warning');
    
    cartData[name] += amount;
    card.dataset.stock = stock - amount;
    if (cartData[name] <= 0) delete cartData[name];
    
    updateCardUI(card);
    updateCartUI();
};

// --- 5. تأكيد السحب وإرسال الطلب للأمين ---
if (checkoutBtn) {
    checkoutBtn.onclick = function(e) {
        e.preventDefault();
        if (Object.keys(cartData).length === 0) return;

        const user = JSON.parse(localStorage.getItem('userProfile')) || { name: 'مستخدم مجهول' };

        Swal.fire({
            title: 'تأكيد السحب وإرسال الطلب؟',
            text: "سيتم خصم الكمية من مخزن الرئيس وإبلاغ الأمين فوراً",
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'تأكيد'
        }).then((result) => {
            if (result.isConfirmed) {
                const updates = {};
                const details = [];

                for (let name in cartData) {
                    const fName = cleanNameForFirebase(name);
                    const card = Array.from(document.querySelectorAll('.card')).find(c => c.querySelector('.card-name')?.textContent.trim() === name);
                    updates[`/permanentStock/${fName}/quantity`] = parseInt(card.dataset.stock);
                    details.push(`${name} (${cartData[name]})`);
                }

                const orderKey = firebase.database().ref('allOrders').push().key;
                
                // بيانات الطلب لتظهر للأمين
                updates[`/allOrders/${orderKey}`] = {
                    id: orderKey,
                    senderName: user.name,
                    senderRole: user.role || "طالب/موظف",
                    orderDetails: details.join(' - '),
                    storeType: "مخزن العهدة المستديمة",
                    status: 'pending',
                    time: new Date().toLocaleString('ar-EG'),
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                };

                // إرسال الإشعار لتفعيل الجرس عند الأمين
                updates[`/adminNotifications/${orderKey}`] = {
                    message: `طلب جديد من: ${user.name}`,
                    time: new Date().toLocaleString('ar-EG'),
                    read: false
                };

                firebase.database().ref().update(updates).then(() => {
                    Swal.fire('تم السحب والتحديث!', 'وصل طلبك للأمين وتم تحديث المخزن الرئيسي ✅', 'success')
                    .then(() => location.reload());
                });
            }
        });
    };
}

// --- 6. التشغيل النهائي ---
document.addEventListener('DOMContentLoaded', () => {
    initSystem();
    const cartBtn = document.getElementById('cart');
    if(cartBtn) cartBtn.onclick = (e) => {
        e.stopPropagation();
        cartDropdown.style.display = cartDropdown.style.display === 'flex' ? 'none' : 'flex';
    };
});
// الدالة دي بتحول " شاشات كمبيوتر  " إلى "شاشات_كمبيوتر" 
// وبتحول "شاشات_كمبيوتر" إلى "شاشات_كمبيوتر" عشان الكل يشوف نفس الحاجة
function cleanKey(name) {
    if (!name) return "";
    return name.trim()
               .replace(/\s+/g, '_') // استبدال أي مسافات بأندر سكور
               .replace(/[.#$\[\]]/g, ""); // حذف الرموز اللي الفايربيز بيمنعها
}
// داخل ملف mo.js الخاص بالمستخدم
function initLiveSync() {
    firebase.database().ref('permanentStock').on('value', (snapshot) => {
        const cloudData = snapshot.val() || {};
        const cards = document.querySelectorAll('.card');

        cards.forEach(card => {
            const nameEl = card.querySelector('.card-name');
            if (!nameEl) return;

            const originalName = nameEl.innerText.trim();
            const fName = cleanKey(originalName); // استخدام نفس الدالة الموحدة

            if (cloudData[fName]) {
                const currentQty = cloudData[fName].quantity;
                card.dataset.stock = currentQty;
                updateCardUI(card, currentQty); // تحديث الشريط الملون
            }
        });
    });
}