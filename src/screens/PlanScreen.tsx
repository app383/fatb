import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  ImagePlus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { AppStore } from '../store/useAppStore';
import type { ChecklistCategory, ChecklistItem, ShoppingItem } from '../types/app';
import { formatCurrency, t } from '../lib/i18n';
import { ModalSheet } from '../components/BrandEmblem';

type PlanFilter = ChecklistCategory | 'shopping';

const PLAN_TABS: Array<{ id: PlanFilter; labelFr: string; labelEn: string }> = [
  { id: 'hospital_mom', labelFr: 'Valise Maman', labelEn: 'Mom Bag' },
  { id: 'hospital_baby', labelFr: 'Valise Bébé', labelEn: 'Baby Bag' },
  { id: 'setup_tasks', labelFr: 'RMA · 32BJ', labelEn: 'RMA · 32BJ' },
  { id: 'milestones', labelFr: 'Jalons T2/T3', labelEn: 'T2/T3 Milestones' },
  { id: 'buy_before', labelFr: 'Avant naissance', labelEn: 'Buy Before' },
  { id: 'buy_after', labelFr: 'Après naissance', labelEn: 'Buy After' },
  { id: 'shopping', labelFr: 'Liste Visuelle', labelEn: 'Visual Shop' },
];

export function PlanScreen({ store }: { store: AppStore }) {
  const { lang, data, activePartner, updateData, showToast } = store;
  const [activeTab, setActiveTab] = useState<PlanFilter>('hospital_mom');

  // Checklist modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ChecklistItem | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskNote, setTaskNote] = useState('');
  const [taskCategory, setTaskCategory] = useState<ChecklistCategory>('hospital_mom');

  // Shopping modal state
  const [shopModalOpen, setShopModalOpen] = useState(false);
  const [shopTitle, setShopTitle] = useState('');
  const [shopCategory, setShopCategory] = useState<ShoppingItem['category']>('nursery');
  const [shopPrice, setShopPrice] = useState('');
  const [shopUrl, setShopUrl] = useState('');
  const [shopImage, setShopImage] = useState<string | undefined>(undefined);

  const totalChecklist = data.checklist.length;
  const doneChecklist = data.checklist.filter((i) => i.done).length;
  const overallPercent = totalChecklist ? Math.round((doneChecklist / totalChecklist) * 100) : 0;

  const currentItems = useMemo(
    () => (activeTab === 'shopping' ? [] : data.checklist.filter((i) => i.category === activeTab)),
    [activeTab, data.checklist],
  );

  const shoppingTotal = useMemo(
    () => data.shopping.reduce((sum, item) => sum + item.priceEstimate, 0),
    [data.shopping],
  );
  const shoppingBoughtCount = useMemo(() => data.shopping.filter((i) => i.bought).length, [data.shopping]);

  const toggleChecklist = (id: string) => {
    updateData((d) => ({
      ...d,
      checklist: d.checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done, updatedBy: activePartner } : item,
      ),
    }));
  };

  const openAddTask = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskNote('');
    setTaskCategory(activeTab === 'shopping' ? 'hospital_mom' : activeTab);
    setTaskModalOpen(true);
  };

  const openEditTask = (item: ChecklistItem) => {
    setEditingTask(item);
    setTaskTitle(lang === 'fr' ? item.titleFr : item.titleEn);
    setTaskNote((lang === 'fr' ? item.noteFr : item.noteEn) ?? '');
    setTaskCategory(item.category);
    setTaskModalOpen(true);
  };

  const saveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    if (editingTask) {
      updateData((d) => ({
        ...d,
        checklist: d.checklist.map((item) =>
          item.id === editingTask.id
            ? {
                ...item,
                category: taskCategory,
                titleFr: taskTitle.trim(),
                titleEn: taskTitle.trim(),
                noteFr: taskNote.trim() || undefined,
                noteEn: taskNote.trim() || undefined,
                updatedBy: activePartner,
              }
            : item,
        ),
      }));
      showToast(lang === 'fr' ? 'Élément mis à jour' : 'Item updated', 'success');
    } else {
      const next: ChecklistItem = {
        id: `chk-${Date.now()}`,
        category: taskCategory,
        titleFr: taskTitle.trim(),
        titleEn: taskTitle.trim(),
        noteFr: taskNote.trim() || undefined,
        noteEn: taskNote.trim() || undefined,
        done: false,
        updatedBy: activePartner,
      };
      updateData((d) => ({ ...d, checklist: [next, ...d.checklist] }));
      showToast(lang === 'fr' ? 'Élément ajouté au plan' : 'Added to plan', 'success');
    }
    setTaskModalOpen(false);
  };

  const deleteTask = (id: string) => {
    updateData((d) => ({ ...d, checklist: d.checklist.filter((i) => i.id !== id) }));
    showToast(lang === 'fr' ? 'Élément supprimé' : 'Item deleted');
  };

  const handleShopPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setShopImage(String(reader.result));
    reader.readAsDataURL(file);
  };

  const saveShopItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopTitle.trim()) return;
    const paletteAccents = ['#E8C39E', '#D6EAF8', '#D5E8D4', '#FADBD8', '#E8DAEF', '#F7EFE2'];
    const next: ShoppingItem = {
      id: `shop-${Date.now()}`,
      title: shopTitle.trim(),
      category: shopCategory,
      priceEstimate: Math.max(0, Number(shopPrice) || 0),
      url: shopUrl.trim() || undefined,
      imageDataUrl: shopImage,
      accentColor: paletteAccents[data.shopping.length % paletteAccents.length],
      bought: false,
      addedBy: activePartner,
    };
    updateData((d) => ({ ...d, shopping: [next, ...d.shopping] }));
    setShopTitle('');
    setShopPrice('');
    setShopUrl('');
    setShopImage(undefined);
    setShopModalOpen(false);
    showToast(lang === 'fr' ? 'Article ajouté à la liste visuelle' : 'Added to visual shopping list', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header + Progress Summary */}
      <section className="card-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-foreground">
            {lang === 'fr' ? 'Plan & Préparatifs' : 'Plan & Checklists'}
          </h1>
          <p className="text-xs text-muted-foreground">
            {lang === 'fr'
              ? `Valises Elmhurst/32BJ, démarches RMA/Progyny et achats bébé · ${doneChecklist}/${totalChecklist} terminés`
              : `Elmhurst/32BJ hospital bags, RMA/Progyny setup & baby gear · ${doneChecklist}/${totalChecklist} done`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-32 space-y-1">
            <div className="flex justify-between text-[11px] font-semibold tabular-nums text-muted-foreground">
              <span>{lang === 'fr' ? 'Avancement' : 'Progress'}</span>
              <span className="text-primary">{overallPercent} %</span>
            </div>
            <progress value={overallPercent} max={100} className="w-full h-2" />
          </div>
          <button
            type="button"
            onClick={activeTab === 'shopping' ? () => setShopModalOpen(true) : openAddTask}
            className="min-h-[44px] px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-soft hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'add')}
          </button>
        </div>
      </section>

      {/* Scrollable Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {PLAN_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-3.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground shadow-soft'
                  : 'bg-card border border-border text-foreground hover:bg-muted'
              }`}
            >
              {lang === 'fr' ? tab.labelFr : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* Checklist View OR 3-Column Interactive Visual Shopping List */}
      {activeTab !== 'shopping' ? (
        <section className="card-soft divide-y divide-border/75 overflow-hidden">
          {currentItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {lang === 'fr' ? 'Aucun élément dans cette section.' : 'No items in this section yet.'}
            </div>
          ) : (
            currentItems.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3.5 flex items-start justify-between gap-3 hover:bg-muted/35 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleChecklist(item.id)}
                  className="flex items-start gap-3 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      item.done
                        ? 'bg-success border-success text-white'
                        : 'bg-card border-muted-foreground/40'
                    }`}
                  >
                    {item.done && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold leading-snug ${
                        item.done ? 'line-through text-muted-foreground' : 'text-foreground'
                      }`}
                    >
                      {lang === 'fr' ? item.titleFr : item.titleEn}
                    </div>
                    {(item.noteFr || item.noteEn || item.dueTag || item.updatedBy) && (
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {lang === 'fr' ? item.noteFr : item.noteEn}
                        {item.dueTag ? ` · ${item.dueTag}` : ''}
                        {item.done && item.updatedBy
                          ? ` · ${item.updatedBy === 'fatou' ? 'Fatou' : 'Bala'}`
                          : ''}
                      </div>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditTask(item)}
                    aria-label={t(lang, 'edit')}
                    className="min-h-[38px] min-w-[38px] rounded-xl text-muted-foreground hover:bg-muted flex items-center justify-center"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(item.id)}
                    aria-label={t(lang, 'delete')}
                    className="min-h-[38px] min-w-[38px] rounded-xl text-alert hover:bg-alert-container flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="card-soft px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-primary" />
              {lang === 'fr'
                ? `${shoppingBoughtCount}/${data.shopping.length} articles achetés`
                : `${shoppingBoughtCount}/${data.shopping.length} items bought`}
            </span>
            <span className="font-semibold tabular-nums text-primary">
              {lang === 'fr' ? 'Budget estimé : ' : 'Estimated budget: '}
              {formatCurrency(shoppingTotal, lang)}
            </span>
          </div>

          {/* 3-Column Mobile Grid -> 4-Column Desktop */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
            {data.shopping.map((item) => (
              <div
                key={item.id}
                className={`card-soft overflow-hidden flex flex-col justify-between transition-opacity ${
                  item.bought ? 'opacity-65' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    updateData((d) => ({
                      ...d,
                      shopping: d.shopping.map((s) =>
                        s.id === item.id ? { ...s, bought: !s.bought } : s,
                      ),
                    }))
                  }
                  className="text-left cursor-pointer"
                >
                  <div
                    className="aspect-square w-full relative flex items-center justify-center p-2"
                    style={{ backgroundColor: item.accentColor }}
                  >
                    {item.imageDataUrl ? (
                      <img
                        src={item.imageDataUrl}
                        alt={item.title}
                        className="w-full h-full object-cover absolute inset-0"
                      />
                    ) : (
                      <ShoppingBag className="w-7 h-7 text-espresso/60" />
                    )}
                    {item.bought && (
                      <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-success text-white flex items-center justify-center shadow-soft">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <div
                      className={`text-xs font-semibold leading-tight line-clamp-2 ${
                        item.bought ? 'line-through text-muted-foreground' : 'text-foreground'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-[11px] font-semibold tabular-nums text-primary mt-1">
                      {formatCurrency(item.priceEstimate, lang)}
                    </div>
                  </div>
                </button>

                <div className="px-2.5 pb-2 flex items-center justify-between gap-1 border-t border-border/60 pt-1.5">
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-semibold text-primary inline-flex items-center gap-0.5 hover:underline"
                    >
                      {lang === 'fr' ? 'Lien' : 'Link'}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[10px] text-muted-foreground capitalize">{item.addedBy}</span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({
                        ...d,
                        shopping: d.shopping.filter((s) => s.id !== item.id),
                      }))
                    }
                    aria-label={t(lang, 'delete')}
                    className="p-1 text-muted-foreground hover:text-alert"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add/Edit Checklist Modal */}
      <ModalSheet
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={
          editingTask
            ? lang === 'fr'
              ? 'Modifier la tâche'
              : 'Edit Plan Item'
            : lang === 'fr'
              ? 'Ajouter au Plan'
              : 'Add Plan Item'
        }
      >
        <form onSubmit={saveTask} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Catégorie' : 'Category'}
            </label>
            <select
              value={taskCategory}
              onChange={(e) => setTaskCategory(e.target.value as ChecklistCategory)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-surface border border-input text-sm"
            >
              {PLAN_TABS.filter((tab) => tab.id !== 'shopping').map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {lang === 'fr' ? tab.labelFr : tab.labelEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Intitulé *' : 'Title *'}
            </label>
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Note (optionnelle)' : 'Note (optional)'}
            </label>
            <input
              value={taskNote}
              onChange={(e) => setTaskNote(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-muted text-sm font-semibold"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Add Visual Shopping Item Modal */}
      <ModalSheet
        open={shopModalOpen}
        onClose={() => setShopModalOpen(false)}
        title={lang === 'fr' ? 'Nouvel article visuel' : 'New Visual Shopping Item'}
      >
        <form onSubmit={saveShopItem} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Nom de l’article *' : 'Item name *'}
            </label>
            <input
              required
              value={shopTitle}
              onChange={(e) => setShopTitle(e.target.value)}
              placeholder={lang === 'fr' ? 'Ex. Poussette compacte' : 'e.g. Compact stroller'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Prix estimé ($)' : 'Est. price ($)'}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={shopPrice}
                onChange={(e) => setShopPrice(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Catégorie' : 'Category'}
              </label>
              <select
                value={shopCategory}
                onChange={(e) => setShopCategory(e.target.value as ShoppingItem['category'])}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface border border-input text-sm"
              >
                <option value="nursery">{lang === 'fr' ? 'Chambre' : 'Nursery'}</option>
                <option value="feeding">{lang === 'fr' ? 'Repas' : 'Feeding'}</option>
                <option value="clothing">{lang === 'fr' ? 'Vêtements' : 'Clothing'}</option>
                <option value="care">{lang === 'fr' ? 'Soins' : 'Care'}</option>
                <option value="travel">{lang === 'fr' ? 'Sorties' : 'Travel'}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Lien boutique (optionnel)' : 'Store URL (optional)'}
            </label>
            <input
              type="url"
              value={shopUrl}
              onChange={(e) => setShopUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Photo locale (optionnelle)' : 'Local photo (optional)'}
            </label>
            <label className="min-h-[44px] px-3.5 rounded-xl bg-muted hover:bg-accent text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-primary" />
              {shopImage
                ? lang === 'fr'
                  ? 'Photo prête · Changer'
                  : 'Photo ready · Change'
                : lang === 'fr'
                  ? 'Choisir une image'
                  : 'Choose image'}
              <input type="file" accept="image/*" onChange={handleShopPhoto} className="hidden" />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShopModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-muted text-sm font-semibold"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
