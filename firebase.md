# Firebase Integration Step-by-Step Guide

This document outlines the step-by-step process and logic for implementing Firebase Authentication, Firestore, and Storage into the Entugga Safaris application.

## 1. Firebase Project Requirements
Before implementing the code, the following details must be obtained from the Firebase Console to ensure effective integration.

### Firebase Configuration Details Needed:
You will need to create a new web app in your Firebase project and copy the `firebaseConfig` object. Keep these values secure.

- `apiKey`: Your Firebase API Key.
- `authDomain`: e.g., `entugga-safaris.firebaseapp.com`.
- `projectId`: Your Firebase Project ID.
- `storageBucket`: e.g., `entugga-safaris.firebasestorage.app`.
- `messagingSenderId`: Your messaging sender ID.
- `appId`: Your Firebase App ID.

### Where to set these up:
Create a `.env.local` file at the root of the project (`d:\Entugga Safaris\entugga\.env.local`) and add the following variables:
```env
NEXT_PUBLIC_FIREBASE_API_KEY="your_api_key_here"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your_auth_domain_here"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your_project_id_here"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your_storage_bucket_here"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your_sender_id_here"
NEXT_PUBLIC_FIREBASE_APP_ID="your_app_id_here"
```

---

## 2. Authentication Implementation Logic

### Step 2.1: Initialize Firebase App & Auth
**Where to integrate:** `utils/firebase.ts` (or `lib/firebase.ts`)
- Instantiate the Firebase App using the configuration variables.
- Initialize the Firebase Auth service using `getAuth(app)`.
- Export the `auth` instance to be used across the application.

### Step 2.2: Authentication Hook & Context
**Where to integrate:** `context/AuthContext.tsx`
- Create a React Context to manage global user state.
- Use Firebase's `onAuthStateChanged` listener inside a `useEffect` to monitor whether a user is logged in or logged out.
- Provide the `currentUser` and loading state to the rest of the application.

### Step 2.3: Login & Signup Components
**Where to integrate:** `components/auth/LoginForm.tsx` & `components/auth/SignupForm.tsx`
- Implement form UI capturing email and password.
- Wire up Firebase Auth functions: `signInWithEmailAndPassword` for login, and `createUserWithEmailAndPassword` for signup.
- Handle authentication errors (e.g., wrong password, user not found) and display them in the UI.

### Step 2.4: Protected Routes
**Where to integrate:** Layout components or Route Guards (e.g., `components/ProtectedRoute.tsx`)
- Read the user state from the `AuthContext`.
- If the user is not authenticated and attempts to access a protected page (like the dashboard), redirect them to the login page using Next.js `useRouter`.

---

## 3. Firestore (Database) Implementation Logic

### Step 3.1: Initialize Firestore
**Where to integrate:** `utils/firebase.ts`
- Initialize Firestore using `getFirestore(app)` and export the `db` instance.

### Step 3.2: Creating User Profiles (Post-Signup)
**Where to integrate:** `components/auth/SignupForm.tsx` (or a dedicated user service)
- After a successful `createUserWithEmailAndPassword` call, intercept the returned `user.uid`.
- Create a document in Firestore under a `users` collection with the doc ID matching the `uid` using `setDoc`.
- Store user details such as name, email, role, and account creation timestamp.

### Step 3.3: Data Operations (CRUD)
**Where to integrate:** Specific service files (e.g., `services/itineraryService.ts`)
- **Create**: Use `addDoc` to add new itineraries or bookings to their respective collections.
- **Read**: Use `getDocs` or `onSnapshot` (for real-time updates) to fetch tracking safaris or user itineraries.
- **Update**: Use `updateDoc` to modify fields (e.g., updating a safari's status to 'Completed').
- **Delete**: Use `deleteDoc` to remove records.

---

## 4. Firebase Storage Implementation Logic

### Step 4.1: Initialize Storage
**Where to integrate:** `utils/firebase.ts`
- Initialize Storage using `getStorage(app)` and export the `storage` instance.

### Step 4.2: File Upload Service
**Where to integrate:** `services/storageService.ts`
- Create utility functions to handle file uploads (e.g., uploading user avatars or itinerary PDF attachments).
- Logic involves creating a reference `ref(storage, 'path/to/file')`, calling `uploadBytesResumable`, and finally fetching the download URL using `getDownloadURL`.

### Step 4.3: Integrating Uploads with Firestore
- Once a file is successfully uploaded to Firebase Storage and the download URL is retrieved, update the corresponding Firestore document with this URL to display images or provide document links in the UI.
