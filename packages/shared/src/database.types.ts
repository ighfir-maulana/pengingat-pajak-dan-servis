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
      app_rate_limits: {
        Row: {
          action: string
          count: number
          key: string
          window_start: string
        }
        Insert: {
          action: string
          count: number
          key: string
          window_start: string
        }
        Update: {
          action?: string
          count?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          value: string
        }
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      baileys_auth: {
        Row: {
          data: Json
          id: string
          updated_at: string
        }
        Insert: {
          data: Json
          id: string
          updated_at?: string
        }
        Update: {
          data?: Json
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      consents: {
        Row: {
          accepted_at: string
          kind: string
          user_id: string
        }
        Insert: {
          accepted_at?: string
          kind: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_members: {
        Row: {
          garage_id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          garage_id: string
          joined_at?: string
          role: string
          user_id: string
        }
        Update: {
          garage_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_members_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garages: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garages_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inbound_messages: {
        Row: {
          id: string
          quoted_wa_message_id: string | null
          received_at: string
          result: string | null
          sender_hash: string
          text_enc: string | null
          wa_message_id: string
        }
        Insert: {
          id?: string
          quoted_wa_message_id?: string | null
          received_at?: string
          result?: string | null
          sender_hash: string
          text_enc?: string | null
          wa_message_id: string
        }
        Update: {
          id?: string
          quoted_wa_message_id?: string | null
          received_at?: string
          result?: string | null
          sender_hash?: string
          text_enc?: string | null
          wa_message_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          created_by: string | null
          expires_at: string
          garage_id: string
          id: string
          revoked_at: string | null
          token_hash: string
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          created_by?: string | null
          expires_at: string
          garage_id: string
          id?: string
          revoked_at?: string | null
          token_hash: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_by?: string | null
          expires_at?: string
          garage_id?: string
          id?: string
          revoked_at?: string | null
          token_hash?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_outbox: {
        Row: {
          attempt: number
          channel: string
          claimed_at: string | null
          created_at: string
          dedupe_key: string
          id: string
          kind: string
          last_error: string | null
          next_attempt_at: string
          payload_enc: string
          recipient_user_id: string
          sent_at: string | null
          status: string
          wa_message_id: string | null
        }
        Insert: {
          attempt?: number
          channel: string
          claimed_at?: string | null
          created_at?: string
          dedupe_key: string
          id?: string
          kind: string
          last_error?: string | null
          next_attempt_at?: string
          payload_enc: string
          recipient_user_id: string
          sent_at?: string | null
          status?: string
          wa_message_id?: string | null
        }
        Update: {
          attempt?: number
          channel?: string
          claimed_at?: string | null
          created_at?: string
          dedupe_key?: string
          id?: string
          kind?: string
          last_error?: string | null
          next_attempt_at?: string
          payload_enc?: string
          recipient_user_id?: string
          sent_at?: string | null
          status?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "message_outbox_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          email_reminders: boolean
          id: string
          nomor_wa_enc: string | null
          nomor_wa_hash: string | null
          timezone: string
          wa_opt_out: boolean
          wa_verified_at: string | null
        }
        Insert: {
          created_at?: string
          display_name: string
          email_reminders?: boolean
          id: string
          nomor_wa_enc?: string | null
          nomor_wa_hash?: string | null
          timezone?: string
          wa_opt_out?: boolean
          wa_verified_at?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string
          email_reminders?: boolean
          id?: string
          nomor_wa_enc?: string | null
          nomor_wa_hash?: string | null
          timezone?: string
          wa_opt_out?: boolean
          wa_verified_at?: string | null
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          due_date: string
          id: string
          kind: string
          offset_days: number
          service_item_id: string | null
          snoozed_until: string | null
          status: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          created_at?: string
          due_date: string
          id?: string
          kind: string
          offset_days: number
          service_item_id?: string | null
          snoozed_until?: string | null
          status?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          due_date?: string
          id?: string
          kind?: string
          offset_days?: number
          service_item_id?: string | null
          snoozed_until?: string | null
          status?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_items: {
        Row: {
          created_at: string
          id: string
          interval_months: number
          last_done: string
          name: string
          next_due: string
          updated_at: string
          vehicle_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          interval_months: number
          last_done: string
          name: string
          next_due: string
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          id?: string
          interval_months?: number
          last_done?: string
          name?: string
          next_due?: string
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_items_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_logs: {
        Row: {
          actor_user_id: string | null
          created_at: string
          id: string
          new_last_done: string
          new_next_due: string
          old_last_done: string
          old_next_due: string
          service_item_id: string
          source: string
          undone_at: string | null
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          id?: string
          new_last_done: string
          new_next_due: string
          old_last_done: string
          old_next_due: string
          service_item_id: string
          source: string
          undone_at?: string | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          id?: string
          new_last_done?: string
          new_next_due?: string
          old_last_done?: string
          old_next_due?: string
          service_item_id?: string
          source?: string
          undone_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_logs_service_item_id_fkey"
            columns: ["service_item_id"]
            isOneToOne: false
            referencedRelation: "service_items"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          id: string
          kind: string
          new_due: string
          old_due: string | null
          source: string
          undone_at: string | null
          vehicle_id: string
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          id?: string
          kind: string
          new_due: string
          old_due: string | null
          source: string
          undone_at?: string | null
          vehicle_id: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          new_due?: string
          old_due?: string | null
          source?: string
          undone_at?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tax_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_events_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          garage_id: string
          id: string
          kind: string
          label: string
          owner_name_enc: string | null
          plat_enc: string
          plat_hash: string
          stnk_5y_due: string | null
          tax_1y_due: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          garage_id: string
          id?: string
          kind: string
          label: string
          owner_name_enc?: string | null
          plat_enc: string
          plat_hash: string
          stnk_5y_due?: string | null
          tax_1y_due: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          garage_id?: string
          id?: string
          kind?: string
          label?: string
          owner_name_enc?: string | null
          plat_enc?: string
          plat_hash?: string
          stnk_5y_due?: string | null
          tax_1y_due?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_identities: {
        Row: {
          jid: string
          phone_hash: string
          updated_at: string
        }
        Insert: {
          jid: string
          phone_hash: string
          updated_at?: string
        }
        Update: {
          jid?: string
          phone_hash?: string
          updated_at?: string
        }
        Relationships: []
      }
      wa_verifications: {
        Row: {
          code: string
          expires_at: string
          id: string
          phone_enc: string | null
          phone_hash: string | null
          used_at: string | null
          user_id: string
        }
        Insert: {
          code: string
          expires_at: string
          id?: string
          phone_enc?: string | null
          phone_hash?: string | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          expires_at?: string
          id?: string
          phone_enc?: string | null
          phone_hash?: string | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { p_token_hash: string }; Returns: string }
      consume_wa_verification: {
        Args: { p_code: string; p_lid_jid: string | null; p_sender_hash: string }
        Returns: { phone_enc: string | null; user_id: string }[]
      }
      check_rate_limit: {
        Args: {
          p_action: string
          p_key: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: boolean
      }
      claim_outbox: {
        Args: { p_channel: string }
        Returns: {
          attempt: number
          channel: string
          claimed_at: string | null
          created_at: string
          dedupe_key: string
          id: string
          kind: string
          last_error: string | null
          next_attempt_at: string
          payload_enc: string
          recipient_user_id: string
          sent_at: string | null
          status: string
          wa_message_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "message_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_garage: { Args: { p_name: string }; Returns: string }
      garage_members_view: {
        Args: { p_garage_id: string }
        Returns: {
          display_name: string
          joined_at: string
          role: string
          user_id: string
          wa_verified: boolean
        }[]
      }
      is_garage_member: { Args: { gid: string }; Returns: boolean }
      is_garage_owner: { Args: { gid: string }; Returns: boolean }
      mark_vehicle_paid: {
        Args: {
          p_events: Json
          p_garage_id: string
          p_stnk_5y_due: string | null
          p_tax_1y_due: string | null
          p_vehicle_id: string
        }
        Returns: number
      }
      mark_service_done: {
        Args: {
          p_item_id: string
          p_new_last_done: string
          p_new_next_due: string
        }
        Returns: number
      }
      undo_service_done: { Args: { p_log_id: string }; Returns: number }
      undo_vehicle_paid: { Args: { p_event_id: string }; Returns: number }
      signup_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          max: number
          open: boolean
          used: number
        }[]
      }
      transfer_ownership: {
        Args: { p_garage_id: string; p_new_owner: string }
        Returns: undefined
      }
      update_vehicle_with_events: {
        Args: {
          p_events: Json
          p_garage_id: string
          p_kind: string
          p_label: string
          p_owner_name_enc: string | null
          p_plat_enc: string | null
          p_plat_hash: string | null
          p_stnk_5y_due: string | null
          p_tax_1y_due: string
          p_vehicle_id: string
        }
        Returns: number
      }
      used_signup_slots: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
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
