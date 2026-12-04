-- Up Migration
-- Fase 2: ensayado con ROLLBACK en fincontrol_test; sin aplicación persistente.
-- No down destructivo: el ensayo inicial se revierte con ROLLBACK.
CREATE SCHEMA fincontrol;

CREATE TABLE fincontrol.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_normalized text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deletion_pending')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (id <> '00000000-0000-0000-0000-000000000000'::uuid),
  CHECK (email_normalized = lower(btrim(email_normalized)) AND length(email_normalized) BETWEEN 3 AND 254)
);

CREATE TABLE fincontrol.profiles (
  user_id uuid PRIMARY KEY REFERENCES fincontrol.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  timezone text NOT NULL DEFAULT 'America/Guayaquil',
  currency text NOT NULL DEFAULT 'USD' CHECK (currency = 'USD'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE fincontrol.preferences (
  user_id uuid PRIMARY KEY REFERENCES fincontrol.users(id) ON DELETE CASCADE,
  notification_enabled boolean NOT NULL DEFAULT true,
  ai_consent boolean NOT NULL DEFAULT false,
  receipt_consent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE fincontrol.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id) ON DELETE CASCADE,
  absolute_expires_at timestamptz NOT NULL,
  reauthenticated_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  CHECK (absolute_expires_at > created_at)
);
CREATE INDEX sessions_user_idx ON fincontrol.sessions(user_id, absolute_expires_at);

CREATE TABLE fincontrol.access_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (session_id, user_id) REFERENCES fincontrol.sessions(id, user_id) ON DELETE CASCADE,
  CHECK (expires_at > created_at)
);
CREATE INDEX access_tokens_session_idx ON fincontrol.access_tokens(session_id, user_id);

CREATE TABLE fincontrol.refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (session_id, user_id) REFERENCES fincontrol.sessions(id, user_id) ON DELETE CASCADE,
  CHECK (expires_at > created_at)
);
CREATE INDEX refresh_tokens_session_idx ON fincontrol.refresh_tokens(session_id, user_id);

CREATE TABLE fincontrol.password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  invalidated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE UNIQUE INDEX password_reset_one_pending_idx
  ON fincontrol.password_reset_tokens(user_id)
  WHERE used_at IS NULL AND invalidated_at IS NULL;

CREATE TABLE fincontrol.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES fincontrol.users(id),
  owner_scope uuid GENERATED ALWAYS AS
    (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid)) STORED,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, owner_scope, type)
);
CREATE UNIQUE INDEX categories_name_scope_idx
  ON fincontrol.categories(owner_scope, type, lower(btrim(name)));

CREATE FUNCTION fincontrol.protect_global_categories() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  table_owner name;
  touches_global boolean;
BEGIN
  SELECT pg_get_userbyid(relowner) INTO table_owner
    FROM pg_class WHERE oid = TG_RELID;
  IF TG_OP = 'INSERT' THEN
    touches_global := NEW.user_id IS NULL;
  ELSIF TG_OP = 'DELETE' THEN
    touches_global := OLD.user_id IS NULL;
  ELSE
    touches_global := OLD.user_id IS NULL OR NEW.user_id IS NULL;
  END IF;
  IF touches_global AND current_user <> table_owner THEN
    RAISE EXCEPTION 'global category is read-only' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER categories_protect_global
  BEFORE INSERT OR UPDATE OR DELETE ON fincontrol.categories
  FOR EACH ROW EXECUTE FUNCTION fincontrol.protect_global_categories();

CREATE TABLE fincontrol.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id),
  category_id uuid NOT NULL,
  category_owner_scope uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0 AND amount <= 999999999999.99),
  occurred_at timestamptz NOT NULL CHECK (isfinite(occurred_at)),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  FOREIGN KEY (category_id, category_owner_scope, type)
    REFERENCES fincontrol.categories(id, owner_scope, type),
  CHECK (category_owner_scope IN (user_id, '00000000-0000-0000-0000-000000000000'::uuid))
);
CREATE INDEX transactions_user_date_idx ON fincontrol.transactions(user_id, occurred_at DESC, id DESC);
CREATE INDEX transactions_user_category_date_idx ON fincontrol.transactions(user_id, category_id, occurred_at DESC);
CREATE INDEX transactions_category_fk_idx ON fincontrol.transactions(category_id, category_owner_scope, type);

CREATE TABLE fincontrol.budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id),
  category_id uuid,
  category_owner_scope uuid,
  category_type text,
  month date NOT NULL CHECK (extract(day FROM month) = 1 AND isfinite(month)),
  amount numeric(14,2) NOT NULL CHECK (amount >= 0 AND amount <= 999999999999.99),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id, month),
  FOREIGN KEY (category_id, category_owner_scope, category_type)
    REFERENCES fincontrol.categories(id, owner_scope, type) MATCH FULL,
  CHECK (category_id IS NULL OR (category_type = 'expense'
    AND category_owner_scope IN (user_id, '00000000-0000-0000-0000-000000000000'::uuid)))
);
CREATE UNIQUE INDEX budgets_general_month_idx
  ON fincontrol.budgets(user_id, month) WHERE category_id IS NULL;
CREATE UNIQUE INDEX budgets_category_month_idx
  ON fincontrol.budgets(user_id, category_id, month) WHERE category_id IS NOT NULL;
CREATE INDEX budgets_category_fk_idx ON fincontrol.budgets(category_id, category_owner_scope, category_type);

CREATE TABLE fincontrol.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  target_amount numeric(14,2) NOT NULL CHECK (target_amount > 0 AND target_amount <= 999999999999.99),
  target_date date NOT NULL CHECK (isfinite(target_date)),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX goals_user_idx ON fincontrol.goals(user_id, created_at DESC, id);

CREATE TABLE fincontrol.goal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id),
  goal_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('contribution', 'withdrawal')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0 AND amount <= 999999999999.99),
  occurred_at timestamptz NOT NULL CHECK (isfinite(occurred_at)),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (goal_id, user_id) REFERENCES fincontrol.goals(id, user_id) ON DELETE CASCADE
);
CREATE INDEX goal_entries_goal_user_idx ON fincontrol.goal_entries(goal_id, user_id, occurred_at, id);
CREATE INDEX goal_entries_user_idx ON fincontrol.goal_entries(user_id);

CREATE TABLE fincontrol.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES fincontrol.users(id),
  budget_id uuid NOT NULL,
  period date NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('threshold_80', 'threshold_100', 'zero_exceeded')),
  read_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (budget_id, user_id, period) REFERENCES fincontrol.budgets(id, user_id, month),
  UNIQUE (budget_id, period, event_type)
);
CREATE INDEX notifications_user_date_idx ON fincontrol.notifications(user_id, created_at DESC, id);

CREATE TABLE fincontrol.idempotency_operations (
  user_id uuid NOT NULL REFERENCES fincontrol.users(id),
  operation_id uuid NOT NULL,
  request_hash text NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  response_status integer NOT NULL CHECK (response_status BETWEEN 200 AND 299),
  response_body jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, operation_id)
);

CREATE TABLE fincontrol.deletion_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
CREATE INDEX deletion_jobs_pending_idx ON fincontrol.deletion_jobs(status, requested_at);

INSERT INTO fincontrol.categories(name, type) VALUES
  ('Alimentación', 'expense'), ('Transporte', 'expense'),
  ('Educación', 'expense'), ('Entretenimiento', 'expense'),
  ('Salud', 'expense'), ('Vivienda', 'expense'),
  ('Compras', 'expense'), ('Otros', 'expense'),
  ('Trabajo', 'income'), ('Otros', 'income');
