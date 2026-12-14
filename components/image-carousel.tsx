"use client";

import Image from "next/image";
import { useState } from "react";

export type CarouselImage = {
  id: number;
  imageUrl: string;
};

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === "left" ? "m14.5 5-7 7 7 7" : "m9.5 5 7 7-7 7"} />
    </svg>
  );
}

const frameClass =
  "relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900";

const arrowClass =
  "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function ImageCarousel({ images }: { images: CarouselImage[] }) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) return null;

  const count = images.length;
  const current = Math.min(index, count - 1);

  if (count === 1) {
    return (
      <div className={frameClass}>
        <Image
          src={images[0].imageUrl}
          alt="Attached image"
          fill
          sizes="(max-width: 768px) 100vw, 640px"
          className="object-cover"
        />
      </div>
    );
  }

  const go = (next: number) => setIndex((next + count) % count);

  return (
    <div
      className={frameClass}
      role="group"
      aria-roledescription="carousel"
      aria-label={`${count} attached images`}
    >
      {images.map((image, i) => (
        <div
          key={image.id}
          className={`absolute inset-0 transition-opacity duration-300 ${
            i === current ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          aria-hidden={i !== current}
        >
          <Image
            src={image.imageUrl}
            alt={`Attached image ${i + 1} of ${count}`}
            fill
            sizes="(max-width: 768px) 100vw, 640px"
            className="object-cover"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={() => go(current - 1)}
        aria-label="Previous image"
        className={`${arrowClass} left-2`}
      >
        <Chevron direction="left" />
      </button>
      <button
        type="button"
        onClick={() => go(current + 1)}
        aria-label="Next image"
        className={`${arrowClass} right-2`}
      >
        <Chevron direction="right" />
      </button>

      <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[11px] font-medium text-white">
        {current + 1}/{count}
      </span>

      <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5">
        {images.map((image, i) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show image ${i + 1}`}
            aria-current={i === current}
            className={`h-1.5 rounded-full transition-all ${
              i === current
                ? "w-5 bg-white"
                : "w-1.5 bg-white/70 hover:bg-white"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
