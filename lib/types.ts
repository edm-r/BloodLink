export type BloodType = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"
export type UserRole = "DONOR" | "MEDICAL" | "ADMIN"
export type RequestStatus = "PENDING" | "MATCHED" | "COMPLETED" | "CANCELLED"
export type ValidationStatus = "PENDING" | "APPROVED" | "REJECTED"
export type UrgencyLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"

export interface Profile {
  id: string
  email: string
  role: UserRole
  full_name: string
  phone: string | null
  created_at: string
  updated_at: string
}

export interface DonorProfile {
  id: string
  blood_type: BloodType
  date_of_birth: string
  city: string
  address: string | null
  last_donation_date: string | null
  medical_conditions: string | null
  is_available: boolean
  donation_count: number
  created_at: string
  updated_at: string
}

export interface MedicalProfile {
  id: string
  establishment_name: string
  establishment_type: string
  license_number: string
  city: string
  address: string
  contact_person: string
  validation_status: ValidationStatus
  validated_at: string | null
  validated_by: string | null
  created_at: string
  updated_at: string
}

export interface BloodRequest {
  id: string
  medical_id: string
  blood_type: BloodType
  units_needed: number
  urgency: UrgencyLevel
  patient_name: string
  medical_reason: string
  needed_by: string
  status: RequestStatus
  created_at: string
  updated_at: string
}

export interface Match {
  id: string
  request_id: string
  donor_id: string
  status: RequestStatus
  donation_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  is_read: boolean
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: string
  related_id: string | null
  is_read: boolean
  created_at: string
}
