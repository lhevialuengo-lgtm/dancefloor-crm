import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCzjkD2-OHlLygondeLibRNncaqqhnBA4g",
  authDomain: "dancefloor-crm.firebaseapp.com",
  projectId: "dancefloor-crm",
  storageBucket: "dancefloor-crm.firebasestorage.app",
  messagingSenderId: "1019518892653",
  appId: "1:1019518892653:web:502aa24de22a578a151d64"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
