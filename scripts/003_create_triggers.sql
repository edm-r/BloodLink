-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_donor_profiles_updated_at
  BEFORE UPDATE ON public.donor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medical_profiles_updated_at
  BEFORE UPDATE ON public.medical_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_blood_requests_updated_at
  BEFORE UPDATE ON public.blood_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to create notification on new match
CREATE OR REPLACE FUNCTION notify_new_match()
RETURNS TRIGGER AS $$
BEGIN
  -- Notify donor
  INSERT INTO public.notifications (user_id, title, message, type, related_id)
  VALUES (
    NEW.donor_id,
    'Nouvelle correspondance!',
    'Vous avez été associé à une demande de sang.',
    'MATCH',
    NEW.id
  );
  
  -- Notify medical establishment
  INSERT INTO public.notifications (user_id, title, message, type, related_id)
  SELECT
    br.medical_id,
    'Donneur trouvé!',
    'Un donneur a été associé à votre demande.',
    'MATCH',
    NEW.id
  FROM public.blood_requests br
  WHERE br.id = NEW.request_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_match_created
  AFTER INSERT ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_match();

-- Function to notify on new message
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
BEGIN
  -- Notify the recipient (not the sender)
  INSERT INTO public.notifications (user_id, title, message, type, related_id)
  SELECT
    CASE
      WHEN m.donor_id = NEW.sender_id THEN br.medical_id
      ELSE m.donor_id
    END as recipient_id,
    'Nouveau message',
    'Vous avez reçu un nouveau message.',
    'MESSAGE',
    NEW.match_id
  FROM public.matches m
  JOIN public.blood_requests br ON br.id = m.request_id
  WHERE m.id = NEW.match_id
  AND NEW.sender_id != CASE
    WHEN m.donor_id = NEW.sender_id THEN br.medical_id
    ELSE m.donor_id
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_message_created
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_message();
