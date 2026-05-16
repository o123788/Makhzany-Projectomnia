document.getElementById('scrapForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const isConfirmed = confirm("هل تريد تأكيد إرسال بيانات الخردة للمخزن المركزي؟");
    if (!isConfirmed) return;
    const loggedUser = JSON.parse(localStorage.getItem('userProfile')) || {};
    const nameInput = document.getElementById('userName').value;
    const specInput = document.getElementById('userSpec').value;
    const desc = document.getElementById('scrapDesc').value;
    const reason = document.getElementById('damageReason').value;
    const date = document.getElementById('damageDate').value;
    const imageFile = document.getElementById('scrapImage').files[0];
    const reader = new FileReader();
    reader.onload = async function(event) {
        const scrapEntry = {
            senderName: nameInput || loggedUser.name || "مستخدم غير معروف",
            senderMajor: specInput || loggedUser.spec || "تكنولوجيا التعليم",
            orderDetails: `[بلاغ خردة]: ${desc}`, 
            damageReason: reason,
            damageDate: date,
            image: event.target.result || null, 
            status: 'accepted',  
            type: 'scrap', 
            time: new Date().toLocaleString('ar-EG'),
            createdAt: firebase.database.ServerValue.TIMESTAMP
        };
        try {
            await firebase.database().ref('allOrders').push(scrapEntry);
            alert("تم إرسال بلاغ الخردة بنجاح ✅");
            document.getElementById('scrapForm').reset();
        } catch (error) {
            console.error("Firebase Error:", error);
            alert("حدث خطأ في الاتصال، يرجى المحاولة مرة أخرى.");
        }
    };
    if (imageFile) {
        reader.readAsDataURL(imageFile);
    } else {
        alert("من فضلك ارفع صورة الحالة أولاً");
    }
});
function updateTime() {
    const clockElement = document.getElementById('liveClock'); 
    if (clockElement) {
        clockElement.innerText = new Date().toLocaleString('ar-EG');
    }
}
setInterval(updateTime, 1000);
window.onload = function() {
    const loggedUser = JSON.parse(localStorage.getItem('userProfile'));
    if (loggedUser) {
        if(document.getElementById('userName')) document.getElementById('userName').value = loggedUser.name;
        if(document.getElementById('userSpec')) document.getElementById('userSpec').value = loggedUser.spec;
    }
};