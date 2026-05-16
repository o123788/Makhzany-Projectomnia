document.addEventListener("DOMContentLoaded", function () {
    let userData = JSON.parse(localStorage.getItem("userProfile"));
    if (!userData) {
        window.location.href = "login.html";
        return;
    }
    let userNameEl = document.getElementById("userName");
    let username = userData.name || "مستخدم";
    let prefix = "";
    if (userData.role === "dean" || userData.role === "manager") {
        prefix = "د. ";
    } else if (userData.role === "storekeeper") {
        prefix = "أ. ";
    }
    if (userNameEl) {
        userNameEl.innerText = prefix + username;
    }
    let img = document.getElementById("profileImg");
    let upload = document.getElementById("upload-photo");
    if (img && upload) {
        let savedImg = localStorage.getItem("profileImg");
        if (savedImg) img.src = savedImg;
        img.onclick = () => upload.click();
        upload.onchange = function () {
            let file = this.files[0];
            if (!file) return;
            let reader = new FileReader();
            reader.onload = function (e) {
                img.src = e.target.result;
                localStorage.setItem("profileImg", e.target.result);
            };
            reader.readAsDataURL(file);
        };
    }
    let logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.onclick = function () {
            localStorage.removeItem("userProfile"); // نحذف المستخدم بس
            window.location.href = "login.html";
        };
    }
    let requests = [];
    let chartInstance = null;
    firebase.database().ref('allOrders').on('value', (snapshot) => {
        const data = snapshot.val();
        requests = [];

        let chartCounts = {
            "مخزن المستهلك": 0,
            "مخزن المستديم": 0,
            "المخزن المالي": 0
        };
        if (data) {
            Object.values(data).forEach(order => {
                let text = (order.orderDetails || "").toLowerCase();
                let store = (order.store || "").toLowerCase();
                if (
                    store === "مستهلك" ||
                    text.includes("قلم") ||
                    text.includes("ورق") ||
                    text.includes("ملفات")
                ) {
                    chartCounts["مخزن المستهلك"]++;
                }
                else if (
                    store === "مستديم" ||
                    text.includes("كمبيوتر") ||
                    text.includes("طابعه") ||
                    text.includes("كابل")
                ) {
                    chartCounts["مخزن المستديم"]++;
                }
                else if (
                    store.includes("مالي") ||
                    text.includes("شهاده") ||
                    text.includes("طوابع") ||
                    text.includes("ايفاده")
                ) {
                    chartCounts["المخزن المالي"]++;
                }

                requests.push({
                    date: order.createdAt || new Date().toISOString(),
                    status: order.status || "pending"
                });
            });
        }
        renderStats();
        renderChart(chartCounts);
    });
    function renderChart(counts) {

        const ctx = document.getElementById('myChart');
        if (!ctx) return;
        if (chartInstance) chartInstance.destroy();
        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: Object.keys(counts),
                datasets: [{
                    label: 'عدد الطلبات',
                    data: Object.values(counts),
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.85)',
                        'rgba(16, 185, 129, 0.85)',
                        'rgba(245, 158, 11, 0.85)'
                    ],
                    borderRadius: 12
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
    function renderStats() {

        const now = new Date();

        let today = 0, week = 0, month = 0;
        let pending = 0, completed = 0, rejected = 0;
        requests.forEach(r => {
            const d = new Date(r.date);
            if (d.toDateString() === now.toDateString()) today++;
            const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
            if (diffDays <= 7) week++;
            if (
                d.getMonth() === now.getMonth() &&
                d.getFullYear() === now.getFullYear()
            ) {
                month++;
            }
            if (r.status === "completed") completed++;
            else if (r.status === "rejected") rejected++;
            else pending++;
        });
        document.getElementById("total").innerText = requests.length;
        document.getElementById("today").innerText = today;
        document.getElementById("week").innerText = week;
        document.getElementById("month").innerText = month;

        document.getElementById("pending").innerText = pending;
        document.getElementById("completed").innerText = completed;
        document.getElementById("rejected").innerText = rejected;
    }
});