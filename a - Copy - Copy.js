const db = firebase.database();
const notifSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
let currentUser = JSON.parse(localStorage.getItem('userProfile')) || { name: "أمين مخزن", role: "مسؤول", spec: "إدارة" };
function updateHeader() {
    const navName = document.getElementById('navUserName');
    const shortNameEl = document.getElementById('userNameShort');
    if (navName) navName.innerText = currentUser.name;
    if (shortNameEl) shortNameEl.innerText = currentUser.name.substring(0, 2);
    
    const clockEl = document.getElementById('liveClock');
    if (clockEl) clockEl.innerText = new Date().toLocaleTimeString('ar-EG');
}
function startGlobalListener() {
    const badge = document.getElementById('notifBadge');
    const notifList = document.getElementById('notifList');

    db.ref('allOrders').on('child_added', (snapshot) => {
        const order = snapshot.val();
        if (order && order.status === 'pending') {
            if (badge) {
                let count = parseInt(badge.innerText) || 0;
                badge.innerText = count + 1;
                badge.style.display = 'flex';
            }
            if (notifList) {
                const item = document.createElement('div');
                item.className = 'notif-item';
                item.style = "padding:12px; border-bottom:1px solid #eee; font-size:13px; background:#fffdf5; border-radius:8px; margin-bottom:5px;";
                item.innerHTML = `<strong>${order.senderName}</strong>: طلب جديد 📦`;
                notifList.prepend(item); 
            }
            notifSound.play().catch(() => {});
        }
    });
}
window.viewOrdersData = function(status) {
    navigateTo('detailsView', 'details');
    const container = document.getElementById('dataContent');
    const viewTitle = document.getElementById('viewTitle');
    if(viewTitle) viewTitle.innerText = status === 'pending' ? "الطلبات الواردة" : "سجل العمليات";
    container.innerHTML = '<p style="text-align:center; padding:20px;">جاري تحميل البيانات...</p>';
    db.ref('allOrders').on('value', (snapshot) => {
        container.innerHTML = '';
        let ordersArray = [];
        snapshot.forEach(child => {
            ordersArray.push({ id: child.key, ...child.val() });
        });
        ordersArray.reverse();
        let hasData = false;
        ordersArray.forEach(order => {
            if (order.status === status) {
                hasData = true;
                container.innerHTML += `
                    <div style="background:white; padding:20px; border-radius:15px; margin-bottom:15px;
                     border-right:8px solid ${status === 'pending' ? '#0984e3' : '#b2bec3'}; display:flex;
                      justify-content:space-between; align-items:center; box-shadow:0 4px 10px rgba(0,0,0,0.05);">
                        <div style="flex-grow: 1;">
                            <div style="display:flex; align-items:center; gap:10px; margin-bottom:5px;">
                                <strong style="font-size:17px; color:#2d3436;">${order.senderName}</strong>
                                <span style="background:#dfe6e9; padding:2px 8px; border-radius:5px; font-size:12px;">
                                ${order.spec || 'تكنولوجيا التعليم'}</span>
                            </div>
                            <div style="color:#636e72;">📦 الطلب: <b>${order.orderDetails}</b></div>
                        </div>
                        ${status === 'pending' ? `
                            <div style="display:flex; gap:10px;">
                                <button onclick="updateStatus('${order.id}','accepted')" style="background:#2ecc71;
                                 color:white; border:none; padding:10px 15px; border-radius:8px; cursor:pointer;
                                  font-weight:bold;">قبول</button>
                                <button onclick="updateStatus('${order.id}','rejected')" style="background:#fab1a0;
                                 color: #d63031; border:none; padding:10px 15px; border-radius:8px; cursor:pointer;
                                  font-weight:bold;">رفض</button>
                            </div>
                        ` : `<div style="font-weight:bold; color:${status === 'accepted' ? '#2ecc71' :
                             '#e17055'}">${status === 'accepted' ? '✅ تم القبول' : '❌ تم الرفض'}</div>`}
                    </div>`;
            }
        });
        if (!hasData) container.innerHTML = '<p style="text-align:center; padding:20px; color:#999;">لا توجد بيانات حالياً</p>';
    });
};
window.updateStatus = (id, s) => {
    db.ref('allOrders/' + id).update({ status: s });
};
window.viewStockData = function(folderPath) {
    navigateTo('detailsView', 'details');
    const container = document.getElementById('dataContent');
    db.ref(folderPath).on('value', (snapshot) => {
        let html = '<table style="width:100%; text-align:center; border-collapse:collapse; background:white; border-radius:10px; overflow:hidden;">';
        html += '<tr style="background:#f1f2f6;"><th style="padding:15px;">الصنف</th><th style="padding:15px;">الكمية</th></tr>';
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                html += `<tr style="border-bottom:1px solid #eee;"><td style="padding:12px;">
                ${child.key}</td><td style="padding:12px;"><b>${child.val().quantity || 0}</b></td></tr>`;
            });
        } else {
            html += '<tr><td colspan="2" style="padding:20px;">لا توجد بيانات</td></tr>';
        }
        container.innerHTML = html + '</table>';
    });
};
window.navigateTo = function(id, level) {
    const sections = ['mainDashboard', 'ordersSubMenu', 'inventorySubMenu', 'detailsView'];
    sections.forEach(secId => {
        const el = document.getElementById(secId);
        if (el) el.style.display = 'none';
    });
    const target = document.getElementById(id);
    if (target) target.style.display = (id === 'detailsView') ? 'block' : 'grid';
    const sideDecorators = document.getElementById('sideDecorators');
    if (sideDecorators) {
        sideDecorators.style.display = (id === 'detailsView') ? 'none' : 'block';
    }
    const backBtn = document.getElementById('globalBackBtn');
    if (backBtn) backBtn.style.display = (level === 'main') ? 'none' : 'flex';
};
window.toggleNotifMenu = (e) => {
    e.stopPropagation();
    const m = document.getElementById('notifMenu');
    if (m) m.style.display = (m.style.display === 'block') ? 'none' : 'block';
};
window.toggleUserDropdown = (e) => {
    if (e) e.stopPropagation();
    const modal = document.getElementById('profileModal');
    if (modal) {
        modal.style.display = 'flex';
        document.getElementById('viewName').innerText = currentUser.name;
        document.getElementById('viewEmail').innerText = "admin@storage.com";
        document.getElementById('viewRole').innerText = "أمين مخزن";
        document.getElementById('viewSpec').innerText = "تكنولوجيا التعليم";
    }
};
window.closeProfileModal = () => {
    const modal = document.getElementById('profileModal');
    if (modal) modal.style.display = 'none';
    document.getElementById('profileView').style.display = 'block';
    document.getElementById('profileEdit').style.display = 'none';
};
window.switchToEdit = () => {
    document.getElementById('profileView').style.display = 'none';
    document.getElementById('profileEdit').style.display = 'block';
    document.getElementById('editNameInput').value = currentUser.name;
};
document.addEventListener('DOMContentLoaded', () => {
    updateHeader();
    startGlobalListener();
    setInterval(updateHeader, 1000);
});
window.onclick = (event) => {
    const notif = document.getElementById('notifMenu');
    const modal = document.getElementById('profileModal');
    if (notif) notif.style.display = 'none';
    if (event.target === modal) closeProfileModal();
};
window.showOrdersMenu = () => navigateTo('ordersSubMenu', 'sub');
window.showInventoryMenu = () => navigateTo('inventorySubMenu', 'sub');
window.handleBack = () => {
    const title = document.getElementById('viewTitle')?.innerText || "";
    if (title.includes('مخزن')) navigateTo('inventorySubMenu', 'sub');
    else navigateTo('mainDashboard', 'main');
};
window.toggleUserDropdown = (e) => {
    if (e) e.stopPropagation();
    const modal = document.getElementById('profileModal');
    if (modal) {
        modal.style.display = 'flex';
        document.getElementById('viewName').innerText = currentUser.name || "غير مسجل";
        document.getElementById('viewSpec').innerText = currentUser.spec || "تكنولوجيا التعليم";
        document.getElementById('viewRole').innerText = currentUser.role || "أمين مخزن";
        document.getElementById('viewEmail').innerText = currentUser.email || "admin@storage.com";
    }
};
window.closeProfileModal = () => {
    document.getElementById('profileModal').style.display = 'none';
    // إرجاع الوضع للعرض فقط
    document.getElementById('profileView').style.display = 'block';
    document.getElementById('profileEdit').style.display = 'none';
};
window.switchToEdit = () => {
    document.getElementById('profileView').style.display = 'none';
    document.getElementById('profileEdit').style.display = 'block';
    document.getElementById('editNameInput').value = currentUser.name;
};
window.saveNewData = () => {
    const newName = document.getElementById('editNameInput').value;
    const newPass = document.getElementById('editPassInput').value;

    if (newName.trim() !== "") {
        currentUser.name = newName;
        if (newPass.trim() !== "") {
            currentUser.password = newPass;
        }
        localStorage.setItem('userProfile', JSON.stringify(currentUser));
        if (typeof updateHeader === "function") updateHeader();
        alert("تم الحفظ بنجاح ✅");
        closeProfileModal();
    } else {
        alert("يرجى كتابة الاسم");
    }
};
window.onclick = (event) => {
    const modal = document.getElementById('profileModal');
    const notif = document.getElementById('notifMenu');
    if (event.target === modal) {
        closeProfileModal();
    }
    if (notif && notif.style.display === 'block') {
        notif.style.display = 'none';
    }
};
function showToast(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
        background: #0984e3; color: white; padding: 15px 30px;
        border-radius: 50px; z-index: 10000; box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        font-weight: bold; transition: all 0.5s ease;
    `;
    toast.innerText = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}
async function ameenApproveOrder(orderId, orderData) {
    try {
        const orderRef = window.ref(window.database, `allOrders/${orderId}`);
        await window.update(orderRef, {
            status: "accepted", 
            time: new Date().toLocaleString('ar-EG')
        });
        const presidentName = "أمنية وجيه"; 
        const notifRef = window.ref(window.database, `notifications/${presidentName}`);
        await window.push(notifRef, {
            message: `✅ وافق الأمين على طلب: ${orderData.itemName || 'صنف جديد'}`,
            timestamp: Date.now(),
            isRead: false
        });
        alert("تمت الموافقة وإرسال إشعار للرئيس ✅");
    } catch (error) {
        console.error("خطأ:", error);
    }
}