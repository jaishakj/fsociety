import { motion } from "motion/react";
import { FileIcon, UploadCloud, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";

import { layoutTransition } from "@/animations/presets";
import { cn } from "@/lib/utils";

/**
 * Multi-file selection surface that gathers chosen files into a single visual
 * stack. The raw `File` objects are preserved and passed to the consumer; no
 * upload is simulated. Useful as a ready-made building block for future upload
 * flows.
 */
export function MultiFileDropzone({
  onFilesSelected,
  accept,
  maxFiles = 8,
  label = "Drop files here or browse",
  hint = "Images and documents",
  className,
}: {
  onFilesSelected?: (files: File[]) => void;
  accept?: string;
  maxFiles?: number;
  label?: string;
  hint?: string;
  className?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<Map<File, string>>(new Map());
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  useEffect(
    () => () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current.clear();
    },
    [],
  );

  const previewFor = (file: File) => {
    if (!file.type.startsWith("image/")) return null;
    const existing = urlsRef.current.get(file);
    if (existing) return existing;
    const url = URL.createObjectURL(file);
    urlsRef.current.set(file, url);
    return url;
  };

  const commit = (next: File[]) => {
    for (const [file, url] of urlsRef.current) {
      if (!next.includes(file)) {
        URL.revokeObjectURL(url);
        urlsRef.current.delete(file);
      }
    }
    setFiles(next);
    onFilesSelected?.(next);
  };

  const addFiles = (incoming: FileList | File[]) => {
    const candidates = Array.from(incoming);
    const merged = [...files];
    for (const file of candidates) {
      if (merged.length >= maxFiles) break;
      const exists = merged.some(
        (current) =>
          current.name === file.name &&
          current.size === file.size &&
          current.lastModified === file.lastModified,
      );
      if (!exists) merged.push(file);
    }
    if (merged.length !== files.length) commit(merged);
  };

  const removeFile = (file: File) => {
    commit(files.filter((current) => current !== file));
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 0) addFiles(event.dataTransfer.files);
  };

  return (
    <div className={cn("rounded-3xl border border-dashed border-white/15 bg-[var(--color-panel)]/60 p-4 transition-colors", dragging && "border-[var(--color-signal)] bg-[var(--color-signal)]/5", className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple
        className="sr-only"
        onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={onDrop}
        className="flex flex-col gap-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex h-20 w-16 shrink-0 items-end justify-center" aria-hidden="true">
          {files.length > 0 ? (
            files.slice(0, 4).map((file, index) => {
              const url = previewFor(file);
              return (
                <motion.div
                  key={`${file.name}-${file.lastModified}`}
                  layout
                  transition={layoutTransition}
                  initial={{ opacity: 0, y: 10, scale: 0.85 }}
                  animate={{
                    opacity: 1,
                    y: index * -3,
                    x: index * 3,
                    rotate: (index - 1) * 3.5,
                    scale: 1 - index * 0.035,
                  }}
                  className="absolute inset-0 overflow-hidden rounded-xl border border-white/15 bg-[var(--color-void)] shadow-lg"
                  style={{ zIndex: 10 - index }}
                >
                  {url ? (
                    <img src={url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="grid h-full w-full place-items-center text-[var(--color-steel)]">
                      <FileIcon size={22} />
                    </span>
                  )}
                </motion.div>
              );
            })
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-white/5 text-[var(--color-steel)]">
              <UploadCloud size={22} />
            </span>
          )}
          {files.length > 0 ? (
            <motion.span
              layout
              className="absolute -right-2 -top-2 z-20 grid h-6 min-w-6 place-items-center rounded-full bg-[var(--color-signal)] px-1 text-[10px] font-bold text-[var(--color-void)]"
            >
              {files.length}
            </motion.span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--color-paper)]"
          >
            {files.length > 0 ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : label}
            <span className="text-xs font-normal text-[var(--color-signal)] underline underline-offset-2">
              browse
            </span>
          </label>
          <p className="mt-1 text-xs text-[var(--color-steel)]">{hint}</p>
          {files.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {files.slice(0, 3).map((file) => (
                <li
                  key={`${file.name}-${file.lastModified}`}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border border-white/10 bg-black/20 px-2 py-1 text-[10px] text-[var(--color-steel)]"
                >
                  <span className="max-w-32 truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => removeFile(file)}
                    className="grid h-4 w-4 place-items-center rounded-full hover:bg-white/10"
                  >
                    <X size={10} aria-hidden="true" />
                  </button>
                </li>
              ))}
              {files.length > 3 ? <li className="px-1 py-1 text-[10px]">+{files.length - 3} more</li> : null}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
