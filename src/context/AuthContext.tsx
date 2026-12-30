import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { getLocalTimezone } from '../lib/utils';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function upsertUserProfile(user: User, fallbackName?: string): Promise<UserProfile | null> {
  if (!db) return null;
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);

  const safeDisplayName = (
    user.displayName?.trim() ||
    fallbackName?.trim() ||
    user.email?.split('@')[0] ||
    'Nexus User'
  ).slice(0, 100);

  const safePhoto =
    user.photoURL && /^https?:\/\//.test(user.photoURL) && user.photoURL.length <= 1000
      ? user.photoURL
      : null;

  const safeEmail = (user.email || '').slice(0, 254);
  const timezone = getLocalTimezone().slice(0, 64);

  if (!snap.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      email: safeEmail,
      displayName: safeDisplayName,
      photoURL: safePhoto,
      timezone,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const existing = snap.data() as UserProfile;
    if (
      existing.displayName !== safeDisplayName ||
      existing.photoURL !== safePhoto ||
      existing.timezone !== timezone ||
      existing.email !== safeEmail
    ) {
      await updateDoc(ref, {
        email: safeEmail,
        displayName: safeDisplayName,
        photoURL: safePhoto,
        timezone,
        updatedAt: serverTimestamp(),
      });
    }
  }

  const latest = await getDoc(ref);
  return latest.exists() ? (latest.data() as UserProfile) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    let unsubProfile: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(nextUser);
      if (nextUser) {
        try {
          const p = await upsertUserProfile(nextUser);
          setProfile(p);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
        }
        if (db) {
          unsubProfile = onSnapshot(
            doc(db, 'users', nextUser.uid),
            (snap) => {
              if (snap.exists()) {
                setProfile(snap.data() as UserProfile);
              }
            },
            (err) => {
              console.error('Profile listener error:', err);
            }
          );
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await signInWithPopup(auth, googleProvider);
    await upsertUserProfile(cred.user);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const trimmed = name.trim().slice(0, 100);
    if (trimmed) {
      await updateProfile(cred.user, { displayName: trimmed });
    }
    await upsertUserProfile(cred.user, trimmed);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        configured: isFirebaseConfigured,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
