
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attendance": {
                  Row: {
                    "attended_on": string,"business_id": string,"created_at": string,"id": string,"member_id": string,"subscription_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attended_on": string,"business_id": string,"created_at"?: string,"id"?: string,"member_id": string,"subscription_id"?: string | null
                  }
                  Update: {
                    "attended_on"?: string,"business_id"?: string,"created_at"?: string,"id"?: string,"member_id"?: string,"subscription_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_business_id_member_id_fkey"
      columns: ["business_id","member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "attendance_business_id_member_id_subscription_id_fkey"
      columns: ["business_id","member_id","subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["business_id","member_id","id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_user_id": string | null,"after": Json | null,"at": string,"before": Json | null,"business_id": string,"created_at": string,"entity": string,"entity_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_user_id"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"business_id": string,"created_at"?: string,"entity": string,"entity_id": string,"id"?: string
                  }
                  Update: {
                    "action"?: string,"actor_user_id"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"business_id"?: string,"created_at"?: string,"entity"?: string,"entity_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"business_users": {
                  Row: {
                    "business_id": string,"created_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"role"?: string,"user_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_users_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "created_at": string,"demo_phone_e164": string | null,"id": string,"is_demo": boolean,"lapse_after_days": number,"low_classes_threshold": number,"name": string,"overdue_reminder_days": (number)[],"remind_days_before": number,"template_expiring": string | null,"template_low_classes": string | null,"template_overdue": string | null,"tier": string,"type": string,"upi_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"demo_phone_e164"?: string | null,"id"?: string,"is_demo"?: boolean,"lapse_after_days"?: number,"low_classes_threshold"?: number,"name": string,"overdue_reminder_days"?: (number)[],"remind_days_before"?: number,"template_expiring"?: string | null,"template_low_classes"?: string | null,"template_overdue"?: string | null,"tier"?: string,"type": string,"upi_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"demo_phone_e164"?: string | null,"id"?: string,"is_demo"?: boolean,"lapse_after_days"?: number,"low_classes_threshold"?: number,"name"?: string,"overdue_reminder_days"?: (number)[],"remind_days_before"?: number,"template_expiring"?: string | null,"template_low_classes"?: string | null,"template_overdue"?: string | null,"tier"?: string,"type"?: string,"upi_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"members": {
                  Row: {
                    "archived_at": string | null,"business_id": string,"created_at": string,"id": string,"joined_on": string,"name": string,"notes": string | null,"phone_e164": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"business_id": string,"created_at"?: string,"id"?: string,"joined_on": string,"name": string,"notes"?: string | null,"phone_e164"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"business_id"?: string,"created_at"?: string,"id"?: string,"joined_on"?: string,"name"?: string,"notes"?: string | null,"phone_e164"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "members_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_paise": number,"business_id": string,"client_request_id": string | null,"created_at": string,"id": string,"member_id": string,"method": string,"note": string | null,"paid_on": string,"subscription_id": string,"void_reason": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_paise": number,"business_id": string,"client_request_id"?: string | null,"created_at"?: string,"id"?: string,"member_id": string,"method": string,"note"?: string | null,"paid_on": string,"subscription_id": string,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "amount_paise"?: number,"business_id"?: string,"client_request_id"?: string | null,"created_at"?: string,"id"?: string,"member_id"?: string,"method"?: string,"note"?: string | null,"paid_on"?: string,"subscription_id"?: string,"void_reason"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_business_id_member_id_fkey"
      columns: ["business_id","member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "payments_business_id_member_id_subscription_id_fkey"
      columns: ["business_id","member_id","subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["business_id","member_id","id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "archived_at": string | null,"business_id": string,"class_count": number | null,"created_at": string,"duration_unit": string,"duration_value": number,"id": string,"kind": string,"name": string,"price_paise": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"business_id": string,"class_count"?: number | null,"created_at"?: string,"duration_unit": string,"duration_value": number,"id"?: string,"kind": string,"name": string,"price_paise": number
                  }
                  Update: {
                    "archived_at"?: string | null,"business_id"?: string,"class_count"?: number | null,"created_at"?: string,"duration_unit"?: string,"duration_value"?: number,"id"?: string,"kind"?: string,"name"?: string,"price_paise"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "plans_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"reminder_log": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"member_id": string,"sent_at": string,"subscription_id": string,"trigger": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"member_id": string,"sent_at"?: string,"subscription_id": string,"trigger": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"member_id"?: string,"sent_at"?: string,"subscription_id"?: string,"trigger"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminder_log_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reminder_log_business_id_member_id_fkey"
      columns: ["business_id","member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "reminder_log_business_id_member_id_subscription_id_fkey"
      columns: ["business_id","member_id","subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["business_id","member_id","id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "business_id": string,"cancel_reason": string | null,"cancelled_at": string | null,"classes_total": number | null,"classes_used": number,"created_at": string,"end_date": string,"exhausted_on": string | null,"id": string,"kind": string,"member_id": string,"plan_id": string,"plan_name": string,"price_paise": number,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"classes_total"?: number | null,"classes_used"?: number,"created_at"?: string,"end_date": string,"exhausted_on"?: string | null,"id"?: string,"kind": string,"member_id": string,"plan_id": string,"plan_name": string,"price_paise": number,"start_date": string
                  }
                  Update: {
                    "business_id"?: string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"classes_total"?: number | null,"classes_used"?: number,"created_at"?: string,"end_date"?: string,"exhausted_on"?: string | null,"id"?: string,"kind"?: string,"member_id"?: string,"plan_id"?: string,"plan_name"?: string,"price_paise"?: number,"start_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_business_id_member_id_fkey"
      columns: ["business_id","member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["business_id","id"]
    },{
      foreignKeyName: "subscriptions_business_id_plan_id_fkey"
      columns: ["business_id","plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["business_id","id"]
    }
                  ]
                },"terms_acceptances": {
                  Row: {
                    "accepted_at": string,"user_id": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string,"user_id": string,"version": string
                  }
                  Update: {
                    "accepted_at"?: string,"user_id"?: string,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_terms":
{ Args: { "p_version": string }; Returns: undefined
                           },
"cancel_subscription":
{ Args: { "p_reason": string,"p_subscription_id": string }; Returns: undefined
                           },
"create_business":
{ Args: { "p_name": string,"p_plans": Json,"p_templates": Json,"p_type": string,"p_upi_id": string }; Returns: string
                           },
"create_demo_business":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"delete_business":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"edit_subscription":
{ Args: { "p_classes_used": number,"p_end_date": string,"p_plan_id": string,"p_start_date": string,"p_subscription_id": string }; Returns: undefined
                           },
"erase_member":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"has_accepted_terms":
{ Args: { "p_version": string }; Returns: boolean
                           },
"import_members":
{ Args: { "p_rows": Json }; Returns: Json
                           },
"mark_attended":
{ Args: { "p_attended_on": string,"p_member_id": string,"p_restart_end": string,"p_restart_start": string,"p_subscription_id": string }; Returns: string
                           },
"my_business_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"record_payment_only":
{ Args: { "p_amount_paise": number,"p_client_request_id": string,"p_method": string,"p_note": string,"p_paid_on": string,"p_subscription_id": string }; Returns: string
                           },
"renew_membership":
{ Args: { "p_amount_paise": number,"p_client_request_id": string,"p_end_date": string,"p_member_id": string,"p_method": string,"p_note": string,"p_paid_on": string,"p_plan_id": string,"p_start_date": string }; Returns: Json
                           },
"reset_demo_business":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"set_demo_phone":
{ Args: { "p_phone": string }; Returns: undefined
                           },
"undo_attendance":
{ Args: { "p_attendance_id": string,"p_today": string }; Returns: undefined
                           },
"void_payment":
{ Args: { "p_cancel_subscription": boolean,"p_payment_id": string,"p_reason": string }; Returns: undefined
                           },
"write_audit":
{ Args: { "p_action": string,"p_after": Json,"p_before": Json,"p_entity": string,"p_entity_id": string }; Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
