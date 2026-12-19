import { useEffect, useRef } from "react";
export function StreamPlayer({ src, poster }: { src: string; poster?: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    let hls: any;
    if (src.includes(".m3u8")) {
      if (v.canPlayType("application/vnd.apple.mpegurl")) v.src = src;
      else import("hls.js").then(({ default: Hls }) => {
        if (!Hls.isSupported()) { v.src = src; return; }
        hls = new Hls({ maxBufferLength: 40 });
        hls.loadSource(src); hls.attachMedia(v);
      });
    } else v.src = src;
    return () => { if (hls) hls.destroy(); };
  }, [src]);
  return <video ref={ref} controls playsInline poster={poster || undefined} className="w-full aspect-video bg-black rounded-xl" />;
}
