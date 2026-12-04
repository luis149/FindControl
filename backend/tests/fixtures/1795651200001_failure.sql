-- Up Migration
-- Fixture sintético exclusivo del ensayo: NO copiar a migrations/.
CREATE TABLE fincontrol.runner_failure_probe (id integer PRIMARY KEY);
SELECT 1 / 0;
