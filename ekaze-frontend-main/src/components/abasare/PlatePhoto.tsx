import { mediaUrl } from "@/api/abasareService";

// Small clickable photo (opens full size in a new tab)
export const PlatePhoto = ({ path, alt }: { path?: string | null; alt: string }) => {
  const src = mediaUrl(path);
  if (!src) return <span className="text-xs text-slate-400">—</span>;
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block w-16 h-10 rounded-md overflow-hidden border border-slate-200 bg-slate-50">
      <img src={src} alt={alt} className="w-full h-full object-cover" loading="lazy" />
    </a>
  );
};

export default PlatePhoto;
