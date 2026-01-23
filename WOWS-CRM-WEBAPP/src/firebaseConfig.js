// src/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyANjGqBuw752NsOAslYauuc7ZxpnE7KXp8",
  authDomain: "chuafile.firebaseapp.com",
  projectId: "chuafile",
  storageBucket: "chuafile.firebasestorage.app",
  messagingSenderId: "837784306554",
  appId: "1:837784306554:web:0b10f785f9b28bf9d24cc3",
  measurementId: "G-D18NCH7E1H"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// ✅ Export storage để dùng trong app
export const storage = getStorage(app);

export default app;
