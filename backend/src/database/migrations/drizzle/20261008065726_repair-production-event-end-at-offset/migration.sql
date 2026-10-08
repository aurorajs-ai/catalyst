-- production-order-position-event (event-edit-cascade-recompute, design D5): finish-production
-- stored `end_at` formatted in the caller's timezone without a zone designator, so it landed
-- shifted by the caller's offset (+1 h or +2 h for Europe/Madrid) while `total_duration` was
-- computed from the real instant. The stored duration is the reference: only rows whose drift is
-- exactly one of those offsets (±1 s of rounding) are rebuilt. It runs at boot because the event
-- edit recomputes the duration from the dates: an unrepaired row would add the offset to the lot
-- and campaign totals on its first edit. Idempotent: a repaired row no longer matches.
UPDATE "production_planning_production_order_position_event"
SET "end_at" = "start_at" + make_interval(secs => "total_duration")
WHERE "status" = 'DONE'
  AND "start_at" IS NOT NULL
  AND "end_at" IS NOT NULL
  AND "total_duration" IS NOT NULL
  AND (
    abs(extract(epoch FROM ("end_at" - "start_at")) - "total_duration" - 3600) <= 1
    OR abs(extract(epoch FROM ("end_at" - "start_at")) - "total_duration" - 7200) <= 1
  );
