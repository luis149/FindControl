-- Solo ensayo transaccional en fincontrol_test; no ejecutar sobre desarrollo.
REVOKE ALL ON SCHEMA fincontrol FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA fincontrol FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA fincontrol FROM PUBLIC;
GRANT USAGE ON SCHEMA fincontrol TO fincontrol_test_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA fincontrol TO fincontrol_test_app;
GRANT EXECUTE ON FUNCTION fincontrol.protect_global_categories() TO fincontrol_test_app;
REVOKE ALL ON TABLE public.fincontrol_migrations FROM fincontrol_test_app;
