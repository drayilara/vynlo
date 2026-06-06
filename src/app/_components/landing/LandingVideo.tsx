"use client";

import { useRef, useEffect, useState, useCallback, memo } from "react";

interface LandingVideoProps {
  src: string;
  poster: string;
  alt: string;
  lazy?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const LandingVideo = memo(function LandingVideo({
  src,
  poster,
  alt,
  lazy = false,
  className,
  style,
}: LandingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(!lazy);
  const [muted, setMuted] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Listen for other videos unmuting — mute ourselves
  useEffect(() => {
    const handler = (e: Event) => {
      if ((e as CustomEvent).detail !== src && videoRef.current) {
        videoRef.current.muted = true;
        setMuted(true);
      }
    };
    document.addEventListener("vynlo-video-unmute", handler);
    return () => document.removeEventListener("vynlo-video-unmute", handler);
  }, [src]);

  const toggleMute = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    const willUnmute = v.muted;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (willUnmute) {
      document.dispatchEvent(new CustomEvent("vynlo-video-unmute", { detail: src }));
    }
  }, [src]);

  const handleRestart = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.muted = false;
    setMuted(false);
    document.dispatchEvent(new CustomEvent("vynlo-video-unmute", { detail: src }));
    v.play().catch(() => {});
  }, [src]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Lazy loading via IntersectionObserver
  useEffect(() => {
    if (!lazy || isVisible) return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [lazy, isVisible]);

  // Play/pause based on viewport visibility
  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [prefersReducedMotion, isVisible]);

  if (prefersReducedMotion) {
    return (
      <div ref={containerRef} className={className} style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={poster}
          alt={alt}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={className} style={style}>
      {isVisible ? (
        <>
          <video
            ref={videoRef}
            src={src}
            poster={poster}
            muted
            autoPlay
            loop
            playsInline
            preload={lazy ? "metadata" : "auto"}
            aria-label={alt}
            onClick={handleRestart}
            style={{ width: "100%", height: "100%", objectFit: "cover", cursor: "pointer" }}
          />
          <button
            onClick={toggleMute}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 backdrop-blur-[8px] flex items-center justify-center border border-white/10 cursor-pointer"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            <span className="material-symbols-outlined text-[16px] text-white">
              {muted ? "volume_off" : "volume_up"}
            </span>
          </button>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster}
          alt={alt}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
    </div>
  );
});
