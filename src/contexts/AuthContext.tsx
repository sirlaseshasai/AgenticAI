import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  FIELD_LIMITS,
  type UserPrivateInfo,
  type UserProfile,
  type YearOfStudy,
} from '../types/campus';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  authReady: boolean;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  saveStudentProfile: (input: {
    displayName: string;
    department: string;
    yearOfStudy: YearOfStudy;
    skills: string[];
    rollNumber?: string;
    phone?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadOrBootstrapProfile = useCallback(async (firebaseUser: User) => {
    const profileRef = doc(db, 'users', firebaseUser.uid);
    const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'contact');

    let existingProfile: UserProfile | null = null;
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        existingProfile = snap.data() as UserProfile;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
    }

    if (!existingProfile && firebaseUser.emailVerified) {
      const safeName = clampString(
        firebaseUser.displayName || 'AU Student',
        FIELD_LIMITS.displayName.max,
      );
      const safeValidName =
        safeName.length >= FIELD_LIMITS.displayName.min
          ? safeName
          : 'AU Student';

      const newProfile = {
        uid: firebaseUser.uid,
        displayName: safeValidName,
        department: 'Computer Science & Systems Engineering',
        yearOfStudy: '3rd Year' as YearOfStudy,
        skills: ['Web Development'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(profileRef, newProfile);
        const createdSnap = await getDoc(profileRef);
        if (createdSnap.exists()) {
          existingProfile = createdSnap.data() as UserProfile;
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `users/${firebaseUser.uid}`,
        );
      }
    }

    setProfile(existingProfile);

    try {
      const privSnap = await getDoc(privateRef);
      if (privSnap.exists()) {
        setPrivateInfo(privSnap.data() as UserPrivateInfo);
      } else if (firebaseUser.emailVerified && firebaseUser.email) {
        const newPrivate = {
          uid: firebaseUser.uid,
          email: clampString(firebaseUser.email, 160),
          rollNumber: '',
          phone: '',
          updatedAt: serverTimestamp(),
        };
        await setDoc(privateRef, newPrivate);
        const createdPriv = await getDoc(privateRef);
        if (createdPriv.exists()) {
          setPrivateInfo(createdPriv.data() as UserPrivateInfo);
        }
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `users/${firebaseUser.uid}/private/contact`,
      );
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await loadOrBootstrapProfile(nextUser);
        } catch (err) {
          console.error(err);
        }
      } else {
        setProfile(null);
        setPrivateInfo(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadOrBootstrapProfile]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in right now.';
      setAuthError(message);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOutUser();
      setProfile(null);
      setPrivateInfo(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign out right now.';
      setAuthError(message);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const saveStudentProfile = useCallback(
    async (input: {
      displayName: string;
      department: string;
      yearOfStudy: YearOfStudy;
      skills: string[];
      rollNumber?: string;
      phone?: string;
    }) => {
      if (!user) return;
      const profileRef = doc(db, 'users', user.uid);
      const privateRef = doc(db, 'users', user.uid, 'private', 'contact');

      const sanitizedSkills = input.skills
        .map((s) => clampString(s, 40))
        .filter((s) => s.length >= 1)
        .slice(0, 8);

      const safeDisplayName = clampString(
        input.displayName,
        FIELD_LIMITS.displayName.max,
      );
      const safeDept = clampString(
        input.department,
        FIELD_LIMITS.department.max,
      );

      try {
        await updateDoc(profileRef, {
          displayName: safeDisplayName,
          department: safeDept,
          yearOfStudy: input.yearOfStudy,
          skills: sanitizedSkills,
          updatedAt: serverTimestamp(),
        });
        const refreshed = await getDoc(profileRef);
        if (refreshed.exists()) {
          setProfile(refreshed.data() as UserProfile);
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `users/${user.uid}`,
        );
      }

      if (user.email) {
        try {
          await updateDoc(privateRef, {
            email: clampString(user.email, 160),
            rollNumber: clampString(input.rollNumber || '', 32),
            phone: clampString(input.phone || '', 24),
            updatedAt: serverTimestamp(),
          });
          const refreshedPriv = await getDoc(privateRef);
          if (refreshedPriv.exists()) {
            setPrivateInfo(refreshedPriv.data() as UserPrivateInfo);
          }
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `users/${user.uid}/private/contact`,
          );
        }
      }
    },
    [user],
  );

  const isAdmin = Boolean(
    user?.emailVerified &&
      user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        privateInfo,
        authReady,
        isAdmin,
        authBusy,
        authError,
        signIn,
        signOut,
        saveStudentProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
