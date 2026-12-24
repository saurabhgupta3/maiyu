"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import logoImg from "./icon.png";
import AvatarStage from "../components/maiyu/AvatarStage";
import VoiceControls from "../components/maiyu/VoiceControls";
import ModeSelector from "../components/maiyu/ModeSelector";
import SecretUnlockModal from "../components/maiyu/SecretUnlockModal";
import ThemeToggle from "../components/maiyu/ThemeToggle";

import { useStudioMode } from "../hooks/useStudioMode";
import { useInstantMode } from "../hooks/useInstantMode";

import type {
    CharacterId,
    ConversationMode,
    UnlockedCharacter,
} from "../types/maiyu";

export default function Home() {
    const [message, setMessage] = useState("");

    const [greetingImgSrc, setGreetingImgSrc] = useState<string | null>(null);

    const [selectedCharacter, setSelectedCharacter] =
        useState<CharacterId>("male");

    const [unlockedCharacters, setUnlockedCharacters] =
        useState<UnlockedCharacter[]>([]);

    const [isUnlockModalOpen, setIsUnlockModalOpen] =
        useState(false);

    const [isInstantBlinking, setIsInstantBlinking] =
        useState(false);

    const [selectedMode, setSelectedMode] =
        useState<ConversationMode>("instant");

    const activeGreetingTimerRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const activeGreetingFallbackRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const headingRef = useRef<HTMLHeadingElement | null>(null);

    const headingClickCountRef = useRef(0);

    const headingClickResetTimerRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    // --------------------------------
    // AVATAR IMAGE HELPERS
    // --------------------------------

    const getCharacterAssetFolder = (character: CharacterId) => {
        if (character === "male") {
            return "";
        }

        if (character === "female") {
            return "/female";
        }

        const unlocked = unlockedCharacters.find(
            (item) => item.id === character
        );

        return unlocked?.assetBasePath ?? "/female";
    };

    const getCharacterImage = (
        character: CharacterId,
        image: "person" | "blink" | "hi"
    ) => {
        const folder = getCharacterAssetFolder(character);

        if (image === "person") {
            return `${folder}/person.png`;
        }

        if (image === "blink") {
            return `${folder}/person_blink.png`;
        }

        return `${folder}/person_hi.png`;
    };

    const getCharacterMouthImage = (
        character: CharacterId,
        mouthImage: string
    ) => {
        const folder = getCharacterAssetFolder(character);

        // Female neutral portrait is her normal face.
        if (
            folder !== "" &&
            mouthImage === "mouth_neutral.png"
        ) {
            return `${folder}/person.png`;
        }

        if (folder !== "") {
            return `${folder}/mouths/${mouthImage}`;
        }

        return `/${mouthImage}`;
    };

    // --------------------------------
    // STUDIO MODE
    // --------------------------------

    const {
        isRecording: studioIsRecording,
        isStartingRecording: studioIsStartingRecording,
        isProcessingAudio: studioIsProcessingAudio,
        audioStatus: studioAudioStatus,
        recordedAudioUrl: studioRecordedAudioUrl,
        transcript: studioTranscript,
        chatReply: studioChatReply,
        avatarVideoUrl,
        avatarVideoRef,
        handleStartRecording: startStudioRecording,
        handleStopRecording: stopStudioRecording,
        handleCancelVideo,
    } = useStudioMode(() => {
        setGreetingImgSrc(null);
    });

    // --------------------------------
    // INSTANT MODE
    // --------------------------------

    const {
        isRecording: instantIsRecording,
        isStartingRecording: instantIsStartingRecording,
        isProcessingAudio: instantIsProcessingAudio,
        audioStatus: instantAudioStatus,
        recordedAudioUrl: instantRecordedAudioUrl,
        transcript: instantTranscript,
        chatReply: instantChatReply,
        speechAudioUrl,
        isSpeaking: instantIsSpeaking,
        mouthImage: instantMouthImage,
        speechDuration: instantSpeechDuration,
        handleStartRecording: startInstantRecording,
        handleStopRecording: stopInstantRecording,
        handleStopSpeech,
        handleReplaySpeech,
        handleChatReplyChange,
    } = useInstantMode(selectedCharacter);

    // --------------------------------
    // INSTANT AVATAR BLINK ANIMATION
    // --------------------------------

    useEffect(() => {
        if (
            selectedMode !== "instant" ||
            !instantIsSpeaking
        ) {
            return;
        }

        const blinkTimers: ReturnType<typeof setTimeout>[] = [];

        let fallbackBlinkInterval:
            | ReturnType<typeof setInterval>
            | undefined;

        const blinkAt = (delay: number) => {
            const timer = setTimeout(() => {
                setIsInstantBlinking(true);

                const closeEyesTimer = setTimeout(() => {
                    setIsInstantBlinking(false);
                }, 160);

                blinkTimers.push(closeEyesTimer);
            }, Math.max(0, delay));

            blinkTimers.push(timer);
        };

        const reply = instantChatReply.trim();

        const sentenceEndings = reply
            ? Array.from(reply.matchAll(/[.!?।॥]+(?=\s|$)/g))
            : [];

        if (
            instantSpeechDuration > 0 &&
            sentenceEndings.length > 0
        ) {
            sentenceEndings.forEach((match) => {
                const characterPosition =
                    (match.index ?? 0) + match[0].length;

                const estimatedTime =
                    (characterPosition / reply.length) *
                    instantSpeechDuration;

                if (
                    estimatedTime > 0.35 &&
                    estimatedTime < instantSpeechDuration - 0.15
                ) {
                    blinkAt(estimatedTime * 1000);
                }
            });
        } else {
            fallbackBlinkInterval = setInterval(() => {
                setIsInstantBlinking(true);

                const closeEyesTimer = setTimeout(() => {
                    setIsInstantBlinking(false);
                }, 160);

                blinkTimers.push(closeEyesTimer);
            }, 5000);
        }

        return () => {
            blinkTimers.forEach(clearTimeout);

            if (fallbackBlinkInterval) {
                clearInterval(fallbackBlinkInterval);
            }

            setIsInstantBlinking(false);
        };
    }, [
        selectedMode,
        selectedCharacter,
        instantIsSpeaking,
        instantChatReply,
        instantSpeechDuration,
    ]);

    // --------------------------------
    // SECRET CHARACTER UNLOCK TRIGGER
    // --------------------------------

    const resetHeadingClicks = () => {
        headingClickCountRef.current = 0;

        if (headingClickResetTimerRef.current) {
            clearTimeout(headingClickResetTimerRef.current);
            headingClickResetTimerRef.current = null;
        }
    };

    useEffect(() => {
        const handleDocumentMouseDown = (event: MouseEvent) => {
            if (
                headingRef.current &&
                event.target instanceof Node &&
                !headingRef.current.contains(event.target)
            ) {
                resetHeadingClicks();
            }
        };

        document.addEventListener("mousedown", handleDocumentMouseDown);

        return () => {
            document.removeEventListener("mousedown", handleDocumentMouseDown);
            resetHeadingClicks();
        };
    }, []);

    const handleHeadingClick = () => {
        if (headingClickResetTimerRef.current) {
            clearTimeout(headingClickResetTimerRef.current);
        }

        const nextCount = headingClickCountRef.current + 1;

        if (nextCount >= 3) {
            resetHeadingClicks();
            setIsUnlockModalOpen(true);
            return;
        }

        headingClickCountRef.current = nextCount;
        headingClickResetTimerRef.current = setTimeout(() => {
            resetHeadingClicks();
        }, 1500);
    };

    const handleCharacterUnlocked = (unlocked: UnlockedCharacter) => {
        setUnlockedCharacters((prev) => {
            if (prev.some((item) => item.id === unlocked.id)) {
                return prev;
            }

            return [...prev, unlocked];
        });
    };

    // --------------------------------
    // MODE & CHARACTER SWITCHING
    // --------------------------------

    const isModeBusy =
        studioIsRecording ||
        studioIsStartingRecording ||
        studioIsProcessingAudio ||
        instantIsRecording ||
        instantIsStartingRecording ||
        instantIsProcessingAudio;

    const handleModeChange = (mode: ConversationMode) => {
        if (isModeBusy) {
            return;
        }

        if (selectedMode === "studio" && avatarVideoUrl) {
            handleCancelVideo();
        }

        if (selectedMode === "instant") {
            handleStopSpeech();
        }

        setIsInstantBlinking(false);
        setGreetingImgSrc(null);

        setSelectedMode(mode);
    };

    const handleCharacterChange = (
        character: CharacterId
    ) => {
        if (isModeBusy) {
            return;
        }

        if (selectedMode !== "instant") {
            handleModeChange("instant");
        }

        if (selectedCharacter === character) {
            return;
        }

        setIsInstantBlinking(false);
        setGreetingImgSrc(null);
        setSelectedCharacter(character);
    };

    // --------------------------------
    // EXISTING MESSAGE ENDPOINT
    // --------------------------------

    const handleClick = async () => {
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL;

            if (!apiUrl) {
                throw new Error("API URL is not configured.");
            }

            const response = await fetch(
                `${apiUrl.replace(/\/+$/, "")}/api/msg`
            );

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    data?.message || "API request failed."
                );
            }

            setMessage(data.message);
        } catch (error) {
            console.error("Error:", error);
            setMessage("Something went wrong.");
        }
    };

    // --------------------------------
    // ACTIVE BUTTON
    // --------------------------------

    const handleActiveClick = () => {
        // Clear any previous greeting timers.
        if (activeGreetingTimerRef.current) {
            clearTimeout(activeGreetingTimerRef.current);
        }

        if (activeGreetingFallbackRef.current) {
            clearTimeout(activeGreetingFallbackRef.current);
        }

        // Stop any previous browser greeting.
        window.speechSynthesis.cancel();

        const character: CharacterId =
            selectedMode === "instant"
                ? selectedCharacter
                : "male";

        const isFemaleCharacter = character !== "male";

        const blinkImage = getCharacterImage(
            character,
            "blink"
        );

        const greetingImage = getCharacterImage(
            character,
            "hi"
        );

        setIsInstantBlinking(false);
        setGreetingImgSrc(blinkImage);

        activeGreetingTimerRef.current = setTimeout(() => {
            setGreetingImgSrc(greetingImage);

            const speech = new SpeechSynthesisUtterance("Hi");

            const voices = window.speechSynthesis.getVoices();

            const preferredVoicePattern =
                isFemaleCharacter
                    ? /female|zira|samantha|susan|karen|victoria|aria|jenny/i
                    : /\bmale\b|david|mark|daniel|alex|guy/i;

            const englishVoices = voices.filter((voice) =>
                voice.lang.toLowerCase().startsWith("en")
            );

            const preferredVoice = englishVoices.find((voice) =>
                preferredVoicePattern.test(voice.name)
            );

            if (preferredVoice) {
                speech.voice = preferredVoice;
            }

            speech.rate = 0.85;
            speech.pitch = isFemaleCharacter ? 1.05 : 0.9;
            speech.volume = 1;

            const resetGreeting = () => {
                if (activeGreetingFallbackRef.current) {
                    clearTimeout(activeGreetingFallbackRef.current);
                    activeGreetingFallbackRef.current = null;
                }

                setGreetingImgSrc(null);
            };

            speech.onend = resetGreeting;
            speech.onerror = resetGreeting;

            window.speechSynthesis.speak(speech);

            // Fallback in case the browser does not fire onend.
            activeGreetingFallbackRef.current = setTimeout(
                resetGreeting,
                2500
            );
        }, 200);
    };

    // --------------------------------
    // CLEAN UP GREETING TIMERS
    // --------------------------------

    useEffect(() => {
        return () => {
            if (activeGreetingTimerRef.current) {
                clearTimeout(activeGreetingTimerRef.current);
            }

            if (activeGreetingFallbackRef.current) {
                clearTimeout(activeGreetingFallbackRef.current);
            }

            window.speechSynthesis.cancel();
        };
    }, []);

    // --------------------------------
    // DERIVED AVATAR IMAGE
    // --------------------------------

    const effectiveBlinking =
        selectedMode === "instant" &&
        instantIsSpeaking &&
        isInstantBlinking;

    const imgSrc =
        greetingImgSrc ??
        (selectedMode !== "instant"
            ? "/person.png"
            : !instantIsSpeaking
                ? getCharacterImage(selectedCharacter, "person")
                : effectiveBlinking
                    ? getCharacterImage(selectedCharacter, "blink")
                    : getCharacterMouthImage(
                        selectedCharacter,
                        instantMouthImage
                    ));

    // --------------------------------
    // HOMEPAGE
    // --------------------------------

    return (
        <div className="min-h-screen bg-white text-gray-900 transition-colors dark:bg-neutral-950 dark:text-neutral-100">
            {/* TOP NAVBAR */}
            <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-xs dark:border-neutral-800 dark:bg-neutral-950/95">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
                    {/* UPPER LEFT: LOGO + TITLE + TAGLINE */}
                    <div className="flex items-center gap-2.5">
                        <Image
                            src={logoImg}
                            alt="Maiyu logo"
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                            priority
                        />

                        <div className="min-w-0">
                            <h1 className="text-sm font-bold leading-tight text-gray-900 sm:text-base dark:text-neutral-100">
                                Maiyu — AI Talker
                            </h1>
                            <p className="text-xs text-gray-600 dark:text-neutral-400">
                                Talk naturally with Maiyu, an interactive AI talker.
                            </p>
                        </div>
                    </div>

                    {/* RIGHT ACTIONS: HOW TO USE + THEME TOGGLE */}
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleClick}
                            className="rounded-md border border-green-600 bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700"
                        >
                            How to use
                        </button>

                        <ThemeToggle />
                    </div>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-6">
                {/* HOW TO USE MESSAGE */}
                {message && (
                    <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
                        <p>{message}</p>
                        <button
                            type="button"
                            onClick={() => setMessage("")}
                            className="shrink-0 text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                        >
                            Close
                        </button>
                    </div>
                )}

                {/* EXPERIENCE + CHARACTER SELECTOR DIRECTLY ABOVE MODEL IMAGE */}
                <ModeSelector
                    selectedMode={selectedMode}
                    onModeChange={handleModeChange}
                    disabled={isModeBusy}
                >
                    <div className="space-y-1.5">
                        <h2
                            ref={headingRef}
                            onClick={handleHeadingClick}
                            className="text-center text-[11px] font-medium text-gray-700 select-none dark:text-neutral-300"
                        >
                            Choose your Maiyu
                        </h2>

                        <div className="grid grid-cols-2 gap-1.5">
                            {/* MALE */}
                            <button
                                type="button"
                                onClick={() => handleCharacterChange("male")}
                                disabled={isModeBusy}
                                aria-pressed={
                                    selectedMode === "instant" &&
                                    selectedCharacter === "male"
                                }
                                className={`rounded-lg border px-2 py-1.5 text-center text-xs transition disabled:cursor-not-allowed disabled:opacity-50 ${selectedMode === "instant" &&
                                    selectedCharacter === "male"
                                    ? "border-green-600 bg-white font-semibold text-green-700 ring-1 ring-green-600 dark:border-emerald-500 dark:bg-neutral-900 dark:text-emerald-400 dark:ring-emerald-500"
                                    : "border-gray-200 bg-white text-gray-800 hover:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600"
                                    }`}
                            >
                                Male
                            </button>

                            {/* FEMALE */}
                            <button
                                type="button"
                                onClick={() => handleCharacterChange("female")}
                                disabled={isModeBusy}
                                aria-pressed={
                                    selectedMode === "instant" &&
                                    selectedCharacter === "female"
                                }
                                className={`rounded-lg border px-2 py-1.5 text-center text-xs transition disabled:cursor-not-allowed disabled:opacity-50 ${selectedMode === "instant" &&
                                    selectedCharacter === "female"
                                    ? "border-green-600 bg-white font-semibold text-green-700 ring-1 ring-green-600 dark:border-emerald-500 dark:bg-neutral-900 dark:text-emerald-400 dark:ring-emerald-500"
                                    : "border-gray-200 bg-white text-gray-800 hover:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600"
                                    }`}
                            >
                                Female
                            </button>

                            {unlockedCharacters.map((character) => {
                                const isSelected =
                                    selectedMode === "instant" &&
                                    selectedCharacter === character.id;

                                return (
                                    <button
                                        key={character.id}
                                        type="button"
                                        onClick={() =>
                                            handleCharacterChange(character.id)
                                        }
                                        disabled={isModeBusy}
                                        aria-pressed={isSelected}
                                        className={`rounded-lg border px-2 py-1.5 text-center text-xs transition disabled:cursor-not-allowed disabled:opacity-50 ${isSelected
                                            ? "border-green-600 bg-white font-semibold text-green-700 ring-1 ring-green-600 dark:border-emerald-500 dark:bg-neutral-900 dark:text-emerald-400 dark:ring-emerald-500"
                                            : "border-gray-200 bg-white text-gray-800 hover:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600"
                                            }`}
                                    >
                                        {character.name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </ModeSelector>

                {/* SHARED AVATAR DISPLAY */}
                <AvatarStage
                    imgSrc={imgSrc}
                    avatarVideoUrl={
                        selectedMode === "studio"
                            ? avatarVideoUrl
                            : ""
                    }
                    avatarVideoRef={avatarVideoRef}
                    onCancelVideo={handleCancelVideo}
                    onVideoPlay={() =>
                        console.log("Maiyu is speaking...")
                    }
                    onVideoEnded={() =>
                        console.log("Maiyu finished speaking.")
                    }
                    onVideoError={() =>
                        console.error(
                            "The generated video could not be played."
                        )
                    }
                />

                {/* INSTANT / STUDIO TWO-BUTTON BAR & PROCESS DETAILS */}
                {selectedMode === "instant" ? (
                    <VoiceControls
                        key="instant"
                        mode="instant"
                        isRecording={instantIsRecording}
                        isStartingRecording={instantIsStartingRecording}
                        isProcessingAudio={instantIsProcessingAudio}
                        audioStatus={instantAudioStatus}
                        recordedAudioUrl={instantRecordedAudioUrl}
                        transcript={instantTranscript}
                        chatReply={instantChatReply}
                        responseAudioUrl={speechAudioUrl}
                        isSpeaking={instantIsSpeaking}
                        onGreetClick={handleActiveClick}
                        onStartRecording={startInstantRecording}
                        onStopRecording={stopInstantRecording}
                        onReplayResponseAudio={handleReplaySpeech}
                        onChatReplyChange={handleChatReplyChange}
                    />
                ) : (
                    <VoiceControls
                        key="studio"
                        mode="studio"
                        isRecording={studioIsRecording}
                        isStartingRecording={studioIsStartingRecording}
                        isProcessingAudio={studioIsProcessingAudio}
                        audioStatus={studioAudioStatus}
                        recordedAudioUrl={studioRecordedAudioUrl}
                        transcript={studioTranscript}
                        chatReply={studioChatReply}
                        onGreetClick={handleActiveClick}
                        onStartRecording={startStudioRecording}
                        onStopRecording={stopStudioRecording}
                        onReplayResponseAudio={() => { }}
                    />
                )}
            </main>

            {isUnlockModalOpen && (
                <SecretUnlockModal
                    onClose={() => setIsUnlockModalOpen(false)}
                    onUnlock={handleCharacterUnlocked}
                />
            )}
        </div>
    );
}
