/**
 * The slice of the API's types the booking screens read. The product's own types file covers the whole platform; these are only
 * the fields this feature touches.
 */
export interface User {
  id: number;
  username: string;
  display_name: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  location?: string | null;
  isVerified?: boolean;
  identity_verified?: boolean;
  rating?: { rate?: number | string | null; reviews_count?: number | null } | null;
}

export interface Skill {
  id?: number;
  name: string;
}

export interface Service {
  id: number | null;
  slug: string;
  title: string;
  description: string;
  type: "fixed" | "hourly";
  price: number | string;
  hourly_rate?: number | string | null;
  /** "<number> <unit>", e.g. "2 Hours". */
  duration?: string | null;
  thumbnail?: string;
  skills?: Skill[];
  owner?: User;
}

export interface Wallet {
  id: string;
  user_id: number;
  withdrawable_balance: string;
  escrow_balance: string;
  total_balance: string | null;
}

export interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: { first: string | null; last: string | null; next: string | null; prev: string | null };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    links: PaginationLink[];
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
}
