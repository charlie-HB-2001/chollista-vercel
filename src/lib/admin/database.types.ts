// Generado a partir de las migraciones con «supabase gen types typescript». No se edita a mano, salvo los atajos del final y los valores
// que las funciones de la migración 0005 admiten vacíos (p_summary, p_valid_until, p_note, role y last_sign_in_at).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: {
          auth_user_id: string;
          created_at: string;
          id: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          auth_user_id: string;
          created_at?: string;
          id?: string;
          role?: string;
        };
        Update: {
          auth_user_id?: string;
          created_at?: string;
          id?: string;
          role?: string;
        };
        Relationships: [];
      };
      affiliate_links: {
        Row: {
          associates_tag: string;
          created_at: string;
          id: string;
          product_id: string;
          status: string;
          tracking_id: string | null;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          associates_tag: string;
          created_at?: string;
          id?: string;
          product_id: string;
          status?: string;
          tracking_id?: string | null;
          url: string;
        };
        Update: {
          associates_tag?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          status?: string;
          tracking_id?: string | null;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "affiliate_links_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      amazon_clicks: {
        Row: {
          clicks: number;
          day: string;
          page: string;
          product_id: string;
        };
        ComputedFields: never;
        Insert: {
          clicks?: number;
          day: string;
          page: string;
          product_id: string;
        };
        Update: {
          clicks?: number;
          day?: string;
          page?: string;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "amazon_clicks_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          changes: NonNullable<Json>;
          created_at: string;
          id: number;
          record_id: string;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          changes: NonNullable<Json>;
          created_at?: string;
          id?: never;
          record_id: string;
          table_name: string;
        };
        Update: {
          action?: string;
          actor?: string | null;
          changes?: NonNullable<Json>;
          created_at?: string;
          id?: never;
          record_id?: string;
          table_name?: string;
        };
        Relationships: [];
      };
      automation_logs: {
        Row: {
          created_at: string;
          id: number;
          message: string;
          source_id: string | null;
          source_post_id: string | null;
          status: string;
          workflow: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          message?: string;
          source_id?: string | null;
          source_post_id?: string | null;
          status: string;
          workflow: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          message?: string;
          source_id?: string | null;
          source_post_id?: string | null;
          status?: string;
          workflow?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automation_logs_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_logs_source_post_id_fkey";
            columns: ["source_post_id"];
            isOneToOne: false;
            referencedRelation: "source_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      bot_alerts: {
        Row: {
          enabled: boolean;
          id: boolean;
          last_problems: string;
          last_sent_at: string | null;
        };
        Insert: {
          enabled?: boolean;
          id?: boolean;
          last_problems?: string;
          last_sent_at?: string | null;
        };
        Update: {
          enabled?: boolean;
          id?: boolean;
          last_problems?: string;
          last_sent_at?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id: string;
          is_active?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      creators: {
        Row: {
          agreement_reference: string | null;
          can_republish_images: boolean;
          can_republish_text: boolean;
          contact_email: string | null;
          created_at: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          agreement_reference?: string | null;
          can_republish_images?: boolean;
          can_republish_text?: boolean;
          contact_email?: string | null;
          created_at?: string;
          id?: string;
          name: string;
        };
        Update: {
          agreement_reference?: string | null;
          can_republish_images?: boolean;
          can_republish_text?: boolean;
          contact_email?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      deal_prices: {
        Row: {
          app_id: string;
          created_at: string;
          currency: string;
          deal_id: string | null;
          discount_percent: number | null;
          id: string;
          observed_at: string;
          previous_price: number | null;
          price: number;
          product_id: string;
          rating_count: number | null;
          rating_value: number | null;
          reference: string;
          source: Database["public"]["Enums"]["price_source"];
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          app_id?: string;
          created_at?: string;
          currency?: string;
          deal_id?: string | null;
          discount_percent?: number | null;
          id?: string;
          observed_at: string;
          previous_price?: number | null;
          price: number;
          product_id: string;
          rating_count?: number | null;
          rating_value?: number | null;
          reference: string;
          source: Database["public"]["Enums"]["price_source"];
          verified_at?: string | null;
        };
        Update: {
          app_id?: string;
          created_at?: string;
          currency?: string;
          deal_id?: string | null;
          discount_percent?: number | null;
          id?: string;
          observed_at?: string;
          previous_price?: number | null;
          price?: number;
          product_id?: string;
          rating_count?: number | null;
          rating_value?: number | null;
          reference?: string;
          source?: Database["public"]["Enums"]["price_source"];
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "deal_prices_deal_id_fkey";
            columns: ["deal_id", "product_id"];
            isOneToOne: false;
            referencedRelation: "deals";
            referencedColumns: ["id", "product_id"];
          },
          {
            foreignKeyName: "deal_prices_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      deals: {
        Row: {
          app_id: string;
          category_id: string;
          created_at: string;
          headline: string;
          highlights: string[];
          id: string;
          product_id: string;
          published_at: string | null;
          source_post_id: string | null;
          source_reference: string | null;
          status: Database["public"]["Enums"]["deal_status"];
          summary: string | null;
          updated_at: string;
          valid_until: string | null;
        };
        ComputedFields: never;
        Insert: {
          app_id?: string;
          category_id: string;
          created_at?: string;
          headline: string;
          highlights?: string[];
          id?: string;
          product_id: string;
          published_at?: string | null;
          source_post_id?: string | null;
          source_reference?: string | null;
          status?: Database["public"]["Enums"]["deal_status"];
          summary?: string | null;
          updated_at?: string;
          valid_until?: string | null;
        };
        Update: {
          app_id?: string;
          category_id?: string;
          created_at?: string;
          headline?: string;
          highlights?: string[];
          id?: string;
          product_id?: string;
          published_at?: string | null;
          source_post_id?: string | null;
          source_reference?: string | null;
          status?: Database["public"]["Enums"]["deal_status"];
          summary?: string | null;
          updated_at?: string;
          valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "deals_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deals_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deals_source_post_id_fkey";
            columns: ["source_post_id"];
            isOneToOne: false;
            referencedRelation: "source_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      favorites: {
        Row: {
          app_id: string;
          category_id: string;
          created_at: string;
          editorial_note: string | null;
          featured: boolean;
          id: string;
          origin: string;
          product_id: string;
          published_at: string | null;
          sort_order: number;
          status: Database["public"]["Enums"]["publication_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          app_id?: string;
          category_id: string;
          created_at?: string;
          editorial_note?: string | null;
          featured?: boolean;
          id?: string;
          origin?: string;
          product_id: string;
          published_at?: string | null;
          sort_order?: number;
          status?: Database["public"]["Enums"]["publication_status"];
          updated_at?: string;
        };
        Update: {
          app_id?: string;
          category_id?: string;
          created_at?: string;
          editorial_note?: string | null;
          featured?: boolean;
          id?: string;
          origin?: string;
          product_id?: string;
          published_at?: string | null;
          sort_order?: number;
          status?: Database["public"]["Enums"]["publication_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorites_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: true;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      group_digests: {
        Row: {
          enabled: boolean;
          last_sent_at: string | null;
          source_id: string;
        };
        Insert: {
          enabled?: boolean;
          last_sent_at?: string | null;
          source_id: string;
        };
        Update: {
          enabled?: boolean;
          last_sent_at?: string | null;
          source_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_digests_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: true;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          affiliate_url: string | null;
          app_id: string;
          asin: string | null;
          brand: string | null;
          category_id: string;
          created_at: string;
          description: string;
          id: string;
          image_alt: string | null;
          image_source: string | null;
          image_url: string | null;
          keywords: string[];
          link_status: Database["public"]["Enums"]["link_status"];
          name: string;
          review_notes: string | null;
          slug: string;
          source_reference: string | null;
          source_type: string | null;
          source_url: string | null;
          status: Database["public"]["Enums"]["product_status"];
          store: string | null;
          store_url: string | null;
          subcategory: string | null;
          updated_at: string;
          verification_method: string | null;
          verification_reference: string | null;
          verified_on: string | null;
        };
        ComputedFields: never;
        Insert: {
          affiliate_url?: string | null;
          app_id?: string;
          asin?: string | null;
          brand?: string | null;
          category_id: string;
          created_at?: string;
          description: string;
          id?: string;
          image_alt?: string | null;
          image_source?: string | null;
          image_url?: string | null;
          keywords?: string[];
          link_status?: Database["public"]["Enums"]["link_status"];
          name: string;
          review_notes?: string | null;
          slug: string;
          source_reference?: string | null;
          source_type?: string | null;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["product_status"];
          store?: string | null;
          store_url?: string | null;
          subcategory?: string | null;
          updated_at?: string;
          verification_method?: string | null;
          verification_reference?: string | null;
          verified_on?: string | null;
        };
        Update: {
          affiliate_url?: string | null;
          app_id?: string;
          asin?: string | null;
          brand?: string | null;
          category_id?: string;
          created_at?: string;
          description?: string;
          id?: string;
          image_alt?: string | null;
          image_source?: string | null;
          image_url?: string | null;
          keywords?: string[];
          link_status?: Database["public"]["Enums"]["link_status"];
          name?: string;
          review_notes?: string | null;
          slug?: string;
          source_reference?: string | null;
          source_type?: string | null;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["product_status"];
          store?: string | null;
          store_url?: string | null;
          subcategory?: string | null;
          updated_at?: string;
          verification_method?: string | null;
          verification_reference?: string | null;
          verified_on?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      source_events: {
        Row: {
          id: number;
          kind: string;
          links: string[];
          message_id: number;
          received_at: string;
          sent_at: string;
          source_id: string;
          text: string;
          update_id: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          kind: string;
          links?: string[];
          message_id: number;
          received_at?: string;
          sent_at: string;
          source_id: string;
          text: string;
          update_id: number;
        };
        Update: {
          id?: never;
          kind?: string;
          links?: string[];
          message_id?: number;
          received_at?: string;
          sent_at?: string;
          source_id?: string;
          text?: string;
          update_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "source_events_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      source_posts: {
        Row: {
          attempts: number;
          forwarded: boolean;
          id: string;
          last_event_at: string;
          last_update_id: number;
          links: string[];
          message_id: number;
          processed_at: string | null;
          product_id: string | null;
          reasons: string[];
          received_at: string;
          retry_at: string | null;
          revision: number;
          source_id: string;
          status: Database["public"]["Enums"]["source_post_status"];
          text: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          forwarded?: boolean;
          id?: string;
          last_event_at: string;
          last_update_id: number;
          links?: string[];
          message_id: number;
          processed_at?: string | null;
          product_id?: string | null;
          reasons?: string[];
          received_at?: string;
          retry_at?: string | null;
          revision?: number;
          source_id: string;
          status?: Database["public"]["Enums"]["source_post_status"];
          text: string;
        };
        Update: {
          attempts?: number;
          forwarded?: boolean;
          id?: string;
          last_event_at?: string;
          last_update_id?: number;
          links?: string[];
          message_id?: number;
          processed_at?: string | null;
          product_id?: string | null;
          reasons?: string[];
          received_at?: string;
          retry_at?: string | null;
          revision?: number;
          source_id?: string;
          status?: Database["public"]["Enums"]["source_post_status"];
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "source_posts_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "source_posts_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      sources: {
        Row: {
          authorized_at: string | null;
          auto_publish: boolean;
          channel_name: string;
          created_at: string;
          creator_id: string | null;
          external_chat_id: number;
          id: string;
          kind: string;
          last_event_at: string | null;
          platform: string;
          replies: boolean;
          status: Database["public"]["Enums"]["source_status"];
        };
        ComputedFields: never;
        Insert: {
          authorized_at?: string | null;
          auto_publish?: boolean;
          channel_name?: string;
          created_at?: string;
          creator_id?: string | null;
          external_chat_id: number;
          id?: string;
          kind?: string;
          last_event_at?: string | null;
          platform?: string;
          replies?: boolean;
          status?: Database["public"]["Enums"]["source_status"];
        };
        Update: {
          authorized_at?: string | null;
          auto_publish?: boolean;
          channel_name?: string;
          created_at?: string;
          creator_id?: string | null;
          external_chat_id?: number;
          id?: string;
          kind?: string;
          last_event_at?: string | null;
          platform?: string;
          replies?: boolean;
          status?: Database["public"]["Enums"]["source_status"];
        };
        Relationships: [
          {
            foreignKeyName: "sources_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creators";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      approve_source_post: {
        Args: {
          p_category_id: string;
          p_headline: string;
          p_id: string;
          p_product_id: string;
          p_publish: boolean;
          p_revision: number;
          p_summary: string | null;
          p_valid_until: string | null;
        };
        Returns: string;
      };
      claim_source_posts: {
        Args: { p_limit?: number };
        Returns: {
          auto_publish: boolean;
          forwarded: boolean;
          id: string;
          links: string[];
          revision: number;
          text: string;
        }[];
      };
      dismiss_source_post: { Args: { p_id: string; p_note: string | null; p_removed: boolean; p_revision: number }; Returns: undefined };
      ingest_channel_post: {
        Args: {
          p_chat_id: number;
          p_forwarded: boolean;
          p_kind: string;
          p_links: string[];
          p_message_id: number;
          p_sent_at: string;
          p_text: string;
          p_update_id: number;
        };
        Returns: string;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean };
      log_automation: {
        Args: { p_message: string; p_source_id?: string; p_source_post_id?: string; p_status: string; p_workflow: string };
        Returns: undefined;
      };
      panel_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          email: string;
          id: string;
          last_sign_in_at: string | null;
          role: string | null;
          second_factor: boolean;
        }[];
      };
      record_bot_membership: { Args: { p_channel_name: string; p_chat_id: number; p_is_member: boolean }; Returns: string };
      retry_source_post: { Args: { p_error: string; p_id: string; p_revision: number }; Returns: boolean };
      send_to_review: { Args: { p_asin: string; p_id: string; p_reasons: string[]; p_revision: number }; Returns: boolean };
    };
    Enums: {
      deal_status: "pending" | "published" | "expired" | "unavailable" | "rejected" | "pending_review";
      link_status: "verified" | "resolved" | "pending_review";
      price_source: "source_document" | "amazon_api" | "manual_verified";
      product_status: "active" | "archived" | "unavailable" | "pending_review" | "rejected";
      publication_status: "draft" | "published" | "archived";
      source_post_status: "received" | "processing" | "pending_review" | "processed" | "ignored" | "removed" | "failed";
      source_status: "pending" | "active" | "paused" | "revoked";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type Public = Database["public"];
export type Row<T extends keyof Public["Tables"]> = Public["Tables"][T]["Row"];
export type Insert<T extends keyof Public["Tables"]> = Public["Tables"][T]["Insert"];
export type Update<T extends keyof Public["Tables"]> = Public["Tables"][T]["Update"];
export type Enum<T extends keyof Public["Enums"]> = Public["Enums"][T];
