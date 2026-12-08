import { useEffect, useState } from "react";

export interface DashboardStats {
    county: {
        population: string;
        area: string;
        wards: number;
        facilities: number;
    };
    dashboard: {
        active_cases: { value: number; trend: string; trend_up: boolean };
        survivors_helped: { value: number; trend: string; trend_up: boolean };
        partner_agencies: { value: number; trend: string; trend_up: boolean };
        response_time: { value: string; trend: string; trend_up: boolean; raw_minutes: number | null };
    };
    monthly: {
        label: string;
        resolved: number;
        goal: number;
        percent: number;
    };
    meta: {
        generated_at: string;
        scope: "county" | "partner";
    };
}

export function useDashboardStats() {
    const [data, setData] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        fetch("/api/dashboard/stats", {
            headers: { Accept: "application/json" },
            signal: controller.signal,
            credentials: "include",
        })
            .then((r) => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.json();
            })
            .then(setData)
            .catch((e) => {
                if (e.name !== "AbortError") setError(e.message);
            })
            .finally(() => setLoading(false));

        return () => controller.abort();
    }, []);

    return { data, loading, error };
}