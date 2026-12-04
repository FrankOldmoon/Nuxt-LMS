-- 自定义组件：管理员上传单文件组件代码（HTML/JS/CSS），ueditor 插入、沙箱 iframe 渲染
-- （手写迁移，带 IF NOT EXISTS 便于重复执行）
CREATE TABLE IF NOT EXISTS "custom_components" (
  "id" serial PRIMARY KEY,
  "name" varchar(255) NOT NULL,
  "slug" varchar(100) NOT NULL,
  "icon" varchar(100) DEFAULT 'i-lucide-puzzle',
  "description" text,
  "manifest" jsonb DEFAULT '{}',
  "code" text DEFAULT '',
  "enabled" boolean DEFAULT true NOT NULL,
  "user_id" integer,
  "created_at" timestamp with time zone DEFAULT now(),
  "updated_at" timestamp with time zone DEFAULT now(),
  "deleted_at" timestamp with time zone
);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_custom_components_slug" ON "custom_components" ("slug");
CREATE INDEX IF NOT EXISTS "idx_custom_components_enabled" ON "custom_components" ("enabled");
