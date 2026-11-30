export type Language = 'fr' | 'en';

export type PaletteId =
  | 'WARM_CREAM'
  | 'LIGHT_CARAMEL'
  | 'MINT_SAGE'
  | 'SKY_BLUE'
  | 'LAVENDER_MIST'
  | 'PEACH_BLOSSOM'
  | 'LEMON_CHIFFON'
  | 'SOFT_LILAC'
  | 'AQUA_BREEZE'
  | 'SAND_BEIGE';

export type LeatherThemeId =
  | 'ivory'
  | 'caramel'
  | 'sky_blue'
  | 'sage_green'
  | 'light_beige'
  | 'light_brown'
  | 'honey_cream'
  | 'soft_peach'
  | 'light_lavender'
  | 'champagne';

export type PrimaryTabId = 'today' | 'checklist' | 'pregnant' | 'log' | 'expenses';

export type RouteId =
  | PrimaryTabId
  | 'week'
  | 'wallet'
  | 'medication-safety'
  | 'tools'
  | 'bump'
  | 'kicks'
  | 'contractions'
  | 'notebook'
  | 'newborn'
  | 'baby-names'
  | 'settings';

export type PartnerId = 'fatou' | 'bala';

export interface UserSession {
  email: string;
  partnerId: PartnerId;
  displayName: string;
  roleLabelFr: string;
  roleLabelEn: string;
  signedInAt: string;
}

export interface HouseholdProfile {
  momName: string;
  partnerName: string;
  dueDate: string; // YYYY-MM-DD (default 2027-08-06)
  lmpDate: string; // YYYY-MM-DD
  bloodType: string;
  hospitalName: string;
  obName: string;
  insurancePlan: string;
  hsaGoal: number;
  inviteCode: string;
}

export interface SharedMedication {
  id: string;
  name: string;
  dosage: string;
  scheduleFr: string;
  scheduleEn: string;
  timeOfDay: 'morning' | 'midday' | 'evening';
  timeLabel: string; // e.g., "08:00"
  notesFr?: string;
  notesEn?: string;
  checkedDate?: string; // YYYY-MM-DD
  checkedBy?: PartnerId;
  checkedAt?: string;
}

export type ChecklistCategory =
  | 'hospital_mom'
  | 'hospital_baby'
  | 'buy_before'
  | 'buy_after'
  | 'setup_tasks'
  | 'milestones';

export interface ChecklistItem {
  id: string;
  category: ChecklistCategory;
  titleFr: string;
  titleEn: string;
  noteFr?: string;
  noteEn?: string;
  done: boolean;
  updatedBy?: PartnerId;
  dueTag?: string;
}

export interface ShoppingItem {
  id: string;
  title: string;
  category: 'nursery' | 'feeding' | 'clothing' | 'care' | 'travel';
  priceEstimate: number;
  url?: string;
  imageDataUrl?: string;
  accentColor: string;
  bought: boolean;
  addedBy: PartnerId;
}

export interface Appointment {
  id: string;
  titleFr: string;
  titleEn: string;
  dateTime: string; // ISO string
  location: string;
  provider: string;
  notesFr?: string;
  notesEn?: string;
  remind48h: boolean;
  done?: boolean;
}

export interface MedicalContact {
  id: string;
  name: string;
  roleFr: string;
  roleEn: string;
  organization: string;
  phone: string;
  address?: string;
  notesFr?: string;
  notesEn?: string;
  lastUsedAt?: string;
  isPrimaryCare?: boolean;
}

export interface DailyLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightLbs?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  waterMl?: number;
  mood: 'serene' | 'happy' | 'tired' | 'anxious' | 'nauseous';
  symptoms: string[];
  notes: string;
  loggedBy: PartnerId;
}

export type ExpenseCategory =
  | 'medication_prescriptions'
  | 'copayments_consultations'
  | 'medical_bills'
  | 'maternity_hospital'
  | 'baby_equipment'
  | 'clothing_care'
  | 'other';

export interface ExpenseItem {
  id: string;
  date: string; // YYYY-MM-DD
  provider: string;
  facilitySubtitle?: string;
  description: string;
  category: ExpenseCategory;
  billedAmount: number;
  insurancePaid: number;
  copay: number;
  outOfPocket: number;
  hsaEligible: boolean;
  lineItems?: string[];
  receiptNote?: string;
  receiptDataUrl?: string;
  receiptMimeType?: string;
  receiptFileName?: string;
  addedBy: PartnerId;
}

export type WalletCardType = 'id' | 'insurance' | 'mutual' | 'membership';

export interface WalletCard {
  id: string;
  type: WalletCardType;
  label: string;
  holderName: string;
  number: string;
  groupNumber?: string;
  issuer: string;
  expiryDate?: string;
  notes?: string;
  accentHex: string;
  frontImage?: string;
  backImage?: string;
}

export interface BumpPhoto {
  id: string;
  week: number;
  date: string;
  caption: string;
  imageDataUrl?: string;
  toneHex: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: 'general' | 'doctor_questions' | 'assistant' | 'voice';
  pinned: boolean;
  createdAt: string;
  author: PartnerId;
}

export interface KickSession {
  id: string;
  date: string;
  count: number;
  durationSeconds: number;
}

export interface ContractionItem {
  id: string;
  startedAt: string;
  durationSeconds: number;
  intervalSeconds?: number;
  intensity: 'mild' | 'moderate' | 'strong';
}

export interface NewbornEvent {
  id: string;
  type: 'feed' | 'diaper' | 'sleep';
  timestamp: string;
  detail: string;
  loggedBy: PartnerId;
}

export interface BabyName {
  id: string;
  name: string;
  gender: 'girl' | 'boy' | 'neutral';
  origin: string;
  meaning: string;
  fatouVote: boolean;
  balaVote: boolean;
}

export interface ArchivedIvfRecord {
  id: string;
  date: string;
  phaseFr: string;
  phaseEn: string;
  titleFr: string;
  titleEn: string;
  detailsFr: string;
  detailsEn: string;
  clinic: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'success' | 'alert';
}
