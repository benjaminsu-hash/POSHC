ALTER TABLE enquiries
  ADD COLUMN service TEXT NOT NULL DEFAULT 'general'
  CHECK (service IN ('cedar', 'vacation', 'general'));

CREATE INDEX enquiries_service_idx ON enquiries (service);
