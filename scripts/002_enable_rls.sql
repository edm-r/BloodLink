-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blood_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can view and update their own profile
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Donor profiles: Donors can manage their own, medical can view available donors
CREATE POLICY "Donors can view their own profile"
  ON public.donor_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Medical can view available donors"
  ON public.donor_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'MEDICAL'
    ) AND is_available = true
  );

CREATE POLICY "Donors can update their own profile"
  ON public.donor_profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Donors can insert their own profile"
  ON public.donor_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Medical profiles: Medical can manage their own, admins can view all
CREATE POLICY "Medical can view their own profile"
  ON public.medical_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all medical profiles"
  ON public.medical_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  );

CREATE POLICY "Medical can update their own profile"
  ON public.medical_profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Medical can insert their own profile"
  ON public.medical_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update medical profiles"
  ON public.medical_profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  );

-- Blood requests: Medical can manage their own, donors can view pending/matched
CREATE POLICY "Medical can view their own requests"
  ON public.blood_requests FOR SELECT
  USING (
    medical_id IN (
      SELECT id FROM public.medical_profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Donors can view pending requests"
  ON public.blood_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'DONOR'
    ) AND status IN ('PENDING', 'MATCHED')
  );

CREATE POLICY "Medical can create requests"
  ON public.blood_requests FOR INSERT
  WITH CHECK (
    medical_id IN (
      SELECT id FROM public.medical_profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Medical can update their own requests"
  ON public.blood_requests FOR UPDATE
  USING (
    medical_id IN (
      SELECT id FROM public.medical_profiles WHERE id = auth.uid()
    )
  );

-- Matches: Both donor and medical can view their matches
CREATE POLICY "Donors can view their matches"
  ON public.matches FOR SELECT
  USING (donor_id = auth.uid());

CREATE POLICY "Medical can view matches for their requests"
  ON public.matches FOR SELECT
  USING (
    request_id IN (
      SELECT id FROM public.blood_requests
      WHERE medical_id = auth.uid()
    )
  );

CREATE POLICY "System can create matches"
  ON public.matches FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Donors and medical can update matches"
  ON public.matches FOR UPDATE
  USING (
    donor_id = auth.uid() OR
    request_id IN (
      SELECT id FROM public.blood_requests WHERE medical_id = auth.uid()
    )
  );

-- Messages: Users can view and send messages in their matches
CREATE POLICY "Users can view messages in their matches"
  ON public.messages FOR SELECT
  USING (
    match_id IN (
      SELECT id FROM public.matches
      WHERE donor_id = auth.uid() OR
      request_id IN (
        SELECT id FROM public.blood_requests WHERE medical_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can send messages in their matches"
  ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid() AND
    match_id IN (
      SELECT id FROM public.matches
      WHERE donor_id = auth.uid() OR
      request_id IN (
        SELECT id FROM public.blood_requests WHERE medical_id = auth.uid()
      )
    )
  );

-- Notifications: Users can view and manage their own notifications
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "System can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid());
