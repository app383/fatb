import { useLang, tr } from "@/lib/i18n";
import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandHero } from "@/components/brand/BrandHero";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "F&B · Compagnon de Grossesse" },
      { name: "description", content: "Le compagnon de grossesse privé de Fatou & Bala : suivi FIV, journal de santé et souvenirs, synchronisés entre leurs appareils." },
      { property: "og:title", content: "F&B · Compagnon de Grossesse" },
      { property: "og:description", content: "Le compagnon de grossesse privé de Fatou & Bala, synchronisé entre leurs appareils." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate({ to: "/today", replace: true });
  }, [navigate]);

  return (
    <div className="bg-brand-backdrop flex min-h-dvh items-center justify-center text-ivory">
      <p className="text-sm tracking-wide text-rose-gold">Chargement de Maman & Bébé...</p>
    </div>
  );
}

