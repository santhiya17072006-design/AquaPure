
import { initializeApp } from "firebase/app";

import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
  query,
  where,
  onSnapshot
} from "firebase/firestore";

import {
  getAuth,
  signInAnonymously
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDxsKcYcoU0QzsdsG-0VqdpTqotros9hqU",
  authDomain: "aquapure-9c517.firebaseapp.com",
  projectId: "aquapure-9c517",
  storageBucket: "aquapure-9c517.firebasestorage.app",
  messagingSenderId: "956534037028",
  appId: "1:956534037028:web:34ed4765bee80fdea896b1"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export async function signInUser() {
  if (auth.currentUser) {
    return auth.currentUser;
  }

  const result = await signInAnonymously(auth);
  return result.user;
}

export async function saveOrder(order) {
  const user = await signInUser();

  const docRef = await addDoc(collection(db, "orders"), {
    ...order,
    uid: user.uid,
    createdAt: serverTimestamp()
  });

  return docRef.id;
}

export async function listenToOrders(callback, onError) {
  const user = await signInUser();

  const ordersQuery = query(
    collection(db, "orders"),
    where("uid", "==", user.uid)
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const firebaseOrders = snapshot.docs.map((item) => ({
        ...item.data(),
        firebaseId: item.id
      }));

      firebaseOrders.sort((a, b) => {
        const timeA = a.createdAt?.toMillis?.() || 0;
        const timeB = b.createdAt?.toMillis?.() || 0;
        return timeB - timeA;
      });

      callback(firebaseOrders);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function cancelOrder(firebaseId) {
  const user = await signInUser();

  if (!user) {
    throw new Error("Please sign in before cancelling.");
  }

  await updateDoc(doc(db, "orders", firebaseId), {
    status: "Cancelled",
    cancelledAt: serverTimestamp()
  });
}

export async function saveServiceRequest(request) {
  const user = await signInUser();

  const docRef = await addDoc(collection(db, "serviceRequests"), {
    ...request,
    uid: user.uid,
    status: "Pending",
    createdAt: serverTimestamp()
  });

  return docRef.id;
}

export { db, auth };
