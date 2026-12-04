\set ON_ERROR_STOP on
-- Solo base aislada autorizada y rol propietario NO superusuario.
-- El SQL completo se ensaya en transacción y se revierte sin DROP.
SELECT current_database() = 'fincontrol_test'
  AND NOT (SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls
           FROM pg_roles WHERE rolname = current_user)
  AND NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'fincontrol')
  AS safe_target \gset
\if :safe_target
\else
  \echo 'BLOQUEADA: se requiere fincontrol_test, rol limitado y esquema ausente.'
  \quit 3
\endif

BEGIN;
\ir ../migrations/1795651200000_core.sql

DO $$
DECLARE
  user_a uuid := '10000000-0000-4000-8000-000000000001';
  user_b uuid := '10000000-0000-4000-8000-000000000002';
  category_a uuid := '20000000-0000-4000-8000-000000000001';
  category_b uuid := '20000000-0000-4000-8000-000000000002';
  income_global uuid;
  expense_global uuid;
  budget_a uuid;
  goal_a uuid;
  total numeric;
  tested integer := 0;
BEGIN
  INSERT INTO fincontrol.users(id, email_normalized, password_hash)
    VALUES (user_a, 'a@example.test', 'synthetic-not-a-real-password-hash'),
           (user_b, 'b@example.test', 'synthetic-not-a-real-password-hash');
  INSERT INTO fincontrol.categories(id, user_id, name, type)
    VALUES (category_a, user_a, 'Prueba A', 'expense'),
           (category_b, user_b, 'Prueba B', 'expense');
  SELECT id INTO STRICT income_global FROM fincontrol.categories
    WHERE user_id IS NULL AND name = 'Trabajo' AND type = 'income';
  SELECT id INTO STRICT expense_global FROM fincontrol.categories
    WHERE user_id IS NULL AND name = 'Alimentación' AND type = 'expense';

  INSERT INTO fincontrol.transactions(user_id, category_id, category_owner_scope, type, amount, occurred_at)
    VALUES (user_a, income_global, '00000000-0000-0000-0000-000000000000', 'income', 100.10, '2026-11-01T00:15:00-05:00'),
           (user_a, category_a, user_a, 'expense', 20.05, '2026-11-02T09:30:00-05:00');
  SELECT sum(CASE WHEN type = 'income' THEN amount ELSE -amount END)
    INTO total FROM fincontrol.transactions WHERE user_id = user_a;
  IF total <> 80.05 THEN RAISE EXCEPTION 'saldo exacto incorrecto'; END IF;
  tested := tested + 1;

  BEGIN
    INSERT INTO fincontrol.transactions(user_id, category_id, category_owner_scope, type, amount, occurred_at)
      VALUES (user_a, category_b, user_b, 'expense', 1, now());
    RAISE EXCEPTION 'acepto scope ajeno';
  EXCEPTION WHEN check_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.transactions(user_id, category_id, category_owner_scope, type, amount, occurred_at)
      VALUES (user_a, category_b, user_a, 'expense', 1, now());
    RAISE EXCEPTION 'acepto FK ajena falsificando scope';
  EXCEPTION WHEN foreign_key_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.transactions(user_id, category_id, category_owner_scope, type, amount, occurred_at)
      VALUES (user_a, expense_global, '00000000-0000-0000-0000-000000000000', 'income', 1, now());
    RAISE EXCEPTION 'acepto tipo incompatible';
  EXCEPTION WHEN foreign_key_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.transactions(user_id, category_id, category_owner_scope, type, amount, occurred_at)
      VALUES (user_a, category_a, user_a, 'expense', 0, now());
    RAISE EXCEPTION 'acepto monto cero';
  EXCEPTION WHEN check_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.transactions(user_id, category_id, category_owner_scope, type, amount, occurred_at)
      VALUES (user_a, category_a, user_a, 'expense', 'NaN', now());
    RAISE EXCEPTION 'acepto NaN';
  EXCEPTION WHEN check_violation THEN tested := tested + 1;
  END;

  INSERT INTO fincontrol.budgets(user_id, month, amount)
    VALUES (user_a, '2026-11-01', 0) RETURNING id INTO budget_a;
  tested := tested + 1;
  BEGIN
    INSERT INTO fincontrol.budgets(user_id, month, amount) VALUES (user_a, '2026-11-01', 10);
    RAISE EXCEPTION 'acepto general duplicado con NULL';
  EXCEPTION WHEN unique_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.budgets(user_id, month, amount) VALUES (user_a, '2026-11-02', 10);
    RAISE EXCEPTION 'acepto mes sin normalizar';
  EXCEPTION WHEN check_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.budgets(user_id, category_id, category_owner_scope, category_type, month, amount)
      VALUES (user_a, category_b, user_b, 'expense', '2026-11-01', 1);
    RAISE EXCEPTION 'acepto presupuesto categoria ajena';
  EXCEPTION WHEN check_violation THEN tested := tested + 1;
  END;
  INSERT INTO fincontrol.budgets(user_id, category_id, category_owner_scope, category_type, month, amount)
    VALUES (user_a, category_a, user_a, 'expense', '2026-11-01', 0);
  BEGIN
    INSERT INTO fincontrol.budgets(user_id, category_id, category_owner_scope, category_type, month, amount)
      VALUES (user_a, category_a, user_a, 'expense', '2026-11-01', 1);
    RAISE EXCEPTION 'acepto presupuesto categoria duplicado';
  EXCEPTION WHEN unique_violation THEN tested := tested + 1;
  END;

  INSERT INTO fincontrol.notifications(user_id, budget_id, period, event_type)
    VALUES (user_a, budget_a, '2026-11-01', 'zero_exceeded');
  BEGIN
    INSERT INTO fincontrol.notifications(user_id, budget_id, period, event_type)
      VALUES (user_a, budget_a, '2026-11-01', 'zero_exceeded');
    RAISE EXCEPTION 'acepto alerta duplicada';
  EXCEPTION WHEN unique_violation THEN tested := tested + 1;
  END;
  BEGIN
    INSERT INTO fincontrol.notifications(user_id, budget_id, period, event_type)
      VALUES (user_b, budget_a, '2026-11-01', 'threshold_80');
    RAISE EXCEPTION 'acepto alerta para usuario ajeno';
  EXCEPTION WHEN foreign_key_violation THEN tested := tested + 1;
  END;
  INSERT INTO fincontrol.goals(user_id, name, target_amount, target_date)
    VALUES (user_a, 'Meta sintética', 200, '2026-12-31') RETURNING id INTO goal_a;
  INSERT INTO fincontrol.goal_entries(user_id, goal_id, type, amount, occurred_at)
    VALUES (user_a, goal_a, 'contribution', 250, now());
  SELECT sum(amount) INTO total FROM fincontrol.goal_entries WHERE goal_id = goal_a;
  IF total <> 250 THEN RAISE EXCEPTION 'sobreaporte incorrecto'; END IF;
  tested := tested + 1;
  BEGIN
    INSERT INTO fincontrol.goal_entries(user_id, goal_id, type, amount, occurred_at)
      VALUES (user_b, goal_a, 'contribution', 1, now());
    RAISE EXCEPTION 'acepto aporte a meta ajena';
  EXCEPTION WHEN foreign_key_violation THEN tested := tested + 1;
  END;
  SELECT sum(CASE WHEN type = 'income' THEN amount ELSE -amount END)
    INTO total FROM fincontrol.transactions WHERE user_id = user_a;
  IF total <> 80.05 THEN RAISE EXCEPTION 'meta modifico saldo'; END IF;
  tested := tested + 1;
  IF ('2026-12-01T00:00:00Z'::timestamptz AT TIME ZONE 'America/Guayaquil')::date <> '2026-11-30'::date
    THEN RAISE EXCEPTION 'limite temporal incorrecto'; END IF;
  tested := tested + 1;
  RAISE NOTICE 'Restricciones verificadas: % (no pruebas API/roles)', tested;
END;
$$;

ROLLBACK;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'fincontrol') THEN
    RAISE EXCEPTION 'rollback no retiro esquema del ensayo';
  END IF;
END;
$$;
