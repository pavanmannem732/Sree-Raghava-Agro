export type UserRole = "company_admin" | "dealer_owner" | "dealer_staff";

export interface AuthUser {
  id: string;
  full_name: string;
  mobile: string;
  role: UserRole;
  dealer_id: string | null;
  dealer_name: string | null;
  village?: string | null;
  mandal?: string | null;
  district?: string | null;
  gst_number?: string | null;
}

export interface Farmer {
  id: string;
  farmer_code: string;
  full_name: string;
  mobile: string;
  village: string;
  mandal: string;
  district: string;
  father_or_spouse_name?: string | null;
  land_acres?: number | null;
  primary_crops?: string | null;
  credit_limit: number;
  consent_obtained: boolean;
  is_registered_by_me?: boolean;
  total_outstanding?: number;
}

export interface CreditSale {
  id: string;
  transaction_code: string;
  farmer_id: string;
  dealer_id: string;
  invoice_number: string;
  sale_date: string;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  adjusted_amount: number;
  payment_status: "unpaid" | "part_paid" | "paid" | "overdue";
  notes?: string | null;
  farmer_code?: string;
  farmer_name?: string;
  farmer_mobile?: string;
  dealer_name?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category?: string | null;
  unit: string;
  default_price: number;
  is_active: boolean;
}

export interface Dealer {
  id: string;
  dealer_code: string;
  business_name: string;
  owner_name: string;
  mobile: string;
  village?: string | null;
  mandal?: string | null;
  district?: string | null;
  status: "pending" | "approved" | "suspended";
  default_credit_limit: number;
}

export interface AlertItem {
  id: string;
  farmer_id?: string | null;
  alert_type: string;
  severity: "info" | "warning" | "critical";
  message: string;
  is_read: boolean;
  created_at: string;
  farmer_name?: string;
  farmer_code?: string;
}
