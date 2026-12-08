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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      account_trash: {
        Row: {
          batch_id: string
          deleted_at: string
          deleted_by: string | null
          previous_banned_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          deleted_at?: string
          deleted_by?: string | null
          previous_banned_until?: string | null
          user_id: string
        }
        Update: {
          batch_id?: string
          deleted_at?: string
          deleted_by?: string | null
          previous_banned_until?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_access_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          ip_address: string | null
          metadata: Json | null
          path: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          path?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          path?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      ai_consent_events: {
        Row: {
          decided_as: string
          decided_at: string
          decided_by: string | null
          granted: boolean
          id: string
          student_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          decided_as: string
          decided_at?: string
          decided_by?: string | null
          granted: boolean
          id?: string
          student_id: string
          version: string
        }
        Update: {
          decided_as?: string
          decided_at?: string
          decided_by?: string | null
          granted?: boolean
          id?: string
          student_id?: string
          version?: string
        }
        Relationships: []
      }
      ai_consent_versions: {
        Row: {
          published_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          published_at: string
          version: string
        }
        Update: {
          published_at?: string
          version?: string
        }
        Relationships: []
      }
      ai_consents: {
        Row: {
          decided_as: string
          decided_at: string
          decided_by: string | null
          granted: boolean
          student_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          decided_as: string
          decided_at?: string
          decided_by?: string | null
          granted: boolean
          student_id: string
          version: string
        }
        Update: {
          decided_as?: string
          decided_at?: string
          decided_by?: string | null
          granted?: boolean
          student_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_consents_version_fkey"
            columns: ["version"]
            isOneToOne: false
            referencedRelation: "ai_consent_versions"
            referencedColumns: ["version"]
          },
        ]
      }
      analytics_events: {
        Row: {
          browser: string | null
          click_x: number | null
          click_y: number | null
          created_at: string
          device_type: string | null
          element_selector: string | null
          event_action: string
          event_category: string
          event_label: string | null
          event_type: string
          event_value: number | null
          id: string
          metadata: Json | null
          page_title: string | null
          page_url: string | null
          referrer: string | null
          screen_size: string | null
          session_id: string
          user_id: string | null
          viewport_height: number | null
          viewport_width: number | null
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          click_x?: number | null
          click_y?: number | null
          created_at?: string
          device_type?: string | null
          element_selector?: string | null
          event_action: string
          event_category: string
          event_label?: string | null
          event_type: string
          event_value?: number | null
          id?: string
          metadata?: Json | null
          page_title?: string | null
          page_url?: string | null
          referrer?: string | null
          screen_size?: string | null
          session_id: string
          user_id?: string | null
          viewport_height?: number | null
          viewport_width?: number | null
        }
        Update: {
          browser?: string | null
          click_x?: number | null
          click_y?: number | null
          created_at?: string
          device_type?: string | null
          element_selector?: string | null
          event_action?: string
          event_category?: string
          event_label?: string | null
          event_type?: string
          event_value?: number | null
          id?: string
          metadata?: Json | null
          page_title?: string | null
          page_url?: string | null
          referrer?: string | null
          screen_size?: string | null
          session_id?: string
          user_id?: string | null
          viewport_height?: number | null
          viewport_width?: number | null
        }
        Relationships: []
      }
      attendance: {
        Row: {
          id: string
          marked_at: string | null
          marked_by: string | null
          notes: string | null
          scheduled_lesson_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          marked_at?: string | null
          marked_by?: string | null
          notes?: string | null
          scheduled_lesson_id: string
          status: string
          student_id: string
        }
        Update: {
          id?: string
          marked_at?: string | null
          marked_by?: string | null
          notes?: string | null
          scheduled_lesson_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_scheduled_lesson_id_fkey"
            columns: ["scheduled_lesson_id"]
            isOneToOne: false
            referencedRelation: "scheduled_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          category: string
          created_at: string
          description: string
          emoji: string
          id: string
          name: string
          points_reward: number
          requirement_course_id: string | null
          requirement_type: string
          requirement_value: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description: string
          emoji?: string
          id?: string
          name: string
          points_reward?: number
          requirement_course_id?: string | null
          requirement_type: string
          requirement_value: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          emoji?: string
          id?: string
          name?: string
          points_reward?: number
          requirement_course_id?: string | null
          requirement_type?: string
          requirement_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "badges_requirement_course_id_fkey"
            columns: ["requirement_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_emails: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          pattern: string
          reason: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          pattern: string
          reason?: string | null
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          pattern?: string
          reason?: string | null
          type?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_id: string | null
          auto_publish_queue: boolean
          category: string
          content: string
          created_at: string
          excerpt: string | null
          featured_image: string | null
          id: string
          published: boolean
          queue_order: number | null
          read_time: string | null
          scheduled_publish_at: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          auto_publish_queue?: boolean
          category?: string
          content: string
          created_at?: string
          excerpt?: string | null
          featured_image?: string | null
          id?: string
          published?: boolean
          queue_order?: number | null
          read_time?: string | null
          scheduled_publish_at?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          auto_publish_queue?: boolean
          category?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          featured_image?: string | null
          id?: string
          published?: boolean
          queue_order?: number | null
          read_time?: string | null
          scheduled_publish_at?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_settings: {
        Row: {
          auto_publish_enabled: boolean
          created_at: string
          id: string
          last_auto_publish_at: string | null
          publish_hour: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_publish_enabled?: boolean
          created_at?: string
          id?: string
          last_auto_publish_at?: string | null
          publish_hour?: number
          updated_at?: string
        }
        Update: {
          auto_publish_enabled?: boolean
          created_at?: string
          id?: string
          last_auto_publish_at?: string | null
          publish_hour?: number
          updated_at?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          course_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          ended_at: string | null
          id: string
          last_message_at: string
          metadata: Json | null
          operator_id: string | null
          operator_joined_at: string | null
          operator_requested_at: string | null
          session_id: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          id?: string
          last_message_at?: string
          metadata?: Json | null
          operator_id?: string | null
          operator_joined_at?: string | null
          operator_requested_at?: string | null
          session_id: string
          started_at?: string
        }
        Update: {
          ended_at?: string | null
          id?: string
          last_message_at?: string
          metadata?: Json | null
          operator_id?: string | null
          operator_joined_at?: string | null
          operator_requested_at?: string | null
          session_id?: string
          started_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_records: {
        Row: {
          accepted_at: string
          accepted_by: string
          accepted_by_email: string | null
          accepted_by_name: string | null
          capacity: string
          document: string
          id: string
          ip: string | null
          subject_id: string | null
          subject_name: string | null
          user_agent: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          accepted_by: string
          accepted_by_email?: string | null
          accepted_by_name?: string | null
          capacity: string
          document: string
          id?: string
          ip?: string | null
          subject_id?: string | null
          subject_name?: string | null
          user_agent?: string | null
          version: string
        }
        Update: {
          accepted_at?: string
          accepted_by?: string
          accepted_by_email?: string | null
          accepted_by_name?: string | null
          capacity?: string
          document?: string
          id?: string
          ip?: string | null
          subject_id?: string | null
          subject_name?: string | null
          user_agent?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_document_version_fkey"
            columns: ["document", "version"]
            isOneToOne: false
            referencedRelation: "legal_document_versions"
            referencedColumns: ["document", "version"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          email_sent: boolean
          error_message: string | null
          id: string
          messaggio: string
          nome: string
          oggetto: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          email_sent?: boolean
          error_message?: string | null
          id?: string
          messaggio: string
          nome: string
          oggetto: string
        }
        Update: {
          created_at?: string
          email?: string
          email_sent?: boolean
          error_message?: string | null
          id?: string
          messaggio?: string
          nome?: string
          oggetto?: string
        }
        Relationships: []
      }
      content_snapshots: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_label: string
          entity_type: string
          id: string
          snapshot_data: NonNullable<Json>
          snapshot_label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_label: string
          entity_type: string
          id?: string
          snapshot_data: NonNullable<Json>
          snapshot_label?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_label?: string
          entity_type?: string
          id?: string
          snapshot_data?: NonNullable<Json>
          snapshot_label?: string | null
        }
        Relationships: []
      }
      conversion_funnels: {
        Row: {
          completed: boolean | null
          created_at: string
          funnel_name: string
          id: string
          metadata: Json | null
          session_id: string
          step_name: string
          step_number: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          created_at?: string
          funnel_name: string
          id?: string
          metadata?: Json | null
          session_id: string
          step_name: string
          step_number: number
          user_id?: string | null
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          funnel_name?: string
          id?: string
          metadata?: Json | null
          session_id?: string
          step_name?: string
          step_number?: number
          user_id?: string | null
        }
        Relationships: []
      }
      course_certificates: {
        Row: {
          code: string
          course_emoji: string | null
          course_title: string
          created_at: string
          group_id: string
          hard_skills: string[]
          hours_attended: number
          id: string
          issued_on: string
          lessons_attended: number
          lessons_total: number
          notified_at: string | null
          released_by: string | null
          shared_as: string | null
          shared_at: string | null
          shared_by: string | null
          soft_skills: string[]
          student_id: string
          student_name: string
          teacher_name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          course_emoji?: string | null
          course_title: string
          created_at?: string
          group_id: string
          hard_skills?: string[]
          hours_attended: number
          id?: string
          issued_on: string
          lessons_attended: number
          lessons_total: number
          notified_at?: string | null
          released_by?: string | null
          shared_as?: string | null
          shared_at?: string | null
          shared_by?: string | null
          soft_skills?: string[]
          student_id: string
          student_name: string
          teacher_name: string
        }
        Update: {
          code?: string
          course_emoji?: string | null
          course_title?: string
          created_at?: string
          group_id?: string
          hard_skills?: string[]
          hours_attended?: number
          id?: string
          issued_on?: string
          lessons_attended?: number
          lessons_total?: number
          notified_at?: string | null
          released_by?: string | null
          shared_as?: string | null
          shared_at?: string | null
          shared_by?: string | null
          soft_skills?: string[]
          student_id?: string
          student_name?: string
          teacher_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_certificates_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_certificates_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_homework_tutorials: {
        Row: {
          course_id: string
          created_at: string
          pdf_path: string | null
          updated_at: string
          video_path: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          pdf_path?: string | null
          updated_at?: string
          video_path?: string | null
          video_url?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          pdf_path?: string | null
          updated_at?: string
          video_path?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_homework_tutorials_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: true
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_proposals: {
        Row: {
          created_at: string
          created_by: string | null
          discount_applies: boolean | null
          discount_cents: number
          email_sent_at: string | null
          group_id: string
          id: string
          offer_expires_on: string | null
          parent_note: string | null
          proposed_course_id: string
          responded_at: string | null
          responded_by: string | null
          sent_at: string | null
          sent_by: string | null
          status: string
          student_id: string
          teacher_reason: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          discount_applies?: boolean | null
          discount_cents?: number
          email_sent_at?: string | null
          group_id: string
          id?: string
          offer_expires_on?: string | null
          parent_note?: string | null
          proposed_course_id: string
          responded_at?: string | null
          responded_by?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          student_id: string
          teacher_reason: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          discount_applies?: boolean | null
          discount_cents?: number
          email_sent_at?: string | null
          group_id?: string
          id?: string
          offer_expires_on?: string | null
          parent_note?: string | null
          proposed_course_id?: string
          responded_at?: string | null
          responded_by?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          student_id?: string
          teacher_reason?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_proposals_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_proposals_proposed_course_id_fkey"
            columns: ["proposed_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_proposals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          age_range: string | null
          created_at: string
          description: string | null
          detail_content: NonNullable<Json>
          duration: string | null
          emoji: string
          id: string
          is_visible: boolean
          level: string
          slug: string
          title: string
          total_lessons: number
        }
        ComputedFields: never
        Insert: {
          age_range?: string | null
          created_at?: string
          description?: string | null
          detail_content?: NonNullable<Json>
          duration?: string | null
          emoji?: string
          id?: string
          is_visible?: boolean
          level?: string
          slug: string
          title: string
          total_lessons?: number
        }
        Update: {
          age_range?: string | null
          created_at?: string
          description?: string | null
          detail_content?: NonNullable<Json>
          duration?: string | null
          emoji?: string
          id?: string
          is_visible?: boolean
          level?: string
          slug?: string
          title?: string
          total_lessons?: number
        }
        Relationships: []
      }
      crm_interactions: {
        Row: {
          admin_id: string | null
          content: string | null
          created_at: string
          id: string
          lead_id: string
          metadata: NonNullable<Json>
          subject: string | null
          type: Database["public"]["Enums"]["crm_interaction_type"]
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          content?: string | null
          created_at?: string
          id?: string
          lead_id: string
          metadata?: NonNullable<Json>
          subject?: string | null
          type: Database["public"]["Enums"]["crm_interaction_type"]
        }
        Update: {
          admin_id?: string | null
          content?: string | null
          created_at?: string
          id?: string
          lead_id?: string
          metadata?: NonNullable<Json>
          subject?: string | null
          type?: Database["public"]["Enums"]["crm_interaction_type"]
        }
        Relationships: [
          {
            foreignKeyName: "crm_interactions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          assigned_to: string | null
          child_age: number | null
          created_at: string
          deleted_at: string | null
          email: string
          full_name: string
          id: string
          interest: string | null
          last_contacted_at: string | null
          lead_score: number
          lifetime_value_cents: number
          linked_profile_id: string | null
          next_followup_at: string | null
          notes: string | null
          notion_last_sync_at: string | null
          notion_page_id: string | null
          notion_sync_error: string | null
          original_message: string | null
          phone: string | null
          pipeline_stage: Database["public"]["Enums"]["crm_pipeline_stage"]
          quote_genie_client_id: string | null
          referral_code: string | null
          referrer_email: string | null
          referrer_id: string | null
          second_parent_email: string | null
          second_parent_name: string | null
          second_parent_phone: string | null
          source: Database["public"]["Enums"]["crm_lead_source"]
          source_record_id: string | null
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          child_age?: number | null
          created_at?: string
          deleted_at?: string | null
          email: string
          full_name?: string
          id?: string
          interest?: string | null
          last_contacted_at?: string | null
          lead_score?: number
          lifetime_value_cents?: number
          linked_profile_id?: string | null
          next_followup_at?: string | null
          notes?: string | null
          notion_last_sync_at?: string | null
          notion_page_id?: string | null
          notion_sync_error?: string | null
          original_message?: string | null
          phone?: string | null
          pipeline_stage?: Database["public"]["Enums"]["crm_pipeline_stage"]
          quote_genie_client_id?: string | null
          referral_code?: string | null
          referrer_email?: string | null
          referrer_id?: string | null
          second_parent_email?: string | null
          second_parent_name?: string | null
          second_parent_phone?: string | null
          source?: Database["public"]["Enums"]["crm_lead_source"]
          source_record_id?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          child_age?: number | null
          created_at?: string
          deleted_at?: string | null
          email?: string
          full_name?: string
          id?: string
          interest?: string | null
          last_contacted_at?: string | null
          lead_score?: number
          lifetime_value_cents?: number
          linked_profile_id?: string | null
          next_followup_at?: string | null
          notes?: string | null
          notion_last_sync_at?: string | null
          notion_page_id?: string | null
          notion_sync_error?: string | null
          original_message?: string | null
          phone?: string | null
          pipeline_stage?: Database["public"]["Enums"]["crm_pipeline_stage"]
          quote_genie_client_id?: string | null
          referral_code?: string | null
          referrer_email?: string | null
          referrer_id?: string | null
          second_parent_email?: string | null
          second_parent_name?: string | null
          second_parent_phone?: string | null
          source?: Database["public"]["Enums"]["crm_lead_source"]
          source_record_id?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_leads_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_notion_settings: {
        Row: {
          database_id: string | null
          enabled: boolean
          id: string
          property_mapping: NonNullable<Json>
          singleton: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          database_id?: string | null
          enabled?: boolean
          id?: string
          property_mapping?: NonNullable<Json>
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          database_id?: string | null
          enabled?: boolean
          id?: string
          property_mapping?: NonNullable<Json>
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      crm_notion_sync_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          lead_id: string | null
          notion_page_id: string | null
          operation: string
          request_payload: Json | null
          response_payload: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          notion_page_id?: string | null
          operation: string
          request_payload?: Json | null
          response_payload?: Json | null
          status: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          notion_page_id?: string | null
          operation?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
        }
        Relationships: []
      }
      crm_payments: {
        Row: {
          admin_reminder_sent_at: string | null
          amount_cents: number
          client_reminder_result: string | null
          client_reminder_sent_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          discount_label: string | null
          due_date: string | null
          id: string
          installment_number: number | null
          installment_total: number | null
          last_overdue_reminder_at: string | null
          lead_id: string
          list_amount_cents: number | null
          method: string | null
          notes: string | null
          overdue_reminder_count: number
          paid_at: string | null
          plan_id: string | null
          remind_admin: boolean
          remind_client: boolean
          reminder_date: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_reminder_sent_at?: string | null
          amount_cents: number
          client_reminder_result?: string | null
          client_reminder_sent_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_label?: string | null
          due_date?: string | null
          id?: string
          installment_number?: number | null
          installment_total?: number | null
          last_overdue_reminder_at?: string | null
          lead_id: string
          list_amount_cents?: number | null
          method?: string | null
          notes?: string | null
          overdue_reminder_count?: number
          paid_at?: string | null
          plan_id?: string | null
          remind_admin?: boolean
          remind_client?: boolean
          reminder_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_reminder_sent_at?: string | null
          amount_cents?: number
          client_reminder_result?: string | null
          client_reminder_sent_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_label?: string | null
          due_date?: string | null
          id?: string
          installment_number?: number | null
          installment_total?: number | null
          last_overdue_reminder_at?: string | null
          lead_id?: string
          list_amount_cents?: number | null
          method?: string | null
          notes?: string | null
          overdue_reminder_count?: number
          paid_at?: string | null
          plan_id?: string | null
          remind_admin?: boolean
          remind_client?: boolean
          reminder_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_payments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_tags: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      crm_tasks: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          details: string | null
          due_at: string
          id: string
          kind: string
          lead_id: string
          outcome: string | null
          signals: NonNullable<Json>
          status: string
          student_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          details?: string | null
          due_at?: string
          id?: string
          kind: string
          lead_id: string
          outcome?: string | null
          signals?: NonNullable<Json>
          status?: string
          student_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          details?: string | null
          due_at?: string
          id?: string
          kind?: string
          lead_id?: string
          outcome?: string | null
          signals?: NonNullable<Json>
          status?: string
          student_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_tasks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      data_deletion_requests: {
        Row: {
          admin_notes: string | null
          children: NonNullable<Json>
          confirm_understood: boolean
          created_at: string
          id: string
          processed_at: string | null
          processed_by: string | null
          reason: string | null
          request_type: string
          requester_email: string
          requester_id: string
          requester_name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          children?: NonNullable<Json>
          confirm_understood?: boolean
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string | null
          request_type?: string
          requester_email: string
          requester_id: string
          requester_name: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          children?: NonNullable<Json>
          confirm_understood?: boolean
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string | null
          request_type?: string
          requester_email?: string
          requester_id?: string
          requester_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_deletion_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_log: {
        Row: {
          created_at: string
          error: string | null
          html: string | null
          id: string
          kind: string
          lead_id: string | null
          provider_id: string | null
          recipient_id: string | null
          source: string
          status: string
          subject: string
          to_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          html?: string | null
          id?: string
          kind: string
          lead_id?: string | null
          provider_id?: string | null
          recipient_id?: string | null
          source: string
          status: string
          subject: string
          to_email: string
        }
        Update: {
          created_at?: string
          error?: string | null
          html?: string | null
          id?: string
          kind?: string
          lead_id?: string | null
          provider_id?: string | null
          recipient_id?: string | null
          source?: string
          status?: string
          subject?: string
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          course_id: string
          enrolled_at: string
          id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          enrolled_at?: string
          id?: string
          status?: string
          student_id: string
        }
        Update: {
          course_id?: string
          enrolled_at?: string
          id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      featured_products: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          stripe_product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          stripe_product_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          stripe_product_id?: string
        }
        Relationships: []
      }
      gamification_levels: {
        Row: {
          badge_emoji: string
          level: number
          min_points: number
          name: string
        }
        ComputedFields: never
        Insert: {
          badge_emoji: string
          level: number
          min_points: number
          name: string
        }
        Update: {
          badge_emoji?: string
          level?: number
          min_points?: number
          name?: string
        }
        Relationships: []
      }
      glossary_terms: {
        Row: {
          category: string
          created_at: string
          definition: string
          examples: Json | null
          id: string
          is_published: boolean
          related_terms: string[] | null
          short_definition: string | null
          slug: string
          term: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          definition: string
          examples?: Json | null
          id?: string
          is_published?: boolean
          related_terms?: string[] | null
          short_definition?: string | null
          slug: string
          term: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          definition?: string
          examples?: Json | null
          id?: string
          is_published?: boolean
          related_terms?: string[] | null
          short_definition?: string | null
          slug?: string
          term?: string
          updated_at?: string
        }
        Relationships: []
      }
      google_calendar_connections: {
        Row: {
          calendar_id: string | null
          connected_at: string
          dirty_at: string | null
          google_email: string | null
          last_error: string | null
          last_synced_at: string | null
          refresh_token: string
          retry_after: string | null
          status: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          calendar_id?: string | null
          connected_at?: string
          dirty_at?: string | null
          google_email?: string | null
          last_error?: string | null
          last_synced_at?: string | null
          refresh_token: string
          retry_after?: string | null
          status?: string
          teacher_id: string
        }
        Update: {
          calendar_id?: string | null
          connected_at?: string
          dirty_at?: string | null
          google_email?: string | null
          last_error?: string | null
          last_synced_at?: string | null
          refresh_token?: string
          retry_after?: string | null
          status?: string
          teacher_id?: string
        }
        Relationships: []
      }
      google_oauth_states: {
        Row: {
          code_verifier: string
          created_at: string
          state: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          code_verifier: string
          created_at?: string
          state: string
          teacher_id: string
        }
        Update: {
          code_verifier?: string
          created_at?: string
          state?: string
          teacher_id?: string
        }
        Relationships: []
      }
      group_attendance: {
        Row: {
          group_id: string
          id: string
          lesson_number: number
          marked_at: string | null
          marked_by: string | null
          notes: string | null
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          lesson_number: number
          marked_at?: string | null
          marked_by?: string | null
          notes?: string | null
          status?: string
          student_id: string
        }
        Update: {
          group_id?: string
          id?: string
          lesson_number?: number
          marked_at?: string | null
          marked_by?: string | null
          notes?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_attendance_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          group_id: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          group_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          group_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_comments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_lesson_schedule: {
        Row: {
          created_at: string
          group_id: string
          id: string
          lesson_date: string
          lesson_number: number
          lesson_time: string | null
          lesson_title: string | null
          recording_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          lesson_date: string
          lesson_number: number
          lesson_time?: string | null
          lesson_title?: string | null
          recording_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          lesson_date?: string
          lesson_number?: number
          lesson_time?: string | null
          lesson_title?: string | null
          recording_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_lesson_schedule_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_students: {
        Row: {
          group_id: string
          id: string
          joined_at: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          joined_at?: string | null
          student_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_students_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homework: {
        Row: {
          attachments: Json | null
          course_id: string | null
          created_at: string
          default_css_code: string | null
          default_html_code: string | null
          default_js_code: string | null
          default_python_code: string | null
          description: string | null
          due_date: string | null
          id: string
          instructions: string | null
          lesson_id: string | null
          points_reward: number
          preview_only: boolean
          python_env: string | null
          replit_url: string | null
          seasonal_theme_id: string | null
          test_cases: NonNullable<Json>
          title: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          course_id?: string | null
          created_at?: string
          default_css_code?: string | null
          default_html_code?: string | null
          default_js_code?: string | null
          default_python_code?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          instructions?: string | null
          lesson_id?: string | null
          points_reward?: number
          preview_only?: boolean
          python_env?: string | null
          replit_url?: string | null
          seasonal_theme_id?: string | null
          test_cases?: NonNullable<Json>
          title: string
        }
        Update: {
          attachments?: Json | null
          course_id?: string | null
          created_at?: string
          default_css_code?: string | null
          default_html_code?: string | null
          default_js_code?: string | null
          default_python_code?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          instructions?: string | null
          lesson_id?: string | null
          points_reward?: number
          preview_only?: boolean
          python_env?: string | null
          replit_url?: string | null
          seasonal_theme_id?: string | null
          test_cases?: NonNullable<Json>
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_seasonal_theme_id_fkey"
            columns: ["seasonal_theme_id"]
            isOneToOne: false
            referencedRelation: "seasonal_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_group_deadlines: {
        Row: {
          created_at: string
          due_date: string
          group_id: string
          homework_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date: string
          group_id: string
          homework_id: string
          id?: string
        }
        Update: {
          created_at?: string
          due_date?: string
          group_id?: string
          homework_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_group_deadlines_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_group_deadlines_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          auto_score: number | null
          feedback_at: string | null
          file_name: string | null
          file_type: string | null
          file_url: string | null
          grade: number | null
          homework_id: string
          id: string
          notes: string | null
          points_earned: number
          status: string
          student_id: string
          submitted_at: string
          teacher_feedback: string | null
          test_results: Json | null
          tests_run_at: string | null
        }
        ComputedFields: never
        Insert: {
          auto_score?: number | null
          feedback_at?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          grade?: number | null
          homework_id: string
          id?: string
          notes?: string | null
          points_earned?: number
          status?: string
          student_id: string
          submitted_at?: string
          teacher_feedback?: string | null
          test_results?: Json | null
          tests_run_at?: string | null
        }
        Update: {
          auto_score?: number | null
          feedback_at?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          grade?: number | null
          homework_id?: string
          id?: string
          notes?: string | null
          points_earned?: number
          status?: string
          student_id?: string
          submitted_at?: string
          teacher_feedback?: string | null
          test_results?: Json | null
          tests_run_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_cron_tokens: {
        Row: {
          created_at: string
          name: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          token?: string
        }
        Update: {
          created_at?: string
          name?: string
          token?: string
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          created_at: string
          email: string
          id: string
          messaggio: string
          nome: string
          posizione: string
          read: boolean
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          messaggio: string
          nome: string
          posizione: string
          read?: boolean
          telefono?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          messaggio?: string
          nome?: string
          posizione?: string
          read?: boolean
          telefono?: string | null
        }
        Relationships: []
      }
      landing_pages: {
        Row: {
          course_id: string | null
          created_at: string
          cta_text: string | null
          features: Json | null
          hero_subtitle: string | null
          hero_title: string | null
          id: string
          is_active: boolean
          meta_description: string | null
          meta_title: string | null
          metadata: Json | null
          slug: string
          spots_remaining: number | null
          testimonials: Json | null
          title: string
          updated_at: string
          whatsapp_message: string | null
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          cta_text?: string | null
          features?: Json | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          is_active?: boolean
          meta_description?: string | null
          meta_title?: string | null
          metadata?: Json | null
          slug: string
          spots_remaining?: number | null
          testimonials?: Json | null
          title: string
          updated_at?: string
          whatsapp_message?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string
          cta_text?: string | null
          features?: Json | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          is_active?: boolean
          meta_description?: string | null
          meta_title?: string | null
          metadata?: Json | null
          slug?: string
          spots_remaining?: number | null
          testimonials?: Json | null
          title?: string
          updated_at?: string
          whatsapp_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "landing_pages_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_document_versions: {
        Row: {
          document: string
          published_at: string
          url: string
          version: string
        }
        ComputedFields: never
        Insert: {
          document: string
          published_at: string
          url: string
          version: string
        }
        Update: {
          document?: string
          published_at?: string
          url?: string
          version?: string
        }
        Relationships: []
      }
      lesson_balance_log: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          created_at: string
          id: string
          notes: string | null
          operation_type: string
          performed_by: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          created_at?: string
          id?: string
          notes?: string | null
          operation_type: string
          performed_by?: string | null
          student_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          created_at?: string
          id?: string
          notes?: string | null
          operation_type?: string
          performed_by?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_balance_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string
          id: string
          lesson_id: string
          points_earned: number
          student_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          lesson_id: string
          points_earned?: number
          student_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          lesson_id?: string
          points_earned?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_reports: {
        Row: {
          created_at: string
          group_id: string
          id: string
          lesson_number: number
          students_needing_support: string[]
          support_notes: string | null
          teacher_id: string
          topics_covered: string
          topics_not_covered: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          lesson_number: number
          students_needing_support?: string[]
          support_notes?: string | null
          teacher_id: string
          topics_covered?: string
          topics_not_covered?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          lesson_number?: number
          students_needing_support?: string[]
          support_notes?: string | null
          teacher_id?: string
          topics_covered?: string
          topics_not_covered?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_reports_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_tasks: {
        Row: {
          attachments: Json | null
          content: string | null
          content_type: string | null
          created_at: string
          default_css_code: string | null
          default_html_code: string | null
          default_js_code: string | null
          default_python_code: string | null
          description: string | null
          id: string
          is_visible: boolean
          lesson_id: string
          points_reward: number
          python_env: string | null
          replit_url: string | null
          scratch_url: string | null
          slides_url: string | null
          task_number: number
          test_cases: NonNullable<Json>
          tests_required: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          content?: string | null
          content_type?: string | null
          created_at?: string
          default_css_code?: string | null
          default_html_code?: string | null
          default_js_code?: string | null
          default_python_code?: string | null
          description?: string | null
          id?: string
          is_visible?: boolean
          lesson_id: string
          points_reward?: number
          python_env?: string | null
          replit_url?: string | null
          scratch_url?: string | null
          slides_url?: string | null
          task_number: number
          test_cases?: NonNullable<Json>
          tests_required?: boolean
          title: string
        }
        Update: {
          attachments?: Json | null
          content?: string | null
          content_type?: string | null
          created_at?: string
          default_css_code?: string | null
          default_html_code?: string | null
          default_js_code?: string | null
          default_python_code?: string | null
          description?: string | null
          id?: string
          is_visible?: boolean
          lesson_id?: string
          points_reward?: number
          python_env?: string | null
          replit_url?: string | null
          scratch_url?: string | null
          slides_url?: string | null
          task_number?: number
          test_cases?: NonNullable<Json>
          tests_required?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_tasks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          concepts: string[]
          content: string | null
          content_type: string | null
          course_id: string
          created_at: string
          description: string | null
          id: string
          images: Json | null
          lesson_number: number
          manual_url: string | null
          objective: string | null
          points_reward: number
          slides_url: string | null
          title: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          concepts?: string[]
          content?: string | null
          content_type?: string | null
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          images?: Json | null
          lesson_number: number
          manual_url?: string | null
          objective?: string | null
          points_reward?: number
          slides_url?: string | null
          title: string
          video_url?: string | null
        }
        Update: {
          concepts?: string[]
          content?: string | null
          content_type?: string | null
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          images?: Json | null
          lesson_number?: number
          manual_url?: string | null
          objective?: string | null
          points_reward?: number
          slides_url?: string | null
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          attempted_at: string
          email: string
          id: string
          ip_address: string | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          email: string
          id?: string
          ip_address?: string | null
          success?: boolean
        }
        Update: {
          attempted_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          success?: boolean
        }
        Relationships: []
      }
      media_consent_events: {
        Row: {
          decided_at: string
          decided_by: string | null
          granted: boolean
          id: string
          purpose: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string
          decided_by?: string | null
          granted: boolean
          id?: string
          purpose: string
          student_id: string
        }
        Update: {
          decided_at?: string
          decided_by?: string | null
          granted?: boolean
          id?: string
          purpose?: string
          student_id?: string
        }
        Relationships: []
      }
      media_consents: {
        Row: {
          decided_at: string
          decided_by: string | null
          granted: boolean
          purpose: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string
          decided_by?: string | null
          granted: boolean
          purpose: string
          student_id: string
        }
        Update: {
          decided_at?: string
          decided_by?: string | null
          granted?: boolean
          purpose?: string
          student_id?: string
        }
        Relationships: []
      }
      mfa_reset_requests: {
        Row: {
          created_at: string
          id: string
          note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      monthly_reports: {
        Row: {
          created_at: string
          month: string
          sent_at: string | null
          sent_to: string[]
          stats: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          month: string
          sent_at?: string | null
          sent_to?: string[]
          stats: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          month?: string
          sent_at?: string | null
          sent_to?: string[]
          stats?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          confirmation_token: string
          confirmed: boolean
          confirmed_at: string | null
          created_at: string
          email: string
          id: string
          unsubscribe_token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmation_token?: string
          confirmed?: boolean
          confirmed_at?: string | null
          created_at?: string
          email: string
          id?: string
          unsubscribe_token?: string
          updated_at?: string
        }
        Update: {
          confirmation_token?: string
          confirmed?: boolean
          confirmed_at?: string | null
          created_at?: string
          email?: string
          id?: string
          unsubscribe_token?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          device_type: string | null
          entered_at: string
          exited_at: string | null
          id: string
          page_title: string | null
          page_url: string
          referrer: string | null
          scroll_depth: number | null
          session_id: string
          time_on_page: number | null
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_type?: string | null
          entered_at?: string
          exited_at?: string | null
          id?: string
          page_title?: string | null
          page_url: string
          referrer?: string | null
          scroll_depth?: number | null
          session_id: string
          time_on_page?: number | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          entered_at?: string
          exited_at?: string | null
          id?: string
          page_title?: string | null
          page_url?: string
          referrer?: string | null
          scroll_depth?: number | null
          session_id?: string
          time_on_page?: number | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_id: number
          bg_color: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          lesson_balance: number
          onboarding_completed: boolean | null
          parent_id: string | null
          referral_code: string | null
          role: string
          total_points: number
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_id?: number
          bg_color?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id: string
          lesson_balance?: number
          onboarding_completed?: boolean | null
          parent_id?: string | null
          referral_code?: string | null
          role: string
          total_points?: number
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_id?: number
          bg_color?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          lesson_balance?: number
          onboarding_completed?: boolean | null
          parent_id?: string | null
          referral_code?: string | null
          role?: string
          total_points?: number
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_devices: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          platform: string | null
          token: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string | null
          token: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string | null
          token?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      push_notification_log: {
        Row: {
          body: string | null
          created_at: string
          failure_count: number
          id: string
          notification_type: string
          schedule_id: string | null
          success_count: number
          title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          failure_count?: number
          id?: string
          notification_type: string
          schedule_id?: string | null
          success_count?: number
          title?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          failure_count?: number
          id?: string
          notification_type?: string
          schedule_id?: string | null
          success_count?: number
          title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      push_templates: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          identifier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          identifier: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          identifier?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          referred_email: string | null
          referred_lead_id: string | null
          referred_profile_id: string | null
          referrer_code: string
          referrer_id: string
          reward_reason: string | null
          rewarded_at: string | null
          rewarded_by: string | null
          source_url: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          referred_email?: string | null
          referred_lead_id?: string | null
          referred_profile_id?: string | null
          referrer_code: string
          referrer_id: string
          reward_reason?: string | null
          rewarded_at?: string | null
          rewarded_by?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          referred_email?: string | null
          referred_lead_id?: string | null
          referred_profile_id?: string | null
          referrer_code?: string
          referrer_id?: string
          reward_reason?: string | null
          rewarded_at?: string | null
          rewarded_by?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_profile_id_fkey"
            columns: ["referred_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_rewarded_by_fkey"
            columns: ["rewarded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      satisfaction_surveys: {
        Row: {
          answered_at: string | null
          comment: string | null
          created_at: string
          group_id: string | null
          id: string
          kind: string
          module_number: number | null
          module_title: string | null
          recipient_id: string
          satisfied: boolean | null
          score: number | null
          sent_at: string | null
          skip_reason: string | null
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          comment?: string | null
          created_at?: string
          group_id?: string | null
          id?: string
          kind: string
          module_number?: number | null
          module_title?: string | null
          recipient_id: string
          satisfied?: boolean | null
          score?: number | null
          sent_at?: string | null
          skip_reason?: string | null
          status?: string
          student_id: string
        }
        Update: {
          answered_at?: string | null
          comment?: string | null
          created_at?: string
          group_id?: string | null
          id?: string
          kind?: string
          module_number?: number | null
          module_title?: string | null
          recipient_id?: string
          satisfied?: boolean | null
          score?: number | null
          sent_at?: string | null
          skip_reason?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "satisfaction_surveys_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "satisfaction_surveys_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "satisfaction_surveys_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_lessons: {
        Row: {
          course_id: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          lesson_date: string
          title: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          lesson_date: string
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          lesson_date?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      school_closures: {
        Row: {
          created_at: string
          end_date: string
          id: string
          note: string | null
          notified_at: string | null
          start_date: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          note?: string | null
          notified_at?: string | null
          start_date: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          note?: string | null
          notified_at?: string | null
          start_date?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      seasonal_themes: {
        Row: {
          created_at: string
          emoji: string
          id: string
          name: string
          period_hint: string | null
          prompt: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          name: string
          period_hint?: string | null
          prompt?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          name?: string
          period_hint?: string | null
          prompt?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string
          endpoint: string | null
          event_type: string
          id: string
          identifier: string | null
          ip_address: string | null
          metadata: Json | null
          severity: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint?: string | null
          event_type: string
          id?: string
          identifier?: string | null
          ip_address?: string | null
          metadata?: Json | null
          severity?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          endpoint?: string | null
          event_type?: string
          id?: string
          identifier?: string | null
          ip_address?: string | null
          metadata?: Json | null
          severity?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      streak_bonuses: {
        Row: {
          awarded_at: string | null
          id: string
          milestone: number
          points_awarded: number
          streak_type: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string | null
          id?: string
          milestone: number
          points_awarded: number
          streak_type: string
          student_id: string
        }
        Update: {
          awarded_at?: string | null
          id?: string
          milestone?: number
          points_awarded?: number
          streak_type?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_bonuses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_freezes: {
        Row: {
          auto_consumed: boolean
          freeze_type: string
          id: string
          reason: string | null
          related_homework_id: string | null
          related_lesson_number: number | null
          student_id: string
          used_at: string
        }
        ComputedFields: never
        Insert: {
          auto_consumed?: boolean
          freeze_type: string
          id?: string
          reason?: string | null
          related_homework_id?: string | null
          related_lesson_number?: number | null
          student_id: string
          used_at?: string
        }
        Update: {
          auto_consumed?: boolean
          freeze_type?: string
          id?: string
          reason?: string | null
          related_homework_id?: string | null
          related_lesson_number?: number | null
          student_id?: string
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_freezes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_birth_years: {
        Row: {
          birth_year: number
          set_at: string
          set_by: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          birth_year: number
          set_at?: string
          set_by?: string | null
          student_id: string
        }
        Update: {
          birth_year?: number
          set_at?: string
          set_by?: string | null
          student_id?: string
        }
        Relationships: []
      }
      student_code_drafts: {
        Row: {
          code_type: string
          content: string
          created_at: string
          homework_id: string | null
          id: string
          lesson_id: string | null
          student_id: string
          task_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code_type: string
          content?: string
          created_at?: string
          homework_id?: string | null
          id?: string
          lesson_id?: string | null
          student_id: string
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          code_type?: string
          content?: string
          created_at?: string
          homework_id?: string | null
          id?: string
          lesson_id?: string | null
          student_id?: string
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_code_drafts_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_code_drafts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_code_drafts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_code_drafts_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "lesson_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      student_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          id: string
          student_id: string
          updated_at: string
          visibility: string[]
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          id?: string
          student_id: string
          updated_at?: string
          visibility?: string[]
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          student_id?: string
          updated_at?: string
          visibility?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "student_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_comments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_extra_meeting_links: {
        Row: {
          created_at: string
          label: string
          student_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label: string
          student_id: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          label?: string
          student_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_extra_meeting_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_groups: {
        Row: {
          archived_at: string | null
          certificates: Json | null
          course_id: string
          created_at: string | null
          id: string
          last_lesson_title: string | null
          lesson_days: number[] | null
          lesson_time: string | null
          max_lessons: number | null
          mega_chat_link: string | null
          start_date: string | null
          status: string
          student_meeting_link: string | null
          teacher_id: string | null
          teacher_meeting_link: string | null
          title: string
          updated_at: string | null
          whatsapp_link: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          certificates?: Json | null
          course_id: string
          created_at?: string | null
          id?: string
          last_lesson_title?: string | null
          lesson_days?: number[] | null
          lesson_time?: string | null
          max_lessons?: number | null
          mega_chat_link?: string | null
          start_date?: string | null
          status?: string
          student_meeting_link?: string | null
          teacher_id?: string | null
          teacher_meeting_link?: string | null
          title: string
          updated_at?: string | null
          whatsapp_link?: string | null
        }
        Update: {
          archived_at?: string | null
          certificates?: Json | null
          course_id?: string
          created_at?: string | null
          id?: string
          last_lesson_title?: string | null
          lesson_days?: number[] | null
          lesson_time?: string | null
          max_lessons?: number | null
          mega_chat_link?: string | null
          start_date?: string | null
          status?: string
          student_meeting_link?: string | null
          teacher_id?: string | null
          teacher_meeting_link?: string | null
          title?: string
          updated_at?: string | null
          whatsapp_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_groups_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      student_guardians: {
        Row: {
          created_at: string
          guardian_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guardian_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          guardian_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_guardians_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_guardians_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_password_settings: {
        Row: {
          own_password: boolean
          parent_fallback_used_at: string | null
          set_at: string | null
          set_by: string | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          own_password?: boolean
          parent_fallback_used_at?: string | null
          set_at?: string | null
          set_by?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          own_password?: boolean
          parent_fallback_used_at?: string | null
          set_at?: string | null
          set_by?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_password_settings_set_by_fkey"
            columns: ["set_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_password_settings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_points_kept: {
        Row: {
          id: string
          kept_at: string
          points: number
          source_id: string
          source_table: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kept_at?: string
          points: number
          source_id: string
          source_table: string
          student_id: string
        }
        Update: {
          id?: string
          kept_at?: string
          points?: number
          source_id?: string
          source_table?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_points_kept_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_skill_assessments: {
        Row: {
          assessed_by: string | null
          concept: string
          created_at: string
          id: string
          level: number
          note: string | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessed_by?: string | null
          concept: string
          created_at?: string
          id?: string
          level: number
          note?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          assessed_by?: string | null
          concept?: string
          created_at?: string
          id?: string
          level?: number
          note?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_skill_assessments_assessed_by_fkey"
            columns: ["assessed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_skill_assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_streaks: {
        Row: {
          attendance_streak: number | null
          best_attendance_streak: number | null
          best_homework_streak: number | null
          homework_streak: number | null
          id: string
          last_attendance_date: string | null
          last_homework_date: string | null
          student_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          attendance_streak?: number | null
          best_attendance_streak?: number | null
          best_homework_streak?: number | null
          homework_streak?: number | null
          id?: string
          last_attendance_date?: string | null
          last_homework_date?: string | null
          student_id: string
          updated_at?: string | null
        }
        Update: {
          attendance_streak?: number | null
          best_attendance_streak?: number | null
          best_homework_streak?: number | null
          homework_streak?: number | null
          id?: string
          last_attendance_date?: string | null
          last_homework_date?: string | null
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_streaks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_cancellations: {
        Row: {
          cancelled_on: string
          created_at: string
          created_by: string | null
          id: string
          lead_id: string
          reason: string
          reason_other: string | null
          student_id: string | null
          would_have_stayed: string | null
          would_return: string
        }
        ComputedFields: never
        Insert: {
          cancelled_on?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id: string
          reason: string
          reason_other?: string | null
          student_id?: string | null
          would_have_stayed?: string | null
          would_return: string
        }
        Update: {
          cancelled_on?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string
          reason?: string
          reason_other?: string | null
          student_id?: string | null
          would_have_stayed?: string | null
          would_return?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_cancellations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_cancellations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_pauses: {
        Row: {
          created_at: string
          created_by: string | null
          end_reason: string | null
          ended_at: string | null
          ended_by: string | null
          ends_on: string | null
          id: string
          notes: string | null
          reason: string
          reminder_14_sent_at: string | null
          reminder_7_sent_at: string | null
          starts_on: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          end_reason?: string | null
          ended_at?: string | null
          ended_by?: string | null
          ends_on?: string | null
          id?: string
          notes?: string | null
          reason?: string
          reminder_14_sent_at?: string | null
          reminder_7_sent_at?: string | null
          starts_on?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_reason?: string | null
          ended_at?: string | null
          ended_by?: string | null
          ends_on?: string | null
          id?: string
          notes?: string | null
          reason?: string
          reminder_14_sent_at?: string | null
          reminder_7_sent_at?: string | null
          starts_on?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_pauses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_progress: {
        Row: {
          completed_at: string
          id: string
          points_earned: number
          student_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          points_earned?: number
          student_id: string
          task_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          points_earned?: number
          student_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_progress_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "lesson_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_background_checks: {
        Row: {
          next_check_at: string
          updated_at: string
          user_id: string
          verified_at: string
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          next_check_at: string
          updated_at?: string
          user_id: string
          verified_at: string
          verified_by?: string | null
        }
        Update: {
          next_check_at?: string
          updated_at?: string
          user_id?: string
          verified_at?: string
          verified_by?: string | null
        }
        Relationships: []
      }
      teacher_calendar_feeds: {
        Row: {
          created_at: string
          last_fetched_at: string | null
          teacher_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_fetched_at?: string | null
          teacher_id: string
          token: string
        }
        Update: {
          created_at?: string
          last_fetched_at?: string | null
          teacher_id?: string
          token?: string
        }
        Relationships: []
      }
      teacher_courses: {
        Row: {
          assigned_at: string | null
          course_id: string
          id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          course_id: string
          id?: string
          teacher_id: string
        }
        Update: {
          assigned_at?: string | null
          course_id?: string
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_links: {
        Row: {
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          sort_order: number | null
          title: string
          updated_at: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          title: string
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          title?: string
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
      teacher_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          metadata: Json | null
          teacher_id: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          metadata?: Json | null
          teacher_id: string
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          teacher_id?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      teacher_profiles: {
        Row: {
          availability: Json | null
          bio: string | null
          created_at: string | null
          id: string
          phone: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: Json | null
          bio?: string | null
          created_at?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          availability?: Json | null
          bio?: string | null
          created_at?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      trash_items: {
        Row: {
          batch_id: string
          deleted_at: string
          deleted_by: string | null
          id: number
          links: Json | null
          row_data: NonNullable<Json>
          table_name: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          deleted_at?: string
          deleted_by?: string | null
          id?: number
          links?: Json | null
          row_data: NonNullable<Json>
          table_name: string
        }
        Update: {
          batch_id?: string
          deleted_at?: string
          deleted_by?: string | null
          id?: number
          links?: Json | null
          row_data?: NonNullable<Json>
          table_name?: string
        }
        Relationships: []
      }
      trial_bookings: {
        Row: {
          admin_notes: string | null
          availability: string | null
          child_age: number
          created_at: string
          email: string
          id: string
          interest: string
          message: string | null
          parent_name: string
          phone: string | null
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          availability?: string | null
          child_age: number
          created_at?: string
          email: string
          id?: string
          interest: string
          message?: string | null
          parent_name: string
          phone?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          availability?: string | null
          child_age?: number
          created_at?: string
          email?: string
          id?: string
          interest?: string
          message?: string | null
          parent_name?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          points_awarded: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          points_awarded?: number
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          points_awarded?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      trash_batches: {
        Row: {
          batch_id: string | null
          counts: Json | null
          deleted_at: string | null
          deleted_by: string | null
          root_data: Json | null
          root_table: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_mfa_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_enrolled_at: string
          pending_request_at: string
          pending_request_id: string
          pending_request_note: string
          user_id: string
          verified_factors: number
        }[]
      }
      admin_set_parent_children: {
        Args: { _children: string[]; _parent: string }
        Returns: undefined
      }
      ai_access_allowed: { Args: { _student: string }; Returns: boolean }
      ai_self_consent_age: { Args: { _student: string }; Returns: boolean }
      caller_may_query: { Args: { _uid: string }; Returns: boolean }
      check_login_rate_limit: {
        Args: {
          _email: string
          _max_attempts?: number
          _window_minutes?: number
        }
        Returns: Json
      }
      check_rate_limit: {
        Args: {
          _endpoint: string
          _identifier: string
          _max_requests: number
          _window_seconds: number
        }
        Returns: Json
      }
      claim_google_calendar_syncs: {
        Args: { p_limit?: number }
        Returns: {
          calendar_id: string | null
          connected_at: string
          dirty_at: string | null
          google_email: string | null
          last_error: string | null
          last_synced_at: string | null
          refresh_token: string
          retry_after: string | null
          status: string
          teacher_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "google_calendar_connections"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cleanup_google_oauth_states: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_logs: { Args: Record<PropertyKey, never>; Returns: Json }
      cleanup_rate_limits: { Args: Record<PropertyKey, never>; Returns: number }
      complete_lesson: { Args: { _lesson_id: string }; Returns: Json }
      complete_task: { Args: { _task_id: string }; Returns: Json }
      consume_streak_freeze: {
        Args: {
          _auto?: boolean
          _freeze_type: string
          _homework_id?: string
          _lesson_number?: number
          _reason?: string
          _student_id: string
        }
        Returns: boolean
      }
      cron_expected_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          jobname: string
          max_age: string
        }[]
      }
      cron_health_report: { Args: { _since?: string }; Returns: Json }
      current_ai_consent_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      empty_trash: { Args: Record<PropertyKey, never>; Returns: number }
      ensure_mfa_policies: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ensure_trash_triggers: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      generate_slug: { Args: { title: string }; Returns: string }
      get_children_ids: { Args: { _parent_id: string }; Returns: string[] }
      get_leaderboard: {
        Args: { _filter_id?: string; _filter_type?: string; _limit?: number }
        Returns: {
          avatar_id: number
          full_name: string
          rank: number
          role: string
          total_points: number
          user_id: string
        }[]
      }
      get_my_crm_payments: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount_cents: number
          description: string
          discount_label: string
          due_date: string
          id: string
          installment_number: number
          installment_total: number
          list_amount_cents: number
          method: string
          paid_at: string
          status: string
        }[]
      }
      google_calendar_touch: {
        Args: { p_teacher_ids: string[] }
        Returns: undefined
      }
      grade_homework_without_submission: {
        Args: {
          _feedback?: string
          _grade: number
          _homework_id: string
          _student_id: string
        }
        Returns: Json
      }
      has_active_enrollment: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_chat_support: { Args: { _user_id: string }; Returns: boolean }
      is_email_blocked: { Args: { _email: string }; Returns: boolean }
      is_enrolled_for_homework: {
        Args: { _homework_id: string; _student_id: string }
        Returns: boolean
      }
      is_enrolled_for_lesson: {
        Args: { _lesson_id: string; _student_id: string }
        Returns: boolean
      }
      is_enrolled_for_task: {
        Args: { _student_id: string; _task_id: string }
        Returns: boolean
      }
      is_enrolled_in_course: {
        Args: { _course_id: string; _user_id: string }
        Returns: boolean
      }
      is_parent_of: {
        Args: { _parent_id: string; _student_id: string }
        Returns: boolean
      }
      is_parent_of_enrolled: {
        Args: { _course_id: string; _parent_id: string }
        Returns: boolean
      }
      is_parent_of_group: {
        Args: { _group_id: string; _parent_id: string }
        Returns: boolean
      }
      is_parent_of_teacher: {
        Args: { _parent_id: string; _teacher_id: string }
        Returns: boolean
      }
      is_student_in_group: {
        Args: { _group_id: string; _student_id: string }
        Returns: boolean
      }
      is_student_paused: { Args: { _student: string }; Returns: boolean }
      is_teacher_of_course: {
        Args: { _course_id: string; _teacher_id: string }
        Returns: boolean
      }
      is_teacher_of_course_slug: {
        Args: { _slug: string; _user_id: string }
        Returns: boolean
      }
      is_teacher_of_group: {
        Args: { _group_id: string; _teacher_id: string }
        Returns: boolean
      }
      is_teacher_of_student: {
        Args: { _student_id: string; _teacher_id: string }
        Returns: boolean
      }
      is_teacher_of_student_in_course: {
        Args: { _course_id: string; _student_id: string; _teacher_id: string }
        Returns: boolean
      }
      mfa_ok: { Args: Record<PropertyKey, never>; Returns: boolean }
      mfa_required: { Args: { _user_id: string }; Returns: boolean }
      monthly_report_stats: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      my_ai_access: { Args: Record<PropertyKey, never>; Returns: Json }
      my_mfa_required: { Args: Record<PropertyKey, never>; Returns: boolean }
      new_certificate_code: { Args: { _year: number }; Returns: string }
      pending_legal_consents: {
        Args: Record<PropertyKey, never>
        Returns: {
          document: string
          published_at: string
          subject_id: string
          subject_name: string
          version: string
        }[]
      }
      purge_account_trash: { Args: { _batch: string }; Returns: string[] }
      purge_trash_batch: { Args: { _batch: string }; Returns: number }
      recalculate_student_points: {
        Args: { _student: string }
        Returns: undefined
      }
      record_legal_consents: { Args: { _items: Json }; Returns: number }
      release_group_certificates: {
        Args: { p_group_id: string }
        Returns: {
          code: string
          course_emoji: string | null
          course_title: string
          created_at: string
          group_id: string
          hard_skills: string[]
          hours_attended: number
          id: string
          issued_on: string
          lessons_attended: number
          lessons_total: number
          notified_at: string | null
          released_by: string | null
          shared_as: string | null
          shared_at: string | null
          shared_by: string | null
          soft_skills: string[]
          student_id: string
          student_name: string
          teacher_name: string
        }[]
        SetofOptions: {
          from: "*"
          to: "course_certificates"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      restore_trash_batch: { Args: { _batch: string }; Returns: number }
      reward_referral: {
        Args: { _credits_each?: number; _reason?: string; _referral_id: string }
        Returns: Json
      }
      satisfaction_survey_due: {
        Args: { _window_days?: number }
        Returns: {
          group_id: string
          kind: string
          lesson_date: string
          module_number: number
          module_title: string
          student_id: string
        }[]
      }
      school_closure_audience: {
        Args: { p_closure_id: string }
        Returns: {
          recipient_id: string
          student_ids: string[]
        }[]
      }
      set_ai_consent: {
        Args: { _granted: boolean; _student: string; _version: string }
        Returns: undefined
      }
      set_certificate_public: {
        Args: { p_certificate_id: string; p_public: boolean }
        Returns: {
          code: string
          course_emoji: string | null
          course_title: string
          created_at: string
          group_id: string
          hard_skills: string[]
          hours_attended: number
          id: string
          issued_on: string
          lessons_attended: number
          lessons_total: number
          notified_at: string | null
          released_by: string | null
          shared_as: string | null
          shared_at: string | null
          shared_by: string | null
          soft_skills: string[]
          student_id: string
          student_name: string
          teacher_name: string
        }
        SetofOptions: {
          from: "*"
          to: "course_certificates"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_student_birth_year: {
        Args: { _student: string; _year: number }
        Returns: undefined
      }
      shift_lesson_tasks: {
        Args: { _delta: number; _from: number; _lesson: string }
        Returns: undefined
      }
      storage_folder_user: { Args: { _name: string }; Returns: string }
      student_points_total: { Args: { _student: string }; Returns: number }
      student_risk_signals: {
        Args: { _rules?: Json }
        Returns: {
          parent_id: string
          signals: Json
          student_id: string
          student_name: string
        }[]
      }
      student_skill_evidence: {
        Args: { p_student_id: string }
        Returns: {
          assessed_at: string
          assessed_by_name: string
          concept: string
          course_ids: string[]
          homework_avg: number
          homework_scored: number
          last_activity: string
          lessons_completed: number
          lessons_met: number
          lessons_tagged: number
          teacher_level: number
          teacher_note: string
        }[]
      }
      submit_homework_code: {
        Args: {
          _auto_score?: number
          _homework_id: string
          _notes: string
          _test_results?: Json
        }
        Returns: Json
      }
      submit_homework_file: {
        Args: {
          _file_name: string
          _file_type: string
          _file_url: string
          _homework_id: string
          _notes?: string
        }
        Returns: Json
      }
      teacher_calendar_feed: {
        Args: { p_rotate?: boolean }
        Returns: {
          created_at: string
          last_fetched_at: string
          token: string
        }[]
      }
      teacher_teaches_student_in_group: {
        Args: { _group_id: string; _teacher_id: string }
        Returns: boolean
      }
      trash_account: { Args: { _by?: string; _user: string }; Returns: string }
      trash_row_label: { Args: { _row: Json }; Returns: string }
      use_my_streak_freeze: {
        Args: { _freeze_type: string; _reason?: string; _student_id: string }
        Returns: Json
      }
      verify_certificate: {
        Args: { p_code: string }
        Returns: {
          code: string
          course_emoji: string
          course_title: string
          hard_skills: string[]
          is_public: boolean
          issued_on: string
          soft_skills: string[]
          student_name: string
          teacher_name: string
        }[]
      }
      verify_cron_token: {
        Args: { _name: string; _token: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user" | "teacher" | "operator"
      booking_status:
        | "pending"
        | "contacted"
        | "scheduled"
        | "completed"
        | "cancelled"
      crm_interaction_type:
        | "email"
        | "whatsapp"
        | "call"
        | "note"
        | "quote_sent"
        | "meeting"
        | "status_change"
        | "sms"
      crm_lead_source:
        | "trial_booking"
        | "contact_form"
        | "newsletter"
        | "registered"
        | "manual"
        | "import"
      crm_pipeline_stage:
        | "new"
        | "contacted"
        | "qualified"
        | "proposal_sent"
        | "won"
        | "cancelled"
        | "lost"
        | "nurture"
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
    Enums: {
      app_role: ["admin", "user", "teacher", "operator"],
      booking_status: [
        "pending",
        "contacted",
        "scheduled",
        "completed",
        "cancelled",
      ],
      crm_interaction_type: [
        "email",
        "whatsapp",
        "call",
        "note",
        "quote_sent",
        "meeting",
        "status_change",
        "sms",
      ],
      crm_lead_source: [
        "trial_booking",
        "contact_form",
        "newsletter",
        "registered",
        "manual",
        "import",
      ],
      crm_pipeline_stage: [
        "new",
        "contacted",
        "qualified",
        "proposal_sent",
        "won",
        "cancelled",
        "lost",
        "nurture",
      ],
    },
  },
} as const
