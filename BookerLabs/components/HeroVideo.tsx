"use client";

import { useState, type CSSProperties } from "react";

// Theme behaviour: clicking the hero swaps the poster for the YouTube embed.
export default function HeroVideo({ className, style, src }: { className?: string; style?: CSSProperties; src: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <div className="embed-container ">
        <iframe
          height="675"
          src={src}
          frameBorder="0"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        ></iframe>
      </div>
    );
  }
  return <div className={className} style={style} data-video={src} onClick={() => setPlaying(true)}></div>;
}
