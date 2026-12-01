CREATE TABLE acknowledgements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  received_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  service        TEXT NOT NULL CHECK (service IN ('cedar', 'vacation', 'general')),
  family_name    TEXT NOT NULL,
  parent_names   TEXT NOT NULL,
  children_names TEXT NOT NULL,
  signature      TEXT NOT NULL,
  agreed         BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX acknowledgements_received_at_idx ON acknowledgements (received_at DESC);
CREATE INDEX acknowledgements_service_idx ON acknowledgements (service);
