import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Droplets,
  FileDown,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppStore } from '../store/useAppStore';
import type { DailyLogEntry } from '../types/app';
import { calculatePregnancyStatus } from '../lib/pregnancy';
import { exportDoctorVisitPdf } from '../lib/localEngines';
import { formatDateLocalized, t, todayYmd } from '../lib/i18n';

const MOOD_OPTIONS: Array<{ id: DailyLogEntry['mood']; labelFr: string; labelEn: string }> = [
  { id: 'serene', labelFr: 'Sereine', labelEn: 'Serene' },
  { id: 'happy', labelFr: 'Heureuse', labelEn: 'Happy' },
  { id: 'tired', labelFr: 'Fatiguée', labelEn: 'Tired' },
  { id: 'nauseous', labelFr: 'Nausées', labelEn: 'Nauseous' },
  { id: 'anxious', labelFr: 'Inquiète', labelEn: 'Anxious' },
];

const SYMPTOM_OPTIONS_FR = [
  'Fatigue légère',
  'Nausées légères',
  'Maux de tête',
  'Brûlures d’estomac',
  'Sensibilité',
  'Douleur dos',
  'Somnolence',
];

const SYMPTOM_OPTIONS_EN = [
  'Mild fatigue',
  'Mild nausea',
  'Headache',
  'Heartburn',
  'Tenderness',
  'Back ache',
  'Sleepiness',
];

export function JournalScreen({ store }: { store: AppStore }) {
  const { lang, data, activePartner, updateData, showToast } = store;
  const status = useMemo(() => calculatePregnancyStatus(data.profile.dueDate), [data.profile.dueDate]);

  // Daily entry form state
  const [date, setDate] = useState(todayYmd());
  const [weight, setWeight] = useState('');
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [waterMl, setWaterMl] = useState('2000');
  const [mood, setMood] = useState<DailyLogEntry['mood']>('serene');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  // Reference guide accordion state
  const [openGuide, setOpenGuide] = useState<string | null>('meds');

  const symptomChoices = lang === 'fr' ? SYMPTOM_OPTIONS_FR : SYMPTOM_OPTIONS_EN;

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((item) => item !== sym) : [...prev, sym],
    );
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: DailyLogEntry = {
      id: `log-${Date.now()}`,
      date,
      weightLbs: weight ? Number(weight) : undefined,
      bpSystolic: bpSys ? Number(bpSys) : undefined,
      bpDiastolic: bpDia ? Number(bpDia) : undefined,
      waterMl: waterMl ? Number(waterMl) : undefined,
      mood,
      symptoms: selectedSymptoms,
      notes: notes.trim(),
      loggedBy: activePartner,
    };
    updateData((d) => ({ ...d, logs: [entry, ...d.logs] }));
    setWeight('');
    setBpSys('');
    setBpDia('');
    setSelectedSymptoms([]);
    setNotes('');
    showToast(lang === 'fr' ? 'Entrée enregistrée dans le Journal' : 'Daily health entry saved', 'success');
  };

  const chartData = useMemo(() => {
    return [...data.logs]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((item) => ({
        date: item.date.slice(5),
        weight: item.weightLbs ?? null,
        systolic: item.bpSystolic ?? null,
        diastolic: item.bpDiastolic ?? null,
      }));
  }, [data.logs]);

  const handleExportPdf = (rangeDays: 14 | 30 | 9999) => {
    const gestationalLabel = `${status.weeks}${lang === 'fr' ? ' SA' : 'w'} + ${status.days}${lang === 'fr' ? 'j' : 'd'}`;
    exportDoctorVisitPdf({
      profile: data.profile,
      logs: data.logs,
      medications: data.medications,
      rangeDays,
      lang,
      gestationalLabel,
    });
    showToast(
      lang === 'fr' ? 'PDF Résumé de visite généré localement' : 'Doctor Visit Summary PDF generated locally',
      'success',
    );
  };

  const referenceGuides = [
    {
      id: 'profile',
      titleFr: 'Paramètres du profil médical',
      titleEn: 'Medical Profile Settings',
      body: `${data.profile.momName} & ${data.profile.partnerName} · ${lang === 'fr' ? 'Groupe sanguin' : 'Blood type'}: ${data.profile.bloodType} · ${data.profile.obName} · ${data.profile.hospitalName} · ${data.profile.insurancePlan}`,
    },
    {
      id: 'meds',
      titleFr: 'Médicaments quotidiens',
      titleEn: 'Daily Medications Reference',
      body: data.medications
        .map((m) => `${m.name} (${m.dosage}) — ${lang === 'fr' ? m.scheduleFr : m.scheduleEn}`)
        .join(' · '),
    },
    {
      id: 'nutrition',
      titleFr: 'Nutrition & Hydratation',
      titleEn: 'Nutrition & Hydration',
      body:
        lang === 'fr'
          ? 'Objectif 2 000–2 500 ml d’eau/jour, 800 mcg folate, protéines bien cuites, calcium pasteurisé, caféine < 200 mg/jour.'
          : 'Target 2,000–2,500 ml water/day, 800 mcg folate, thoroughly cooked proteins, pasteurized calcium, caffeine < 200 mg/day.',
    },
    {
      id: 'questions',
      titleFr: 'Questions pour le médecin',
      titleEn: 'Questions for Your Doctor',
      body:
        data.notes.find((n) => n.category === 'doctor_questions')?.content ||
        (lang === 'fr'
          ? 'Ajoutez vos questions dans le Carnet pour les retrouver avant chaque consultation.'
          : 'Add doctor questions in your Notebook to review at every appointment.'),
    },
    {
      id: 'contacts',
      titleFr: 'Contacts médicaux clés',
      titleEn: 'Key Medical Contacts',
      body: data.contacts.map((c) => `${c.name} (${c.phone})`).join(' · '),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header + On-Device Doctor Visit PDF Export */}
      <section className="card-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">
            {lang === 'fr' ? 'Journal Santé & Visites' : 'Daily Health Journal'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === 'fr'
              ? 'Poids, tension artérielle, hydratation, symptômes et export PDF médecin'
              : 'Weight, blood pressure, hydration, symptoms, and doctor-visit PDF export'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportPdf(14)}
            className="min-h-[40px] px-3 rounded-xl bg-muted hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-primary" />
            PDF 14{lang === 'fr' ? 'j' : 'd'}
          </button>
          <button
            type="button"
            onClick={() => handleExportPdf(30)}
            className="min-h-[40px] px-3 rounded-xl bg-muted hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-primary" />
            PDF 30{lang === 'fr' ? 'j' : 'd'}
          </button>
          <button
            type="button"
            onClick={() => handleExportPdf(9999)}
            className="min-h-[40px] px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            {lang === 'fr' ? 'PDF Complet' : 'All-Time PDF'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Log Entry Form + History */}
        <div className="lg:col-span-7 space-y-5">
          <form onSubmit={handleSaveEntry} className="card-soft p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              {lang === 'fr' ? 'Nouveau relevé du jour' : 'New Daily Log Entry'}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Poids (lbs)' : 'Weight (lbs)'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="141.5"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Tension (Sys/Dia)' : 'BP (Sys/Dia)'}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={bpSys}
                    onChange={(e) => setBpSys(e.target.value)}
                    placeholder="114"
                    aria-label="Systolic"
                    className="w-full min-h-[42px] px-2 rounded-xl bg-surface border border-input text-sm tabular-nums"
                  />
                  <span className="text-muted-foreground">/</span>
                  <input
                    type="number"
                    value={bpDia}
                    onChange={(e) => setBpDia(e.target.value)}
                    placeholder="72"
                    aria-label="Diastolic"
                    className="w-full min-h-[42px] px-2 rounded-xl bg-surface border border-input text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Eau (ml)' : 'Water (ml)'}
                </label>
                <input
                  type="number"
                  step="100"
                  value={waterMl}
                  onChange={(e) => setWaterMl(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Mood Selector */}
            <div>
              <span className="block text-[11px] font-semibold text-muted-foreground mb-1.5">
                {lang === 'fr' ? 'Humeur' : 'Mood'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      mood === m.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted hover:bg-accent text-foreground'
                    }`}
                  >
                    {lang === 'fr' ? m.labelFr : m.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Symptoms Selector */}
            <div>
              <span className="block text-[11px] font-semibold text-muted-foreground mb-1.5">
                {lang === 'fr' ? 'Symptômes' : 'Symptoms'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {symptomChoices.map((sym) => {
                  const active = selectedSymptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary/15 text-primary border border-primary/40'
                          : 'bg-surface border border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Notes du jour' : 'Daily notes'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Énergie, sommeil, tolérance des médicaments…'
                    : 'Energy, sleep, medication comfort…'
                }
                className="w-full p-3 rounded-xl bg-surface border border-input text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold shadow-soft cursor-pointer"
              >
                {t(lang, 'save')}
              </button>
            </div>
          </form>

          {/* Recent Logs History */}
          <section className="card-soft p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Historique des relevés' : 'Recent Entries'}
            </h2>
            <div className="divide-y divide-border/75">
              {data.logs.map((entry) => (
                <div key={entry.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-semibold text-foreground">
                      {formatDateLocalized(entry.date, lang)}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        · {entry.loggedBy === 'fatou' ? 'Fatou' : 'Bala'}
                      </span>
                    </div>
                    <div className="text-xs text-primary font-semibold tabular-nums flex flex-wrap gap-x-3 gap-y-0.5">
                      {entry.weightLbs && <span>{entry.weightLbs} lbs</span>}
                      {entry.bpSystolic && entry.bpDiastolic && (
                        <span>
                          BP {entry.bpSystolic}/{entry.bpDiastolic}
                        </span>
                      )}
                      {entry.waterMl && (
                        <span className="inline-flex items-center gap-1">
                          <Droplets className="w-3 h-3" />
                          {entry.waterMl} ml
                        </span>
                      )}
                    </div>
                    {entry.symptoms.length > 0 && (
                      <div className="text-xs text-muted-foreground">{entry.symptoms.join(' · ')}</div>
                    )}
                    {entry.notes && <p className="text-xs text-foreground/85">{entry.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({ ...d, logs: d.logs.filter((l) => l.id !== entry.id) }))
                    }
                    aria-label={t(lang, 'delete')}
                    className="min-h-[36px] min-w-[36px] rounded-xl text-muted-foreground hover:text-alert hover:bg-alert-container flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Vitals Trend Chart + Personal Care Reference Guides Accordions */}
        <div className="lg:col-span-5 space-y-5">
          <section className="card-soft p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                {lang === 'fr' ? 'Courbe Poids & Tension' : 'Weight & Blood Pressure Trend'}
              </h2>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-card)',
                      borderColor: 'var(--color-border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name={lang === 'fr' ? 'Poids (lbs)' : 'Weight (lbs)'}
                    stroke="var(--color-chart-1)"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="systolic"
                    name={lang === 'fr' ? 'Systolique' : 'Systolic BP'}
                    stroke="var(--color-chart-2)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Personal Care Reference Guides Accordions */}
          <section className="card-soft p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Guides de soins personnels' : 'Personal Care Reference Guides'}
            </h2>
            <div className="divide-y divide-border/75">
              {referenceGuides.map((g) => {
                const isOpen = openGuide === g.id;
                return (
                  <div key={g.id} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setOpenGuide(isOpen ? null : g.id)}
                      className="w-full min-h-[42px] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {lang === 'fr' ? g.titleFr : g.titleEn}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="text-xs text-muted-foreground leading-relaxed pb-2 whitespace-pre-line">
                        {g.body}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
