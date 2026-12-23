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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          created_at: string
          detail: string | null
          id: number
          kind: string
          owner_id: string | null
          path: string
          session: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: number
          kind: string
          owner_id?: string | null
          path: string
          session: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: number
          kind?: string
          owner_id?: string | null
          path?: string
          session?: string
        }
        Relationships: []
      }
      app_config: {
        Row: {
          key: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      cobalt_limits: {
        Row: {
          bucket: string
          expires: string
          hits: number
        }
        ComputedFields: never
        Insert: {
          bucket: string
          expires: string
          hits: number
        }
        Update: {
          bucket?: string
          expires?: string
          hits?: number
        }
        Relationships: []
      }
      cobalt_log: {
        Row: {
          entry: NonNullable<Json>
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          entry: NonNullable<Json>
          id: string
          owner_id?: string
        }
        Update: {
          entry?: NonNullable<Json>
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      cobalt_recovery: {
        Row: {
          digest: string
          handle: string
          uid: string
        }
        ComputedFields: never
        Insert: {
          digest: string
          handle: string
          uid: string
        }
        Update: {
          digest?: string
          handle?: string
          uid?: string
        }
        Relationships: []
      }
      journals: {
        Row: {
          archived: boolean
          created_at: string
          currency: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          currency?: string
          id?: string
          name: string
          owner_id?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          currency?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      note_templates: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          owner_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      pj_help: {
        Row: {
          created: string
          id: string
          owner_id: string
          question: string
          reply: string | null
        }
        ComputedFields: never
        Insert: {
          created?: string
          id?: string
          owner_id?: string
          question: string
          reply?: string | null
        }
        Update: {
          created?: string
          id?: string
          owner_id?: string
          question?: string
          reply?: string | null
        }
        Relationships: []
      }
      pj_settings: {
        Row: {
          name: string
          owner_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          name: string
          owner_id?: string
          value: NonNullable<Json>
        }
        Update: {
          name?: string
          owner_id?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      pj_staff: {
        Row: {
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          owner_id: string
        }
        Update: {
          owner_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          currency: string
          display_name: string | null
          id: string
          locale: string
          reduced_motion: boolean
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          display_name?: string | null
          id: string
          locale?: string
          reduced_motion?: boolean
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          display_name?: string | null
          id?: string
          locale?: string
          reduced_motion?: boolean
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          current_period_end: string | null
          owner_id: string
          price_id: string | null
          status: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          current_period_end?: string | null
          owner_id: string
          price_id?: string | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          current_period_end?: string | null
          owner_id?: string
          price_id?: string | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      trades: {
        Row: {
          closed_at: string
          created_at: string
          emotion: string | null
          entry_price: number | null
          exit_price: number | null
          fees: number
          id: string
          journal_id: string
          mistakes: string[]
          notes: string | null
          opened_at: string | null
          owner_id: string
          pnl: number
          quantity: number | null
          risk: number | null
          screenshot_path: string | null
          setup: string | null
          side: string
          symbol: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at: string
          created_at?: string
          emotion?: string | null
          entry_price?: number | null
          exit_price?: number | null
          fees?: number
          id?: string
          journal_id: string
          mistakes?: string[]
          notes?: string | null
          opened_at?: string | null
          owner_id?: string
          pnl: number
          quantity?: number | null
          risk?: number | null
          screenshot_path?: string | null
          setup?: string | null
          side: string
          symbol: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          closed_at?: string
          created_at?: string
          emotion?: string | null
          entry_price?: number | null
          exit_price?: number | null
          fees?: number
          id?: string
          journal_id?: string
          mistakes?: string[]
          notes?: string | null
          opened_at?: string | null
          owner_id?: string
          pnl?: number
          quantity?: number | null
          risk?: number | null
          screenshot_path?: string | null
          setup?: string | null
          side?: string
          symbol?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "journals"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      pj_admin_overview: {
        Row: {
          active_pros: number | null
          errors_7d: number | null
          journals: number | null
          pageviews_7d: number | null
          profiles: number | null
          trades: number | null
          users: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      pj_overview: {
        Row: {
          accounts_with_templates: number | null
          entries: number | null
          journals_with_entries: number | null
          profiles: number | null
          screenshots: number | null
          unanswered: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      cobalt_attempt: { Args: { k: string }; Returns: boolean }
      is_pro: { Args: { uid: string }; Returns: boolean }
      is_pro_self: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_plan: { Args: Record<PropertyKey, never>; Returns: Json }
      pj_restore: {
        Args: { p_entries: Json; p_settings: Json }
        Returns: undefined
      }
      track_event: {
        Args: { detail?: string; kind: string; path: string; session?: string }
        Returns: boolean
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
