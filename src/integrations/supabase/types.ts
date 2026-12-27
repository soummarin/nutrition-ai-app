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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_usage: {
        Row: {
          id: string
          kind: string
          used_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind?: string
          used_at?: string
          user_id: string
        }
        Update: {
          id?: string
          kind?: string
          used_at?: string
          user_id?: string
        }
        Relationships: []
      }
      analysis_feedback: {
        Row: {
          calorie_delta: number
          corrected_kcal: number
          created_at: string
          id: string
          items_added_count: number
          items_modified_count: number
          items_removed_count: number
          meal_log_id: string | null
          model_version: string
          raw_kcal: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calorie_delta: number
          corrected_kcal: number
          created_at?: string
          id?: string
          items_added_count?: number
          items_modified_count?: number
          items_removed_count?: number
          meal_log_id?: string | null
          model_version?: string
          raw_kcal: number
          user_id: string
        }
        Update: {
          calorie_delta?: number
          corrected_kcal?: number
          created_at?: string
          id?: string
          items_added_count?: number
          items_modified_count?: number
          items_removed_count?: number
          meal_log_id?: string | null
          model_version?: string
          raw_kcal?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_feedback_meal_log_id_fkey"
            columns: ["meal_log_id"]
            isOneToOne: false
            referencedRelation: "meal_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredients: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          quantity: number | null
          unit: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          quantity?: number | null
          unit?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          quantity?: number | null
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_logs: {
        Row: {
          analysis_latency_ms: number | null
          created_at: string
          eaten_at: string
          health_score: number | null
          id: string
          image_path: string | null
          items: NonNullable<Json>
          model_version: string | null
          raw_items: Json | null
          summary: string | null
          total_carbs_g: number
          total_fat_g: number
          total_fiber_g: number
          total_kcal: number
          total_protein_g: number
          user_id: string
          warnings: NonNullable<Json>
          was_corrected: boolean | null
        }
        ComputedFields: never
        Insert: {
          analysis_latency_ms?: number | null
          created_at?: string
          eaten_at?: string
          health_score?: number | null
          id?: string
          image_path?: string | null
          items?: NonNullable<Json>
          model_version?: string | null
          raw_items?: Json | null
          summary?: string | null
          total_carbs_g?: number
          total_fat_g?: number
          total_fiber_g?: number
          total_kcal?: number
          total_protein_g?: number
          user_id: string
          warnings?: NonNullable<Json>
          was_corrected?: boolean | null
        }
        Update: {
          analysis_latency_ms?: number | null
          created_at?: string
          eaten_at?: string
          health_score?: number | null
          id?: string
          image_path?: string | null
          items?: NonNullable<Json>
          model_version?: string | null
          raw_items?: Json | null
          summary?: string | null
          total_carbs_g?: number
          total_fat_g?: number
          total_fiber_g?: number
          total_kcal?: number
          total_protein_g?: number
          user_id?: string
          warnings?: NonNullable<Json>
          was_corrected?: boolean | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activity_level: string | null
          age: number | null
          bmr_kcal: number | null
          created_at: string
          diet: string | null
          display_name: string | null
          goal: string | null
          height_cm: number | null
          id: string
          last_macro_adjusted_at: string | null
          onboarded_at: string | null
          sex: string | null
          subscription_tier: string
          target_carbs_g: number | null
          target_fat_g: number | null
          target_fiber_g: number | null
          target_kcal: number | null
          target_protein_g: number | null
          target_water_ml: number | null
          tdee_kcal: number | null
          updated_at: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          age?: number | null
          bmr_kcal?: number | null
          created_at?: string
          diet?: string | null
          display_name?: string | null
          goal?: string | null
          height_cm?: number | null
          id: string
          last_macro_adjusted_at?: string | null
          onboarded_at?: string | null
          sex?: string | null
          subscription_tier?: string
          target_carbs_g?: number | null
          target_fat_g?: number | null
          target_fiber_g?: number | null
          target_kcal?: number | null
          target_protein_g?: number | null
          target_water_ml?: number | null
          tdee_kcal?: number | null
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          activity_level?: string | null
          age?: number | null
          bmr_kcal?: number | null
          created_at?: string
          diet?: string | null
          display_name?: string | null
          goal?: string | null
          height_cm?: number | null
          id?: string
          last_macro_adjusted_at?: string | null
          onboarded_at?: string | null
          sex?: string | null
          subscription_tier?: string
          target_carbs_g?: number | null
          target_fat_g?: number | null
          target_fiber_g?: number | null
          target_kcal?: number | null
          target_protein_g?: number | null
          target_water_ml?: number | null
          tdee_kcal?: number | null
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      recipes: {
        Row: {
          created_at: string
          est_carbs_g: number | null
          est_fat_g: number | null
          est_kcal: number | null
          est_protein_g: number | null
          id: string
          ingredients: NonNullable<Json>
          instructions: NonNullable<Json>
          planned_day: string | null
          planned_slot: string | null
          summary: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          est_carbs_g?: number | null
          est_fat_g?: number | null
          est_kcal?: number | null
          est_protein_g?: number | null
          id?: string
          ingredients?: NonNullable<Json>
          instructions?: NonNullable<Json>
          planned_day?: string | null
          planned_slot?: string | null
          summary?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          est_carbs_g?: number | null
          est_fat_g?: number | null
          est_kcal?: number | null
          est_protein_g?: number | null
          id?: string
          ingredients?: NonNullable<Json>
          instructions?: NonNullable<Json>
          planned_day?: string | null
          planned_slot?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          amount_ml: number
          created_at: string
          id: string
          logged_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_ml?: number
          created_at?: string
          id?: string
          logged_at?: string
          user_id: string
        }
        Update: {
          amount_ml?: number
          created_at?: string
          id?: string
          logged_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weight_logs: {
        Row: {
          created_at: string
          id: string
          logged_at: string
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          logged_at?: string
          user_id: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          id?: string
          logged_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
