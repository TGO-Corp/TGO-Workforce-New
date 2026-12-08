import { useState } from "react";
import { Expand, ImageOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { awardPhotoSrc, type Award } from "@/data/award-api";
import { formatDate } from "@/data/employees";
import { cn } from "@/lib/utils";

/** The award attachment is independent of an employee's profile avatar. */
export function AwardPhoto({ award, className }: { award: Award; className?: string }) {
  const [open, setOpen] = useState(false);
  const [failedSource, setFailedSource] = useState<string>();
  const src = awardPhotoSrc(award);
  if (!src || src === failedSource)
    return (
      <span
        className={cn(
          "flex h-16 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed bg-muted/30 text-[10px] text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-4" aria-hidden="true" />
        {src ? "Photo unavailable" : "No photo"}
      </span>
    );
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View photo: ${award.title} for ${award.employeeName}`}
        className={cn(
          "group relative block h-16 w-24 shrink-0 overflow-hidden rounded-md border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <img
          src={src}
          alt={`${award.title} recognition photo`}
          loading="lazy"
          className="size-full object-cover transition-transform group-hover:scale-105"
          onError={() => setFailedSource(src)}
        />
        <span className="absolute right-1 top-1 rounded bg-background/90 p-1 text-foreground">
          <Expand className="size-3" aria-hidden="true" />
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-2rem)] flex-col sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{award.title}</DialogTitle>
            <DialogDescription>
              {award.employeeName} · {formatDate(award.awardedDate)}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-auto">
            <img
              src={src}
              alt={`${award.title} for ${award.employeeName}`}
              className="mx-auto max-h-[65dvh] w-full rounded-md object-contain"
            />
            {award.description && (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                {award.description}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
