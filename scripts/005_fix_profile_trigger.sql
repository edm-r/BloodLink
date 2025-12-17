-- Drop the existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Recreate function to properly read role from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role text;
BEGIN
  -- Get role from metadata, default to DONOR if not provided
  user_role := COALESCE(NEW.raw_user_meta_data->>'role', 'DONOR');
  
  -- Create a basic profile entry when a new user signs up
  INSERT INTO public.profiles (id, email, role, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    user_role::user_role, -- Cast to enum type
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User')
  )
  ON CONFLICT (id) DO NOTHING;
  
  -- If role is DONOR, create an empty donor_profile
  IF user_role = 'DONOR' THEN
    INSERT INTO public.donor_profiles (
      id,
      blood_type,
      date_of_birth,
      city,
      is_available
    ) VALUES (
      NEW.id,
      'O+'::blood_type, -- Temporary placeholder
      CURRENT_DATE - INTERVAL '25 years', -- Temporary placeholder
      'Unknown', -- Will be updated in onboarding
      false
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
  
  -- If role is MEDICAL, create an empty medical_profile
  IF user_role = 'MEDICAL' THEN
    INSERT INTO public.medical_profiles (
      id,
      establishment_name,
      establishment_type,
      city,
      is_validated
    ) VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'establishment_name', 'Pending'), -- Will be updated in onboarding
      'HOSPITAL'::establishment_type, -- Temporary placeholder
      'Unknown', -- Will be updated in onboarding
      false
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the user creation
    RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
