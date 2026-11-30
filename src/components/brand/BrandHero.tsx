import { useLang, tr } from "@/lib/i18n";
import logo from "@/assets/fb_logo_circle.webp";
import illustration from "@/assets/pregnant_woman_rosegold.webp";
import { cn } from "@/lib/utils";

/** Circular F&B logo above the rose-gold pregnant-woman illustration (never cropped). */
export function BrandHero({ compact = false, className }: { compact?: boolean; className?: string }) {
  useLang();
  return (
    <div className={cn("flex w-full flex-col items-center", compact ? "gap-3" : "gap-5", className)}>
      <img
        src={logo}
        alt={tr("F&B · Compagnon de Grossesse")}
        width={512}
        height={512}
        decoding="async"
        className={cn(
          "shrink-0 rounded-full object-contain shadow-rose-glow ring-1 ring-rose-gold/40",
          compact ? "size-16 sm:size-20" : "size-20 sm:size-24",
        )}
      />
      <div className="flex w-full justify-center">
        <img
          src={illustration}
          alt={tr("Illustration or rosé d'une future maman, les mains sur le ventre")}
          width={1376}
          height={768}
          decoding="async"
          className={cn(
            "block h-auto w-auto max-w-full rounded-3xl object-contain shadow-rose-glow ring-1 ring-rose-gold/25",
            compact ? "max-h-[26dvh] lg:max-h-[46dvh]" : "max-h-[42dvh]",
          )}
        />
      </div>
    </div>
  );
}
