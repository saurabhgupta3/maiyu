"use client";

import type { ReactNode } from "react";
import type { ConversationMode } from "../../types/maiyu";

interface ModeSelectorProps {
    selectedMode: ConversationMode;
    onModeChange: (mode: ConversationMode) => void;
    disabled?: boolean;
    children?: ReactNode;
}

const ModeSelector = ({
    selectedMode,
    onModeChange,
    disabled = false,
    children,
}: ModeSelectorProps) => {
    const isInstant = selectedMode === "instant";
    const isStudio = selectedMode === "studio";

    return (
        <div className="w-full max-w-[400px] space-y-2">
            <h2 className="text-center text-sm font-semibold text-gray-800 dark:text-neutral-200">
                Choose your experience
            </h2>

            <div className="grid grid-cols-3 items-stretch gap-2">
                {/* 2/3 SPACE: INSTANT + MALE/FEMALE INSIDE */}
                <div
                    className={`col-span-2 flex flex-col gap-2 rounded-xl border p-2.5 transition ${isInstant
                        ? "border-green-600 bg-green-50/80 ring-1 ring-green-600 dark:border-emerald-500 dark:bg-emerald-950/30 dark:ring-emerald-500"
                        : "border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
                        }`}
                >
                    <button
                        type="button"
                        onClick={() => onModeChange("instant")}
                        disabled={disabled}
                        aria-pressed={isInstant}
                        className={`flex w-full items-center justify-between gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${isInstant
                            ? "bg-green-600 text-white dark:bg-emerald-600"
                            : "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                            }`}
                    >
                        <span>Instant</span>
                        <span
                            className={`text-[10px] font-medium ${isInstant
                                ? "text-green-100"
                                : "text-gray-500 dark:text-neutral-400"
                                }`}
                        >
                            Fastest
                        </span>
                    </button>

                    {children && <div className="w-full">{children}</div>}
                </div>

                {/* 1/3 SPACE: STUDIO */}
                <button
                    type="button"
                    onClick={() => onModeChange("studio")}
                    disabled={disabled}
                    aria-pressed={isStudio}
                    className={`col-span-1 flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-50 ${isStudio
                        ? "border-green-600 bg-green-50/80 ring-1 ring-green-600 dark:border-emerald-500 dark:bg-emerald-950/30 dark:ring-emerald-500"
                        : "border-gray-200 bg-white hover:border-gray-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                        }`}
                >
                    <span className="text-xs font-semibold text-gray-900 dark:text-neutral-100">
                        Studio
                    </span>
                    <span className="text-[10px] text-gray-500 dark:text-neutral-400">
                        Video
                    </span>
                    {isStudio && (
                        <span className="rounded-full bg-green-600 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-emerald-600">
                            Selected
                        </span>
                    )}
                </button>
            </div>
        </div>
    );
};

export default ModeSelector;
