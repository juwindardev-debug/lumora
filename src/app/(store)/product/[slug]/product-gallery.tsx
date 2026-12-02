"use client";

import { Carousel } from "@/components/ui/carousel";

export function ProductGallery({
  name,
  images,
}: {
  name: string;
  images: { id: string; url: string }[];
}) {
  const slides =
    images.length > 0
      ? images.map((img) => ({
          key: img.id,
          node: (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img.url}
              alt={name}
              className="aspect-square w-full rounded-[var(--radius-lg)] border border-border object-cover"
            />
          ),
        }))
      : [
          {
            key: "placeholder",
            node: (
              <div className="grid aspect-square w-full place-items-center rounded-[var(--radius-lg)] border border-border bg-surface-2 text-muted">
                Tanpa gambar
              </div>
            ),
          },
        ];

  return <Carousel slides={slides} ariaLabel={`Galeri ${name}`} />;
}
