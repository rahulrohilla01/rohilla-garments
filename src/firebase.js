import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyDXkXGukmWulwNikCTteR7ImUhFl-CulF4',
  authDomain: 'rohilla---store.firebaseapp.com',
  projectId: 'rohilla---store',
  storageBucket: 'rohilla---store.firebasestorage.app',
  messagingSenderId: '473644887176',
  appId: '1:473644887176:web:95119be1b361ba5a10833d',
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
export const db = getFirestore(app)