import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Category {
  id: number;
  slug: string;
  name_en: string;
  name_bn: string;
  icon: string;
  sort_order: number;
}

export interface District {
  id: number;
  name_en: string;
  name_bn: string;
}

export interface Area {
  id: number;
  district_id: number;
  name_en: string;
  name_bn: string;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category_id: number;
  district_id: number;
  area_id: number | null;
  seller_name: string;
  seller_phone: string;
  user_id: string;
  status: string;
  payment_txid: string | null;
  images: string[];
  created_at: string;
  categories?: { name_en: string; name_bn: string } | null;
  districts?: { name_en: string; name_bn: string } | null;
  areas?: { name_en: string; name_bn: string } | null;
}
