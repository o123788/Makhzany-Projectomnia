





















// دالة تسجيل الخروج
function logout() {
    // 1. إظهار رسالة تأكيد (اختياري بس احترافي)
    const confirmLogout = confirm("هل أنت متأكد أنك تريد تسجيل الخروج؟");

    if (confirmLogout) {
        // 2. مسح بيانات المستخدم من الـ LocalStorage عشان محدش يدخل مكانه
        localStorage.removeItem('userProfile');
        
        // 3. مسح أي بيانات تانية لو كنتِ مخزناها (زي الإيميل المكتوب)
        // localStorage.clear(); // ملحوظة: دي بتمسح كل حاجة متخزنة للموقع

        // 4. التوجيه لصفحة تسجيل الدخول
        // تأكدي إن اسم الملف هو index.html
        window.location.href = "index.html";
    }
}



// --- 1. الإعدادات العامة (القسم المالي) ---
const cartData = {}; 
const cartDropdown = document.getElementById('cart-dropdown');
const cartItems = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const checkoutBtn = document.getElementById('checkout');
// مصفوفة الأصناف المالية (يجب أن تتطابق تماماً مع الأسماء في صفحة المستخدم)
const financialItems = [
    "طوابع خدمات تعليميه دراسات عليا", 
    "طوابع خدمات فنيه فئه 10 جنيهات",
    "طوابع خدمات فنيه فئه 20 جنيهات", 
    "ايفاده مؤمنه عربي للدبلومه",
    "طوابع خدمات فنيه فئه 30 جنيها", 
    "شهادات مؤمنه للبكالريوس",
    "شهادات خاصه بدورات الخدمه العامه", 
    "شهادات مؤمنه عربي للدبلومه",
    "شهادات دوره مايو لسنه 2023 لدرجه البكالريوس", 
    "شهادات دوره اكتوبر للبكالريوس"
];
// دالة تنظيف الأسماء الموحدة
function cleanNameForFirebase(name) {
    if (!name) return "";
    return name.trim().replace(/\./g, '').replace(/\s+/g, ' ');
}

// --- 2. نظام التلوين ---
function getStockClass(percent) {
    if (percent > 75) return 'stock-high';
    if (percent > 50) return 'stock-medium-high';
    if (percent > 25) return 'stock-medium-low';
    if (percent > 0)  return 'stock-low';
    return 'stock-empty';
}

function updateCardUI(card) {
    const fill = card.querySelector('.stock-fill');
    if (!fill) return;
    const stock = parseInt(card.dataset.stock) || 0;
    const percent = Math.min(Math.max(stock, 0), 100); 
    fill.style.width = percent + "%";
    fill.classList.remove('stock-high', 'stock-medium-high', 'stock-medium-low', 'stock-low', 'stock-empty');
    fill.classList.add(getStockClass(percent));
}

// --- 3. تهيئة النظام والمزامنة (معدل للمسار المالي) ---
function initSystem() {
    const start = () => {
        let allStocks = JSON.parse(localStorage.getItem('financialStocks')) || {};
        const cards = document.querySelectorAll('.card'); 
        
        let dbPath = 'inventory/financial'; 
        if (window.location.href.includes('consumer')) dbPath = 'inventory/consumer'; 
        if (window.location.href.includes('permanent')) dbPath = 'inventory/permanent'; 
        if (window.location.href.includes('library')) dbPath = 'inventory/library'; 

        cards.forEach((card) => {
            if (!card) return;

            const onclickAttr = card.getAttribute('onclick') || "";
            const match = onclickAttr.match(/'([^']+)'/);
            let itemName = match ? match[1] : card.querySelector('.card-name')?.textContent.trim();
            if (!itemName) return;
            
            let firebaseName = cleanNameForFirebase(itemName);

            // بناء شريط الحالة لو مش موجود
            if (!card.querySelector('.stock-bar')) {
                const bar = document.createElement('div');
                bar.className = 'stock-bar';
                const fill = document.createElement('div');
                fill.className = 'stock-fill';
                bar.appendChild(fill);
                card.appendChild(bar);
            }

            card.dataset.stock = (typeof allStocks[firebaseName] === 'object') ? allStocks[firebaseName].quantity : (allStocks[firebaseName] || 100);
            if (typeof updateCardUI === 'function') updateCardUI(card);

            card.onclick = function() { 
                if (typeof addToCart === 'function') addToCart(card, itemName); 
            };
        });

        // --- نظام التنبيهات والمزامنة اللحظية ---
        if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
            firebase.database().ref(dbPath).on('value', (snapshot) => {
                const cloudData = snapshot.val();
                if (cloudData) {
                    const currentTime = new Date().toLocaleTimeString('ar-EG');
                    
                    cards.forEach(card => {
                        const onclickAttr = card.getAttribute('onclick') || "";
                        const match = onclickAttr.match(/'([^']+)'/);
                        let nameOnCard = match ? match[1] : "";
                        if (!nameOnCard) return;

                        let fName = cleanNameForFirebase(nameOnCard);
                        if (cloudData[fName]) {
                            const newQty = (typeof cloudData[fName] === 'object') ? cloudData[fName].quantity : cloudData[fName];
                            
                            // لو القيمة الجديدة مختلفة عن القديمة، نظهر تنبيه ونحدث الشريط
                            if (card.dataset.stock != newQty) {
                                card.dataset.stock = newQty;
                                if (typeof updateCardUI === 'function') updateCardUI(card);
                                
                                // إظهار رسالة التنبيه (Alert)
                                showToast(`تم تحديث مخزن (${nameOnCard}) إلى ${newQty}% في تمام الساعة ${currentTime}`);
                            }
                            allStocks[fName] = { quantity: newQty };
                        }
                    });
                    localStorage.setItem('financialStocks', JSON.stringify(allStocks));
                }
            });
        }
    };

    // دالة مساعدة لإظهار الرسالة بشكل شيك أعلى الصفحة
    function showToast(message) {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.style = "position: fixed; top: 20px; right: 20px; z-index: 9999;";
            document.body.appendChild(container);
        }
        
        const toast = document.createElement('div');
        toast.innerText = message;
        toast.style = "background: #333; color: #fff; padding: 15px 20px; margin-bottom: 10px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.2); animation: fadeIn 0.5s;";
        container.appendChild(toast);
        
        // إخفاء الرسالة بعد 4 ثواني
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 500);
        }, 4000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
}

// --- 4. السلة ---
function addToCart(card, itemName) {
    let currentStock = parseInt(card.dataset.stock);
    if (currentStock <= 0) return alert("عذراً، نفذت الكمية في قسم المالية!");

    card.dataset.stock = currentStock - 1;
    cartData[itemName] = (cartData[itemName] || 0) + 1;
    updateCardUI(card);
    updateCartUI();
}

function updateCartUI() {
    if (!cartItems) return;
    cartItems.innerHTML = ''; 
    const keys = Object.keys(cartData);
    if (keys.length === 0) {
        cartItems.innerHTML = '<li style="text-align:center; padding:10px;">سلة المالية فارغة</li>';
        cartCount.textContent = 0;
        return;
    }
    keys.forEach(name => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${name}</span>
            <div style="display:flex; gap:8px; align-items:center;">
                <button class="qty-btn" onclick="event.stopPropagation(); window.changeQty('${name.replace(/'/g, "\\'")}', -1)">➖</button>
                <span style="font-weight:bold;">${cartData[name]}</span>
                <button class="qty-btn" onclick="event.stopPropagation(); window.changeQty('${name.replace(/'/g, "\\'")}', 1)">➕</button>
            </div>`;
        cartItems.appendChild(li);
    });
    cartCount.textContent = Object.values(cartData).reduce((a, b) => a + b, 0);
}

window.changeQty = function(name, amount) {
    const card = Array.from(document.querySelectorAll('.card')).find(c => {
        const attr = c.getAttribute('onclick') || "";
        return attr.includes(name);
    });
    if (!card) return;
    
    let currentStock = parseInt(card.dataset.stock);
    if (amount > 0 && currentStock <= 0) return alert("المخزون المالي لا يكفي!");
    
    cartData[name] += amount;
    card.dataset.stock = currentStock - amount;
    if (cartData[name] <= 0) delete cartData[name];
    updateCardUI(card);
    updateCartUI();
};

// --- 5. تأكيد الطلب المالي ---
if (checkoutBtn) {
    checkoutBtn.onclick = function(e) {
        e.stopPropagation();
        if (Object.keys(cartData).length === 0) return alert("السلة فارغة!");
        
        const user = JSON.parse(localStorage.getItem('userProfile')) || { name: 'موظف مالي' };
        const dbPath = 'inventory/financial';

        if (confirm("هل تريد تأكيد طلب العهدة المالية؟")) {
            const updates = {};
            const itemsSummary = [];

            for (let itemName in cartData) {
                const qtyOrdered = cartData[itemName];
                const card = Array.from(document.querySelectorAll('.card')).find(c => {
                    const onclickAttr = c.getAttribute('onclick') || "";
                    return onclickAttr.includes(itemName);
                });
                
                if (card) {
                    const newQty = Math.max(0, parseInt(card.dataset.stock));
                    let fName = cleanNameForFirebase(itemName);
                    // الخصم من المسار المالي
                    updates[`/${dbPath}/${fName}/quantity`] = newQty;
                    itemsSummary.push(`${itemName} (${qtyOrdered})`);
                }
            }

            const orderRef = firebase.database().ref('allOrders').push();
            updates[`/allOrders/${orderRef.key}`] = {
                id: orderRef.key,
                senderName: user.name,
                category: "قسم مالي",
                orderDetails: itemsSummary.join(' - '),
                time: new Date().toLocaleString('ar-EG'),
                status: 'pending'
            };

            firebase.database().ref().update(updates)
                .then(() => {
                    alert("تم إرسال طلب العهدة وتحديث المخزن المالي ✅");
                    localStorage.removeItem('cartData'); 
                    location.reload();
                })
                .catch(err => alert("خطأ في الاتصال بالقاعدة: " + err.message));
        }
    };
}

// تشغيل النظام عند التحميل
document.addEventListener('DOMContentLoaded', () => {
    initSystem();
    
    const cartBtn = document.getElementById('cart');
    const closeBtn = document.getElementById('close-cart');

    if(cartBtn && cartDropdown) {
        cartBtn.onclick = (e) => {
            e.stopPropagation();
            const isHidden = cartDropdown.style.display === 'none' || cartDropdown.style.display === '';
            cartDropdown.style.display = isHidden ? 'flex' : 'none';
        };

        if(closeBtn) {
            closeBtn.onclick = (e) => {
                e.stopPropagation();
                cartDropdown.style.display = 'none';
            };
        }

        document.addEventListener('click', (event) => {
            if (!cartDropdown.contains(event.target) && event.target !== cartBtn) {
                cartDropdown.style.display = 'none';
            }
        });

        cartDropdown.onclick = (e) => e.stopPropagation();
    }
});
function sendOrderToFirebase() {
    // 1. جلب بيانات المستخدم من localStorage (تأكدي أن كل مخزن يخزنها بنفس الاسم)
    const user = JSON.parse(localStorage.getItem('userProfile')) || { name: 'مستخدم' };

    // 2. تجميع محتويات السلة (هذا المثال يفترض أن سلتك اسمها cartData)
    const itemsSummary = [];
    for (let itemName in cartData) {
        itemsSummary.push(`${itemName} (${cartData[itemName]})`);
    }

    if (itemsSummary.length === 0) return;

    // 3. إنشاء مفتاح فريد للطلب
    const orderKey = firebase.database().ref('allOrders').push().key;

    // 4. هيكل البيانات "المقدس" (لا تغيري الأسماء لكي يقرأها الأمين صح)
    const orderData = {
        id: orderKey,
        senderName: user.name,           // اسم الشخص اللي طلب
        senderEmail: user.email || "---", // إيميله
        senderRole: user.role || "طالب",  // رتبته (التي تظهر في الكرت)
        senderSpec: user.specialization || "تكنولوجيا تعليم", // تخصصه
        orderDetails: itemsSummary.join(' - '), // الأصناف
        storeType: "مخزن العهدة المستديمة", // !!! غيري هذا الاسم حسب نوع المخزن الحالي !!!
        time: new Date().toLocaleString('ar-EG'),
        status: 'pending', // هامة جداً لظهور الإشعار وصوت الجرس
        timestamp: firebase.database.ServerValue.TIMESTAMP
    };

    // 5. الرفع الفعلي لـ Firebase
    const updates = {};
    updates[`/allOrders/${orderKey}`] = orderData;
    
    // إرسال إشعار إضافي للأمين (ليظهر في قائمة الإشعارات)
    updates[`/adminNotifications/${orderKey}`] = {
        message: `طلب جديد من ${user.name}`,
        time: orderData.time,
        read: false
    };

    return firebase.database().ref().update(updates);
}
// دالة إرسال الطلب في ملف om.js
function confirmOrder() {
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    // جلب بيانات المستخدم كاملة من الـ Profile
    const user = JSON.parse(localStorage.getItem('userProfile')) || { name: 'مستخدم جديد' };

    if (!cartData || Object.keys(cartData).length === 0) {
        Swal.fire('السلة فارغة', 'برجاء إضافة أصناف أولاً', 'warning');
        return;
    }

    Swal.fire({
        title: 'تأكيد الطلب؟',
        text: "سيتم إرسال الأصناف المختارة إلى أمين المخزن",
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'إرسال الآن',
        cancelButtonText: 'تراجع'
    }).then((result) => {
        if (result.isConfirmed) {
            const updates = {};
            const itemsSummary = [];

            for (let itemName in cartData) {
                const qtyOrdered = cartData[itemName];
                itemsSummary.push(`${itemName} (${qtyOrdered})`);
                
                // تحديث المخزون (اختياري حسب منطق صفحتك)
                let fName = cleanNameForFirebase(itemName);
                const card = Array.from(document.querySelectorAll('.card')).find(c => (c.getAttribute('onclick') || "").includes(itemName));
                const newQty = card ? parseInt(card.dataset.stock) : 0;
                updates[`/stock/${fName}/quantity`] = newQty;
            }

            const orderKey = firebase.database().ref('allOrders').push().key;

            // الهيكل الموحد لإرسال البيانات
            const orderData = {
                id: orderKey,
                senderName: user.name,
                senderEmail: user.email || "---",
                senderRole: user.role || "طالب", // الرتبة
                senderSpec: user.specialization || "تكنولوجيا تعليم", // التخصص
                orderDetails: itemsSummary.join(' - '),
                storeType: "مخزن العهدة المستديمة", // نوع المخزن
                time: new Date().toLocaleString('ar-EG'),
                status: 'pending',
                timestamp: firebase.database.ServerValue.TIMESTAMP
            };

            updates[`/allOrders/${orderKey}`] = orderData;
            
            // إرسال الإشعار
            updates[`/adminNotifications/${orderKey}`] = {
                message: `طلب من ${user.name} - المستديمة`,
                time: orderData.time,
                read: false
            };

            firebase.database().ref().update(updates).then(() => {
                Swal.fire('تم الإرسال', 'وصل طلبك للأمين بنجاح', 'success').then(() => {
                    location.reload();
                });
            }).catch(err => Swal.fire('خطأ', err.message, 'error'));
        }
    });
}
function watchMyNotifications() {
    // التأكد من وجود مستخدم مسجل
    const user = JSON.parse(localStorage.getItem('userProfile'));
    if (!user || !user.name) return;

    const badge = document.getElementById('notifBadge');

    // الاستماع لقائمة الإشعارات الخاصة بالمستخدم
    firebase.database().ref(`notifications/${user.name}`).on('value', (snapshot) => {
        const notifications = snapshot.val();
        let unreadCount = 0;

        if (notifications) {
            // تحويل الإشعارات لمصفوفة للتعامل مع آخر إشعار وصل
            const keys = Object.keys(notifications);
            const lastKey = keys[keys.length - 1];
            const lastNotif = notifications[lastKey];

            // حساب الإشعارات غير المقروءة للعداد
            keys.forEach(key => {
                if (!notifications[key].isRead) unreadCount++;
            });

            // إظهار تنبيه SweetAlert إذا كان الإشعار جديداً ولم يظهر من قبل
            if (lastNotif && !lastNotif.isRead && !lastNotif.alertShown) {
                Swal.fire({
                    title: 'تنبيه من الإدارة',
                    text: lastNotif.message,
                    icon: lastNotif.status === 'accepted' ? 'success' : 'error',
                    confirmButtonText: 'حسناً'
                });

                // تحديث الإشعار في الفايربيز بأنه "تم إظهاره" حتى لا يتكرر التنبيه عند تحديث الصفحة
                firebase.database().ref(`notifications/${user.name}/${lastKey}`).update({
                    alertShown: true
                });
            }
        }

        // تحديث العداد (الجرس)
        if (badge) {
            badge.innerText = unreadCount;
            badge.style.display = unreadCount > 0 ? 'flex' : 'none';
        }
    });
}

// تشغيل الدالة فوراً عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    // انتظر ثانية لضمان استقرار اتصال الفايربيز
    setTimeout(watchMyNotifications, 1000);
});
// 1. دالة تشغيل نظام الإشعارات بالكامل
// الدالة النهائية لتشغيل الإشعارات بدون أخطاء
function initNotificationSystem() {
    // جلب بيانات المستخدم من الـ LocalStorage
    const user = JSON.parse(localStorage.getItem('userProfile'));
    if (!user || !user.name) return;

    const badge = document.getElementById('notifBadge');
    const notifList = document.getElementById('notifList');

    // مراقبة قاعدة بيانات Firebase
    firebase.database().ref(`notifications/${user.name}`).on('value', (snapshot) => {
        const data = snapshot.val();
        let unreadCount = 0;
        
        if (notifList) notifList.innerHTML = ''; 

        if (data) {
            // تحويل البيانات لمصفوفة وترتيبها (الأحدث فوق)
            const entries = Object.entries(data).reverse(); 
            
            entries.forEach(([key, notif]) => {
                if (!notif.isRead) unreadCount++;

                // إنشاء عنصر الإشعار في القائمة
                const item = document.createElement('div');
                item.className = `notif-item ${notif.isRead ? '' : 'unread'}`;
                
                // تنسيق بسيط لضمان شكل مناسب
                item.style.padding = "10px";
                item.style.borderBottom = "1px solid #eee";
                item.style.cursor = "pointer";
                item.style.backgroundColor = notif.isRead ? "transparent" : "#f0f7ff";

                // --- التعديل الجوهري هنا ---
                // بنستخدم notif.message عشان نعرض النص مش الكائن
                item.innerHTML = `
                    <div style="font-weight: bold; color: ${notif.status === 'accepted' ? '#1fb16e' : '#d63031'}">
                        ${notif.message} 
                    </div>
                    <small style="color: #888;">${new Date(notif.timestamp).toLocaleTimeString('ar-EG')}</small>
                `;
                
                // تحديث الحالة لـ "مقروء" عند الضغط
                item.onclick = (e) => {
                    e.stopPropagation();
                    firebase.database().ref(`notifications/${user.name}/${key}`).update({ isRead: true });
                };

                notifList.appendChild(item);

                // إظهار تنبيه SweetAlert للإشعارات الجديدة
                if (!notif.isRead && !notif.alertShown) {
                    Swal.fire({
                        title: 'تنبيه جديد',
                        text: notif.message, // تأكدي إنها .message مش notif بس
                        icon: notif.status === 'accepted' ? 'success' : 'error',
                        toast: true,
                        position: 'top-start',
                        showConfirmButton: false,
                        timer: 4000
                    });
                    // تحديث Firebase عشان التنبيه ميظهرش تاني لنفس الإشعار
                    firebase.database().ref(`notifications/${user.name}/${key}`).update({ alertShown: true });
                }
            });
        } else {
            if (notifList) notifList.innerHTML = '<div class="empty-msg" style="padding:15px; text-align:center; color:#999;">لا توجد تنبيهات</div>';
        }

        // تحديث الرقم الأحمر (Badge)
        if (badge) {
            badge.innerText = unreadCount;
            badge.style.display = unreadCount > 0 ? 'flex' : 'none';
        }
    });
}

// تشغيل الدالة عند تحميل الصفحة
window.addEventListener('load', () => {
    setTimeout(initNotificationSystem, 500); 
});

// 2. دالة فتح وإغلاق قائمة الإشعارات (تستدعى من الـ HTML)
function toggleNotifMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('notifMenu');
    if (menu) {
        const isVisible = menu.style.display === 'block';
        menu.style.display = isVisible ? 'none' : 'block';
    }
}


// حفظ تعديلات الملف الشخصي
function saveNewData() {
    const newName = document.getElementById('editNameInput').value;
    const newPass = document.getElementById('editPassInput').value;
    const user = JSON.parse(localStorage.getItem('userProfile'));

    if (!newName.trim()) {
        Swal.fire('خطأ', 'برجاء إدخال الاسم', 'error');
        return;
    }

    // نستخدم الـ UID أو الإيميل المنظف كـ ID في قاعدة البيانات
    const userId = user.uid || user.email.replace(/[.$#[\]]/g, "_"); 

    const updates = {};
    updates['/users/' + userId + '/name'] = newName;
    if (newPass.trim() !== "") {
        updates['/users/' + userId + '/password'] = newPass;
    }

    database.ref().update(updates).then(() => {
        user.name = newName;
        localStorage.setItem('userProfile', JSON.stringify(user));
        loadUserInfo(); 
        closeProfileModal();
        Swal.fire('تم الحفظ', 'تم تحديث بياناتك بنجاح', 'success');
    }).catch(error => Swal.fire('فشل', 'حدث خطأ أثناء التحديث', 'error'));
}
// 4. تشغيل النظام بمجرد تحميل الصفحة بالكامل
window.addEventListener('load', () => {
    // مهلة بسيطة لضمان استقرار الاتصال بـ Firebase
    setTimeout(initNotificationSystem, 500); 
});

// إغلاق قائمة الإشعارات عند الضغط في أي مكان خارجها
document.addEventListener('click', () => {
    const menu = document.getElementById('notifMenu');
    if (menu) menu.style.display = 'none';
});
