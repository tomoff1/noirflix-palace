import { useEffect, useMemo, useRef, useState } from "react";
import type HlsType from "hls.js";

type SmartVideoPlayerProps = {
  src: string;
  poster?: string | null;
  className?: string;
  autoPlay?: boolean;
  onVideoRef?: (video: HTMLVideoElement | null) => void;
  onTimeUpdate?: () => void;
  onError?: (message: string) => void;
};

function isHlsSource(src: string) {
  try {
    return new URL(src, window.location.origin).pathname.toLowerCase().endsWith(".m3u8");
  } catch {
    return src.toLowerCase().includes(".m3u8");
  }
}

export function SmartVideoPlayer({ src, poster, className, autoPlay = true, onVideoRef, onTimeUpdate, onError }: SmartVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const sourceUrl = useMemo(() => src, [src]);

  useEffect(() => {
    onVideoRef?.(videoRef.current);
    return () => onVideoRef?.(null);
  }, [onVideoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !sourceUrl) return;

    setError(null);
    let hls: HlsType | null = null;
    let cancelled = false;
    const hlsSource = isHlsSource(sourceUrl);

    if (hlsSource && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = sourceUrl;
    } else if (hlsSource) {
      import("hls.js").then(({ default: Hls }) => {
        if (cancelled || !Hls.isSupported()) return;
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 30,
          xhrSetup: (xhr) => {
            xhr.withCredentials = false;
          },
        });
        hls.loadSource(sourceUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          const message = data.details || "Flux vidéo indisponible";
          setError(message);
          onError?.(message);
          hls?.destroy();
        });
      });
    } else {
      video.src = sourceUrl;
    }

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [sourceUrl, onError]);

  const handleError = () => {
    if (error) return;
    const message = "Lecture impossible pour cette source.";
    setError(message);
    onError?.(message);
  };

  return (
    <div className="relative h-full w-full bg-black">
      <video
        ref={videoRef}
        controls
        autoPlay={autoPlay}
        playsInline
        preload="metadata"
        poster={poster ?? undefined}
        onTimeUpdate={onTimeUpdate}
        onError={handleError}
        className={className ?? "h-full w-full"}
      />
      {error && (
        <div className="absolute inset-x-4 bottom-4 rounded-lg border border-destructive/40 bg-background/90 p-3 text-sm text-foreground shadow-lg backdrop-blur">
          Ce flux ne peut pas être lu par le navigateur. Essaie un autre film ou une autre chaîne.
        </div>
      )}
    </div>
  );
}