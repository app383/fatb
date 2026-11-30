import { useLang, tr, localize } from "@/lib/i18n";
import { useState } from "react";
import { BookOpen, ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { KNOWLEDGE_ARTICLES, type KnowledgeArticle } from "@/lib/content/roadmap";

export function KnowledgePage() {
  useLang();
  const [category, setCategory] = useState("Tous");
  const [article, setArticle] = useState<KnowledgeArticle | null>(null);
  const categories = ["Tous", ...new Set(["Vaccins", "1er Trimestre", "3e Trimestre", "Post-partum", ...KNOWLEDGE_ARTICLES.map(item => item.category)])];
  if (article) return <div className="space-y-5 pb-6"><Button variant="soft" className="min-h-11" onClick={() => setArticle(null)}><ArrowLeft className="size-4" />{tr("Retour aux articles")}</Button><PageHeader title={localize(article.title)} subtitle={localize(`${article.category} · ${article.readTime}`)} icon={<BookOpen />} /><article className="card-soft whitespace-pre-wrap p-5 text-sm leading-7">{localize(article.content)}</article></div>;
  return <div className="space-y-5 pb-6"><PageHeader title={tr("Base de Connaissances Cliniques")} subtitle={tr("Guides médicaux, calendrier vaccinal et préparation à la naissance")} icon={<BookOpen />} />
    <div className="flex flex-wrap gap-2 pb-2" aria-label={tr("Catégories")}>{categories.map(cat => <Button className="min-h-11 shrink-0" key={cat} variant={category === cat ? "default" : "soft"} aria-pressed={category === cat} onClick={() => setCategory(cat)}>{localize(cat)}</Button>)}</div>
    <div className="space-y-4">{KNOWLEDGE_ARTICLES.filter(item => category === "Tous" || category === item.category).map(item => <button key={item.id} className="card-soft block w-full space-y-3 p-5 text-left transition-colors hover:bg-muted focus-visible:outline-primary" onClick={() => { setArticle(item); window.scrollTo({ top: 0, behavior: "smooth" }); }}><div className="flex justify-between gap-3 text-xs"><span className="text-primary">{localize(item.category)}</span><span className="text-muted-foreground">{localize(item.readTime)}</span></div><h2 className="text-lg">{localize(item.title)}</h2><p className="line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{localize(item.content)}</p><span className="inline-block text-sm font-medium text-primary">{tr("Lire l’article →")}</span></button>)}</div>
  </div>;
}
