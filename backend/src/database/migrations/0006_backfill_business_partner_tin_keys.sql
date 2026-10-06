-- @up
-- business-partner.tin_keys (identify-invoice-supplier-and-legal-entity, design D11): fill the
-- comparison keys of every existing partner with the SAME definition as
-- `businessPartnerPortalTinKeys`: the tin upper-cased without any character outside A-Z and 0-9,
-- plus that value without its first two characters when both are letters and something follows.
-- A tin that is NULL or has no letter or digit keeps tin_keys NULL. The column and its GIN index
-- come from the drizzle-kit migration that precedes this one.
UPDATE business_partner_portal_business_partner b
SET tin_keys = CASE
  WHEN k.v ~ '^[A-Z]{2}.' THEN ARRAY[k.v, substr(k.v, 3)]
  ELSE ARRAY[k.v]
END
FROM (
  SELECT id, regexp_replace(upper(tin), '[^A-Z0-9]', '', 'g') AS v
  FROM business_partner_portal_business_partner
  WHERE tin IS NOT NULL
) k
WHERE b.id = k.id AND k.v <> '';

-- @down
UPDATE business_partner_portal_business_partner SET tin_keys = NULL;
