-- Draft quotas accept whole numbers beyond the range of PostgreSQL integer.
ALTER TABLE positions
    ALTER COLUMN quota TYPE numeric,
    ADD CONSTRAINT position_quota_is_whole CHECK (quota = trunc(quota));
