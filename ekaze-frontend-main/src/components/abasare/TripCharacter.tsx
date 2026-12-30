import { Check, Clock } from "lucide-react";

// Same cartoon characters as the mobile app (public/peeps/p1..p10.png).
// The same trip always gets the same character: yellow + clock while in progress, green + tick when finished.
export const TripCharacter = ({ id, active, size = 40 }: { id: number; active: boolean; size?: number }) => {
  const n = (Math.abs(Number(id) || 0) % 10) + 1;
  return (
    <span className="relative inline-block shrink-0" style={{ width: size + 4, height: size + 4 }}>
      <span
        className="block rounded-full overflow-hidden"
        style={{ width: size, height: size, background: active ? "#FFD166" : "#B7E4C7" }}
      >
        <img src={`/peeps/p${n}.png`} alt="" className="w-full h-full object-cover" loading="lazy" />
      </span>
      <span
        className={`absolute right-0 bottom-0 inline-flex items-center justify-center rounded-full border-2 border-white ${
          active ? "bg-[#2478b8]" : "bg-green-700"
        }`}
        style={{ width: 18, height: 18 }}
      >
        {active ? <Clock className="w-2.5 h-2.5 text-white" /> : <Check className="w-2.5 h-2.5 text-white" />}
      </span>
    </span>
  );
};
