// First-login starter data, ported from DataSyncRepository.ensureDefaultCollectionsSeeded.
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_CHECKLIST, PRENATAL_AGENDA } from "@/lib/content/checklist";

export async function seedDefaultsOnce(userId: string, currentWeek: number) {
  // Claim the seed atomically so two tabs never seed twice.
  const { data: claimed, error } = await supabase
    .from("profiles")
    .update({ seeded_defaults: true })
    .eq("user_id", userId)
    .eq("seeded_defaults", false)
    .select("user_id");
  if (error || !claimed?.length) return false;

  const now = Date.now();
  await Promise.all([
    supabase.from("checklist_items").insert(
      DEFAULT_CHECKLIST.map((item, index) => ({ user_id: userId, category: item.category, title: item.title, order_index: index })),
    ),
    supabase.from("appointments").insert(
      PRENATAL_AGENDA.map((a) => ({
        user_id: userId,
        title: a.title,
        week_suggested: a.targetWeek,
        scheduled_at: new Date(now + Math.max(1, a.targetWeek - currentWeek) * 7 * 86_400_000).toISOString(),
        doctor_name: "Dr. Laurent (Gynécologue)",
        location: "Maternité / Centre de Santé",
        notes: a.description,
      })),
    ),
    supabase.from("baby_names").insert([
      { user_id: userId, name: "Amina", gender: "FILLE", origin_or_meaning: "Fidèle, digne de confiance & douce", mom_rating: 5, dad_rating: 5, is_favorite: true, notes: "Notre coup de cœur commun !" },
      { user_id: userId, name: "Ibrahim", gender: "GARCON", origin_or_meaning: "Père des nations, noble & protecteur", mom_rating: 5, dad_rating: 5, is_favorite: true, notes: "Très beau prénom cher à Bala" },
      { user_id: userId, name: "Mariam", gender: "FILLE", origin_or_meaning: "Gracieuse, pure & lumineuse", mom_rating: 4, dad_rating: 5, is_favorite: true, notes: "Doux et mélodieux" },
    ]),
    supabase.from("couple_notes").insert([
      { user_id: userId, author: "Bala", recipient: "Fatou", title: "Tu es formidable, ma femme ❤️", message: "Chaque jour qui passe à tes côtés et avec notre bébé me remplit de fierté. Tu portes la vie avec tant de grâce et de courage. Je suis là avec toi à chaque instant.", logged_at: new Date(now).toISOString() },
      { user_id: userId, author: "Fatou & Bala", recipient: "Bébé", title: "Lettre d'amour à notre trésor 👶", message: "À notre petit amour qui grandit au chaud, papa et maman ont hâte de te serrer dans leurs bras. La chambre est presque prête, et nous t'aimons déjà infiniment.", logged_at: new Date(now + 1000).toISOString() },
    ]),
    supabase.from("medical_contacts").insert({
      user_id: userId,
      type: "PHARMACY",
      name: "Stop & Shop Pharmacy",
      phone: "17188866262",
      address: "31-06 Farrington St, Flushing, NY 11354",
      notes: "Pharmacie FIV • Renouvellement Estrace & Progestérone IM",
    }),
  ]);
  return true;
}
