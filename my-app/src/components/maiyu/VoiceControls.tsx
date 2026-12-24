"use client";

import { useState } from "react";
import type { ConversationMode } from "../../types/maiyu";

interface VoiceControlsProps {
    mode: ConversationMode;
    isRecording: boolean;
    isStartingRecording: boolean;
    isProcessingAudio: boolean;

    audioStatus: string;
    recordedAudioUrl: string;
    transcript: string;
    chatReply: string;

    responseAudioUrl?: string;
    isSpeaking?: boolean;

    onGreetClick: () => void;
    onChatReplyChange?: (value: string) => void;

    onStartRecording: () => void | Promise<void>;
    onStopRecording: () => void;
    onReplayResponseAudio: () => void;
}

function getLiveStatusLabel(
    isStartingRecording: boolean,
    isRecording: boolean,
    isProcessingAudio: boolean,
    isSpeaking: boolean,
    audioStatus: string
): { label: string; tone: "recording" | "processing" | "speaking" | "error" | "done" } {
    if (isStartingRecording) {
        return { label: "Opening mic...", tone: "recording" };
    }

    if (isRecording) {
        return { label: "Listening...", tone: "recording" };
    }

    if (isProcessingAudio) {
        const lower = audioStatus.toLowerCase();
        if (lower.includes("converting") || lower.includes("preparing")) {
            return { label: "Transcribing...", tone: "processing" };
        }
        if (lower.includes("thinking")) {
            return { label: "Thinking...", tone: "processing" };
        }
        if (lower.includes("voice")) {
            return { label: "Generating voice...", tone: "processing" };
        }
        if (lower.includes("video")) {
            return { label: "Creating video...", tone: "processing" };
        }
        return { label: "Thinking...", tone: "processing" };
    }

    if (isSpeaking) {
        return { label: "Speaking...", tone: "speaking" };
    }

    const lower = audioStatus.toLowerCase();
    if (
        lower.includes("error") ||
        lower.includes("failed") ||
        lower.includes("could not") ||
        lower.includes("denied") ||
        lower.includes("empty") ||
        lower.includes("not ") ||
        lower.includes("no ")
    ) {
        return { label: "Issue · Details", tone: "error" };
    }

    return { label: "Done · Details", tone: "done" };
}

function getStageProgress(
    isRecording: boolean,
    isStartingRecording: boolean,
    isProcessingAudio: boolean,
    isSpeaking: boolean,
    audioStatus: string,
    transcript: string,
    chatReply: string,
    mode: ConversationMode
) {
    const lower = audioStatus.toLowerCase();

    const step1Done =
        !isRecording &&
        !isStartingRecording &&
        (isProcessingAudio || Boolean(transcript) || Boolean(chatReply) || isSpeaking);

    const step2Active =
        isProcessingAudio &&
        (lower.includes("converting") || lower.includes("preparing"));
    const step2Done = Boolean(transcript);

    const step3Active = isProcessingAudio && lower.includes("thinking");
    const step3Done = Boolean(chatReply);

    const step4Label = mode === "studio" ? "Generate video" : "Generate voice";
    const step4Active =
        isProcessingAudio &&
        (lower.includes("voice") || lower.includes("video"));
    const step4Done =
        !isProcessingAudio &&
        step3Done &&
        (isSpeaking ||
            lower.includes("ready") ||
            lower.includes("finished") ||
            lower.includes("playing"));

    return [
        {
            label: "Listen",
            active: isStartingRecording || isRecording,
            done: step1Done,
        },
        {
            label: "Transcribe",
            active: step2Active,
            done: step2Done,
        },
        {
            label: "Think",
            active: step3Active,
            done: step3Done,
        },
        {
            label: step4Label,
            active: step4Active,
            done: step4Done,
        },
    ];
}

const VoiceControls = ({
    mode,
    isRecording,
    isStartingRecording,
    isProcessingAudio,
    audioStatus,
    recordedAudioUrl,
    transcript,
    chatReply,
    responseAudioUrl,
    isSpeaking = false,
    onGreetClick,
    onChatReplyChange,
    onStartRecording,
    onStopRecording,
    onReplayResponseAudio,
}: VoiceControlsProps) => {
    const [showDetails, setShowDetails] = useState(false);
    const [dismissedStatus, setDismissedStatus] = useState(false);

    const isActivelyRunning =
        isStartingRecording || isRecording || isProcessingAudio || isSpeaking;

    const hasSessionActivity =
        isActivelyRunning ||
        Boolean(audioStatus) ||
        Boolean(recordedAudioUrl) ||
        Boolean(transcript) ||
        Boolean(chatReply) ||
        Boolean(responseAudioUrl);

    const showStatusButton =
        isActivelyRunning || (hasSessionActivity && !dismissedStatus);

    const statusInfo = getLiveStatusLabel(
        isStartingRecording,
        isRecording,
        isProcessingAudio,
        isSpeaking,
        audioStatus
    );

    const stages = getStageProgress(
        isRecording,
        isStartingRecording,
        isProcessingAudio,
        isSpeaking,
        audioStatus,
        transcript,
        chatReply,
        mode
    );

    const handleListenOrStopClick = () => {
        setDismissedStatus(false);
        if (isRecording) {
            onStopRecording();
        } else {
            void onStartRecording();
        }
    };

    const statusToneClasses =
        statusInfo.tone === "recording"
            ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            : statusInfo.tone === "processing"
                ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                : statusInfo.tone === "speaking"
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300"
                    : statusInfo.tone === "error"
                        ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                        : "border-green-300 bg-green-50 text-green-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";

    const dotClasses =
        statusInfo.tone === "recording"
            ? "animate-pulse bg-red-500"
            : statusInfo.tone === "processing"
                ? "animate-pulse bg-amber-500"
                : statusInfo.tone === "speaking"
                    ? "animate-pulse bg-indigo-500"
                    : statusInfo.tone === "error"
                        ? "bg-red-500"
                        : "bg-green-500";

    return (
        <section className="flex w-full max-w-[400px] flex-col gap-3">
            {/* TWO-BUTTON BAR DIRECTLY BELOW IMAGE */}
            <div className="grid grid-cols-2 gap-2.5">
                {showStatusButton ? (
                    <div
                        className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${statusToneClasses}`}
                    >
                        <button
                            type="button"
                            onClick={() => setShowDetails((prev) => !prev)}
                            aria-expanded={showDetails}
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                        >
                            <span
                                className={`h-2 w-2 shrink-0 rounded-full ${dotClasses}`}
                            />
                            <span className="truncate">
                                {statusInfo.label}
                            </span>
                            <span className="shrink-0 text-[10px] opacity-75">
                                {showDetails ? "▲" : "▼"}
                            </span>
                        </button>

                        {!isActivelyRunning && (
                            <button
                                type="button"
                                onClick={() => {
                                    setShowDetails(false);
                                    setDismissedStatus(true);
                                }}
                                aria-label="Show Hii button"
                                title="Back to Hii"
                                className="ml-1 shrink-0 rounded px-1 text-[11px] opacity-70 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                            >
                                ×
                            </button>
                        )}
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={onGreetClick}
                        className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                    >
                        Hii
                    </button>
                )}

                <button
                    type="button"
                    onClick={handleListenOrStopClick}
                    disabled={isStartingRecording || isProcessingAudio}
                    className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${isRecording
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                >
                    {isStartingRecording
                        ? "Starting..."
                        : isProcessingAudio
                            ? "Processing..."
                            : isRecording
                                ? "Stop"
                                : "Listen"}
                </button>
            </div>

            {/* EXPANDABLE LIVE PROCESS & CONVERSATION DETAILS */}
            {showDetails && (
                <div className="flex w-full flex-col gap-3.5 rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-900">
                    {/* STEP PROGRESS */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-neutral-400">
                                Live Process
                            </span>
                            {audioStatus && (
                                <span className="text-xs text-gray-600 dark:text-neutral-300">
                                    {audioStatus}
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                            {stages.map((stage) => (
                                <div
                                    key={stage.label}
                                    className={`rounded-md border px-2 py-1.5 text-center text-[11px] font-medium transition ${stage.active
                                            ? "border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                            : stage.done
                                                ? "border-green-300 bg-green-50 text-green-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                : "border-gray-200 bg-gray-50 text-gray-500 dark:border-neutral-800 dark:bg-neutral-800/60 dark:text-neutral-400"
                                        }`}
                                >
                                    {stage.label}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* USER RECORDING */}
                    {recordedAudioUrl && (
                        <div className="flex w-full flex-col gap-1.5">
                            <p className="text-xs font-semibold text-gray-700 dark:text-neutral-300">
                                Your recording
                            </p>
                            <audio
                                controls
                                src={recordedAudioUrl}
                                className="w-full"
                            />
                        </div>
                    )}

                    {/* TRANSCRIPT */}
                    {transcript && (
                        <div className="w-full space-y-1">
                            <p className="text-xs font-semibold text-gray-700 dark:text-neutral-300">
                                You said:
                            </p>
                            <p className="rounded-lg bg-gray-100 p-2.5 text-sm text-gray-900 dark:bg-neutral-800 dark:text-neutral-100">
                                {transcript}
                            </p>
                        </div>
                    )}

                    {/* MAIYU RESPONSE */}
                    {chatReply && (
                        <div className="w-full space-y-1">
                            <p className="text-xs font-semibold text-gray-700 dark:text-neutral-300">
                                Maiyu replied:
                            </p>

                            {onChatReplyChange ? (
                                <textarea
                                    value={chatReply}
                                    onChange={(event) =>
                                        onChatReplyChange(event.target.value)
                                    }
                                    rows={3}
                                    className="w-full resize-y rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-blue-900 dark:bg-blue-950/40 dark:text-neutral-100"
                                    placeholder="Edit Maiyu's response here..."
                                />
                            ) : (
                                <p className="rounded-lg bg-blue-50 p-2.5 text-sm text-gray-900 dark:bg-blue-950/40 dark:text-neutral-100">
                                    {chatReply}
                                </p>
                            )}
                        </div>
                    )}

                    {/* REPLAY RESPONSE AUDIO */}
                    {responseAudioUrl && (
                        <div className="flex w-full flex-col gap-1.5">
                            <button
                                type="button"
                                onClick={onReplayResponseAudio}
                                className="w-full rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-700"
                            >
                                {isSpeaking
                                    ? "Replay Maiyu's Voice"
                                    : "Replay"}
                            </button>
                            <p className="text-center text-[11px] text-gray-500 dark:text-neutral-400">
                                Replays the voice using the current text above.
                            </p>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};

export default VoiceControls;
