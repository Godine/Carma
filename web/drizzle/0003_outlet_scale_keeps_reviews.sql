-- Lowering an outlet's scale must not leave its existing reviews above the new maximum.
CREATE FUNCTION check_outlet_scale_keeps_reviews() RETURNS trigger AS $$
DECLARE
  worst numeric;
BEGIN
  SELECT max(score) INTO worst FROM reviews WHERE outlet_id = NEW.id;
  IF worst IS NOT NULL AND worst > NEW.scale_max THEN
    RAISE EXCEPTION 'Outlet % already has a score of %, above the new scale max %', NEW.id, worst, NEW.scale_max;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER outlets_scale_keeps_reviews
  BEFORE UPDATE OF scale_max ON outlets
  FOR EACH ROW EXECUTE FUNCTION check_outlet_scale_keeps_reviews();
