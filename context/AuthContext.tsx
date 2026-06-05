"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/utils/firebase";
import { doc, getDoc, onSnapshot } from "firebase/firestore";

interface AuthContextType {
  currentUser: User | null;
  userData: any | null;
  isAdmin: boolean;
  approvalStatus: string | null;
  isApproved: boolean;
  loading: boolean;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  userData: null,
  isAdmin: false,
  approvalStatus: null,
  isApproved: true,
  loading: true,
  refreshUserData: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data());
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  useEffect(() => {
    let unsubscribeDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      // Clean up previous user data listener if any
      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = null;
      }

      setCurrentUser(user);

      if (user) {
        // Setup a real-time listener for user data
        const userDocRef = doc(db, "users", user.uid);
        unsubscribeDoc = onSnapshot(
          userDocRef, 
          (doc) => {
            if (doc.exists()) {
              setUserData(doc.data());
            } else {
              setUserData(null);
            }
            setLoading(false);
          },
          (error) => {
            console.error("AuthContext sync check (silenced):", error);
            // On permission error or missing doc, don't crash, just stop loading
            setUserData(null);
            setLoading(false);
          }
        );
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  const refreshUserData = async () => {
    if (currentUser) {
      await fetchUserData(currentUser.uid);
    }
  };

  const isAdmin = userData?.role === "admin" || userData?.isAdmin === true;
  const approvalStatus = userData?.approvalStatus ?? null;
  const isApproved = isAdmin || approvalStatus === "approved" || !approvalStatus;

  return (
    <AuthContext.Provider value={{ currentUser, userData, isAdmin, approvalStatus, isApproved, loading, refreshUserData }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
