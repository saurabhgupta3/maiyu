
"use client";

import { useEffect, useRef, useState } from "react";

import AvatarStage from "../components/maiyu/AvatarStage";
import VoiceControls from "../components/maiyu/VoiceControls";
import ModeSelector from "../components/maiyu/ModeSelector";
import LiveAvatarStage from "../components/maiyu/LiveAvatarStage";

import { useStudioMode } from "../hooks/useStudioMode";
import { useInstantMode } from "../hooks/useInstantMode";
import { useLiveAvatar } from "../hooks/useLiveAvatar";

import type { ConversationMode } from "../types/maiyu";

import { parseDevanagari } from "@/lib/hindi-parser/parser";

type CharacterGender = "male" | "female";

export default function Home() {
    const [message, setMessage] = useState("");

    const [imgSrc, setImgSrc] = useState("/person.png");

    const [selectedCharacter, setSelectedCharacter] =
        useState<CharacterGender>("male");

    const [isInstantBlinking, setIsInstantBlinking] =
        useState(false);

    const [selectedMode, setSelectedMode] =
        useState<ConversationMode>("instant");

    const activeGreetingTimerRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const activeGreetingFallbackRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const parsedText = parseDevanagari("किताब");

    // --------------------------------
    // AVATAR IMAGE HELPERS
    // --------------------------------

    const getCharacterImage = (
        character: CharacterGender,
        image: "person" | "blink" | "hi"
    ) => {
        const folder =
            character === "female" ? "/female" : "";

        if (image === "person") {
            return `${folder}/person.png`;
        }

        if (image === "blink") {
            return `${folder}/person_blink.png`;
        }

        return `${folder}/person_hi.png`;
    };

    const getCharacterMouthImage = (
        character: CharacterGender,
        mouthImage: string
    ) => {
        // The female neutral portrait is her normal face.
        if (
            character === "female" &&
            mouthImage === "mouth_neutral.png"
        ) {
            return "/female/person.png";
        }

        if (character === "female") {
            return `/female/mouths/${mouthImage}`;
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
        setImgSrc("/person.png");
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
    } = useInstantMode();

    // --------------------------------
    // LIVE MODE
    // --------------------------------

    const {
        videoRef: liveVideoRef,
        sessionState: liveSessionState,
        isStreamReady: liveIsStreamReady,
        isLoading: liveIsLoading,
        error: liveError,
        handleStartSession: startLiveSession,
        handleStopSession: stopLiveSession,
    } = useLiveAvatar();

    // --------------------------------
    // INSTANT AVATAR BLINK ANIMATION
    // --------------------------------

    useEffect(() => {
        if (
            selectedMode !== "instant" ||
            !instantIsSpeaking
        ) {
            setIsInstantBlinking(false);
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
    // INSTANT AVATAR IMAGE SWITCHING
    // --------------------------------

    useEffect(() => {
        if (selectedMode !== "instant") {
            setImgSrc("/person.png");
            return;
        }

        // When speech is not playing, show the selected character.
        if (!instantIsSpeaking) {
            setImgSrc(
                getCharacterImage(selectedCharacter, "person")
            );
            return;
        }

        // During blinking, show the selected character's blink image.
        if (isInstantBlinking) {
            setImgSrc(
                getCharacterImage(selectedCharacter, "blink")
            );
            return;
        }

        // During speech, use the selected character's mouth assets.
        setImgSrc(
            getCharacterMouthImage(
                selectedCharacter,
                instantMouthImage
            )
        );
    }, [
        selectedMode,
        selectedCharacter,
        instantIsSpeaking,
        instantMouthImage,
        isInstantBlinking,
    ]);

    // --------------------------------
    // CHARACTER SWITCHING
    // --------------------------------

    const handleCharacterChange = (
        character: CharacterGender
    ) => {
        if (selectedCharacter === character) {
            return;
        }

        setIsInstantBlinking(false);
        setSelectedCharacter(character);
    };

    // --------------------------------
    // MODE SWITCHING
    // --------------------------------

    const isModeBusy =
        studioIsRecording ||
        studioIsStartingRecording ||
        studioIsProcessingAudio ||
        instantIsRecording ||
        instantIsStartingRecording ||
        instantIsProcessingAudio ||
        liveIsLoading;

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

        if (selectedMode === "live" && liveIsStreamReady) {
            void stopLiveSession();
        }

        setIsInstantBlinking(false);
        setImgSrc("/person.png");

        setSelectedMode(mode);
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

        const character: CharacterGender =
            selectedMode === "instant"
                ? selectedCharacter
                : "male";

        const blinkImage = getCharacterImage(
            character,
            "blink"
        );

        const greetingImage = getCharacterImage(
            character,
            "hi"
        );

        const normalImage = getCharacterImage(
            character,
            "person"
        );

        setIsInstantBlinking(false);
        setImgSrc(blinkImage);

        activeGreetingTimerRef.current = setTimeout(() => {
            setImgSrc(greetingImage);

            const speech = new SpeechSynthesisUtterance("Hi");

            const voices = window.speechSynthesis.getVoices();

            const preferredVoicePattern =
                character === "female"
                    ? /female|zira|samantha|susan|karen|victoria|aria|jenny/i
                    : /male|david|mark|daniel|alex|guy/i;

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
            speech.pitch = character === "female" ? 1.05 : 0.9;
            speech.volume = 1;

            const resetGreeting = () => {
                if (activeGreetingFallbackRef.current) {
                    clearTimeout(activeGreetingFallbackRef.current);
                    activeGreetingFallbackRef.current = null;
                }

                setImgSrc(normalImage);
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
    // HINDI PARSER TESTING
    // --------------------------------

    const testWords = [
        "किताब",
        "नमस्ते",
        "प्रोग्रामिंग",
        "आर्टिफिशियल",
    ];

    const testResults = testWords.map((word) => ({
        word,
        parsed: parseDevanagari(word),
    }));

    // --------------------------------
    // HOMEPAGE
    // --------------------------------

    return (
        <main className="flex min-h-screen flex-col items-center justify-evenly gap-5 px-4 py-8">

            <h1 className="text-center text-3xl font-bold">
                Maiyu — AI Talker
            </h1>

            <pre className="max-w-full overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm text-white">
                {JSON.stringify(parsedText, null, 2)}
            </pre>

            <div className="w-full max-w-3xl space-y-5">
                {testResults.map((item) => (
                    <div
                        key={item.word}
                        className="rounded-xl bg-gray-900 p-5 text-white"
                    >
                        <h2 className="mb-3 text-xl font-bold">
                            {item.word}
                        </h2>

                        <div className="mb-3 flex flex-wrap gap-2">
                            {item.parsed.map((unit, index) => (
                                <div
                                    key={`${item.word}-${index}`}
                                    className="rounded-lg bg-gray-800 p-3"
                                >
                                    <p className="text-xl font-bold">
                                        {unit.text}
                                    </p>

                                    <p className="text-sm text-blue-300">
                                        {unit.consonants.join(" + ") ||
                                            "No consonant"}
                                    </p>

                                    <p className="text-sm text-green-300">
                                        {unit.vowel ?? "No vowel"}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <pre className="overflow-x-auto whitespace-pre-wrap text-sm">
                            {JSON.stringify(item.parsed, null, 2)}
                        </pre>
                    </div>
                ))}
            </div>

            <p className="max-w-xl text-center text-xl">
                Talk naturally with Maiyu, an interactive AI talker.
            </p>

            {/* MODE SELECTOR */}

            <ModeSelector
                selectedMode={selectedMode}
                onModeChange={handleModeChange}
                disabled={isModeBusy}
            />

            <button
                onClick={handleClick}
                className="rounded-md border border-green-500 bg-green-500 px-4 py-2 font-bold text-purple-500"
            >
                How to use
            </button>

            {/* CHARACTER SELECTOR */}

            {selectedMode === "instant" && (
                <div className="w-full max-w-md space-y-3">
                    <h2 className="text-center text-lg font-semibold">
                        Choose your Maiyu
                    </h2>

                    <div className="grid grid-cols-2 gap-3">
                        {/* MALE */}

                        <button
                            type="button"
                            onClick={() =>
                                handleCharacterChange("male")
                            }
                            aria-pressed={
                                selectedCharacter === "male"
                            }
                            className={`rounded-xl border p-4 text-center transition ${
                                selectedCharacter === "male"
                                    ? "border-green-600 bg-green-50 ring-2 ring-green-600"
                                    : "border-gray-300 bg-white hover:border-gray-500"
                            }`}
                        >
                            <span className="block text-lg font-semibold text-gray-900">
                                Male
                            </span>

                            <span className="mt-1 block text-xs text-gray-600">
                                Original Maiyu
                            </span>

                            {selectedCharacter === "male" && (
                                <span className="mt-2 block text-xs font-semibold text-green-700">
                                    Selected
                                </span>
                            )}
                        </button>

                        {/* FEMALE */}

                        <button
                            type="button"
                            onClick={() =>
                                handleCharacterChange("female")
                            }
                            aria-pressed={
                                selectedCharacter === "female"
                            }
                            className={`rounded-xl border p-4 text-center transition ${
                                selectedCharacter === "female"
                                    ? "border-green-600 bg-green-50 ring-2 ring-green-600"
                                    : "border-gray-300 bg-white hover:border-gray-500"
                            }`}
                        >
                            <span className="block text-lg font-semibold text-gray-900">
                                Female
                            </span>

                            <span className="mt-1 block text-xs text-gray-600">
                                New Maiyu
                            </span>

                            {selectedCharacter === "female" && (
                                <span className="mt-2 block text-xs font-semibold text-green-700">
                                    Selected
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* SHARED AVATAR DISPLAY */}

            {selectedMode !== "live" && (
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
            )}

            {/* ACTIVE BUTTON */}

            <button
                onClick={handleActiveClick}
                className="rounded-md border border-green-500 bg-green-500 px-4 py-2 font-bold text-purple-500"
            >
                Active
            </button>

            {message && (
                <p className="text-center text-xl">
                    {message}
                </p>
            )}

            {/* INSTANT MODE */}

            {selectedMode === "instant" && (
                <VoiceControls
                    isRecording={instantIsRecording}
                    isStartingRecording={instantIsStartingRecording}
                    isProcessingAudio={instantIsProcessingAudio}
                    audioStatus={instantAudioStatus}
                    recordedAudioUrl={instantRecordedAudioUrl}
                    transcript={instantTranscript}
                    chatReply={instantChatReply}
                    responseAudioUrl={speechAudioUrl}
                    isSpeaking={instantIsSpeaking}
                    onStartRecording={startInstantRecording}
                    onStopRecording={stopInstantRecording}
                    onReplayResponseAudio={handleReplaySpeech}
                    onChatReplyChange={handleChatReplyChange}
                />
            )}

            {/* LIVE MODE */}

            {selectedMode === "live" && (
                <LiveAvatarStage
                    videoRef={liveVideoRef}
                    sessionState={liveSessionState}
                    isStreamReady={liveIsStreamReady}
                    isLoading={liveIsLoading}
                    error={liveError}
                    onStartSession={startLiveSession}
                    onStopSession={stopLiveSession}
                />
            )}

            {/* STUDIO MODE */}

            {selectedMode === "studio" && (
                <VoiceControls
                    isRecording={studioIsRecording}
                    isStartingRecording={studioIsStartingRecording}
                    isProcessingAudio={studioIsProcessingAudio}
                    audioStatus={studioAudioStatus}
                    recordedAudioUrl={studioRecordedAudioUrl}
                    transcript={studioTranscript}
                    chatReply={studioChatReply}
                    onStartRecording={startStudioRecording}
                    onStopRecording={stopStudioRecording}
                    onReplayResponseAudio={() => {}}
                />
            )}
        </main>
    );
}
