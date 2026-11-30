import { useLang, localize, tr } from "@/lib/i18n";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Trash2, Pencil, Luggage } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { DEFAULT_CHECKLIST, hospitalRecordsTitle } from "@/lib/content/checklist";
import { ShoppingList } from "@/components/shopping/ShoppingList";
import { CarePlanChecklist } from "@/components/plan/CarePlanChecklist";
import { useRows, useInsertRow, useUpdateRow, useDeleteRow } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";

const categories = [...new Set(DEFAULT_CHECKLIST.map(item => item.category))];
export function ChecklistPage({ bag = false }: { bag?: boolean }) {
  const lang = useLang();
  const query = useRows("checklist_items", { orderBy: "order_index", ascending: true });
  const insert = useInsertRow("checklist_items", "Article ajouté");
  const update = useUpdateRow("checklist_items");
  const remove = useDeleteRow("checklist_items");
  const { momName, dadName } = usePregnancy();
  const [filter, setFilter] = useState("Toutes");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "Valise Maternité (Maman)");
  const openAdd = () => { setEditingId(null); setTitle(""); setCategory(categories[0] ?? "Valise Maternité (Maman)"); setOpen(true); };
  const openEdit = (item: { id: string; title: string; category: string }) => { setEditingId(item.id); setTitle(item.title); setCategory(item.category); setOpen(true); };
  const items = query.data ?? [];
  const visible = items.filter(item => !bag || filter === "Toutes" || item.category === filter);
  const checked = visible.filter(item => item.is_checked).length;
  const percentage = visible.length ? Math.floor(checked / visible.length * 100) : 0;
  const allCategories = [...new Set([...categories, ...items.map(item => item.category)])];
  const display = (text: string) => tr(hospitalRecordsTitle(text, lang)).replaceAll("Fatou", momName).replaceAll("Bala", dadName);
  return <div className="space-y-5 pb-6">
    <PageHeader title={localize(bag ? "Valise de Maternité & Jour J" : "Essentiels & Valise")} subtitle={localize(bag ? `Pour ${momName} & ${dadName}` : "Plan")} icon={<Luggage />} action={<Button className="min-h-11" onClick={openAdd} aria-label={tr("Ajouter un article personnalisé")}><Plus className="size-4" />{tr("Ajouter")}</Button>} />
    <section className="card-soft space-y-3 p-5" aria-label={tr("Progression")}>
      <h2 className="text-lg">{localize(bag ? "Préparation de la valise" : "Vos essentiels, à votre rythme")}</h2>
      <p className="text-sm text-muted-foreground" aria-live="polite">{localize(checked)} / {localize(visible.length)} {tr("articles prêts (")}{localize(percentage)}%)</p>
      <Progress value={percentage} aria-label={tr("Articles prêts")} />
    </section>
    {!bag && <CarePlanChecklist />}
    {!bag && <ShoppingList />}
    {localize(bag && <div className="flex flex-wrap gap-2 pb-2" aria-label={tr("Catégories")}>{["Toutes", ...allCategories].map(cat => <Button key={cat} className="min-h-11 shrink-0" variant={filter === cat ? "default" : "soft"} aria-pressed={filter === cat} onClick={() => setFilter(cat)}>{localize(cat)}</Button>)}</div>)}
    {localize(query.isPending ? <div role="status" className="h-32 animate-pulse rounded-2xl bg-muted p-5">{tr("Chargement des articles…")}</div> : query.isError ? <div role="alert" className="card-soft p-5"><p>{tr("Impossible de charger les articles.")}</p><Button variant="soft" onClick={() => void query.refetch()}>{tr("Réessayer")}</Button></div> : <>
      {localize(!visible.length && <p className="card-soft whitespace-pre-line p-6 text-center text-muted-foreground">{localize("Aucun article dans cette catégorie.\nAppuyez sur 'Ajouter' pour en créer un !")}</p>)}
      {allCategories.filter(cat => visible.some(item => item.category === cat)).map(cat => {
        const group = visible.filter(item => item.category === cat);
        return <section className="card-soft overflow-hidden" key={cat}>
          <div className="flex items-center justify-between gap-3 bg-muted p-4"><h2 className="text-base">{localize(cat)}</h2><span className="shrink-0 text-sm text-muted-foreground">{localize(group.filter(item => item.is_checked).length)}/{localize(group.length)}</span></div>
          <ul className="divide-y divide-border">{group.map(item => <li key={item.id} className="flex items-center gap-2 px-4 py-2">
            <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 py-2"><input type="checkbox" className="size-5 shrink-0 accent-primary" checked={item.is_checked} disabled={update.isPending} onChange={() => update.mutate({ id: item.id, values: { is_checked: !item.is_checked } })} /><span className={item.is_checked ? "text-sm text-muted-foreground line-through" : "text-sm"}>{localize(display(item.title))}</span></label>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={localize(`Modifier ${display(item.title)}`)} onClick={() => openEdit(item)}><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={localize(`Supprimer ${display(item.title)}`)} disabled={remove.isPending} onClick={() => remove.mutate(item.id)}><Trash2 className="size-4" /></Button>
          </li>)}</ul>
        </section>;
      })}
    </>)}
    {localize(!bag && <p className="text-center text-sm text-muted-foreground">{tr("Les modifications sont enregistrées automatiquement.")}</p>)}
    {localize(!bag && <Button asChild variant="soft" className="min-h-11 w-full"><Link to="/bag">{tr("Valise de Maternité & Jour J")}</Link></Button>)}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{tr(editingId ? "Modifier l'article" : "Ajouter un article personnalisé")}</DialogTitle><DialogDescription>{tr("Complétez vos essentiels pour la naissance.")}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); if (!title.trim() || insert.isPending || update.isPending) return; if (editingId) { update.mutate({ id: editingId, values: { title: title.trim(), category } }, { onSuccess: () => { setTitle(""); setEditingId(null); setOpen(false); } }); } else { insert.mutate({ title: title.trim(), category, is_custom: true, is_checked: false, order_index: Math.max(0, ...items.map(item => item.order_index)) + 1 }, { onSuccess: () => { setTitle(""); setOpen(false); } }); } }}>
        <label className="block space-y-2"><span>{tr("Article")}</span><Input autoFocus value={title} onChange={event => setTitle(event.target.value)} placeholder={tr("Nom de l'article")} required /></label>
        <label className="block space-y-2"><span>{tr("Catégorie :")}</span><select className="min-h-11 w-full rounded-xl border border-border bg-background p-3 text-foreground" value={category} onChange={event => setCategory(event.target.value)}>{allCategories.map(cat => <option key={cat} value={cat}>{localize(cat)}</option>)}</select></label>
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>{tr("Annuler")}</Button><Button disabled={!title.trim() || insert.isPending || update.isPending}>{tr(editingId ? "Enregistrer" : "Ajouter")}</Button></div>
      </form>
    </DialogContent></Dialog>
  </div>;
}
