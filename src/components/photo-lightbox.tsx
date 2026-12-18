import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { closePhotoLightbox, usePhotoLightbox } from "@/lib/photo-lightbox";

export function PhotoLightbox() {
  const photo = usePhotoLightbox();

  return (
    <Dialog open={photo !== null} onOpenChange={(open) => !open && closePhotoLightbox()}>
      <DialogContent className="w-auto max-w-[calc(100vw-2rem)] gap-3 p-3 sm:max-w-xl">
        <DialogTitle className="pr-8 text-base">{photo?.name}</DialogTitle>
        <DialogDescription className="sr-only">Employee photo</DialogDescription>
        {photo && (
          <img
            src={photo.src}
            alt={photo.name}
            className="max-h-[75vh] w-full rounded-md object-contain"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
