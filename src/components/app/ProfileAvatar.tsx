import { useLang, tr, localize } from "@/lib/i18n";
import { useProfile } from "@/hooks/use-profile";
import { useMediaUrl } from "@/lib/storage";

export function ProfileAvatar({ size = 40 }: { size?: number }) {
  useLang();
  const { data: profile } = useProfile();
  const { data: url } = useMediaUrl(profile?.profile_photo_path);
  const initial = (profile?.profile_name || "F").charAt(0).toUpperCase();
  return url ? (
    <img src={url} alt={tr("Photo de profil")} style={{ width: size, height: size }} className="rounded-full border-2 border-secondary object-cover" />
  ) : (
    <span style={{ width: size, height: size }} className="grid place-items-center rounded-full border-2 border-secondary bg-muted font-display font-semibold text-primary">
      {localize(initial)}
    </span>
  );
}
