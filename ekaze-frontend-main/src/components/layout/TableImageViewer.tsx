import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Shown = { src: string; name: string };

/** Find the person's name next to the picture (alt text, or the text in the same cell). */
const nameFor = (img: HTMLImageElement): string => {
  const alt = (img.getAttribute("alt") || "").trim();
  const cell = img.closest("td");
  const text = (cell?.innerText || "").split("\n").map((s) => s.trim()).find(Boolean) || "";
  if (text) return text;
  return alt && !/avatar|photo|image|profile/i.test(alt) ? alt : "";
};

/**
 * One place for every table: a click on a picture in a table cell opens it full size,
 * with a small round picture and the name on top (like a photo viewer).
 */
export const TableImageViewer = () => {
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const img = (e.target as HTMLElement | null)?.closest?.("main table td img") as HTMLImageElement | null;
      if (!img || !img.src || img.naturalWidth < 2) return;
      e.preventDefault();
      e.stopPropagation(); // do not also open the row
      setShown({ src: img.currentSrc || img.src, name: nameFor(img) });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShown(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  if (!shown) return null;
  return createPortal(
    <div className="fixed inset-0 z-[200] bg-white flex flex-col" role="dialog" aria-modal="true">
      <div className="h-[76px] shrink-0 flex items-center justify-between px-6 md:px-8 border-b border-slate-100">
        <div className="flex items-center gap-4 min-w-0">
          <img src={shown.src} alt="" className="w-12 h-12 rounded-full object-cover object-center shrink-0" />
          {shown.name && <span className="text-[17px] text-[#1f2a37] truncate">{shown.name}</span>}
        </div>
        <button
          type="button"
          onClick={() => setShown(null)}
          className="w-10 h-10 rounded-full flex items-center justify-center text-[#1f2a37] hover:bg-slate-100 cursor-pointer"
          title="Close"
        >
          <X className="w-6 h-6" />
        </button>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center p-6 md:p-12" onClick={() => setShown(null)}>
        <img src={shown.src} alt={shown.name} className="max-w-full max-h-full object-contain" onClick={(e) => e.stopPropagation()} />
      </div>
    </div>,
    document.body
  );
};

export default TableImageViewer;
