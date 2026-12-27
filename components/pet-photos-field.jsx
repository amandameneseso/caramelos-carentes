"use client";

import Image from "next/image";
import { generateReactHelpers } from "@uploadthing/react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { errorClass } from "./form-fields";
import { cn } from "@/lib/utils";

const { useUploadThing } = generateReactHelpers();

// Mesmos limites de convex/pets.js e app/api/uploadthing/core.js.
const MAX_IMAGES = 5;
const MAX_FILE_MB = 10;

// Fotos do pet: envia na hora e guarda só os endereços.
// - onAdd(urls) / onRemove(url): mudam a lista de quem usa
// - onUploadingChange(bool): avisa enquanto há envio em andamento
export default function PetPhotosField({
  images,
  onAdd,
  onRemove,
  isUploading,
  onUploadingChange,
  error,
}) {
  const remaining = MAX_IMAGES - images.length;

  const { startUpload } = useUploadThing("petImages", {
    onClientUploadComplete: (files) => onAdd(files.map((file) => file.ufsUrl)),
    onUploadError: (uploadError) => {
      console.error("Erro ao enviar as fotos.", uploadError);
      toast.error("Não foi possível enviar as fotos. Tente novamente.");
    },
  });

  const handleFiles = async (e) => {
    const chosen = Array.from(e.target.files);
    e.target.value = ""; // permite escolher o mesmo arquivo de novo

    let files = chosen.filter((file) => file.type.startsWith("image/"));
    if (files.length < chosen.length) {
      toast.warning("Só dá para enviar imagens.");
    }
    const smallEnough = files.filter(
      (file) => file.size <= MAX_FILE_MB * 1024 * 1024,
    );
    if (smallEnough.length < files.length) {
      toast.warning(`Cada foto pode ter no máximo ${MAX_FILE_MB} MB.`);
    }
    files = smallEnough;
    if (files.length > remaining) {
      toast.warning(
        `São no máximo ${MAX_IMAGES} fotos por pet. As que passaram do limite ficaram de fora.`,
      );
      files = files.slice(0, remaining);
    }
    if (files.length === 0) return;

    onUploadingChange(true);
    try {
      await startUpload(files);
    } finally {
      onUploadingChange(false);
    }
  };

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
        {images.map((url, index) => (
          <li key={url}>
            <div className="bg-background-100 relative aspect-square overflow-hidden rounded-[10px]">
              <Image
                src={url}
                alt={`Foto ${index + 1}`}
                fill
                sizes="(max-width: 640px) 50vw, 200px"
                className="object-cover"
              />
            </div>
            <button
              type="button"
              onClick={() => onRemove(url)}
              aria-label={`Remover foto ${index + 1}`}
              className="text-primary-700 hover:text-ink-900 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              Remover
            </button>
          </li>
        ))}
        {remaining > 0 && (
          <li>
            <label
              className={cn(
                "border-ink-300 hover:border-ink-900 has-focus-visible:outline-primary-700 flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-2 border-dashed p-2 text-center font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2",
                isUploading && "cursor-default opacity-60",
              )}
            >
              <Plus className="size-6" aria-hidden="true" />
              <span aria-live="polite">
                {isUploading ? "Enviando..." : "Adicionar fotos"}
              </span>
              <input
                type="file"
                name="images"
                accept="image/*"
                multiple
                onChange={handleFiles}
                disabled={isUploading}
                aria-describedby={error ? "images-erro" : undefined}
                className="sr-only"
              />
            </label>
          </li>
        )}
      </ul>
      {error && (
        <p id="images-erro" className={`${errorClass} mt-1.5`}>
          {error}
        </p>
      )}
    </div>
  );
}
