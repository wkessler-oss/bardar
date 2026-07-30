import { useEffect, useRef } from "react";
import Hls from "hls.js";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";

const videoSrc =
  "https://stream.mux.com/T6oQJQ02cQ6N01TR6iHwZkKFkbepS34dkkIc9iukgy400g.m3u8";
const posterSrc =
  "https://images.unsplash.com/photo-1647356191320-d7a1f80ca777?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGRhcmslMjB0ZWNobm9sb2d5JTIwbmV1cmFsJTIwbmV0d29ya3xlbnwxfHx8fDE3Njg5NzIyNTV8MA&ixlib=rb-4.1.0&q=80&w=1080";

export default function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(videoSrc);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch((e) => console.log("Auto-play prevented:", e));
      });
      return () => {
        hls.destroy();
      };
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = videoSrc;
      video.addEventListener("loadedmetadata", () => {
        video.play().catch((e) => console.log("Auto-play prevented:", e));
      });
    }
  }, []);

  return (
    <section className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-white text-ink">
      {/* Background video */}
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        poster={posterSrc}
        className="absolute inset-0 h-full w-full object-cover opacity-40"
      />

      {/* Light overlay so the video reads under dark text */}
      <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px]" />

      {/* Decorative gradient glows */}
      <div className="pointer-events-none absolute left-[20%] top-[-20%] h-[600px] w-[600px] rounded-full bg-[rgba(48,84,255,0.10)] blur-[120px] mix-blend-multiply" />
      <div className="pointer-events-none absolute bottom-[-10%] right-[20%] h-[500px] w-[500px] rounded-full bg-[rgba(31,202,82,0.12)] blur-[120px] mix-blend-multiply" />

      {/* Content */}
      <div className="relative z-10 mx-auto mt-20 flex max-w-5xl flex-col items-center space-y-12 px-6 text-center">
        {/* Pre-headline */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="font-serif text-3xl leading-[1.1] text-ink sm:text-5xl lg:text-[48px]"
        >
          The future of going out
        </motion.p>

        {/* Main headline */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="bg-gradient-to-b from-ink via-ink to-accent bg-clip-text font-sans text-6xl font-semibold leading-[0.9] tracking-tighter text-transparent sm:text-8xl lg:text-[136px]"
        >
          Know the night
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="max-w-xl font-sans text-lg leading-[1.65] text-ink sm:text-[20px]"
        >
          Live crowd and vibe tracking for the bars near you. Find the spot
          that&apos;s actually buzzing, and skip the dead ones.
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="flex flex-col items-center gap-6 sm:flex-row"
        >
          {/* Primary */}
          <a
            href="#"
            className="group flex items-center gap-3 rounded-full bg-accent py-2 pl-6 pr-2 text-white transition-all hover:scale-105 hover:bg-accent-dark hover:shadow-[0_0_20px_rgba(48,84,255,0.35)]"
          >
            <span className="font-sans text-lg font-medium">Get notified</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
              <ArrowRight className="h-5 w-5 text-accent" />
            </span>
          </a>

          {/* Secondary */}
          <a
            href="#"
            className="group flex items-center gap-2 rounded-lg px-4 py-2 text-ink/70 backdrop-blur-sm transition-colors hover:bg-black/5 hover:text-ink"
          >
            <span className="font-sans">See how it works</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
