export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          category: string
          created_at: string
          doctor_name: string
          id: string
          is_completed: boolean
          location: string
          notes: string
          scheduled_at: string
          title: string
          updated_at: string
          user_id: string
          week_suggested: number
        }
        Insert: {
          category?: string
          created_at?: string
          doctor_name?: string
          id?: string
          is_completed?: boolean
          location?: string
          notes?: string
          scheduled_at?: string
          title: string
          updated_at?: string
          user_id?: string
          week_suggested?: number
        }
        Update: {
          category?: string
          created_at?: string
          doctor_name?: string
          id?: string
          is_completed?: boolean
          location?: string
          notes?: string
          scheduled_at?: string
          title?: string
          updated_at?: string
          user_id?: string
          week_suggested?: number
        }
        Relationships: []
      }
      baby_logs: {
        Row: {
          amount_ml: number
          created_at: string
          detail: string
          duration_seconds: number
          id: string
          log_type: string
          logged_at: string
          notes: string
          synced_health_connect: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_ml?: number
          created_at?: string
          detail?: string
          duration_seconds?: number
          id?: string
          log_type: string
          logged_at?: string
          notes?: string
          synced_health_connect?: boolean
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount_ml?: number
          created_at?: string
          detail?: string
          duration_seconds?: number
          id?: string
          log_type?: string
          logged_at?: string
          notes?: string
          synced_health_connect?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      baby_names: {
        Row: {
          created_at: string
          dad_rating: number
          gender: string
          id: string
          is_favorite: boolean
          mom_rating: number
          name: string
          notes: string
          origin_or_meaning: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dad_rating?: number
          gender?: string
          id?: string
          is_favorite?: boolean
          mom_rating?: number
          name: string
          notes?: string
          origin_or_meaning?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          dad_rating?: number
          gender?: string
          id?: string
          is_favorite?: boolean
          mom_rating?: number
          name?: string
          notes?: string
          origin_or_meaning?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      checklist_items: {
        Row: {
          category: string
          created_at: string
          id: string
          is_checked: boolean
          is_custom: boolean
          order_index: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_checked?: boolean
          is_custom?: boolean
          order_index?: number
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_checked?: boolean
          is_custom?: boolean
          order_index?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contractions: {
        Row: {
          created_at: string
          duration_seconds: number
          ended_at: string
          id: string
          intensity: string
          interval_seconds: number
          notes: string
          started_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number
          ended_at: string
          id?: string
          intensity?: string
          interval_seconds?: number
          notes?: string
          started_at: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          ended_at?: string
          id?: string
          intensity?: string
          interval_seconds?: number
          notes?: string
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      couple_notes: {
        Row: {
          author: string
          created_at: string
          id: string
          logged_at: string
          message: string
          recipient: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          author: string
          created_at?: string
          id?: string
          logged_at?: string
          message?: string
          recipient: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          logged_at?: string
          message?: string
          recipient?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          copay_amount: number
          created_at: string
          entry_date: string
          id: string
          itemized_details: string
          logged_at: string
          medication_names: string
          notes: string
          receipt_path: string | null
          tax_amount: number
          title: string
          updated_at: string
          user_id: string
          vendor_name: string
        }
        Insert: {
          amount?: number
          category?: string
          copay_amount?: number
          created_at?: string
          entry_date?: string
          id?: string
          itemized_details?: string
          logged_at?: string
          medication_names?: string
          notes?: string
          receipt_path?: string | null
          tax_amount?: number
          title: string
          updated_at?: string
          user_id?: string
          vendor_name?: string
        }
        Update: {
          amount?: number
          category?: string
          copay_amount?: number
          created_at?: string
          entry_date?: string
          id?: string
          itemized_details?: string
          logged_at?: string
          medication_names?: string
          notes?: string
          receipt_path?: string | null
          tax_amount?: number
          title?: string
          updated_at?: string
          user_id?: string
          vendor_name?: string
        }
        Relationships: []
      }
      glycemia_records: {
        Row: {
          created_at: string
          entry_date: string
          glucose_mg_dl: number
          id: string
          logged_at: string
          notes: string
          period: string
          target_max_mg_dl: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entry_date?: string
          glucose_mg_dl: number
          id?: string
          logged_at?: string
          notes?: string
          period: string
          target_max_mg_dl?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          entry_date?: string
          glucose_mg_dl?: number
          id?: string
          logged_at?: string
          notes?: string
          period?: string
          target_max_mg_dl?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      household_invites: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          owner_id: string
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          owner_id: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          owner_id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      household_members: {
        Row: {
          joined_at: string
          member_id: string
          owner_id: string
        }
        Insert: {
          joined_at?: string
          member_id: string
          owner_id: string
        }
        Update: {
          joined_at?: string
          member_id?: string
          owner_id?: string
        }
        Relationships: []
      }
      ivf_state: {
        Row: {
          active_phase_number: number
          completed_task_ids: string[]
          created_at: string
          cycle_day: number
          dose_taken_date: string | null
          refill_date: string
          refill_enabled: boolean
          refill_note: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active_phase_number?: number
          completed_task_ids?: string[]
          created_at?: string
          cycle_day?: number
          dose_taken_date?: string | null
          refill_date?: string
          refill_enabled?: boolean
          refill_note?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          active_phase_number?: number
          completed_task_ids?: string[]
          created_at?: string
          cycle_day?: number
          dose_taken_date?: string | null
          refill_date?: string
          refill_enabled?: boolean
          refill_note?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          audio_path: string | null
          category: string
          created_at: string
          entry_date: string
          id: string
          logged_at: string
          photo_path: string | null
          reflection: string
          title: string
          updated_at: string
          user_id: string
          video_path: string | null
          week_number: number
        }
        Insert: {
          audio_path?: string | null
          category?: string
          created_at?: string
          entry_date?: string
          id?: string
          logged_at?: string
          photo_path?: string | null
          reflection?: string
          title?: string
          updated_at?: string
          user_id?: string
          video_path?: string | null
          week_number?: number
        }
        Update: {
          audio_path?: string | null
          category?: string
          created_at?: string
          entry_date?: string
          id?: string
          logged_at?: string
          photo_path?: string | null
          reflection?: string
          title?: string
          updated_at?: string
          user_id?: string
          video_path?: string | null
          week_number?: number
        }
        Relationships: []
      }
      kick_sessions: {
        Row: {
          created_at: string
          duration_seconds: number
          id: string
          kick_count: number
          logged_at: string
          notes: string
          target_reached: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number
          id?: string
          kick_count?: number
          logged_at?: string
          notes?: string
          target_reached?: boolean
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          id?: string
          kick_count?: number
          logged_at?: string
          notes?: string
          target_reached?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      legacy_accounts: {
        Row: {
          claimed_at: string | null
          claimed_user_id: string | null
          email: string
          firebase_uid: string
          imported_at: string
          profile: Json
          staging_user_id: string
        }
        Insert: {
          claimed_at?: string | null
          claimed_user_id?: string | null
          email: string
          firebase_uid: string
          imported_at?: string
          profile?: Json
          staging_user_id?: string
        }
        Update: {
          claimed_at?: string | null
          claimed_user_id?: string | null
          email?: string
          firebase_uid?: string
          imported_at?: string
          profile?: Json
          staging_user_id?: string
        }
        Relationships: []
      }
      medical_contacts: {
        Row: {
          address: string
          clinic: string
          created_at: string
          email: string
          id: string
          name: string
          notes: string
          phone: string
          pinned: boolean
          secondary_phone: string
          type: string
          updated_at: string
          user_id: string
          website: string
        }
        Insert: {
          address?: string
          clinic?: string
          created_at?: string
          email?: string
          id?: string
          name: string
          notes?: string
          phone?: string
          pinned?: boolean
          secondary_phone?: string
          type?: string
          updated_at?: string
          user_id?: string
          website?: string
        }
        Update: {
          address?: string
          clinic?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string
          phone?: string
          pinned?: boolean
          secondary_phone?: string
          type?: string
          updated_at?: string
          user_id?: string
          website?: string
        }
        Relationships: []
      }
      medication_checkmarks: {
        Row: {
          check_date: string
          created_at: string
          id: string
          medication_id: string
          user_id: string
        }
        Insert: {
          check_date: string
          created_at?: string
          id?: string
          medication_id: string
          user_id?: string
        }
        Update: {
          check_date?: string
          created_at?: string
          id?: string
          medication_id?: string
          user_id?: string
        }
        Relationships: []
      }
      notebook_notes: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          pinned: boolean
          pregnancy_week: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          pinned?: boolean
          pregnancy_week?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          pinned?: boolean
          pregnancy_week?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pregnancy_logs: {
        Row: {
          blood_pressure: string
          created_at: string
          entry_date: string
          id: string
          logged_at: string
          mood: string
          notes: string
          symptoms: string
          synced_health_connect: boolean
          updated_at: string
          user_id: string
          water_glasses: number
          weight_kg: number
        }
        Insert: {
          blood_pressure?: string
          created_at?: string
          entry_date?: string
          id?: string
          logged_at?: string
          mood?: string
          notes?: string
          symptoms?: string
          synced_health_connect?: boolean
          updated_at?: string
          user_id?: string
          water_glasses?: number
          weight_kg?: number
        }
        Update: {
          blood_pressure?: string
          created_at?: string
          entry_date?: string
          id?: string
          logged_at?: string
          mood?: string
          notes?: string
          symptoms?: string
          synced_health_connect?: boolean
          updated_at?: string
          user_id?: string
          water_glasses?: number
          weight_kg?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          achieved_milestone_ids: string[]
          created_at: string
          current_language: string
          current_week_number: number
          cycle_length_days: number
          display_name: string
          due_date: string | null
          email: string
          embryo_age_days: number
          father_name: string
          is_twin_mode: boolean
          ivf_transfer_date: string | null
          legacy_firebase_uid: string | null
          period_days_ago: number
          profile_age: number
          profile_name: string
          profile_photo_path: string | null
          seeded_defaults: boolean
          selected_design_color: string
          selected_size_theme: string
          title_color_hex: string
          updated_at: string
          user_id: string
        }
        Insert: {
          achieved_milestone_ids?: string[]
          created_at?: string
          current_language?: string
          current_week_number?: number
          cycle_length_days?: number
          display_name?: string
          due_date?: string | null
          email?: string
          embryo_age_days?: number
          father_name?: string
          is_twin_mode?: boolean
          ivf_transfer_date?: string | null
          legacy_firebase_uid?: string | null
          period_days_ago?: number
          profile_age?: number
          profile_name?: string
          profile_photo_path?: string | null
          seeded_defaults?: boolean
          selected_design_color?: string
          selected_size_theme?: string
          title_color_hex?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          achieved_milestone_ids?: string[]
          created_at?: string
          current_language?: string
          current_week_number?: number
          cycle_length_days?: number
          display_name?: string
          due_date?: string | null
          email?: string
          embryo_age_days?: number
          father_name?: string
          is_twin_mode?: boolean
          ivf_transfer_date?: string | null
          legacy_firebase_uid?: string | null
          period_days_ago?: number
          profile_age?: number
          profile_name?: string
          profile_photo_path?: string | null
          seeded_defaults?: boolean
          selected_design_color?: string
          selected_size_theme?: string
          title_color_hex?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shopping_items: {
        Row: {
          bought: boolean
          created_at: string
          id: string
          image: string
          price: string
          tag: string
          title: string
          updated_at: string
          url: string
          user_id: string
        }
        Insert: {
          bought?: boolean
          created_at?: string
          id?: string
          image?: string
          price?: string
          tag?: string
          title?: string
          updated_at?: string
          url: string
          user_id?: string
        }
        Update: {
          bought?: boolean
          created_at?: string
          id?: string
          image?: string
          price?: string
          tag?: string
          title?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_memos: {
        Row: {
          audio_path: string
          created_at: string
          duration_seconds: number
          id: string
          mime_type: string
          note: string
          pregnancy_week: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          audio_path: string
          created_at?: string
          duration_seconds?: number
          id?: string
          mime_type?: string
          note?: string
          pregnancy_week?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          audio_path?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          mime_type?: string
          note?: string
          pregnancy_week?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_documents: {
        Row: {
          card_color_hex: string
          card_gradient_end_hex: string
          copay_info: string
          created_at: string
          document_number: string
          document_type: string
          expiration_date: string
          google_drive_link: string | null
          group_number: string
          holder_name: string
          id: string
          member_id: string
          notes: string
          photo_back_path: string | null
          photo_path: string | null
          plan_type: string
          rx_bin: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          card_color_hex?: string
          card_gradient_end_hex?: string
          copay_info?: string
          created_at?: string
          document_number?: string
          document_type?: string
          expiration_date?: string
          google_drive_link?: string | null
          group_number?: string
          holder_name?: string
          id?: string
          member_id?: string
          notes?: string
          photo_back_path?: string | null
          photo_path?: string | null
          plan_type?: string
          rx_bin?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          card_color_hex?: string
          card_gradient_end_hex?: string
          copay_info?: string
          created_at?: string
          document_number?: string
          document_type?: string
          expiration_date?: string
          google_drive_link?: string | null
          group_number?: string
          holder_name?: string
          id?: string
          member_id?: string
          notes?: string
          photo_back_path?: string | null
          photo_path?: string | null
          plan_type?: string
          rx_bin?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_household_invite: { Args: { _code: string }; Returns: string }
      claim_legacy_account: {
        Args: { _email: string; _user_id: string }
        Returns: number
      }
      create_household_invite: { Args: never; Returns: string }
      current_space_owner: { Args: never; Returns: string }
      current_user_allowed: { Args: never; Returns: boolean }
      get_household_invite: {
        Args: { _code: string }
        Returns: {
          father_name: string
          owner_name: string
          valid: boolean
        }[]
      }
      is_allowed_email: { Args: { _email: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
