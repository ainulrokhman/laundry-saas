'use client';

import { useEffect } from 'react';

export function SWRegistration() {
    useEffect(() => {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js').then(
                    () => {
                    },
                    (err) => {
                        console.error('Service Worker registration failed: ', err);
                    }
                );
            });
        }
    }, []);

    return null;
}
