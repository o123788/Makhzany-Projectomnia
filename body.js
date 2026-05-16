const firebaseConfig = {
    apiKey: "AIzaSyCCBoPAu7KHEoCHnP7xyi9GjCXr5A2-APc",
    authDomain: "storesystem-1c91e.firebaseapp.com",
    databaseURL: "https://storesystem-1c91e-default-rtdb.firebaseio.com",
    projectId: "storesystem-1c91e",
    storageBucket: "storesystem-1c91e.firebasestorage.app",
    messagingSenderId: "935876936635",
    appId: "1:935876936635:web:44b90cdd2840a1b68efa9e"
};
if (!firebase.apps.length) { firebase.initializeApp(firebaseConfig); }
const database = firebase.database();
function openChat() {
    document.getElementById('chatOverlay').style.display = 'flex';
    document.getElementById('notif-dot').style.display = 'none';
    loadMessages();}
function closeChat() { document.getElementById('chatOverlay').style.display = 'none'; }
function sendMsg() {
    const input = document.getElementById('userInput');
    const text = input.value.trim();
    if (!text) return;
    const user = JSON.parse(localStorage.getItem('userProfile')) || { name: "مستخدم", spec: "عام" };
    const msgData = {
        sender: user.name,
        spec: user.spec,
        text: text,
        role: 'user',
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        timestamp: firebase.database.ServerValue.TIMESTAMP };
    database.ref('chats').push(msgData)
    .then(() => {
        console.log("تم إرسال الرسالة بنجاح");
        database.ref('admin_notifications/status/unreadCount').transaction((currentCount) => {
            return (currentCount || 0) + 1;  });
        input.value = ""; 
    })
    .catch((error) => {
        console.error("خطأ في الإرسال: ", error);
        alert("فشل الإرسال، تأكدي من الاتصال بالإنترنت.");});}
document.getElementById('userInput').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        sendMsg();   }});
function loadMessages() {
    const chatContent = document.getElementById('chatContent');
    database.ref('chats').on('value', (snapshot) => {
        chatContent.innerHTML = "";
        snapshot.forEach(child => {
            const data = child.val();
            const msgDiv = document.createElement('div');
            msgDiv.className = `msg ${data.role === 'user' ? 'user' : 'admin'}`;
            msgDiv.innerHTML = `<div>${data.text}</div><small style="font-size:8px; opacity:0.7;">${data.time}</small>`;
            chatContent.appendChild(msgDiv);
        });
        chatContent.scrollTop = chatContent.scrollHeight;
    });}
database.ref('user_notifications/status').on('value', (snap) => {
    if (snap.val()?.hasReply) document.getElementById('notif-dot').style.display = 'block';});
import { getDatabase, ref, push, set } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";
window.sendMsg = function() {
    const input = document.getElementById('userInput');
    const msgText = input.value.trim();
    if (msgText !== "") {
        const userChatRef = ref(db, `chats/${userName}`); 
        const newMessageRef = push(userChatRef);
        set(newMessageRef, {
            sender: userName,
            message: msgText,
            time: new Date().toLocaleTimeString()
        }).then(() => {
            input.value = "";   });}};