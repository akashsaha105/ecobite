// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyCDsHf_ki-46YdZwtim4JzoURVjM4MiMgo",
    authDomain: "adora-ce9d4.firebaseapp.com",
    projectId: "adora-ce9d4",
    storageBucket: "adora-ce9d4.firebasestorage.app",
    messagingSenderId: "370526373301",
    appId: "1:370526373301:web:67cc9128c32b33ad2a45fc",
    measurementId: "G-XCZ3EZ5S89"
};

// Initialize Firebase

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

 const db = getFirestore(app);
 const auth = getAuth(app);


 export {app,auth ,db}