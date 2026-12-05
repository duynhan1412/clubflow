-- 07-results.md returns Result.recordedAt: when the Executive last saved the Pass/Fail value.
ALTER TABLE application_results ADD COLUMN recorded_at timestamptz NOT NULL;
