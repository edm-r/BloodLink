-- Function to update request status when a match is created
CREATE OR REPLACE FUNCTION update_request_status_on_match()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the status of the related blood request to MATCHED
  UPDATE public.blood_requests
  SET status = 'MATCHED',
      updated_at = NOW()
  WHERE id = NEW.request_id
  AND status = 'PENDING';
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER on_match_created_update_status
  AFTER INSERT ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION update_request_status_on_match();
