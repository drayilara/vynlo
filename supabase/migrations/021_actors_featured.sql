-- Featured flag: curated actors shown in the activation modal's quick-pick grid.
ALTER TABLE actors ADD COLUMN featured boolean NOT NULL DEFAULT false;
