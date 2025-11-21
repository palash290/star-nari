importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging-compat.js');

firebase.initializeApp({
    apiKey: "AIzaSyBvCHtX9NEPuy0xv_XMmeFCZwEP3-eY8ow",
    authDomain: "starnari.firebaseapp.com",
    projectId: "starnari",
    storageBucket: "starnari.firebasestorage.app",
    messagingSenderId: "62691938217",
    appId: "1:62691938217:web:abc7cfef8197acaad13eb8",
    measurementId: "G-HVVK0BHS3G",
    vapidKey: 'BHfbUc8KNBPUSGuo4LsyJOI0S4Wt1VUgJPitfDEV4gAputXhtDa_OGKUsj38amOHpoZRlVOfexdkTWsFa6BpbJw'
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
    console.log('Received background message ', payload);

    const notificationTitle = payload.notification?.title || 'No Title';
    const notificationOptions = {
        // title: payload.notification?.title || 'No Title',
        body: payload.notification?.body || 'No Body',
        icon: payload.notification?.icon || '/firebase-logo.png'
    };
    console.log('Attempting to show notification:', notificationTitle, notificationOptions);

    self.registration.showNotification(notificationTitle, notificationOptions);

});

console.log("service worker", messaging);