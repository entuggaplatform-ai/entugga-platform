import { useState, useCallback } from 'react';
import { ref, uploadBytes, getDownloadURL, uploadString } from 'firebase/storage';
import { storage } from '@/utils/firebase';
import { useAuth } from '@/context/AuthContext';

interface UploadOptions {
    path: string;
    onSuccess?: (url: string) => void;
    onError?: (error: string) => void;
    contentType?: string;
}

interface UploadState {
    isUploading: boolean;
    progress: number;
    error: string | null;
    downloadUrl: string | null;
}

export function useFirebaseUpload() {
    const { currentUser, loading: authLoading } = useAuth();
    const [state, setState] = useState<UploadState>({
        isUploading: false,
        progress: 0,
        error: null,
        downloadUrl: null,
    });

    const reset = useCallback(() => {
        setState({
            isUploading: false,
            progress: 0,
            error: null,
            downloadUrl: null,
        });
    }, []);

    const uploadFile = useCallback(async (file: File, options: UploadOptions): Promise<string | null> => {
        if (authLoading) {
            const error = 'Authentication is still loading. Please wait.';
            setState(prev => ({ ...prev, error }));
            options.onError?.(error);
            return null;
        }

        if (!currentUser) {
            const error = 'You must be logged in to upload files.';
            setState(prev => ({ ...prev, error }));
            options.onError?.(error);
            return null;
        }

        setState({ isUploading: true, progress: 0, error: null, downloadUrl: null });

        try {
            const storageRef = ref(storage, options.path);
            const metadata = {
                contentType: options.contentType || file.type,
            };

            setState(prev => ({ ...prev, progress: 30 }));

            await uploadBytes(storageRef, file, metadata);

            setState(prev => ({ ...prev, progress: 70 }));

            const downloadUrl = await getDownloadURL(storageRef);

            setState(prev => ({ ...prev, progress: 100, downloadUrl, isUploading: false }));
            options.onSuccess?.(downloadUrl);
            return downloadUrl;
        } catch (err: any) {
            let errorMessage = 'Upload failed. Please try again.';

            if (err.code === 'storage/unauthorized') {
                errorMessage = 'Permission denied. Please ensure you are logged in and have access.';
            } else if (err.code === 'storage/canceled') {
                errorMessage = 'Upload was cancelled.';
            } else if (err.code === 'storage/quota-exceeded') {
                errorMessage = 'Storage quota exceeded. Please contact support.';
            } else if (err.code === 'network-request-failed') {
                errorMessage = 'Network error. Please check your connection.';
            }

            console.error('Upload error:', err);
            setState(prev => ({ ...prev, error: errorMessage, isUploading: false }));
            options.onError?.(errorMessage);
            return null;
        }
    }, [currentUser, authLoading]);

    const uploadBase64 = useCallback(async (base64: string, options: UploadOptions): Promise<string | null> => {
        if (authLoading) {
            const error = 'Authentication is still loading. Please wait.';
            setState(prev => ({ ...prev, error }));
            options.onError?.(error);
            return null;
        }

        if (!currentUser) {
            const error = 'You must be logged in to upload files.';
            setState(prev => ({ ...prev, error }));
            options.onError?.(error);
            return null;
        }

        setState({ isUploading: true, progress: 0, error: null, downloadUrl: null });

        try {
            const storageRef = ref(storage, options.path);

            setState(prev => ({ ...prev, progress: 50 }));

            await uploadString(storageRef, base64, 'data_url');

            setState(prev => ({ ...prev, progress: 80 }));

            const downloadUrl = await getDownloadURL(storageRef);

            setState(prev => ({ ...prev, progress: 100, downloadUrl, isUploading: false }));
            options.onSuccess?.(downloadUrl);
            return downloadUrl;
        } catch (err: any) {
            let errorMessage = 'Upload failed. Please try again.';

            if (err.code === 'storage/unauthorized') {
                errorMessage = 'Permission denied. Please ensure you are logged in and have access.';
            } else if (err.code === 'network-request-failed') {
                errorMessage = 'Network error. Please check your connection.';
            }

            console.error('Upload error:', err);
            setState(prev => ({ ...prev, error: errorMessage, isUploading: false }));
            options.onError?.(errorMessage);
            return null;
        }
    }, [currentUser, authLoading]);

    return {
        ...state,
        isAuthenticated: !!currentUser,
        authLoading,
        uploadFile,
        uploadBase64,
        reset,
    };
}

export function useSimpleUpload() {
    const { currentUser } = useAuth();
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const upload = useCallback(async (file: File, path: string): Promise<string | null> => {
        if (!currentUser) {
            setError('You must be logged in to upload files.');
            return null;
        }

        setIsUploading(true);
        setError(null);

        try {
            const storageRef = ref(storage, path);
            const metadata = { contentType: file.type };
            await uploadBytes(storageRef, file, metadata);
            const url = await getDownloadURL(storageRef);
            setIsUploading(false);
            return url;
        } catch (err: any) {
            console.error('Upload error:', err);
            let message = 'Upload failed.';
            if (err.code === 'storage/unauthorized') {
                message = 'Permission denied.';
            }
            setError(message);
            setIsUploading(false);
            return null;
        }
    }, [currentUser]);

    return { upload, isUploading, error, clearError: () => setError(null) };
}
