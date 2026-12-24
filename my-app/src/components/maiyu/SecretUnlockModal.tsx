"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { UnlockedCharacter } from "../../types/maiyu";

interface SecretUnlockModalProps {
    onClose: () => void;
    onUnlock: (character: UnlockedCharacter) => void;
}

const SecretUnlockModal = ({
    onClose,
    onUnlock,
}: SecretUnlockModalProps) => {
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        inputRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !isSubmitting) {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isSubmitting, onClose]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!password) {
            setError("Please enter a password.");
            return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
            setError("API URL is not configured.");
            return;
        }

        setIsSubmitting(true);
        setError("");

        try {
            const response = await fetch(
                `${apiUrl.replace(/\/+$/, "")}/api/characters/unlock`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ password }),
                }
            );

            const data = await response.json().catch(() => null);

            if (!response.ok || !data?.character) {
                setError(data?.message || "Incorrect password.");
                return;
            }

            setPassword("");
            onUnlock(data.character as UnlockedCharacter);
            onClose();
        } catch {
            setError("Could not verify password. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="secret-unlock-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            onClick={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    onClose();
                }
            }}
        >
            <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                <h3
                    id="secret-unlock-title"
                    className="text-lg font-semibold text-gray-900 dark:text-neutral-100"
                >
                    Enter Password
                </h3>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    <input
                        ref={inputRef}
                        type="password"
                        value={password}
                        onChange={(event) => {
                            setPassword(event.target.value);
                            if (error) {
                                setError("");
                            }
                        }}
                        placeholder="Password"
                        autoComplete="off"
                        disabled={isSubmitting}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-200 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    />

                    {error && (
                        <p className="text-sm font-medium text-red-600 dark:text-red-400">
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                            {isSubmitting ? "Checking..." : "Unlock"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SecretUnlockModal;
