// الإعدادات الأساسية للعناصر
const container = document.getElementById('container');
const registerBtn = document.getElementById('register');
const loginBtn = document.getElementById('login');
const signUpAction = document.getElementById('btn-signup-action');
const signInAction = document.getElementById('btn-signin-action');

// الأكواد السرية للرتب (تم إضافة رتبة الرئيس هنا)
const SECRET_CODES = {
    manager: "123",
    dean: "456",
    storekeeper: "789", // كود أمين المخزن
    president: "111"    // الكود السري الخاص بالرئيس
};

// 1. التبديل بين اللوحات (أنيميشن)
registerBtn.addEventListener('click', () => container.classList.add("active"));
loginBtn.addEventListener('click', () => container.classList.remove("active"));

// 2. كود الساين أب (Sign Up) - المرحلة الأولى
signUpAction.onclick = () => {
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const pass = document.getElementById('signup-pass').value;
    const role = document.getElementById('user-role').value;
    const secretInput = document.getElementById('secret-code').value;
    // السطر ده مهم جداً: تأكدي إن ID الخانة هو 'specialization'
    const spec = document.getElementById('specialization') ? document.getElementById('specialization').value : '---';

    if (!name || !email || !pass || !role) {
        alert("من فضلك أكمل كافة البيانات المطلوبة!");
        return;
    }

    if (role !== 'user' && secretInput !== SECRET_CODES[role]) {
        alert("عذراً، الكود السري لهذه الرتبة غير صحيح!");
        return;
    }

    if (confirm(`هل تريد تأكيد وحفظ هذه البيانات؟\nالاسم: ${name}\nالرتبة: ${role}`)) {
        // بنضيف التخصص (spec) جوه الأوبجكت هنا
        const userData = { name, email, pass, role, spec: spec }; 
        
        localStorage.setItem(email, JSON.stringify(userData));
        localStorage.setItem('rememberedUser', JSON.stringify({email, pass}));

        alert("تم إنشاء الحساب!");
        container.classList.remove("active");
    }
};

// 3. كود الساين إن (Sign In) - المرحلة الثانية
signInAction.onclick = () => {
    const emailIn = document.getElementById('signin-email').value;
    const passIn = document.getElementById('signin-pass').value;

    // جلب البيانات المخزنة بالإيميل
    const savedData = JSON.parse(localStorage.getItem(emailIn));

    if (savedData && emailIn === savedData.email && passIn === savedData.pass) {
        
        // رسالة التأكيد
        if (confirm(`مرحباً ${savedData.name}، هل تريد تسجيل الدخول باستخدام البيانات المحفوظة؟`)) {
            
            // حفظ بيانات الجلسة عشان الصفحات التانية تعرض الاسم (userProfile)
            localStorage.setItem('userProfile', JSON.stringify(savedData));

            alert("تم تسجيل الدخول بنجاح! جاري تحويلك...");

            // --- التوجيه بناءً على الرتب والصفحات ---
      // --- التوجيه المحدث بناءً على طلبك ---
if (savedData.role === 'president') {
    // صفحة الرئيس
    window.location.href = "a - Copy - Copy - Copy.html"; 
} 
else if (savedData.role === 'manager' || savedData.role === 'dean') {
    // صفحة الوكيل والعميد (مربوطين بنفس الملف)
    window.location.href = "wak.html"; 
} 
else if (savedData.role === 'storekeeper') {
    // صفحة الأمين المحدثة
    window.location.href = "a - Copy - Copy.html"; 
} 
else if (savedData.role === 'user') {
    // صفحة المستهلك
    window.location.href = "index2.html"; 
} 
else {
    alert("تم تسجيل الدخول بنجاح، ولكن لم يتم تحديد صفحة مخصصة لرتبتك.");
}
        }
    } else {
        alert("خطأ: الإيميل أو الباسورد غير صحيح! تأكد من البيانات التي سجلت بها.");
    }
};

// 4. كود عند فتح الصفحة (الاسترجاع التلقائي)
window.onload = () => {
    // فتح الساين أب أول ما الصفحة تفتح
    container.classList.add("active");

    const remembered = JSON.parse(localStorage.getItem('rememberedUser'));
    if (remembered) {
        // سؤال المستخدم لو حابب يحط بياناته القديمة تلقائي
        if (confirm("تم العثور على بيانات محفوظة، هل تريد وضعها في خانات الدخول؟")) {
            container.classList.remove("active"); // نوديه للـ Sign In
            document.getElementById('signin-email').value = remembered.email;
            document.getElementById('signin-pass').value = remembered.pass;
        }
    }
};

// وظيفة تغيير الأدوار (إظهار/إخفاء الكود السري)
function handleRoleChange() {
    const role = document.getElementById('user-role').value;
    const secretField = document.getElementById('secret-code');
    const specField = document.getElementById('specialization');

    if(specField) specField.style.display = (role === 'user') ? 'block' : 'none';
    if(secretField) secretField.style.display = (role !== 'user' && role !== '') ? 'block' : 'none';
}
function openProjectModal() {
    const modal = document.getElementById('projectModal');
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden'; 
    }
}

function closeProjectModal() {
    const modal = document.getElementById('projectModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto'; 
    }
}

// غلق النافذة عند الضغط خارجها
window.onclick = function(event) {
    const modal = document.getElementById('projectModal');
    if (event.target == modal) {
        closeProjectModal();
    }
}

