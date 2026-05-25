import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyARNsSRI1KX7SI2DiPvM_jsRBRWyPBUVK0",
  authDomain: "sepsis-predict-2026.firebaseapp.com",
  projectId: "sepsis-predict-2026",
  storageBucket: "sepsis-predict-2026.firebasestorage.app",
  messagingSenderId: "195121135356",
  appId: "1:195121135356:web:f856da2414909b65b06179"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
