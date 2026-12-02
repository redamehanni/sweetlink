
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
            "audit_logs": {
                  Row: {
                    "action": string,"actor_type": Database["public"]['Enums']["actor_type"],"actor_user_id": string | null,"business_id": string | null,"created_at": string,"entity": string,"entity_id": string | null,"id": string,"ip": unknown,"metadata": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_type": Database["public"]['Enums']["actor_type"],"actor_user_id"?: string | null,"business_id"?: string | null,"created_at"?: string,"entity": string,"entity_id"?: string | null,"id"?: string,"ip"?: unknown,"metadata"?: NonNullable<Json>
                  }
                  Update: {
                    "action"?: string,"actor_type"?: Database["public"]['Enums']["actor_type"],"actor_user_id"?: string | null,"business_id"?: string | null,"created_at"?: string,"entity"?: string,"entity_id"?: string | null,"id"?: string,"ip"?: unknown,"metadata"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"billing_customers": {
                  Row: {
                    "business_id": string,"created_at": string,"stripe_customer_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"stripe_customer_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"stripe_customer_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "billing_customers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "billing_customers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"business_members": {
                  Row: {
                    "business_id": string,"created_at": string,"role": Database["public"]['Enums']["member_role"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"role": Database["public"]['Enums']["member_role"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_members_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_members_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "address_line": string | null,"ape_code": string | null,"auto_confirm_orders": boolean,"city": string | null,"contact_email": string | null,"cover_path": string | null,"created_at": string,"deleted_at": string | null,"description": string,"id": string,"instagram_handle": string | null,"legal_name": string | null,"logo_path": string | null,"name": string,"onboarding_step": number,"online_payment_enabled": boolean,"order_terms": string | null,"phone": string | null,"pickup_payment_enabled": boolean,"postal_code": string | null,"published_at": string | null,"siren": string | null,"siret": string | null,"siret_verified_at": string | null,"slug": string,"status": Database["public"]['Enums']["business_status"],"timezone": string,"updated_at": string,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line"?: string | null,"ape_code"?: string | null,"auto_confirm_orders"?: boolean,"city"?: string | null,"contact_email"?: string | null,"cover_path"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"id"?: string,"instagram_handle"?: string | null,"legal_name"?: string | null,"logo_path"?: string | null,"name": string,"onboarding_step"?: number,"online_payment_enabled"?: boolean,"order_terms"?: string | null,"phone"?: string | null,"pickup_payment_enabled"?: boolean,"postal_code"?: string | null,"published_at"?: string | null,"siren"?: string | null,"siret"?: string | null,"siret_verified_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["business_status"],"timezone"?: string,"updated_at"?: string,"website_url"?: string | null
                  }
                  Update: {
                    "address_line"?: string | null,"ape_code"?: string | null,"auto_confirm_orders"?: boolean,"city"?: string | null,"contact_email"?: string | null,"cover_path"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"id"?: string,"instagram_handle"?: string | null,"legal_name"?: string | null,"logo_path"?: string | null,"name"?: string,"onboarding_step"?: number,"online_payment_enabled"?: boolean,"order_terms"?: string | null,"phone"?: string | null,"pickup_payment_enabled"?: boolean,"postal_code"?: string | null,"published_at"?: string | null,"siren"?: string | null,"siret"?: string | null,"siret_verified_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["business_status"],"timezone"?: string,"updated_at"?: string,"website_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"campaign_items": {
                  Row: {
                    "business_id": string,"campaign_id": string,"created_at": string,"id": string,"max_per_order": number | null,"price_cents": number,"product_id": string,"quantity_limit": number | null,"quantity_reserved": number,"reference_price_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"campaign_id": string,"created_at"?: string,"id"?: string,"max_per_order"?: number | null,"price_cents": number,"product_id": string,"quantity_limit"?: number | null,"quantity_reserved"?: number,"reference_price_cents": number,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"campaign_id"?: string,"created_at"?: string,"id"?: string,"max_per_order"?: number | null,"price_cents"?: number,"product_id"?: string,"quantity_limit"?: number | null,"quantity_reserved"?: number,"reference_price_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_items_campaign_id_business_id_fkey"
      columns: ["campaign_id","business_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "campaign_items_product_id_business_id_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "business_id": string,"closed_at": string | null,"cover_path": string | null,"created_at": string,"deposit_type": Database["public"]['Enums']["deposit_type"],"deposit_value": number,"description": string,"ends_at": string,"id": string,"illustration_id": string | null,"intent": Database["public"]['Enums']["campaign_intent"],"name": string,"orders_limit": number | null,"orders_reserved": number,"pickup_ends_at": string,"pickup_starts_at": string,"published_at": string | null,"slug": string,"starts_at": string,"status": Database["public"]['Enums']["campaign_status"],"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"closed_at"?: string | null,"cover_path"?: string | null,"created_at"?: string,"deposit_type"?: Database["public"]['Enums']["deposit_type"],"deposit_value"?: number,"description"?: string,"ends_at": string,"id"?: string,"illustration_id"?: string | null,"intent": Database["public"]['Enums']["campaign_intent"],"name": string,"orders_limit"?: number | null,"orders_reserved"?: number,"pickup_ends_at": string,"pickup_starts_at": string,"published_at"?: string | null,"slug": string,"starts_at": string,"status"?: Database["public"]['Enums']["campaign_status"],"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"closed_at"?: string | null,"cover_path"?: string | null,"created_at"?: string,"deposit_type"?: Database["public"]['Enums']["deposit_type"],"deposit_value"?: number,"description"?: string,"ends_at"?: string,"id"?: string,"illustration_id"?: string | null,"intent"?: Database["public"]['Enums']["campaign_intent"],"name"?: string,"orders_limit"?: number | null,"orders_reserved"?: number,"pickup_ends_at"?: string,"pickup_starts_at"?: string,"published_at"?: string | null,"slug"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["campaign_status"],"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaigns_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_store_fk"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"catalog_template_categories": {
                  Row: {
                    "created_at": string,"illustration_id": string | null,"key": string,"kind": Database["public"]['Enums']["category_kind"],"name": string,"position": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"illustration_id"?: string | null,"key": string,"kind"?: Database["public"]['Enums']["category_kind"],"name": string,"position"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"illustration_id"?: string | null,"key"?: string,"kind"?: Database["public"]['Enums']["category_kind"],"name"?: string,"position"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"catalog_template_products": {
                  Row: {
                    "allergens": (Database["public"]['Enums']["allergen"])[],"category_key": string,"created_at": string,"demo_price_cents": number,"description": string,"illustration_id": string | null,"is_customizable": boolean,"key": string,"name": string,"options_template": NonNullable<Json>,"position": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allergens"?: (Database["public"]['Enums']["allergen"])[],"category_key": string,"created_at"?: string,"demo_price_cents": number,"description"?: string,"illustration_id"?: string | null,"is_customizable"?: boolean,"key": string,"name": string,"options_template"?: NonNullable<Json>,"position"?: number,"updated_at"?: string
                  }
                  Update: {
                    "allergens"?: (Database["public"]['Enums']["allergen"])[],"category_key"?: string,"created_at"?: string,"demo_price_cents"?: number,"description"?: string,"illustration_id"?: string | null,"is_customizable"?: boolean,"key"?: string,"name"?: string,"options_template"?: NonNullable<Json>,"position"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "catalog_template_products_category_key_fkey"
      columns: ["category_key"]
isOneToOne: false
      referencedRelation: "catalog_template_categories"
      referencedColumns: ["key"]
    }
                  ]
                },"incidents": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"resolved_at": string | null,"severity": string,"started_at": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"resolved_at"?: string | null,"severity": string,"started_at"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"resolved_at"?: string | null,"severity"?: string,"started_at"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invoices": {
                  Row: {
                    "amount_cents": number,"business_id": string,"created_at": string,"hosted_url": string | null,"id": string,"issued_at": string,"pdf_url": string | null,"status": string,"stripe_invoice_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"business_id": string,"created_at"?: string,"hosted_url"?: string | null,"id"?: string,"issued_at": string,"pdf_url"?: string | null,"status": string,"stripe_invoice_id": string,"updated_at"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"business_id"?: string,"created_at"?: string,"hosted_url"?: string | null,"id"?: string,"issued_at"?: string,"pdf_url"?: string | null,"status"?: string,"stripe_invoice_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "attempts": number,"business_id": string | null,"channel": Database["public"]['Enums']["notification_channel"],"created_at": string,"dedupe_key": string | null,"id": string,"last_error": string | null,"order_id": string | null,"payload": NonNullable<Json>,"provider_message_id": string | null,"recipient_type": Database["public"]['Enums']["notification_recipient"],"send_after": string,"sent_at": string | null,"status": Database["public"]['Enums']["notification_status"],"template": string,"to_address": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"business_id"?: string | null,"channel": Database["public"]['Enums']["notification_channel"],"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"last_error"?: string | null,"order_id"?: string | null,"payload"?: NonNullable<Json>,"provider_message_id"?: string | null,"recipient_type": Database["public"]['Enums']["notification_recipient"],"send_after"?: string,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["notification_status"],"template": string,"to_address": string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"business_id"?: string | null,"channel"?: Database["public"]['Enums']["notification_channel"],"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"last_error"?: string | null,"order_id"?: string | null,"payload"?: NonNullable<Json>,"provider_message_id"?: string | null,"recipient_type"?: Database["public"]['Enums']["notification_recipient"],"send_after"?: string,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["notification_status"],"template"?: string,"to_address"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "business_id": string,"campaign_item_id": string | null,"created_at": string,"id": string,"line_total_cents": number,"options": NonNullable<Json>,"order_id": string,"product_id": string | null,"product_name": string,"quantity": number,"regular_unit_price_cents": number,"unit_price_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"campaign_item_id"?: string | null,"created_at"?: string,"id"?: string,"line_total_cents": number,"options"?: NonNullable<Json>,"order_id": string,"product_id"?: string | null,"product_name": string,"quantity": number,"regular_unit_price_cents": number,"unit_price_cents": number,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"campaign_item_id"?: string | null,"created_at"?: string,"id"?: string,"line_total_cents"?: number,"options"?: NonNullable<Json>,"order_id"?: string,"product_id"?: string | null,"product_name"?: string,"quantity"?: number,"regular_unit_price_cents"?: number,"unit_price_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_campaign_fk"
      columns: ["campaign_item_id","business_id"]
isOneToOne: false
      referencedRelation: "campaign_items"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "order_items_order_id_business_id_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "order_items_product_id_business_id_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "actor_type": Database["public"]['Enums']["actor_type"],"actor_user_id": string | null,"business_id": string,"created_at": string,"from_status": Database["public"]['Enums']["order_status"] | null,"id": string,"note": string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_type": Database["public"]['Enums']["actor_type"],"actor_user_id"?: string | null,"business_id": string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: string,"note"?: string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "actor_type"?: Database["public"]['Enums']["actor_type"],"actor_user_id"?: string | null,"business_id"?: string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: string,"note"?: string | null,"order_id"?: string,"to_status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_order_id_business_id_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "anonymized_at": string | null,"business_id": string,"campaign_id": string | null,"cancel_reason": Database["public"]['Enums']["cancel_reason"] | null,"created_at": string,"currency": string,"customer_comment": string | null,"customer_email": string,"customer_first_name": string,"customer_last_name": string,"customer_phone": string,"deposit_cents": number,"expires_at": string | null,"id": string,"idempotency_key": string | null,"order_number": string,"payment_mode": Database["public"]['Enums']["payment_mode"],"payment_status": Database["public"]['Enums']["payment_state"],"pickup_ends_at": string | null,"pickup_slot_id": string | null,"pickup_starts_at": string | null,"public_token": string,"status": Database["public"]['Enums']["order_status"],"store_id": string,"subtotal_cents": number,"terms_accepted_at": string | null,"terms_version": string | null,"total_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymized_at"?: string | null,"business_id": string,"campaign_id"?: string | null,"cancel_reason"?: Database["public"]['Enums']["cancel_reason"] | null,"created_at"?: string,"currency"?: string,"customer_comment"?: string | null,"customer_email": string,"customer_first_name": string,"customer_last_name": string,"customer_phone": string,"deposit_cents"?: number,"expires_at"?: string | null,"id"?: string,"idempotency_key"?: string | null,"order_number": string,"payment_mode": Database["public"]['Enums']["payment_mode"],"payment_status"?: Database["public"]['Enums']["payment_state"],"pickup_ends_at"?: string | null,"pickup_slot_id"?: string | null,"pickup_starts_at"?: string | null,"public_token"?: string,"status"?: Database["public"]['Enums']["order_status"],"store_id": string,"subtotal_cents": number,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"total_cents": number,"updated_at"?: string
                  }
                  Update: {
                    "anonymized_at"?: string | null,"business_id"?: string,"campaign_id"?: string | null,"cancel_reason"?: Database["public"]['Enums']["cancel_reason"] | null,"created_at"?: string,"currency"?: string,"customer_comment"?: string | null,"customer_email"?: string,"customer_first_name"?: string,"customer_last_name"?: string,"customer_phone"?: string,"deposit_cents"?: number,"expires_at"?: string | null,"id"?: string,"idempotency_key"?: string | null,"order_number"?: string,"payment_mode"?: Database["public"]['Enums']["payment_mode"],"payment_status"?: Database["public"]['Enums']["payment_state"],"pickup_ends_at"?: string | null,"pickup_slot_id"?: string | null,"pickup_starts_at"?: string | null,"public_token"?: string,"status"?: Database["public"]['Enums']["order_status"],"store_id"?: string,"subtotal_cents"?: number,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"total_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_campaign_fk"
      columns: ["campaign_id","business_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "orders_pickup_slot_id_store_id_fkey"
      columns: ["pickup_slot_id","store_id"]
isOneToOne: false
      referencedRelation: "pickup_slots"
      referencedColumns: ["id","store_id"]
    },{
      foreignKeyName: "orders_store_id_business_id_fkey"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_cents": number,"business_id": string,"checkout_session_id": string | null,"created_at": string,"id": string,"kind": Database["public"]['Enums']["payment_kind"],"order_id": string,"payment_intent_id": string | null,"refunded_cents": number,"status": Database["public"]['Enums']["payment_record_status"],"stripe_account_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"business_id": string,"checkout_session_id"?: string | null,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["payment_kind"],"order_id": string,"payment_intent_id"?: string | null,"refunded_cents"?: number,"status"?: Database["public"]['Enums']["payment_record_status"],"stripe_account_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"business_id"?: string,"checkout_session_id"?: string | null,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["payment_kind"],"order_id"?: string,"payment_intent_id"?: string | null,"refunded_cents"?: number,"status"?: Database["public"]['Enums']["payment_record_status"],"stripe_account_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_business_id_fkey"
      columns: ["order_id","business_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"pickup_exceptions": {
                  Row: {
                    "business_id": string,"closes_at": string | null,"created_at": string,"date": string,"id": string,"kind": Database["public"]['Enums']["exception_kind"],"opens_at": string | null,"reason": string | null,"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"closes_at"?: string | null,"created_at"?: string,"date": string,"id"?: string,"kind": Database["public"]['Enums']["exception_kind"],"opens_at"?: string | null,"reason"?: string | null,"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"closes_at"?: string | null,"created_at"?: string,"date"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["exception_kind"],"opens_at"?: string | null,"reason"?: string | null,"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pickup_exceptions_store_id_business_id_fkey"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"pickup_slots": {
                  Row: {
                    "booked": number,"business_id": string,"capacity": number,"created_at": string,"ends_at": string,"id": string,"starts_at": string,"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booked"?: number,"business_id": string,"capacity": number,"created_at"?: string,"ends_at": string,"id"?: string,"starts_at": string,"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "booked"?: number,"business_id"?: string,"capacity"?: number,"created_at"?: string,"ends_at"?: string,"id"?: string,"starts_at"?: string,"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pickup_slots_store_id_business_id_fkey"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["platform_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role": Database["public"]['Enums']["platform_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["platform_role"],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_categories": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"illustration_id": string | null,"is_visible": boolean,"kind": Database["public"]['Enums']["category_kind"],"name": string,"position": number,"template_key": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"illustration_id"?: string | null,"is_visible"?: boolean,"kind"?: Database["public"]['Enums']["category_kind"],"name": string,"position"?: number,"template_key"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"illustration_id"?: string | null,"is_visible"?: boolean,"kind"?: Database["public"]['Enums']["category_kind"],"name"?: string,"position"?: number,"template_key"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_categories_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_categories_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"product_daily_usage": {
                  Row: {
                    "business_id": string,"created_at": string,"pickup_date": string,"product_id": string,"reserved": number,"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"pickup_date": string,"product_id": string,"reserved"?: number,"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"pickup_date"?: string,"product_id"?: string,"reserved"?: number,"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_daily_usage_product_id_business_id_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "product_daily_usage_store_id_business_id_fkey"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string | null,"business_id": string,"created_at": string,"height": number | null,"id": string,"is_primary": boolean,"position": number,"product_id": string,"storage_path": string,"updated_at": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string | null,"business_id": string,"created_at"?: string,"height"?: number | null,"id"?: string,"is_primary"?: boolean,"position"?: number,"product_id": string,"storage_path": string,"updated_at"?: string,"width"?: number | null
                  }
                  Update: {
                    "alt"?: string | null,"business_id"?: string,"created_at"?: string,"height"?: number | null,"id"?: string,"is_primary"?: boolean,"position"?: number,"product_id"?: string,"storage_path"?: string,"updated_at"?: string,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_business_id_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"product_option_values": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"is_available": boolean,"label": string,"option_id": string,"position": number,"price_delta_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"is_available"?: boolean,"label": string,"option_id": string,"position"?: number,"price_delta_cents"?: number,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"is_available"?: boolean,"label"?: string,"option_id"?: string,"position"?: number,"price_delta_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_option_values_option_id_business_id_fkey"
      columns: ["option_id","business_id"]
isOneToOne: false
      referencedRelation: "product_options"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"product_options": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"is_required": boolean,"max_length": number | null,"max_select": number | null,"min_select": number | null,"name": string,"option_type": Database["public"]['Enums']["option_type"],"position": number,"product_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"is_required"?: boolean,"max_length"?: number | null,"max_select"?: number | null,"min_select"?: number | null,"name": string,"option_type": Database["public"]['Enums']["option_type"],"position"?: number,"product_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"is_required"?: boolean,"max_length"?: number | null,"max_select"?: number | null,"min_select"?: number | null,"name"?: string,"option_type"?: Database["public"]['Enums']["option_type"],"position"?: number,"product_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_options_product_id_business_id_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"product_store_availability": {
                  Row: {
                    "business_id": string,"created_at": string,"daily_quota": number | null,"is_available": boolean,"price_override_cents": number | null,"product_id": string,"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"daily_quota"?: number | null,"is_available"?: boolean,"price_override_cents"?: number | null,"product_id": string,"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"daily_quota"?: number | null,"is_available"?: boolean,"price_override_cents"?: number | null,"product_id"?: string,"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_store_availability_product_id_business_id_fkey"
      columns: ["product_id","business_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","business_id"]
    },{
      foreignKeyName: "product_store_availability_store_id_business_id_fkey"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"products": {
                  Row: {
                    "allergen_note": string | null,"allergens": (Database["public"]['Enums']["allergen"])[],"base_price_cents": number,"business_id": string,"category_id": string,"created_at": string,"description": string,"id": string,"illustration_id": string | null,"image_mode": Database["public"]['Enums']["image_mode"],"is_featured": boolean,"max_per_order": number | null,"name": string,"needs_review": boolean,"position": number,"status": Database["public"]['Enums']["product_status"],"template_key": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allergen_note"?: string | null,"allergens"?: (Database["public"]['Enums']["allergen"])[],"base_price_cents": number,"business_id": string,"category_id": string,"created_at"?: string,"description"?: string,"id"?: string,"illustration_id"?: string | null,"image_mode"?: Database["public"]['Enums']["image_mode"],"is_featured"?: boolean,"max_per_order"?: number | null,"name": string,"needs_review"?: boolean,"position"?: number,"status"?: Database["public"]['Enums']["product_status"],"template_key"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "allergen_note"?: string | null,"allergens"?: (Database["public"]['Enums']["allergen"])[],"base_price_cents"?: number,"business_id"?: string,"category_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"illustration_id"?: string | null,"image_mode"?: Database["public"]['Enums']["image_mode"],"is_featured"?: boolean,"max_per_order"?: number | null,"name"?: string,"needs_review"?: boolean,"position"?: number,"status"?: Database["public"]['Enums']["product_status"],"template_key"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_business_id_fkey"
      columns: ["category_id","business_id"]
isOneToOne: false
      referencedRelation: "product_categories"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"phone": string | null,"phone_verified_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string,"id": string,"phone"?: string | null,"phone_verified_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"phone"?: string | null,"phone_verified_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reserved_slugs": {
                  Row: {
                    "slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "slug": string
                  }
                  Update: {
                    "slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"store_hours": {
                  Row: {
                    "business_id": string,"closes_at": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["hours_kind"],"opens_at": string,"store_id": string,"updated_at": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"closes_at": string,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["hours_kind"],"opens_at": string,"store_id": string,"updated_at"?: string,"weekday": number
                  }
                  Update: {
                    "business_id"?: string,"closes_at"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["hours_kind"],"opens_at"?: string,"store_id"?: string,"updated_at"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_hours_store_id_business_id_fkey"
      columns: ["store_id","business_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id","business_id"]
    }
                  ]
                },"storefront_themes": {
                  Row: {
                    "business_id": string,"config": NonNullable<Json>,"kind": Database["public"]['Enums']["theme_kind"],"schema_version": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"config": NonNullable<Json>,"kind": Database["public"]['Enums']["theme_kind"],"schema_version"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"config"?: NonNullable<Json>,"kind"?: Database["public"]['Enums']["theme_kind"],"schema_version"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "storefront_themes_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "storefront_themes_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"stores": {
                  Row: {
                    "address_line": string | null,"business_id": string,"city": string | null,"country": string,"created_at": string,"id": string,"is_active": boolean,"latitude": number | null,"lead_time_min": number,"longitude": number | null,"max_days_ahead": number,"name": string,"phone": string | null,"position": number,"postal_code": string | null,"siret": string | null,"slot_capacity": number | null,"slot_duration_min": number,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line"?: string | null,"business_id": string,"city"?: string | null,"country"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"latitude"?: number | null,"lead_time_min"?: number,"longitude"?: number | null,"max_days_ahead"?: number,"name": string,"phone"?: string | null,"position"?: number,"postal_code"?: string | null,"siret"?: string | null,"slot_capacity"?: number | null,"slot_duration_min"?: number,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string | null,"business_id"?: string,"city"?: string | null,"country"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"latitude"?: number | null,"lead_time_min"?: number,"longitude"?: number | null,"max_days_ahead"?: number,"name"?: string,"phone"?: string | null,"position"?: number,"postal_code"?: string | null,"siret"?: string | null,"slot_capacity"?: number | null,"slot_duration_min"?: number,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stores_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stores_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"stripe_accounts": {
                  Row: {
                    "account_id": string,"business_id": string,"charges_enabled": boolean,"created_at": string,"details_submitted": boolean,"payouts_enabled": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"business_id": string,"charges_enabled"?: boolean,"created_at"?: string,"details_submitted"?: boolean,"payouts_enabled"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "account_id"?: string,"business_id"?: string,"charges_enabled"?: boolean,"created_at"?: string,"details_submitted"?: boolean,"payouts_enabled"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stripe_accounts_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stripe_accounts_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"stripe_events": {
                  Row: {
                    "account": string | null,"error": string | null,"id": string,"payload": NonNullable<Json>,"processed_at": string | null,"received_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account"?: string | null,"error"?: string | null,"id": string,"payload": NonNullable<Json>,"processed_at"?: string | null,"received_at"?: string,"type": string
                  }
                  Update: {
                    "account"?: string | null,"error"?: string | null,"id"?: string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"received_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscription_plans": {
                  Row: {
                    "code": string,"created_at": string,"description": string,"features": NonNullable<Json>,"id": string,"is_active": boolean,"is_public": boolean,"limits": NonNullable<Json>,"monthly_price_cents": number,"name": string,"position": number,"stripe_monthly_price_id": string | null,"stripe_product_id": string | null,"stripe_yearly_price_id": string | null,"updated_at": string,"yearly_price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"description"?: string,"features": NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_public"?: boolean,"limits": NonNullable<Json>,"monthly_price_cents": number,"name": string,"position"?: number,"stripe_monthly_price_id"?: string | null,"stripe_product_id"?: string | null,"stripe_yearly_price_id"?: string | null,"updated_at"?: string,"yearly_price_cents": number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"description"?: string,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_public"?: boolean,"limits"?: NonNullable<Json>,"monthly_price_cents"?: number,"name"?: string,"position"?: number,"stripe_monthly_price_id"?: string | null,"stripe_product_id"?: string | null,"stripe_yearly_price_id"?: string | null,"updated_at"?: string,"yearly_price_cents"?: number
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "business_id": string,"cancel_at_period_end": boolean,"created_at": string,"current_period_end": string | null,"id": string,"interval": Database["public"]['Enums']["billing_interval"] | null,"plan_id": string,"source": Database["public"]['Enums']["subscription_source"],"status": Database["public"]['Enums']["subscription_status"],"stripe_subscription_id": string | null,"trial_ends_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"id"?: string,"interval"?: Database["public"]['Enums']["billing_interval"] | null,"plan_id": string,"source": Database["public"]['Enums']["subscription_source"],"status": Database["public"]['Enums']["subscription_status"],"stripe_subscription_id"?: string | null,"trial_ends_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"id"?: string,"interval"?: Database["public"]['Enums']["billing_interval"] | null,"plan_id"?: string,"source"?: Database["public"]['Enums']["subscription_source"],"status"?: Database["public"]['Enums']["subscription_status"],"stripe_subscription_id"?: string | null,"trial_ends_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "subscription_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"support_messages": {
                  Row: {
                    "author_user_id": string,"body": string,"created_at": string,"id": string,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_user_id": string,"body": string,"created_at"?: string,"id"?: string,"ticket_id": string
                  }
                  Update: {
                    "author_user_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_messages_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "support_tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"support_tickets": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"opened_by": string,"priority": string,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"opened_by": string,"priority"?: string,"status"?: Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"opened_by"?: string,"priority"?: string,"status"?: Database["public"]['Enums']["ticket_status"],"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "business_public": {
                  Row: {
                    "address_line": string | null,"city": string | null,"cover_path": string | null,"description": string,"id": string,"instagram_handle": string | null,"logo_path": string | null,"name": string,"online_payment_enabled": boolean,"order_terms": string | null,"phone": string | null,"pickup_payment_enabled": boolean,"postal_code": string | null,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["business_status"],"timezone": string,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "address_line"?: string | null,"city"?: string | null,"cover_path"?: string | null,"description"?: string | null,"id"?: string | null,"instagram_handle"?: string | null,"logo_path"?: string | null,"name"?: string | null,"online_payment_enabled"?: boolean | null,"order_terms"?: string | null,"phone"?: string | null,"pickup_payment_enabled"?: boolean | null,"postal_code"?: string | null,"published_at"?: string | null,"slug"?: string | null,"status"?: Database["public"]['Enums']["business_status"] | null,"timezone"?: string | null,"website_url"?: string | null
                         }
                        Update: {
                           "address_line"?: string | null,"city"?: string | null,"cover_path"?: string | null,"description"?: string | null,"id"?: string | null,"instagram_handle"?: string | null,"logo_path"?: string | null,"name"?: string | null,"online_payment_enabled"?: boolean | null,"order_terms"?: string | null,"phone"?: string | null,"pickup_payment_enabled"?: boolean | null,"postal_code"?: string | null,"published_at"?: string | null,"slug"?: string | null,"status"?: Database["public"]['Enums']["business_status"] | null,"timezone"?: string | null,"website_url"?: string | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "archiver_campagne":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"avancer_onboarding":
{ Args: { "p_business": string }; Returns: undefined
                           },
"bilans_campagnes":
{ Args: { "p_business": string }; Returns: {
              "absences": number,"annulations": number,"campaign_id": string,"commandes": number,"montant_commande_cents": number,"montant_retire_cents": number,"pieces": number,"remise_cents": number
            }[]
                           },
"business_entitlements":
{ Args: { "target_business": string }; Returns: {
              "max_stores": number,"monthly_order_limit": number,"online_payments": boolean,"per_store_catalog": boolean,"pickup_payments": boolean,"plan_code": string,"preorders": boolean,"qr_code": boolean,"slot_capacity": boolean,"source": string,"statistics": boolean
            }[]
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window": string }; Returns: boolean
                           },
"cloturer_campagne":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"commande_publique":
{ Args: { "p_token": string }; Returns: Json
                           },
"confirm_phone_code":
{ Args: { "p_phone_e164": string,"p_user": string,"p_verification": string }; Returns: undefined
                           },
"contest_trial_decision":
{ Args: { "message": string,"target_business": string }; Returns: string
                           },
"create_business_for_owner":
{ Args: { "p_address_line"?: string,"p_ape_code"?: string,"p_city"?: string,"p_contact_email"?: string,"p_description"?: string,"p_instagram"?: string,"p_legal_name"?: string,"p_name": string,"p_phone"?: string,"p_postal_code"?: string,"p_sirene_verified": boolean,"p_siret": string,"p_slug_base": string,"p_user": string,"p_website"?: string }; Returns: string
                           },
"creneaux_disponibles":
{ Args: { "p_store": string }; Returns: {
              "ends_at": string,"restant": number,"starts_at": string
            }[]
                           },
"definir_image_principale":
{ Args: { "p_image": string }; Returns: undefined
                           },
"droit_campagnes":
{ Args: { "p_business": string }; Returns: boolean
                           },
"enregistrer_campagne":
{ Args: { "p": Json }; Returns: string
                           },
"evaluate_trial_application":
{ Args: { "p_application": string }; Returns: Database["public"]['Enums']["trial_decision"]
                           },
"grant_trial":
{ Args: { "granted_by": string,"target_business": string }; Returns: string
                           },
"import_catalog_template":
{ Args: { "p_business": string }; Returns: {
              "categories_ajoutees": number,"produits_ajoutes": number
            }[]
                           },
"issue_phone_code":
{ Args: { "p_code_hmac": string,"p_daily_cap": number,"p_phone_encrypted": string,"p_phone_hmac": string,"p_user": string }; Returns: {
              "daily_count": number,"status": string
            }[]
                           },
"log_security_event":
{ Args: { "p_business"?: string,"p_device_hmac"?: string,"p_ip_hmac"?: string,"p_metadata"?: Json,"p_type": string,"p_user"?: string }; Returns: undefined
                           },
"marquer_absent":
{ Args: { "p_order": string }; Returns: undefined
                           },
"my_trial_status":
{ Args: { "target_business": string }; Returns: {
              "decision": Database["public"]['Enums']["trial_decision"],"requested_at": string,"trial_ends_at": string
            }[]
                           },
"phone_code_attempt":
{ Args: { "p_user": string }; Returns: {
              "code_hmac": string,"phone_encrypted": string,"status": string,"verification_id": string
            }[]
                           },
"place_order":
{ Args: { "p_commande": Json }; Returns: {
              "deja_existante": boolean,"order_id": string,"order_number": string,"public_token": string
            }[]
                           },
"publier_boutique":
{ Args: { "p_business": string }; Returns: string
                           },
"publier_campagne":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"request_trial":
{ Args: { "p_address_hmac"?: string,"p_ape_code"?: string,"p_business": string,"p_device_hmac"?: string,"p_disposable_email"?: boolean,"p_email_hmac"?: string,"p_ip_hmac"?: string,"p_phone_hmac"?: string,"p_sirene_state": string,"p_user": string }; Returns: {
              "application_id": string,"decision": Database["public"]['Enums']["trial_decision"],"trial_ends_at": string
            }[]
                           },
"sirene_cache_get":
{ Args: { "p_max_age": string,"p_siret": string }; Returns: Json
                           },
"sirene_cache_put":
{ Args: { "p_payload": Json,"p_siret": string }; Returns: undefined
                           },
"terminer_etape_horaires":
{ Args: { "p_business": string }; Returns: undefined
                           },
"transition_order_status":
{ Args: { "actor"?: Database["public"]['Enums']["actor_type"],"note"?: string,"target_order": string,"to_status": Database["public"]['Enums']["order_status"] }; Returns: undefined
                           }
          }
          Enums: {
            "actor_type": "merchant"|"customer"|"system"|"stripe"|"admin","allergen": "gluten"|"crustaces"|"oeufs"|"poissons"|"arachides"|"soja"|"lait"|"fruits_a_coque"|"celeri"|"moutarde"|"sesame"|"sulfites"|"lupin"|"mollusques","billing_interval": "month"|"year","business_status": "onboarding"|"published"|"suspended"|"closed","campaign_intent": "unsold"|"first_buyers"|"happy_hour","campaign_status": "draft"|"published"|"archived","cancel_reason": "merchant"|"no_show"|"customer"|"payment_expired"|"other","category_kind": "standard"|"limited_edition"|"special_orders","deposit_type": "none"|"percent"|"fixed","exception_kind": "closed"|"custom_hours","hours_kind": "opening"|"pickup","image_mode": "auto"|"illustration"|"photo","member_role": "owner"|"manager"|"staff","notification_channel": "email"|"sms"|"push","notification_recipient": "customer"|"merchant"|"admin","notification_status": "pending"|"sending"|"sent"|"failed"|"skipped","option_type": "single"|"multiple"|"text","order_status": "pending_payment"|"new"|"confirmed"|"preparing"|"ready"|"picked_up"|"cancelled"|"refunded","payment_kind": "full"|"deposit","payment_mode": "online"|"at_pickup","payment_record_status": "pending"|"succeeded"|"failed"|"cancelled"|"refunded"|"partially_refunded","payment_state": "unpaid"|"pending"|"paid"|"failed"|"refunded"|"partially_refunded","platform_role": "superadmin"|"support"|"fraud_reviewer","product_status": "draft"|"active"|"inactive"|"archived","subscription_source": "trial"|"stripe","subscription_status": "trialing"|"active"|"past_due"|"canceled"|"incomplete"|"unpaid"|"expired","theme_kind": "draft"|"published","ticket_status": "open"|"pending"|"closed","trial_decision": "pending"|"approved"|"extra_verification"|"manual_review"|"refused","trial_status": "active"|"expired"|"converted"|"revoked"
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
            "actor_type": ["merchant", "customer", "system", "stripe", "admin"],"allergen": ["gluten", "crustaces", "oeufs", "poissons", "arachides", "soja", "lait", "fruits_a_coque", "celeri", "moutarde", "sesame", "sulfites", "lupin", "mollusques"],"billing_interval": ["month", "year"],"business_status": ["onboarding", "published", "suspended", "closed"],"campaign_intent": ["unsold", "first_buyers", "happy_hour"],"campaign_status": ["draft", "published", "archived"],"cancel_reason": ["merchant", "no_show", "customer", "payment_expired", "other"],"category_kind": ["standard", "limited_edition", "special_orders"],"deposit_type": ["none", "percent", "fixed"],"exception_kind": ["closed", "custom_hours"],"hours_kind": ["opening", "pickup"],"image_mode": ["auto", "illustration", "photo"],"member_role": ["owner", "manager", "staff"],"notification_channel": ["email", "sms", "push"],"notification_recipient": ["customer", "merchant", "admin"],"notification_status": ["pending", "sending", "sent", "failed", "skipped"],"option_type": ["single", "multiple", "text"],"order_status": ["pending_payment", "new", "confirmed", "preparing", "ready", "picked_up", "cancelled", "refunded"],"payment_kind": ["full", "deposit"],"payment_mode": ["online", "at_pickup"],"payment_record_status": ["pending", "succeeded", "failed", "cancelled", "refunded", "partially_refunded"],"payment_state": ["unpaid", "pending", "paid", "failed", "refunded", "partially_refunded"],"platform_role": ["superadmin", "support", "fraud_reviewer"],"product_status": ["draft", "active", "inactive", "archived"],"subscription_source": ["trial", "stripe"],"subscription_status": ["trialing", "active", "past_due", "canceled", "incomplete", "unpaid", "expired"],"theme_kind": ["draft", "published"],"ticket_status": ["open", "pending", "closed"],"trial_decision": ["pending", "approved", "extra_verification", "manual_review", "refused"],"trial_status": ["active", "expired", "converted", "revoked"]
          }
        }
} as const
