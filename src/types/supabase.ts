// Temporary Supabase types - to be generated from actual schema
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name?: string;
          avatar_url?: string;
          subscription_tier: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          full_name?: string;
          avatar_url?: string;
          subscription_tier?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          avatar_url?: string;
          subscription_tier?: string;
          updated_at?: string;
        };
      };
      instagram_accounts: {
        Row: {
          id: string;
          user_id: string;
          instagram_user_id: string;
          username: string;
          access_token: string;
          expires_at?: string;
          account_type: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          instagram_user_id: string;
          username: string;
          access_token: string;
          expires_at?: string;
          account_type?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          access_token?: string;
          expires_at?: string;
          account_type?: string;
          is_active?: boolean;
        };
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description?: string;
          canvas_data: any;
          thumbnail_url?: string;
          template_id?: string;
          is_template: boolean;
          tags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string;
          canvas_data: any;
          thumbnail_url?: string;
          template_id?: string;
          is_template?: boolean;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          canvas_data?: any;
          thumbnail_url?: string;
          tags?: string[];
          updated_at?: string;
        };
      };
      templates: {
        Row: {
          id: string;
          name: string;
          category: string;
          canvas_data: any;
          thumbnail_url: string;
          is_premium: boolean;
          usage_count: number;
          tags: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: string;
          canvas_data: any;
          thumbnail_url: string;
          is_premium?: boolean;
          usage_count?: number;
          tags?: string[];
          created_at?: string;
        };
        Update: {
          name?: string;
          category?: string;
          canvas_data?: any;
          thumbnail_url?: string;
          is_premium?: boolean;
          usage_count?: number;
          tags?: string[];
        };
      };
      ai_generations: {
        Row: {
          id: string;
          user_id: string;
          project_id?: string;
          generation_type: string;
          prompt: string;
          result_data?: any;
          tokens_used?: number;
          processing_time_ms?: number;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string;
          generation_type: string;
          prompt: string;
          result_data?: any;
          tokens_used?: number;
          processing_time_ms?: number;
          status?: string;
          created_at?: string;
        };
        Update: {
          result_data?: any;
          tokens_used?: number;
          processing_time_ms?: number;
          status?: string;
        };
      };
      published_posts: {
        Row: {
          id: string;
          user_id: string;
          project_id: string;
          instagram_account_id: string;
          instagram_post_id?: string;
          caption: string;
          hashtags: string[];
          scheduled_for?: string;
          published_at?: string;
          status: string;
          engagement_data?: any;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id: string;
          instagram_account_id: string;
          instagram_post_id?: string;
          caption: string;
          hashtags?: string[];
          scheduled_for?: string;
          published_at?: string;
          status?: string;
          engagement_data?: any;
          created_at?: string;
        };
        Update: {
          instagram_post_id?: string;
          caption?: string;
          hashtags?: string[];
          scheduled_for?: string;
          published_at?: string;
          status?: string;
          engagement_data?: any;
        };
      };
      user_usage: {
        Row: {
          id: string;
          user_id: string;
          month_year: string;
          ai_generations_used: number;
          projects_created: number;
          posts_published: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          month_year: string;
          ai_generations_used?: number;
          projects_created?: number;
          posts_published?: number;
          created_at?: string;
        };
        Update: {
          ai_generations_used?: number;
          projects_created?: number;
          posts_published?: number;
        };
      };
      test_runs: {
        Row: {
          id: string;
          run_id: string;
          branch: string;
          commit_sha: string;
          environment: string;
          test_type: string;
          started_at: string;
          status: string;
          total_tests: number;
          passed_tests: number;
          failed_tests: number;
          skipped_tests: number;
          triggered_by?: string;
          metadata?: any;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          run_id: string;
          branch: string;
          commit_sha: string;
          environment: string;
          test_type: string;
          started_at?: string;
          status?: string;
          total_tests?: number;
          passed_tests?: number;
          failed_tests?: number;
          skipped_tests?: number;
          triggered_by?: string;
          metadata?: any;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: string;
          total_tests?: number;
          passed_tests?: number;
          failed_tests?: number;
          skipped_tests?: number;
          metadata?: any;
          updated_at?: string;
        };
      };
      test_results: {
        Row: {
          id: string;
          test_run_id: string;
          test_file: string;
          test_name: string;
          test_category?: string;
          status: string;
          duration_ms: number;
          error_message?: string;
          error_stack?: string;
          retry_count: number;
          screenshots?: string[];
          traces?: string[];
          browser?: string;
          viewport?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          test_run_id: string;
          test_file: string;
          test_name: string;
          test_category?: string;
          status: string;
          duration_ms: number;
          error_message?: string;
          error_stack?: string;
          retry_count?: number;
          screenshots?: string[];
          traces?: string[];
          browser?: string;
          viewport?: string;
          created_at?: string;
        };
        Update: {
          status?: string;
          duration_ms?: number;
          error_message?: string;
          error_stack?: string;
          retry_count?: number;
          screenshots?: string[];
          traces?: string[];
        };
      };
      audit_logs: {
        Row: {
          id: string;
          event_type: string;
          user_id?: string;
          email?: string;
          ip_address?: string;
          user_agent?: string;
          metadata?: any;
          severity: string;
          timestamp: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_type: string;
          user_id?: string;
          email?: string;
          ip_address?: string;
          user_agent?: string;
          metadata?: any;
          severity: string;
          timestamp?: string;
          created_at?: string;
        };
        Update: {
          metadata?: any;
          severity?: string;
        };
      };
      accessibility_violations: {
        Row: {
          id: string;
          test_run_id: string;
          severity: string;
          status: string;
          rule_id?: string;
          description?: string;
          element?: string;
          impact?: string;
          help_url?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          test_run_id: string;
          severity: string;
          status?: string;
          rule_id?: string;
          description?: string;
          element?: string;
          impact?: string;
          help_url?: string;
          created_at?: string;
        };
        Update: {
          status?: string;
          severity?: string;
        };
      };
      code_coverage: {
        Row: {
          id: string;
          test_run_id: string;
          file_path: string;
          line_coverage: number;
          branch_coverage: number;
          function_coverage: number;
          lines_covered?: number;
          lines_total?: number;
          branches_covered?: number;
          branches_total?: number;
          functions_covered?: number;
          functions_total?: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          test_run_id: string;
          file_path: string;
          line_coverage: number;
          branch_coverage: number;
          function_coverage: number;
          lines_covered?: number;
          lines_total?: number;
          branches_covered?: number;
          branches_total?: number;
          functions_covered?: number;
          functions_total?: number;
          created_at?: string;
        };
        Update: {
          line_coverage?: number;
          branch_coverage?: number;
          function_coverage?: number;
        };
      };
      performance_metrics: {
        Row: {
          id: string;
          test_run_id: string;
          metric_type: string;
          value: number;
          passed: boolean;
          recorded_at: string;
          threshold?: number;
          url?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          test_run_id: string;
          metric_type: string;
          value: number;
          passed?: boolean;
          recorded_at?: string;
          threshold?: number;
          url?: string;
          created_at?: string;
        };
        Update: {
          value?: number;
          passed?: boolean;
        };
      };
      security_findings: {
        Row: {
          id: string;
          test_run_id: string;
          severity: string;
          status: string;
          finding_type?: string;
          title?: string;
          description?: string;
          file_path?: string;
          line_number?: number;
          cwe_id?: string;
          owasp_category?: string;
          remediation?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          test_run_id: string;
          severity: string;
          status?: string;
          finding_type?: string;
          title?: string;
          description?: string;
          file_path?: string;
          line_number?: number;
          cwe_id?: string;
          owasp_category?: string;
          remediation?: string;
          created_at?: string;
        };
        Update: {
          status?: string;
          severity?: string;
        };
      };
    };
  };
}