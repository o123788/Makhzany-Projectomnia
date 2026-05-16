// --- 1. تحديث الساعة والتاريخ (اليوم، التاريخ، الوقت) ---
function updateClock() {
    const now = new Date();
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const dateStr = now.toLocaleDateString('ar-EG');
    const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const dayStr = days[now.getDay()];
    
    document.getElementById('liveClock').innerHTML = `${dayStr} | ${dateStr} | ${timeStr}`;
}

// --- 2. سحب الإشعارات من الفايربيز (تسمع تلقائياً) ---
function listenToNotifications() {
    const user = JSON.parse(localStorage.getItem('userProfile')) || { name: "أمنية وجيه" };
    const notifRef = window.ref(window.database, `notifications/${user.name}`);

    window.onValue(notifRef, (snapshot) => {
        const data = snapshot.val();
        const list = document.getElementById('notifList');
        const badge = document.getElementById('notifBadge');
        
        if (data) {
            const entries = Object.entries(data).reverse();
            list.innerHTML = "";
            let unread = 0;

            entries.forEach(([key, n]) => {
                if (!n.isRead) unread++;
                list.innerHTML += `
                    <div class="notif-item ${n.isRead ? '' : 'unread'}" onclick="markAsRead('${key}')">
                        <p>${n.message}</p>
                        <small>${new Date(n.timestamp).toLocaleTimeString('ar-EG')}</small>
                    </div>`;
            });

            badge.innerText = unread;
            badge.style.display = unread > 0 ? 'flex' : 'none';
        } else {
            list.innerHTML = "<p style='padding:10px;'>لا توجد إشعارات</p>";
        }
    });
}

// --- 3. تأكيد تسجيل الخروج ---
function confirmLogout() {
    if (confirm("هل أنت متأكد أنك تريد تسجيل الخروج من 'مخزوني'؟")) {
        localStorage.removeItem('isLoggedIn'); // مثال
        window.location.href = "login.html"; // صفحة الدخول
    }
}

// --- 4. التحكم في القوائم المنبثقة ---
function toggleUserModal() {
    const pop = document.getElementById('userPopover');
    pop.style.display = pop.style.display === 'block' ? 'none' : 'block';
}

document.getElementById('notifBtn').onclick = function() {
    const drop = document.getElementById('notifDropdown');
    drop.style.display = drop.style.display === 'flex' ? 'none' : 'flex';
};

// تشغيل كل شيء عند التحميل
window.onload = function() {
    updateClock();
    setInterval(updateClock, 1000);
    listenToNotifications();
    
    // سحب بيانات المستخدم للبروفايل
    const savedUser = JSON.parse(localStorage.getItem('userProfile')) || { name: "أمنية وجيه", spec: "تكنولوجيا التعليم" };
    document.getElementById('popoverName').innerText = savedUser.name;
    document.getElementById('popoverSpec').innerText = savedUser.spec;
};