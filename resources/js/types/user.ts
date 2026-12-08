// resources/js/types/user.ts

import type { DataTableFilters, Paginator } from "@/types";
import type { Lookup, Ref } from "./partner";

// Re-export the shared primitives so callers can do:
//   import type { Lookup, LookupWithParent, UserRow } from "@/types/user";
// without hunting for the canonical home. The barrel (index.ts) will still
// see exactly ONE `Lookup` because partner.ts is the only declaration.
export type { Lookup, Ref };

/** Lookup that carries a parent FK — used for cascading selects. */
export interface LookupWithParent extends Lookup {
    county_id: number;
}

// ------------------------------------------------------------------
//  User (response shape)
// ------------------------------------------------------------------

export interface UserRow {
    id: number;
    name: string;
    email: string;
    phone: string;
    avatar_url: string;
    badge_number: string | null;
    is_active: boolean;
    last_login_at: string | null;
    email_verified_at: string | null;
    created_at: string | null;
    deleted_at: string | null;

    // Relations (present when loaded via `whenLoaded`)
    county: Ref | null;
    sub_county: Ref | null;
    ward: Ref | null;
    village: Ref | null;
    partner: Ref | null;

    roles: Ref[];
}

// ------------------------------------------------------------------
//  Filters
// ------------------------------------------------------------------

export interface UserFilters extends DataTableFilters {
    search: string;
    county_id: string;
    sub_county_id: string;
    ward_id: string;
    village_id: string;
    partner_id: string;
    role: string;
    is_active: string;
    trashed: string;
    sort: string;
    dir: "asc" | "desc";
    per_page: number;
}

// ------------------------------------------------------------------
//  Form payload
// ------------------------------------------------------------------

export interface UserFormData {
    name: string;
    email: string;
    phone: string;
    password: string;
    password_confirmation: string;
    roles: string[];
    county_id: number | "";
    sub_county_id: number | "";
    ward_id: number | "";
    village_id: number | "";
    partner_id: number | "";
    badge_number: string;
    is_active: boolean;
}

// ------------------------------------------------------------------
//  Page props
// ------------------------------------------------------------------

export interface UsersIndexProps {
    users: Paginator<UserRow>;
    filters: UserFilters;
    lookups: {
        counties: Ref[];
        partners: Ref[];
        roles: string[];
    };
    can: {
        create: boolean;
        manage: boolean;
    };
}

export interface UsersCreateProps {
    lookups: {
        counties: Ref[];
        subCounties: LookupWithParent[];
        partners: Ref[];
        roles: string[];
    };
    can: {
        create: boolean;
    };
}

export interface UsersEditProps {
    user: UserRow;
    lookups: UsersCreateProps["lookups"];
    can: {
        update: boolean;
        delete: boolean;
    };
}