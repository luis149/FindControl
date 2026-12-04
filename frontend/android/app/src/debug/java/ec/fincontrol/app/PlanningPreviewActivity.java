package ec.fincontrol.app;

/** Solo debug: Angular real + API doble RAM, sin puente nativo, red ni sesión habitual. */
public class PlanningPreviewActivity extends LedgerPreviewActivity {
    @Override protected String fixtureScript() { return "/planning-fixture.js"; }
}
