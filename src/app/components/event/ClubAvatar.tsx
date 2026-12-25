"use client";
// A club's initials on a tilted tile, tinted from one of the club's posters.
import { useImageInfo } from "@/lib/imageInfo";

export const clubLetters = (account: string) =>
  (account.replace(/^(uwaterloo|your|uw)[._]?/i, "").replace(/[^a-z0-9]/gi, "") || account).slice(0, 2).toUpperCase();

export default function ClubAvatar({ account, image, id, size }: { account: string; image?: string; id?: string; size: "sm" | "lg" }) {
  const info = useImageInfo(image, id);
  const style = info?.avatar ? { background: info.avatar.bg, color: info.avatar.fg } : undefined;
  return (
    <span className={`ev-cm ev-cm-${size}`} style={style} aria-hidden="true">
      {clubLetters(account)}
    </span>
  );
}
