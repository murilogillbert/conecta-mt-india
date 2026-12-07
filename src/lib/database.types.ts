// Tipos do banco no formato do `supabase gen types typescript`.
// Depois de ligar o projeto (supabase link), regenere com: npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      institutions: {
        Row: {
          id: string;
          name: string;
          acronym: string;
          logo_url: string | null;
          website: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          acronym: string;
          logo_url?: string | null;
          website?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['institutions']['Insert']>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          role: Database['public']['Enums']['user_role'];
          institution_id: string | null;
          locale: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          role?: Database['public']['Enums']['user_role'];
          institution_id?: string | null;
          locale?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'profiles_institution_id_fkey';
            columns: ['institution_id'];
            isOneToOne: false;
            referencedRelation: 'institutions';
            referencedColumns: ['id'];
          },
        ];
      };
      sectors: {
        Row: { id: string; name_pt: string; name_en: string; sort_order: number };
        Insert: { id: string; name_pt: string; name_en: string; sort_order?: number };
        Update: Partial<Database['public']['Tables']['sectors']['Insert']>;
        Relationships: [];
      };
      companies: {
        Row: {
          id: string;
          owner_id: string | null;
          name: string;
          trade_name: string | null;
          country: Database['public']['Enums']['country_code'];
          state: string | null;
          city: string | null;
          tax_id: string | null;
          tax_id_norm: string | null;
          sector_id: string | null;
          size: Database['public']['Enums']['company_size'] | null;
          description: string | null;
          description_en: string | null;
          website: string | null;
          logo_url: string | null;
          wants_zpe: boolean;
          status: Database['public']['Enums']['company_status'];
          source: Database['public']['Enums']['company_source'];
          verified_by: string | null;
          verified_institution_id: string | null;
          verified_at: string | null;
          rejection_reason: string | null;
          terms_accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id?: string | null;
          name: string;
          trade_name?: string | null;
          country: Database['public']['Enums']['country_code'];
          state?: string | null;
          city?: string | null;
          tax_id?: string | null;
          sector_id?: string | null;
          size?: Database['public']['Enums']['company_size'] | null;
          description?: string | null;
          description_en?: string | null;
          website?: string | null;
          logo_url?: string | null;
          wants_zpe?: boolean;
          status?: Database['public']['Enums']['company_status'];
          source?: Database['public']['Enums']['company_source'];
          rejection_reason?: string | null;
          terms_accepted_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['companies']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'companies_sector_id_fkey';
            columns: ['sector_id'];
            isOneToOne: false;
            referencedRelation: 'sectors';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'companies_verified_institution_id_fkey';
            columns: ['verified_institution_id'];
            isOneToOne: false;
            referencedRelation: 'institutions';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          company_id: string;
          kind: Database['public']['Enums']['product_kind'];
          name: string;
          description: string | null;
          hs_code: string | null;
          sector_id: string | null;
          volume: string | null;
          unit: string | null;
          frequency: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          kind: Database['public']['Enums']['product_kind'];
          name: string;
          description?: string | null;
          hs_code?: string | null;
          sector_id?: string | null;
          volume?: string | null;
          unit?: string | null;
          frequency?: string | null;
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'products_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'products_sector_id_fkey';
            columns: ['sector_id'];
            isOneToOne: false;
            referencedRelation: 'sectors';
            referencedColumns: ['id'];
          },
        ];
      };
      interests: {
        Row: {
          id: string;
          company_id: string;
          kind: Database['public']['Enums']['interest_kind'];
          description: string | null;
          ticket_range: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          kind: Database['public']['Enums']['interest_kind'];
          description?: string | null;
          ticket_range?: string | null;
        };
        Update: Partial<Database['public']['Tables']['interests']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'interests_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      contacts: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          position: string | null;
          email: string | null;
          phone: string | null;
          whatsapp: string | null;
          languages: string[];
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          position?: string | null;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          languages?: string[];
          is_primary?: boolean;
        };
        Update: Partial<Database['public']['Tables']['contacts']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'contacts_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      opportunities: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          kind: Database['public']['Enums']['interest_kind'] | null;
          sector_id: string | null;
          target_country: Database['public']['Enums']['country_code'] | null;
          institution_id: string | null;
          created_by: string | null;
          expires_at: string | null;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          kind?: Database['public']['Enums']['interest_kind'] | null;
          sector_id?: string | null;
          target_country?: Database['public']['Enums']['country_code'] | null;
          institution_id?: string | null;
          expires_at?: string | null;
          is_published?: boolean;
        };
        Update: Partial<Database['public']['Tables']['opportunities']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'opportunities_institution_id_fkey';
            columns: ['institution_id'];
            isOneToOne: false;
            referencedRelation: 'institutions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'opportunities_sector_id_fkey';
            columns: ['sector_id'];
            isOneToOne: false;
            referencedRelation: 'sectors';
            referencedColumns: ['id'];
          },
        ];
      };
      connection_requests: {
        Row: {
          id: string;
          from_company: string;
          to_company: string;
          message: string | null;
          status: Database['public']['Enums']['connection_status'];
          created_at: string;
          responded_at: string | null;
        };
        Insert: {
          id?: string;
          from_company: string;
          to_company: string;
          message?: string | null;
          status?: Database['public']['Enums']['connection_status'];
        };
        Update: Partial<Database['public']['Tables']['connection_requests']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'connection_requests_from_company_fkey';
            columns: ['from_company'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'connection_requests_to_company_fkey';
            columns: ['to_company'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      zpe_benefits: {
        Row: {
          id: string;
          title_pt: string;
          title_en: string;
          body_pt: string;
          body_en: string;
          icon: string | null;
          sort_order: number;
        };
        Insert: {
          id?: string;
          title_pt: string;
          title_en: string;
          body_pt: string;
          body_en: string;
          icon?: string | null;
          sort_order?: number;
        };
        Update: Partial<Database['public']['Tables']['zpe_benefits']['Insert']>;
        Relationships: [];
      };
      site_texts: {
        Row: { key: string; value_pt: string; value_en: string; updated_at: string };
        Insert: { key: string; value_pt: string; value_en: string };
        Update: Partial<Database['public']['Tables']['site_texts']['Insert']>;
        Relationships: [];
      };
      audit_log: {
        Row: {
          id: number;
          actor_id: string | null;
          action: string;
          entity: string;
          entity_id: string | null;
          payload: Json | null;
          created_at: string;
        };
        Insert: {
          actor_id?: string | null;
          action: string;
          entity: string;
          entity_id?: string | null;
          payload?: Json | null;
        };
        Update: Partial<Database['public']['Tables']['audit_log']['Insert']>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      public_stats: { Args: Record<string, never>; Returns: Json };
      gestao_stats: { Args: Record<string, never>; Returns: Json };
      my_company_id: { Args: Record<string, never>; Returns: string };
      suggest_partners: {
        Args: { p_company_id: string; p_local_only?: boolean };
        Returns: {
          company_id: string;
          name: string;
          trade_name: string | null;
          country: Database['public']['Enums']['country_code'];
          state: string | null;
          city: string | null;
          sector_id: string | null;
          logo_url: string | null;
          score: number;
          matched_products: string[];
        }[];
      };
      transfer_company: { Args: { p_company_id: string; p_email: string }; Returns: undefined };
    };
    Enums: {
      user_role: 'admin' | 'gestao' | 'empresa';
      company_status: 'pendente' | 'verificada' | 'rejeitada';
      company_source: 'cadastro' | 'mapeada';
      company_size: 'micro' | 'pequena' | 'media' | 'grande';
      country_code: 'BR' | 'IN';
      product_kind: 'oferta' | 'demanda';
      interest_kind:
        | 'investimento'
        | 'joint_venture'
        | 'importacao'
        | 'exportacao'
        | 'instalacao_zpe'
        | 'tecnologia'
        | 'distribuicao';
      connection_status: 'enviado' | 'aceito' | 'recusado';
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
