import { storage } from './firebase';
import { ref, uploadBytes, getDownloadURL, uploadString } from 'firebase/storage';

/**
 * Uploads a File object to Firebase Storage
 * @param file The File object from an input[type="file"]
 * @param path The storage path (e.g., 'itineraries/images/it-123.jpg')
 * @returns The download URL of the uploaded file
 */
export const uploadFile = async (file: File, path: string): Promise<string> => {
    const storageRef = ref(storage, path);
    // Include metadata to ensure content-type is set correctly
    const metadata = {
        contentType: file.type,
    };
    await uploadBytes(storageRef, file, metadata);
    return await getDownloadURL(storageRef);
};

/**
 * Uploads a base64 string to Firebase Storage
 * @param base64 The data URL string
 * @param path The storage path
 * @returns The download URL
 */
export const uploadBase64 = async (base64: string, path: string): Promise<string> => {
    const storageRef = ref(storage, path);
    // Data URLs are in format: data:image/jpeg;base64,/9j/4AAQSkZJRg...
    await uploadString(storageRef, base64, 'data_url');
    return await getDownloadURL(storageRef);
};
