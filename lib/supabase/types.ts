export type NmlsCheckResultValue = 'verified' | 'mismatch' | 'not_found' | 'unavailable' | 'duplicate' | 'rejected';
export type LoPageEventKind =
  | 'page_view'
  | 'calculator_open'
  | 'share'
  | 'lead'
  | 'flyer_view'
  | 'qr_scan'
  | 'apply_click'
  | 'call_click'
  | 'email_click';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      calculator_sessions: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          calculator_type: string
          session_data: Json
          anonymous_id: string | null
          user_id: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          calculator_type: string
          session_data: Json
          anonymous_id?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          calculator_type?: string
          session_data?: Json
          anonymous_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      embed_loads: {
        Row: {
          id: number
          created_at: string
          calculator_slug: string
          referring_domain: string
        }
        Insert: {
          id?: number
          created_at?: string
          calculator_slug: string
          referring_domain: string
        }
        Update: {
          id?: number
          created_at?: string
          calculator_slug?: string
          referring_domain?: string
        }
        Relationships: []
      }
      calculator_events: {
        Row: {
          id: number
          event_date: string
          calculator_slug: string
          source: 'site' | 'embed' | 'lo'
          referring_domain: string | null
          inputs: Json
        }
        Insert: {
          id?: number
          event_date?: string
          calculator_slug: string
          source: 'site' | 'embed' | 'lo'
          referring_domain?: string | null
          inputs?: Json
        }
        Update: {
          id?: number
          event_date?: string
          calculator_slug?: string
          source?: 'site' | 'embed' | 'lo'
          referring_domain?: string | null
          inputs?: Json
        }
        Relationships: []
      }
      scenarios: {
        Row: {
          id: string
          created_at: string
          session_id: string
          name: string
          inputs: Json
          results: Json
        }
        Insert: {
          id?: string
          created_at?: string
          session_id: string
          name: string
          inputs: Json
          results: Json
        }
        Update: {
          id?: string
          created_at?: string
          session_id?: string
          name?: string
          inputs?: Json
          results?: Json
        }
        Relationships: []
      }
      lo_profiles: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          slug: string
          full_name: string | null
          photo_url: string | null
          title: string
          logo_url: string | null
          tagline: string | null
          individual_nmls_id: string | null
          company_legal_name: string | null
          company_dba: string | null
          company_nmls_id: string | null
          address: string | null
          phone: string | null
          email: string | null
          preapproval_url: string | null
          preapproval_label: string | null
          primary_color: string | null
          licensed_states: string[]
          state_disclosures: Json
          /** Added by sql/6-lo-state-footer.sql. Absent until that runs. */
          state_license_info?: Json
          /** Added by sql/7-lo-compliance-review.sql. */
          company_domain?: string | null
          /** Admin only. States checked on NMLS Consumer Access. */
          /** The LO confirmed the company DFS website authorization covers the page. */
          ny_dfs_lo_confirmed_at?: string | null
          /** Admin only. Admin accepted the New York DFS confirmation. */
          equal_housing_variant: 'opportunity' | 'lender'
          nmls_manually_verified: boolean
          published: boolean
          billing_exempt: boolean
          subscription_status: string | null
          hide_powered_by: boolean
          company_attested_at: string | null
          company_attestation_text: string | null
          owner_user_id: string | null
          /** Set when an admin deleted the LO. Deleted rows are hidden everywhere. */
          deleted_at?: string | null
          deleted_by?: string | null
          deleted_snapshot?: Json | null
          free_calculator_slug: string | null
          free_plan_chosen: boolean
          temporary_authority_states: string[]
          nmls_verified_id: string | null
          nmls_verified_at: string | null
          nmls_check_result: NmlsCheckResultValue | null
          nmls_checked_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          slug: string
          full_name?: string | null
          photo_url?: string | null
          title?: string
          logo_url?: string | null
          tagline?: string | null
          individual_nmls_id?: string | null
          company_legal_name?: string | null
          company_dba?: string | null
          company_nmls_id?: string | null
          address?: string | null
          phone?: string | null
          email?: string | null
          preapproval_url?: string | null
          preapproval_label?: string | null
          primary_color?: string | null
          licensed_states?: string[]
          state_disclosures?: Json
          state_license_info?: Json
          company_domain?: string | null
          ny_dfs_lo_confirmed_at?: string | null
          equal_housing_variant: 'opportunity' | 'lender'
          nmls_manually_verified?: boolean
          published?: boolean
          billing_exempt?: boolean
          subscription_status?: string | null
          hide_powered_by?: boolean
          company_attested_at?: string | null
          company_attestation_text?: string | null
          owner_user_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          deleted_snapshot?: Json | null
          free_calculator_slug?: string | null
          free_plan_chosen?: boolean
          temporary_authority_states?: string[]
          nmls_verified_id?: string | null
          nmls_verified_at?: string | null
          nmls_check_result?: NmlsCheckResultValue | null
          nmls_checked_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          slug?: string
          full_name?: string | null
          photo_url?: string | null
          title?: string
          logo_url?: string | null
          tagline?: string | null
          individual_nmls_id?: string | null
          company_legal_name?: string | null
          company_dba?: string | null
          company_nmls_id?: string | null
          address?: string | null
          phone?: string | null
          email?: string | null
          preapproval_url?: string | null
          preapproval_label?: string | null
          primary_color?: string | null
          licensed_states?: string[]
          state_disclosures?: Json
          state_license_info?: Json
          company_domain?: string | null
          ny_dfs_lo_confirmed_at?: string | null
          equal_housing_variant?: 'opportunity' | 'lender'
          nmls_manually_verified?: boolean
          published?: boolean
          billing_exempt?: boolean
          subscription_status?: string | null
          hide_powered_by?: boolean
          company_attested_at?: string | null
          company_attestation_text?: string | null
          owner_user_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          deleted_snapshot?: Json | null
          free_calculator_slug?: string | null
          free_plan_chosen?: boolean
          temporary_authority_states?: string[]
          nmls_verified_id?: string | null
          nmls_verified_at?: string | null
          nmls_check_result?: NmlsCheckResultValue | null
          nmls_checked_at?: string | null
        }
        Relationships: []
      }
      lo_billing: {
        Row: {
          profile_id: string
          owner_user_id: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          status: string
          current_period_start: string | null
          current_period_end: string | null
          cancel_at_period_end: boolean
          last_event_created: number
          billing_period: 'monthly' | 'annual'
          calculator_addon: 'none' | 'each' | 'all'
          extra_calculator_qty: number
          remove_branding: boolean
          auto_top_up: boolean
          stripe_payment_method_id: string | null
          top_up_failed: boolean
          top_up_started_at: string | null
          pending_top_up_intent: string | null
          updated_at: string
        }
        Insert: {
          profile_id: string
          owner_user_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          status: string
          current_period_start?: string | null
          current_period_end?: string | null
          cancel_at_period_end?: boolean
          last_event_created?: number
          billing_period?: 'monthly' | 'annual'
          calculator_addon?: 'none' | 'each' | 'all'
          extra_calculator_qty?: number
          remove_branding?: boolean
          auto_top_up?: boolean
          stripe_payment_method_id?: string | null
          top_up_failed?: boolean
          top_up_started_at?: string | null
          pending_top_up_intent?: string | null
          updated_at?: string
        }
        Update: {
          profile_id?: string
          owner_user_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          status?: string
          current_period_start?: string | null
          current_period_end?: string | null
          cancel_at_period_end?: boolean
          last_event_created?: number
          billing_period?: 'monthly' | 'annual'
          calculator_addon?: 'none' | 'each' | 'all'
          extra_calculator_qty?: number
          remove_branding?: boolean
          auto_top_up?: boolean
          stripe_payment_method_id?: string | null
          top_up_failed?: boolean
          top_up_started_at?: string | null
          pending_top_up_intent?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      lo_profile_calculators: {
        Row: {
          profile_id: string
          calculator_slug: string
          sort_order: number
        }
        Insert: {
          profile_id: string
          calculator_slug: string
          sort_order: number
        }
        Update: {
          profile_id?: string
          calculator_slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      realtor_sign_in_codes: {
        Row: {
          id: string
          email: string
          code_salt: string
          code_hash: string
          sent_at: string
          failed_attempts: number
          invalidated_at: string | null
        }
        Insert: {
          id?: string
          email: string
          code_salt: string
          code_hash: string
          sent_at?: string
          failed_attempts?: number
          invalidated_at?: string | null
        }
        Update: {
          id?: string
          email?: string
          code_salt?: string
          code_hash?: string
          sent_at?: string
          failed_attempts?: number
          invalidated_at?: string | null
        }
        Relationships: []
      }
      realtor_sessions: {
        Row: {
          token_hash: string
          email: string
          created_at: string
          expires_at: string
        }
        Insert: {
          token_hash: string
          email: string
          created_at?: string
          expires_at: string
        }
        Update: {
          token_hash?: string
          email?: string
          created_at?: string
          expires_at?: string
        }
        Relationships: []
      }
      lo_auth_email_sends: {
        Row: {
          id: string
          email: string
          sent_at: string
          failed_attempts: number
          invalidated_at: string | null
        }
        Insert: {
          id?: string
          email: string
          sent_at?: string
          failed_attempts?: number
          invalidated_at?: string | null
        }
        Update: {
          id?: string
          email?: string
          sent_at?: string
          failed_attempts?: number
          invalidated_at?: string | null
        }
        Relationships: []
      }
      property_fact_cache: {
        Row: {
          address_key: string
          query_address: string
          status: 'ok' | 'not_found' | 'error'
          facts: Json | null
          fetched_at: string
          http_status: number | null
        }
        Insert: {
          address_key: string
          query_address: string
          status: 'ok' | 'not_found' | 'error'
          facts?: Json | null
          fetched_at?: string
          http_status?: number | null
        }
        Update: {
          address_key?: string
          query_address?: string
          status?: 'ok' | 'not_found' | 'error'
          facts?: Json | null
          fetched_at?: string
          http_status?: number | null
        }
        Relationships: []
      }
      rentcast_request_counts: {
        Row: {
          month_key: string
          request_count: number
          updated_at: string
        }
        Insert: {
          month_key: string
          request_count?: number
          updated_at?: string
        }
        Update: {
          month_key?: string
          request_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      lo_shared_results: {
        Row: {
          id: string
          profile_id: string
          calculator_slug: string
          inputs: Json
          created_at: string
        }
        Insert: {
          id: string
          profile_id: string
          calculator_slug: string
          inputs: Json
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          calculator_slug?: string
          inputs?: Json
          created_at?: string
        }
        Relationships: []
      }
      lo_result_leads: {
        Row: {
          id: string
          profile_id: string
          shared_result_id: string
          visitor_name: string
          visitor_email: string
          visitor_phone: string | null
          consent_text: string
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          shared_result_id: string
          visitor_name: string
          visitor_email: string
          visitor_phone?: string | null
          consent_text: string
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          shared_result_id?: string
          visitor_name?: string
          visitor_email?: string
          visitor_phone?: string | null
          consent_text?: string
          created_at?: string
        }
        Relationships: []
      }
      lo_credit_ledger: {
        Row: {
          id: string
          profile_id: string
          amount_cents: number
          reason: 'opening_pack' | 'top_up' | 'property_page' | 'credit_pack' | 'admin_adjustment'
          stripe_ref: string | null
          property_page_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          amount_cents: number
          reason: 'opening_pack' | 'top_up' | 'property_page' | 'credit_pack' | 'admin_adjustment'
          stripe_ref?: string | null
          property_page_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          amount_cents?: number
          reason?: 'opening_pack' | 'top_up' | 'property_page' | 'credit_pack' | 'admin_adjustment'
          stripe_ref?: string | null
          property_page_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
      lo_property_pages: {
        Row: {
          id: string
          profile_id: string
          published_at: string
          expires_at: string
          flyer: Json | null
          created_at: string
          deleted_at?: string | null
        }
        Insert: {
          id?: string
          profile_id: string
          published_at?: string
          expires_at: string
          flyer?: Json | null
          created_at?: string
          deleted_at?: string | null
        }
        Update: {
          id?: string
          profile_id?: string
          published_at?: string
          expires_at?: string
          flyer?: Json | null
          created_at?: string
          deleted_at?: string | null
        }
        Relationships: []
      }
      lo_company_apply_hosts: {
        Row: {
          company_nmls_id: string
          host: string
          created_at: string
          created_by: string | null
        }
        Insert: {
          company_nmls_id: string
          host: string
          created_at?: string
          created_by?: string | null
        }
        Update: {
          company_nmls_id?: string
          host?: string
          created_at?: string
          created_by?: string | null
        }
        Relationships: []
      }
      lo_nmls_checks: {
        Row: {
          id: string
          profile_id: string | null
          nmls_id: string
          submitted_name: string
          result: NmlsCheckResultValue
          matched_name: string | null
          source: string
          checked_at: string
        }
        Insert: {
          id?: string
          profile_id?: string | null
          nmls_id: string
          submitted_name: string
          result: NmlsCheckResultValue
          matched_name?: string | null
          source: string
          checked_at?: string
        }
        Update: {
          id?: string
          profile_id?: string | null
          nmls_id?: string
          submitted_name?: string
          result?: NmlsCheckResultValue
          matched_name?: string | null
          source?: string
          checked_at?: string
        }
        Relationships: []
      }
      lo_flyer_usage: {
        Row: {
          id: string
          nmls_id: string
          profile_id: string | null
          property_page_id: string | null
          charge: 'free' | 'credit'
          amount_cents: number
          stripe_ref: string | null
          created_at: string
        }
        Insert: {
          id?: string
          nmls_id: string
          profile_id?: string | null
          property_page_id?: string | null
          charge: 'free' | 'credit'
          amount_cents: number
          stripe_ref?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          nmls_id?: string
          profile_id?: string | null
          property_page_id?: string | null
          charge?: 'free' | 'credit'
          amount_cents?: number
          stripe_ref?: string | null
          created_at?: string
        }
        Relationships: []
      }
      lo_payments: {
        Row: {
          id: string
          profile_id: string | null
          stripe_ref: string
          kind: 'subscription' | 'credit_pack'
          amount_cents: number
          currency: string
          paid_at: string
        }
        Insert: {
          id?: string
          profile_id?: string | null
          stripe_ref: string
          kind: 'subscription' | 'credit_pack'
          amount_cents: number
          currency?: string
          paid_at?: string
        }
        Update: {
          id?: string
          profile_id?: string | null
          stripe_ref?: string
          kind?: 'subscription' | 'credit_pack'
          amount_cents?: number
          currency?: string
          paid_at?: string
        }
        Relationships: []
      }
      lo_admin_audit: {
        Row: {
          id: number
          admin_email: string
          profile_id: string | null
          action: string
          detail: string | null
          created_at: string
        }
        Insert: {
          id?: number
          admin_email: string
          profile_id?: string | null
          action: string
          detail?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          admin_email?: string
          profile_id?: string | null
          action?: string
          detail?: string | null
          created_at?: string
        }
        Relationships: []
      }
      lo_page_events: {
        Row: {
          id: number
          profile_id: string
          kind: LoPageEventKind
          calculator_slug: string | null
          property_page_id: string | null
          source: 'qr' | 'flyer' | null
          created_at: string
        }
        Insert: {
          id?: number
          profile_id: string
          kind: LoPageEventKind
          calculator_slug?: string | null
          property_page_id?: string | null
          source?: 'qr' | 'flyer' | null
          created_at?: string
        }
        Update: {
          id?: number
          profile_id?: string
          kind?: LoPageEventKind
          calculator_slug?: string | null
          property_page_id?: string | null
          source?: 'qr' | 'flyer' | null
          created_at?: string
        }
        Relationships: []
      }
      lo_flyer_lookups: {
        Row: {
          id: string
          profile_id: string
          address_key: string
          draft: Json
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          address_key: string
          draft: Json
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          address_key?: string
          draft?: Json
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      lo_admin_delete_profile: {
        Args: {
          target_id: string
          admin_email: string
        }
        Returns: string | null
      }
      realtor_listing_flyers: {
        Args: {
          agent_email: string
        }
        Returns: {
          page_id: string
          published_at: string
          expires_at: string
          flyer: Json
          lo_slug: string
          lo_name: string | null
          lo_company: string | null
          lo_nmls_id: string | null
          lo_photo_url: string | null
          lo_published: boolean
          views: number
          qr_views: number
          views_30d: number
          last_view_at: string | null
        }[]
      }
      realtor_email_has_flyers: {
        Args: {
          agent_email: string
        }
        Returns: boolean
      }
      rentcast_try_consume_request: {
        Args: {
          target_month: string
        }
        Returns: number
      }
      lo_publish_flyer: {
        Args: {
          target_id: string
          flyer_data: Json | null
          charge_kind: 'free' | 'credit' | 'card'
          payment_ref?: string | null
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
