-- Create enum types for blood types and user roles
CREATE TYPE blood_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE user_role AS ENUM ('DONOR', 'MEDICAL', 'ADMIN');
CREATE TYPE request_status AS ENUM ('PENDING', 'MATCHED', 'COMPLETED', 'CANCELLED');
CREATE TYPE validation_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE urgency_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- Create profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role user_role NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create donor profiles table
CREATE TABLE IF NOT EXISTS public.donor_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  blood_type blood_type NOT NULL,
  date_of_birth DATE NOT NULL,
  city TEXT NOT NULL,
  address TEXT,
  last_donation_date DATE,
  medical_conditions TEXT,
  is_available BOOLEAN DEFAULT true,
  donation_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create medical establishment profiles table
CREATE TABLE IF NOT EXISTS public.medical_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  establishment_name TEXT NOT NULL,
  establishment_type TEXT NOT NULL,
  license_number TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  validation_status validation_status DEFAULT 'PENDING',
  validated_at TIMESTAMPTZ,
  validated_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create blood requests table
CREATE TABLE IF NOT EXISTS public.blood_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medical_id UUID NOT NULL REFERENCES public.medical_profiles(id) ON DELETE CASCADE,
  blood_type blood_type NOT NULL,
  units_needed INTEGER NOT NULL,
  urgency urgency_level NOT NULL,
  patient_name TEXT NOT NULL,
  medical_reason TEXT NOT NULL,
  needed_by TIMESTAMPTZ NOT NULL,
  status request_status DEFAULT 'PENDING',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create matches table (links donors to requests)
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES public.blood_requests(id) ON DELETE CASCADE,
  donor_id UUID NOT NULL REFERENCES public.donor_profiles(id) ON DELETE CASCADE,
  status request_status DEFAULT 'MATCHED',
  donation_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create messages table for donor-medical communication
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  related_id UUID,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_donor_blood_type ON public.donor_profiles(blood_type);
CREATE INDEX idx_donor_available ON public.donor_profiles(is_available);
CREATE INDEX idx_donor_city ON public.donor_profiles(city);
CREATE INDEX idx_medical_validation ON public.medical_profiles(validation_status);
CREATE INDEX idx_blood_requests_status ON public.blood_requests(status);
CREATE INDEX idx_blood_requests_urgency ON public.blood_requests(urgency);
CREATE INDEX idx_matches_donor ON public.matches(donor_id);
CREATE INDEX idx_matches_request ON public.matches(request_id);
CREATE INDEX idx_messages_match ON public.messages(match_id);
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
