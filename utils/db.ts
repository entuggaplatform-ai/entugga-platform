import { db } from './firebase';
import { collection, doc, setDoc, getDoc, getDocs, deleteDoc } from 'firebase/firestore';

export const itineraryDB = {
    /**
     * Saves a single itinerary to Firestore
     */
    async save(itinerary: any): Promise<void> {
        try {
            // Check for large document size (roughly)
            const jsonString = JSON.stringify(itinerary);
            const sizeInBytes = new TextEncoder().encode(jsonString).length;
            
            if (sizeInBytes > 1000000) {
                console.warn(`Warning: Itinerary document size is ${sizeInBytes} bytes, which is close to or exceeds the 1MB Firestore limit.`);
            }
            
            await setDoc(doc(db, "itineraries", itinerary.id), itinerary);
        } catch (e) {
            console.error("Error saving itinerary to Firestore", e);
            throw e;
        }
    },

    /**
     * Gets a single itinerary by ID from Firestore
     */
    async get(id: string): Promise<any> {
        try {
            const docSnap = await getDoc(doc(db, "itineraries", id));
            return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
        } catch (e) {
            console.error("Error getting itinerary from Firestore", e);
            throw e;
        }
    },

    /**
     * Gets all stored itineraries from Firestore
     */
    async getAll(): Promise<any[]> {
        try {
            const querySnapshot = await getDocs(collection(db, "itineraries"));
            return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error getting all itineraries from Firestore", e);
            throw e;
        }
    },

    /**
     * Deletes an itinerary by ID from Firestore
     */
    async delete(id: string): Promise<void> {
        try {
            await deleteDoc(doc(db, "itineraries", id));
        } catch (e) {
            console.error("Error deleting itinerary from Firestore", e);
            throw e;
        }
    }
};

export const userDB = {
    /**
     * Saves user-specific app data (properties, libraries, etc.)
     */
    async saveAppData(uid: string, data: any): Promise<void> {
        try {
            const userRef = doc(db, "users", uid, "appData", "global");
            await setDoc(userRef, data, { merge: true });
        } catch (e) {
            console.error("Error saving user app data", e);
            throw e;
        }
    },

    /**
     * Gets user-specific app data
     */
    async getAppData(uid: string): Promise<any> {
        try {
            const userRef = doc(db, "users", uid, "appData", "global");
            const snap = await getDoc(userRef);
            return snap.exists() ? snap.data() : null;
        } catch (e) {
            console.error("Error getting user app data", e);
            throw e;
        }
    },

    /**
     * Tracked trips management
     */
    async saveTrackedTrips(uid: string, trips: any[]): Promise<void> {
        try {
            const ref = doc(db, "users", uid, "appData", "tracking");
            await setDoc(ref, { trackedTrips: trips }, { merge: true });
        } catch (e) {
            console.error("Error saving tracked trips", e);
            throw e;
        }
    },

    async getTrackedTrips(uid: string): Promise<any[]> {
        try {
            const ref = doc(db, "users", uid, "appData", "tracking");
            const snap = await getDoc(ref);
            return snap.exists() ? (snap.data().trackedTrips || []) : [];
        } catch (e) {
            console.error("Error getting tracked trips", e);
            throw e;
        }
    }
};

export const emailDB = {
    /**
     * Saves a tracked email to Firestore
     */
    async save(email: any): Promise<void> {
        try {
            const id = email.id ? String(email.id) : doc(collection(db, "emails")).id;
            await setDoc(doc(db, "emails", id), { ...email, id });
        } catch (e) {
            console.error("Error saving email to Firestore", e);
            throw e;
        }
    },

    /**
     * Gets all tracked emails from Firestore
     */
    async getAll(): Promise<any[]> {
        try {
            const querySnapshot = await getDocs(collection(db, "emails"));
            return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error getting all emails from Firestore", e);
            throw e;
        }
    },

    /**
     * Updates an existing email document
     */
    async update(id: string, updates: any): Promise<void> {
        try {
            await setDoc(doc(db, "emails", id), updates, { merge: true });
        } catch (e) {
            console.error("Error updating email in Firestore", e);
            throw e;
        }
    },

    /**
     * Deletes a tracked email by ID
     */
    async delete(id: string): Promise<void> {
        try {
            await deleteDoc(doc(db, "emails", id));
        } catch (e) {
            console.error("Error deleting email from Firestore", e);
            throw e;
        }
    }
};

export const fleetDB = {
    async getAll(): Promise<any[]> {
        try {
            const querySnapshot = await getDocs(collection(db, "fleet_management"));
            return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching fleet", e);
            throw e;
        }
    },
    async save(vehicle: any): Promise<void> {
        try {
            const id = vehicle.id || doc(collection(db, "fleet_management")).id;
            await setDoc(doc(db, "fleet_management", id), { ...vehicle, id }, { merge: true });
        } catch (e) {
            console.error("Error saving vehicle", e);
            throw e;
        }
    }
};

export const incidentDB = {
    async getAll(): Promise<any[]> {
        try {
            const querySnapshot = await getDocs(collection(db, "incident_reports"));
            return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching incidents", e);
            throw e;
        }
    },
    async save(incident: any): Promise<void> {
        try {
            const id = incident.id || doc(collection(db, "incident_reports")).id;
            await setDoc(doc(db, "incident_reports", id), { ...incident, id }, { merge: true });
        } catch (e) {
            console.error("Error saving incident", e);
            throw e;
        }
    }
};

export const evaluationDB = {
    async getAll(): Promise<any[]> {
        try {
            const querySnapshot = await getDocs(collection(db, "evaluations"));
            return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching evaluations", e);
            throw e;
        }
    },
    async save(evaluation: any): Promise<void> {
        try {
            const id = evaluation.id || doc(collection(db, "evaluations")).id;
            const now = new Date().toISOString();
            const dataToSave = {
                ...evaluation,
                id,
                createdAt: evaluation.createdAt || now,
                updatedAt: now
            };
            await setDoc(doc(db, "evaluations", id), dataToSave, { merge: true });
        } catch (e) {
            console.error("Error saving evaluation", e);
            throw e;
        }
    }
};

export const propertyDB = {
    async getAll(): Promise<any[]> {
        try {
            const querySnapshot = await getDocs(collection(db, "properties"));
            return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching properties", e);
            throw e;
        }
    },
    async save(property: any): Promise<void> {
        try {
            const id = property.id || doc(collection(db, "properties")).id;
            const now = new Date().toISOString();
            const dataToSave = {
                ...property,
                id,
                createdAt: property.createdAt || now,
                updatedAt: now
            };
            await setDoc(doc(db, "properties", id), dataToSave, { merge: true });
        } catch (e) {
            console.error("Error saving property", e);
            throw e;
        }
    }
};
