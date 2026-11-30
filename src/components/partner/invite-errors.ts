export function inviteErrorMessage(raw: string): string {
  if (raw.includes("already_member")) return "Ce compte partage déjà le suivi d'une autre personne.";
  if (raw.includes("has_partners")) return "Ce compte a déjà un partenaire lié : retirez-le d'abord dans Réglages.";
  if (raw.includes("own_invite")) return "C'est votre propre invitation : envoyez-la à votre partenaire.";
  if (raw.includes("invalid_invite")) return "Ce code n'est plus valable. Demandez une nouvelle invitation.";
  return "Action impossible pour le moment. Réessayez.";
}
