-- A review's score must fit its outlet's scale (e.g. no 8 for an outlet scoring out of 5).
CREATE FUNCTION check_review_score_within_scale() RETURNS trigger AS $$
DECLARE
  max_score smallint;
BEGIN
  SELECT scale_max INTO max_score FROM outlets WHERE id = NEW.outlet_id;
  IF NEW.score > max_score THEN
    RAISE EXCEPTION 'Score % exceeds the scale of outlet % (max %)', NEW.score, NEW.outlet_id, max_score;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER reviews_score_within_scale
  BEFORE INSERT OR UPDATE OF score, outlet_id ON reviews
  FOR EACH ROW EXECUTE FUNCTION check_review_score_within_scale();
