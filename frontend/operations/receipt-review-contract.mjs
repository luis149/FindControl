export const receiptReviewPackage = 'ec.fincontrol.app.receiptreview';
export const receiptReviewChecks = Object.freeze([
  'disabled_and_consent_block_without_calls',
  'default_adapter_unavailable',
  'mime_signature_size_rejected',
  'candidate_schema_money_and_literal_text',
  'human_review_required_and_corrected_draft',
  'category_and_datetime_validation',
  'cancel_late_reply_and_zero_copy',
  'session_change_discards_candidates',
  'provider_error_and_schema_failure_safe',
  'real_timeout_aborts_and_zeroes_copy',
  'no_capacitor_or_native_session_bridge',
]);
