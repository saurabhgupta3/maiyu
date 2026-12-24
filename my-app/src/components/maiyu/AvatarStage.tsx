"use client";

import Image from "next/image";
import type { RefObject } from "react";

interface AvatarStageProps {
    imgSrc: string;
    avatarVideoUrl: string;
    avatarVideoRef: RefObject<HTMLVideoElement | null>;
    onCancelVideo: () => void;
    onVideoPlay: () => void;
    onVideoEnded: () => void;
    onVideoError: () => void;
}

const AvatarStage = ({
    imgSrc,
    avatarVideoUrl,
    avatarVideoRef,
    onCancelVideo,
    onVideoPlay,
    onVideoEnded,
    onVideoError,
}: AvatarStageProps) => {
    return (
        <div className="flex w-full flex-col items-center gap-3">
            {/* Avatar image or generated video */}
            <div className="relative aspect-square w-full max-w-[360px] overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 sm:max-w-[400px] dark:border-neutral-800 dark:bg-neutral-900">
                {avatarVideoUrl ? (
                    <video
                        ref={avatarVideoRef}
                        src={avatarVideoUrl}
                        controls
                        autoPlay
                        playsInline
                        className="h-full w-full object-contain"
                        onPlay={onVideoPlay}
                        onEnded={onVideoEnded}
                        onError={onVideoError}
                    />
                ) : (
                    <Image
                        src={imgSrc}
                        alt="Maiyu character"
                        height={400}
                        width={400}
                        priority
                        className="h-full w-full object-contain"
                    />
                )}
            </div>

            {/* Cancel generated video */}
            {avatarVideoUrl && (
                <button
                    type="button"
                    onClick={onCancelVideo}
                    className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                    Cancel video
                </button>
            )}
        </div>
    );
};

export default AvatarStage;
