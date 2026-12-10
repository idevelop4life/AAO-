/* Firebase connection. These values are public by design; security comes from firestore.rules. */
self.SITE_CONFIG = {
  firebase: {
    apiKey: "AIzaSyA3koDeC2XMSgkpz_zuJamd9orGBNczD2s",
    authDomain: "aao---project.firebaseapp.com",
    projectId: "aao---project",
    storageBucket: "aao---project.firebasestorage.app",
    messagingSenderId: "520379516900",
    appId: "1:520379516900:web:1ad1744dd90ca23773a9f1"
  },
  /* Phone notifications: paste the "Web Push certificates" public key from Firebase here
     (Project settings > Cloud Messaging). It's a public key, safe to share. Leave empty to keep them off. */
  vapidKey: ""
};
