import { useEffect, useRef } from "react";
const PROXY = "/api/public/video-proxy?u=";
export function StreamPlayer({ src, poster }: { src: string; poster?: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    const direct = src.startsWith("http");
    const feed = direct && src.includes(".m3u8") ? PROXY + encodeURIComponent(src) : src;
    let hls: any;
    if (feed.includes(".m3u8")) {
      if (v.canPlayType("application/vnd.apple.mpegurl")) v.src = feed;
      else import("hls.js").then(({ default: Hls }) => {
        if (!Hls.isSupported()) { v.src = feed; return; }
        hls = new Hls({ maxBufferLength: 40 });
        hls.loadSource(feed); hls.attachMedia(v);
      });
    } else v.src = feed;
    return () => { if (hls) hls.destroy(); };
  }, [src]);
  return <video ref={ref} controls playsInline poster={poster || undefined} className="w-full aspect-video bg-black rounded-xl" />;
}
