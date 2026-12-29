import { Link, useForm } from "@inertiajs/react";
import {
    AlertCircle,
    Check,
    ChevronRight,
    FileText,
    Info,
    Lock,
    MapPin,
    ShieldAlert,
    ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import CustomReactSelect from "@/components/custom-react-select";
import { FormFooter } from "./components/form-footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import {
    subCountiesOf,
    useAppData,
    villagesOf,
    wardsOf,
} from "@/hooks/use-app-data";
import { cn } from "@/lib/utils";

import type { GbvCase, GbvCaseFormData, GbvCasesLookups } from "@/types";

// ---------- Props ----------

export interface GbvCaseFormProps {
    case?: GbvCase;
    lookups: GbvCasesLookups;
    mode: "create" | "edit";
    submitUrl: string;
}

// ---------- Constants ----------

type TabKey = "incident" | "location" | "response" | "workflow" | "privacy";

const TABS: {
    key: TabKey;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    {
        key: "incident",
        label: "Incident",
        description: "What happened and when",
        icon: FileText,
    },
    {
        key: "location",
        label: "Location",
        description: "Where the incident occurred",
        icon: MapPin,
    },
    {
        key: "response",
        label: "Response",
        description: "Police & medical response",
        icon: ShieldAlert,
    },
    {
        key: "workflow",
        label: "Workflow",
        description: "Status, priority, confidentiality",
        icon: Check,
    },
    {
        key: "privacy",
        label: "Privacy",
        description: "Sensitivity & consent",
        icon: ShieldCheck,
    },
];

// ---------- Helpers ----------

function defaultsFrom(c?: GbvCase): GbvCaseFormData {
    return {
        survivor_id: c?.survivor?.id ?? "",
        partner_id: c?.partner?.id ?? "",
        county_id: c?.county?.id ?? "",
        sub_county_id: c?.sub_county?.id ?? "",
        ward_id: c?.ward?.id ?? "",
        village_id: c?.village?.id ?? "",
        primary_officer_id: c?.primary_officer?.id ?? "",
        case_number: c?.case_number ?? "",
        incident_number: c?.incident_number ?? "",
        incident_type_id: c?.incident_type?.id ?? "",
        incident_type_other: c?.incident_type_other ?? "",
        incident_date: c?.incident_date ?? "",
        incident_time: c?.incident_time ?? "",
        incident_location: c?.incident_location ?? "",
        description: c?.description ?? "",
        reported_to_police: c?.reported_to_police ?? false,
        police_station: c?.police_station ?? "",
        ob_number: c?.ob_number ?? "",
        medical_attention: c?.medical_attention ?? false,
        health_facility: c?.health_facility ?? "",
        case_status_id: c?.status?.id ?? "",
        priority_level_id: c?.priority?.id ?? "",
        confidentiality_level_id: c?.confidentiality?.id ?? "",
        is_sensitive: c?.is_sensitive ?? false,
        consent_obtained: c?.consent_obtained ?? false,
        consent_details: c?.consent_details ?? "",
    };
}

// ---------- Subcomponents ----------

function SectionHeader({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    description?: string;
}) {
    return (
        <div className="flex items-start gap-3 border-b border-border/60 pb-4">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                    {title}
                </h3>
                {description && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
        </div>
    );
}

function Field({
    label,
    htmlFor,
    error,
    required,
    className,
    children,
    hint,
    optional,
}: {
    label: string;
    htmlFor?: string;
    error?: string;
    required?: boolean;
    className?: string;
    children: React.ReactNode;
    hint?: React.ReactNode;
    optional?: boolean;
}) {
    return (
        <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
            <div className="flex items-baseline justify-between gap-2">
                <Label
                    htmlFor={htmlFor}
                    className="text-xs font-medium text-foreground"
                >
                    {label}
                    {required && (
                        <span
                            aria-hidden
                            className="ml-1 inline-block h-1 w-1 rounded-full bg-rose-500 align-middle"
                        />
                    )}
                </Label>
                {optional && (
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                        Optional
                    </span>
                )}
            </div>
            <div
                className={cn(
                    "min-w-0 [&_[data-slot=input]]:h-9 [&_[data-slot=input]]:w-full",
                    error &&
                        "[&_[data-slot=input]]:border-rose-400 [&_[data-slot=input]]:focus-visible:ring-rose-300 [&_[data-slot=textarea]]:border-rose-400",
                )}
            >
                {children}
            </div>
            {hint && !error && (
                <p className="text-[11px] text-muted-foreground">{hint}</p>
            )}
            {error && (
                <p
                    role="alert"
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600"
                >
                    <Info className="h-3 w-3 shrink-0" />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}

function LabelSelect({
    value,
    onChange,
    options,
    placeholder,
    id,
    invalid,
    disabled,
    emptyText = "No options available",
}: {
    value: number | string;
    onChange: (v: number | "") => void;
    options: { id: number; name: string }[];
    placeholder: string;
    id?: string;
    invalid?: boolean;
    disabled?: boolean;
    emptyText?: string;
}) {
    return (
        <Select
            value={value === "" ? "" : String(value)}
            onValueChange={(v) => onChange(v === "" ? "" : Number(v))}
            disabled={disabled}
        >
            <SelectTrigger
                id={id}
                aria-invalid={invalid || undefined}
                className={cn(
                    "h-9 w-full min-w-0 bg-background [&>span]:min-w-0 [&>span]:truncate",
                    invalid && "border-rose-400",
                )}
            >
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent
                position="popper"
                sideOffset={6}
                className="max-h-72 max-w-[calc(100vw-2rem)] space-y-1 p-1.5"
            >
                {options.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                        {emptyText}
                    </div>
                ) : (
                    options.map((o) => (
                        <SelectItem
                            key={o.id}
                            value={String(o.id)}
                            className="rounded-lg py-2 leading-snug"
                        >
                            {o.name}
                        </SelectItem>
                    ))
                )}
            </SelectContent>
        </Select>
    );
}

function FormCard({
    children,
    columns = 3,
    className,
}: {
    children: React.ReactNode;
    columns?: 1 | 2 | 3;
    className?: string;
}) {
    const colClass =
        columns === 1
            ? "grid-cols-1"
            : columns === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3";

    return (
        <Card
            className={cn(
                "w-full min-w-0 rounded-2xl border-border/80 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]",
                className,
            )}
        >
            <CardContent
                className={cn(
                    "grid w-full min-w-0 gap-4 p-4 sm:gap-5 sm:p-6",
                    colClass,
                )}
            >
                {children}
            </CardContent>
        </Card>
    );
}

function SummaryRow({
    label,
    value,
}: {
    label: string;
    value: React.ReactNode;
}) {
    return (
        <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {label}
            </span>
            <span className="min-w-0 break-words text-xs font-medium text-foreground">
                {value}
            </span>
        </div>
    );
}

function TabNav({
    active,
    onSelect,
    errorMap,
    completedMap,
}: {
    active: TabKey;
    onSelect: (t: TabKey) => void;
    errorMap: Record<TabKey, boolean>;
    completedMap: Record<TabKey, boolean>;
}) {
    const navRef = useRef<HTMLElement>(null);
    const activeBtnRef = useRef<HTMLButtonElement>(null);

    const activeIndex = Math.max(
        0,
        TABS.findIndex((t) => t.key === active),
    );
    const activeTab = TABS[activeIndex];
    const progressPercent = ((activeIndex + 1) / TABS.length) * 100;

    useEffect(() => {
        const nav = navRef.current;
        const btn = activeBtnRef.current;
        if (!nav || !btn || nav.scrollWidth <= nav.clientWidth) return;

        const targetLeft =
            btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2;
        nav.scrollTo({
            left: Math.max(0, targetLeft),
            behavior: "smooth",
        });
    }, [active]);

    return (
        <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-1.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)] backdrop-blur-sm lg:overflow-visible lg:p-2">
            {/* Compact mobile step header & progress bar */}
            <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2 px-2 pt-1 lg:hidden">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-muted px-1.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {activeIndex + 1}/{TABS.length}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                        {activeTab.description}
                    </span>
                </div>
                <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
                    {Math.round(progressPercent)}%
                </span>
            </div>

            <div className="mx-2 mb-2 h-1 overflow-hidden rounded-full bg-muted lg:hidden">
                <div
                    className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                    style={{ width: `${progressPercent}%` }}
                />
            </div>

            {/* Desktop inspector header */}
            <div className="hidden items-center justify-between px-2.5 pb-2 pt-1 lg:flex">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Sections
                </span>
                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                    {activeIndex + 1} of {TABS.length}
                </span>
            </div>

            <nav
                ref={navRef}
                aria-label="Form sections"
                className="relative flex w-0 min-w-full snap-x snap-mandatory gap-1 overflow-x-auto pb-0.5 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:w-full lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
            >
                {TABS.map((t, i) => {
                    const isActive = active === t.key;
                    const hasError = errorMap[t.key];
                    const isCompleted = completedMap[t.key] && !hasError;
                    const Icon = t.icon;

                    return (
                        <button
                            key={t.key}
                            ref={isActive ? activeBtnRef : undefined}
                            type="button"
                            onClick={() => onSelect(t.key)}
                            aria-current={isActive ? "step" : undefined}
                            className={cn(
                                "group relative flex shrink-0 snap-start items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition-all duration-150",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                                "lg:w-full lg:gap-3 lg:px-3 lg:py-2.5",
                                isActive
                                    ? "bg-muted/80 text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))] dark:bg-muted/60"
                                    : hasError
                                      ? "text-rose-600 hover:bg-rose-500/5 dark:text-rose-400"
                                      : "text-muted-foreground hover:bg-muted/45 hover:text-foreground",
                            )}
                        >
                            {isActive && (
                                <span
                                    aria-hidden="true"
                                    className="hidden lg:absolute lg:bottom-2.5 lg:left-0 lg:top-2.5 lg:block lg:w-[3px] lg:rounded-r-full lg:bg-primary"
                                />
                            )}

                            <span
                                className={cn(
                                    "relative flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold transition-colors lg:h-8 lg:w-8",
                                    hasError
                                        ? "border-rose-300/80 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-400"
                                        : isActive
                                          ? "border-primary/25 bg-primary text-primary-foreground shadow-sm"
                                          : isCompleted
                                            ? "border-emerald-300/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-400"
                                            : "border-border/70 bg-background text-muted-foreground group-hover:border-border group-hover:text-foreground",
                                )}
                            >
                                {hasError ? (
                                    <AlertCircle className="h-3.5 w-3.5" />
                                ) : isCompleted && !isActive ? (
                                    <Check className="h-3.5 w-3.5" />
                                ) : (
                                    <Icon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                                )}
                            </span>

                            <span className="flex min-w-0 flex-1 flex-col">
                                <span className="flex items-center gap-1.5">
                                    <span className="hidden text-[10px] font-semibold tabular-nums text-muted-foreground/70 lg:inline">
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <span
                                        className={cn(
                                            "whitespace-nowrap text-xs tracking-tight lg:truncate lg:text-[13px]",
                                            isActive
                                                ? "font-semibold text-foreground"
                                                : "font-medium",
                                        )}
                                    >
                                        {t.label}
                                    </span>
                                </span>
                                <span className="hidden truncate text-[11px] leading-tight text-muted-foreground lg:block">
                                    {t.description}
                                </span>
                            </span>

                            {hasError ? (
                                <span
                                    aria-label="Has errors"
                                    className="h-2 w-2 shrink-0 rounded-full bg-rose-500 ring-4 ring-rose-500/15"
                                />
                            ) : (
                                <ChevronRight
                                    className={cn(
                                        "hidden h-3.5 w-3.5 shrink-0 transition-all lg:block",
                                        isActive
                                            ? "translate-x-0 text-foreground/70 opacity-100"
                                            : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60",
                                    )}
                                />
                            )}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}

// ---------- Component ----------

export function GbvCaseForm({
    case: gbvCase,
    lookups,
    mode,
    submitUrl,
}: GbvCaseFormProps) {
    const form = useForm<GbvCaseFormData>(defaultsFrom(gbvCase));
    const { data, setData, post, put, processing, errors } = form;

    const { counties, subCounties, wards, villages } = useAppData();

    const isEdit = mode === "edit";
    const [tab, setTab] = useState<TabKey>("incident");

    const tabIndex = TABS.findIndex((t) => t.key === tab);
    const isFirst = tabIndex === 0;
    const isLast = tabIndex === TABS.length - 1;

    // ---- Cascading location ----
    const subCountyOptions = useMemo(
        () => subCountiesOf(subCounties, Number(data.county_id) || null),
        [subCounties, data.county_id],
    );
    const wardOptions = useMemo(
        () => wardsOf(wards, Number(data.sub_county_id) || null),
        [wards, data.sub_county_id],
    );
    const villageOptions = useMemo(
        () => villagesOf(villages, Number(data.ward_id) || null),
        [villages, data.ward_id],
    );

    const onCountyChange = useCallback(
        (v: number | "") =>
            setData((prev) => ({
                ...prev,
                county_id: v,
                sub_county_id: "",
                ward_id: "",
                village_id: "",
            })),
        [setData],
    );
    const onSubCountyChange = useCallback(
        (v: number | "") =>
            setData((prev) => ({
                ...prev,
                sub_county_id: v,
                ward_id: "",
                village_id: "",
            })),
        [setData],
    );
    const onWardChange = useCallback(
        (v: number | "") =>
            setData((prev) => ({
                ...prev,
                ward_id: v,
                village_id: "",
            })),
        [setData],
    );

    // ---- Error & completion → tab mapping ----
    const errorMap = useMemo<Record<TabKey, boolean>>(() => {
        const keys = (obj: Record<string, unknown>) => Object.keys(obj);
        const has = (fields: string[]) =>
            fields.some((f) =>
                keys(errors as Record<string, unknown>).includes(f),
            );

        return {
            incident: has([
                "survivor_id",
                "incident_type_id",
                "incident_type_other",
                "incident_date",
                "incident_time",
                "description",
            ]),
            location: has([
                "county_id",
                "sub_county_id",
                "ward_id",
                "village_id",
                "incident_location",
            ]),
            response: has([
                "reported_to_police",
                "police_station",
                "ob_number",
                "medical_attention",
                "health_facility",
            ]),
            workflow: has([
                "case_status_id",
                "priority_level_id",
                "confidentiality_level_id",
                "primary_officer_id",
            ]),
            privacy: has([
                "is_sensitive",
                "consent_obtained",
                "consent_details",
            ]),
        };
    }, [errors]);

    const completedMap = useMemo<Record<TabKey, boolean>>(
        () => ({
            incident: Boolean(
                data.survivor_id &&
                data.incident_type_id &&
                data.incident_date &&
                data.description.trim(),
            ),
            location: Boolean(data.county_id),
            response: Boolean(
                (data.reported_to_police || data.medical_attention) &&
                (!data.reported_to_police || data.police_station.trim()) &&
                (!data.medical_attention || data.health_facility.trim()),
            ),
            workflow: Boolean(
                data.case_status_id &&
                data.priority_level_id &&
                data.confidentiality_level_id,
            ),
            privacy: Boolean(
                data.is_sensitive ||
                (data.consent_obtained && data.consent_details.trim()),
            ),
        }),
        [data],
    );

    const submittedOnce = useRef(false);
    useEffect(() => {
        if (!submittedOnce.current || processing) return;
        const firstErrorTab = TABS.find((t) => errorMap[t.key]);
        if (firstErrorTab) setTab(firstErrorTab.key);
    }, [errorMap, processing]);

    const goNext = useCallback(() => {
        if (!isLast) setTab(TABS[tabIndex + 1].key);
    }, [isLast, tabIndex]);

    const goPrev = useCallback(() => {
        if (!isFirst) setTab(TABS[tabIndex - 1].key);
    }, [isFirst, tabIndex]);

    /**
     * ONLY the explicit submit button (via FormFooter's onSubmit) calls this.
     * Never invoked by Enter key, Next, or Previous.
     */
    const handleSubmit = useCallback(() => {
        submittedOnce.current = true;

        if (isEdit && gbvCase) {
            put(submitUrl, { preserveScroll: true });
        } else {
            post(submitUrl, { preserveScroll: true });
        }
    }, [isEdit, gbvCase, put, post, submitUrl]);

    // ---------- Typed setters ----------
    const setStr =
        <
            K extends
                | "case_number"
                | "incident_number"
                | "incident_type_other"
                | "incident_date"
                | "incident_time"
                | "incident_location"
                | "description"
                | "police_station"
                | "ob_number"
                | "health_facility"
                | "consent_details",
        >(
            key: K,
        ) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setData(key as never, e.target.value as never);

    const setNum =
        <
            K extends
                | "survivor_id"
                | "incident_type_id"
                | "primary_officer_id"
                | "case_status_id"
                | "priority_level_id"
                | "confidentiality_level_id",
        >(
            key: K,
        ) =>
        (v: number | "") =>
            setData(key as never, v as never);

    const incidentTypeOptions = useMemo(
        () =>
            lookups.incidentTypes.map((t) => ({
                id: t.id,
                name: t.name,
            })),
        [lookups.incidentTypes],
    );
    const statusOptions = useMemo(
        () => lookups.caseStatuses.map((t) => ({ id: t.id, name: t.name })),
        [lookups.caseStatuses],
    );
    const priorityOptions = useMemo(
        () => lookups.priorityLevels.map((t) => ({ id: t.id, name: t.name })),
        [lookups.priorityLevels],
    );
    const confidentialityOptions = useMemo(
        () =>
            lookups.confidentialityLevels.map((t) => ({
                id: t.id,
                name: t.name,
            })),
        [lookups.confidentialityLevels],
    );

    const survivorSelectOptions = useMemo(
        () =>
            (lookups.survivors ?? []).map((s) => ({
                value: String(s.id),
                label: s.label,
            })),
        [lookups.survivors],
    );

    const selectedSurvivorLabel =
        survivorSelectOptions.find((s) => s.value === String(data.survivor_id))
            ?.label ?? "";

    const selectedIncidentLabel =
        incidentTypeOptions.find(
            (t) => String(t.id) === String(data.incident_type_id),
        )?.name ?? "";

    const selectedStatusLabel =
        statusOptions.find((s) => String(s.id) === String(data.case_status_id))
            ?.name ?? "";

    const selectedPriorityLabel =
        priorityOptions.find(
            (p) => String(p.id) === String(data.priority_level_id),
        )?.name ?? "";

    const asideInspector = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Case summary
                </span>
                <div className="flex items-center gap-1">
                    {data.is_sensitive && (
                        <Badge
                            variant="destructive"
                            className="h-5 px-1.5 text-[10px]"
                        >
                            Sensitive
                        </Badge>
                    )}
                    {selectedPriorityLabel && (
                        <Badge
                            variant="outline"
                            className="h-5 px-1.5 text-[10px]"
                        >
                            {selectedPriorityLabel}
                        </Badge>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <SummaryRow
                    label="Survivor"
                    value={
                        selectedSurvivorLabel || (
                            <span className="text-muted-foreground">
                                Not selected
                            </span>
                        )
                    }
                />

                <SummaryRow
                    label="Incident"
                    value={
                        selectedIncidentLabel ? (
                            <span>
                                {selectedIncidentLabel}
                                {data.incident_date && (
                                    <span className="ml-1 font-normal tabular-nums text-muted-foreground">
                                        ({data.incident_date})
                                    </span>
                                )}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">—</span>
                        )
                    }
                />

                <SummaryRow
                    label="Status"
                    value={
                        selectedStatusLabel || (
                            <span className="text-muted-foreground">—</span>
                        )
                    }
                />
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/35 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                <p className="flex items-start gap-1.5">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/70" />
                    <span>
                        Sensitive cases restrict visibility to the primary
                        officer and partner.
                    </span>
                </p>
            </div>
        </div>
    );

    return (
        <form
            // Block implicit submit (Enter key). Only the explicit submit
            // button in FormFooter triggers a save.
            onSubmit={(e) => e.preventDefault()}
            className="grid w-full min-w-0 max-w-full grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[288px_minmax(0,1fr)] xl:gap-8"
        >
            <aside className="flex w-full min-w-0 max-w-full flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
                <TabNav
                    active={tab}
                    onSelect={setTab}
                    errorMap={errorMap}
                    completedMap={completedMap}
                />
                <div className="hidden min-w-0 lg:block">{asideInspector}</div>
            </aside>

            <div className="flex w-full min-w-0 max-w-full flex-col gap-5">
                {/* INCIDENT */}
                {tab === "incident" && (
                    <FormCard columns={3}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={FileText}
                                title="Incident details"
                                description="Capture what happened, when, and who is involved"
                            />
                        </div>

                        <div className="min-w-0 sm:col-span-2">
                            <Field
                                label="Survivor"
                                htmlFor="survivor_id"
                                error={errors.survivor_id}
                                required
                                hint={
                                    survivorSelectOptions.length === 0
                                        ? "No survivors found. Register one first, then come back."
                                        : "Search by name or code"
                                }
                            >
                                <div className="w-full min-w-0">
                                    <CustomReactSelect
                                        id="survivor_id"
                                        value={
                                            data.survivor_id === ""
                                                ? ""
                                                : String(data.survivor_id)
                                        }
                                        onChange={(v) =>
                                            setData(
                                                "survivor_id",
                                                v === "" ? "" : Number(v),
                                            )
                                        }
                                        options={survivorSelectOptions}
                                        placeholder={
                                            survivorSelectOptions.length
                                                ? "Select survivor"
                                                : "No survivors visible to you"
                                        }
                                        isDisabled={
                                            processing ||
                                            isEdit ||
                                            survivorSelectOptions.length === 0
                                        }
                                        isClearable={false}
                                    />
                                </div>
                                {survivorSelectOptions.length === 0 && (
                                    <Link
                                        href="/survivors/create"
                                        className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                                    >
                                        Register a survivor →
                                    </Link>
                                )}
                            </Field>
                        </div>

                        <Field
                            label="Incident type"
                            htmlFor="incident_type_id"
                            error={errors.incident_type_id}
                            required
                        >
                            <LabelSelect
                                id="incident_type_id"
                                value={data.incident_type_id}
                                onChange={setNum("incident_type_id")}
                                options={incidentTypeOptions}
                                placeholder="Select incident type"
                                invalid={!!errors.incident_type_id}
                            />
                        </Field>

                        <Field
                            label="Other incident type"
                            htmlFor="incident_type_other"
                            error={errors.incident_type_other}
                            optional
                        >
                            <Input
                                id="incident_type_other"
                                value={data.incident_type_other}
                                onChange={setStr("incident_type_other")}
                                disabled={processing}
                                aria-invalid={!!errors.incident_type_other}
                                placeholder="If not listed above"
                            />
                        </Field>

                        <Field
                            label="Incident date"
                            htmlFor="incident_date"
                            error={errors.incident_date}
                            required
                        >
                            <Input
                                id="incident_date"
                                type="date"
                                value={data.incident_date}
                                onChange={setStr("incident_date")}
                                disabled={processing}
                                aria-invalid={!!errors.incident_date}
                            />
                        </Field>

                        <Field
                            label="Incident time"
                            htmlFor="incident_time"
                            error={errors.incident_time}
                            optional
                        >
                            <Input
                                id="incident_time"
                                type="time"
                                value={data.incident_time}
                                onChange={setStr("incident_time")}
                                disabled={processing}
                                aria-invalid={!!errors.incident_time}
                            />
                        </Field>

                        <Field
                            label="Description"
                            htmlFor="description"
                            error={errors.description}
                            required
                            className="col-span-full"
                        >
                            <Textarea
                                id="description"
                                rows={5}
                                value={data.description}
                                onChange={setStr("description")}
                                disabled={processing}
                                aria-invalid={!!errors.description}
                                placeholder="Narrative of what happened…"
                                className="w-full"
                            />
                        </Field>
                    </FormCard>
                )}

                {/* LOCATION */}
                {tab === "location" && (
                    <FormCard columns={3}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={MapPin}
                                title="Incident location"
                                description="Where the incident occurred"
                            />
                        </div>

                        <Field
                            label="County"
                            htmlFor="county_id"
                            error={errors.county_id}
                        >
                            <LabelSelect
                                id="county_id"
                                value={data.county_id}
                                onChange={onCountyChange}
                                options={counties}
                                placeholder="Select county"
                                invalid={!!errors.county_id}
                            />
                        </Field>

                        <Field
                            label="Sub-county"
                            htmlFor="sub_county_id"
                            error={errors.sub_county_id}
                        >
                            <LabelSelect
                                id="sub_county_id"
                                value={data.sub_county_id}
                                onChange={onSubCountyChange}
                                options={subCountyOptions}
                                placeholder={
                                    data.county_id
                                        ? "Select sub-county"
                                        : "Select a county first"
                                }
                                disabled={
                                    processing ||
                                    !data.county_id ||
                                    subCountyOptions.length === 0
                                }
                                invalid={!!errors.sub_county_id}
                            />
                        </Field>

                        <Field
                            label="Ward"
                            htmlFor="ward_id"
                            error={errors.ward_id}
                        >
                            <LabelSelect
                                id="ward_id"
                                value={data.ward_id}
                                onChange={onWardChange}
                                options={wardOptions}
                                placeholder={
                                    data.sub_county_id
                                        ? "Select ward"
                                        : "Select a sub-county first"
                                }
                                disabled={
                                    processing ||
                                    !data.sub_county_id ||
                                    wardOptions.length === 0
                                }
                                invalid={!!errors.ward_id}
                            />
                        </Field>

                        <Field
                            label="Village"
                            htmlFor="village_id"
                            error={errors.village_id}
                        >
                            <LabelSelect
                                id="village_id"
                                value={data.village_id}
                                onChange={(v) =>
                                    setData("village_id", v as never)
                                }
                                options={villageOptions}
                                placeholder={
                                    data.ward_id
                                        ? "Select village"
                                        : "Select a ward first"
                                }
                                disabled={
                                    processing ||
                                    !data.ward_id ||
                                    villageOptions.length === 0
                                }
                                invalid={!!errors.village_id}
                            />
                        </Field>

                        <Field
                            label="Location description"
                            htmlFor="incident_location"
                            error={errors.incident_location}
                            className="xl:col-span-2"
                            optional
                        >
                            <Input
                                id="incident_location"
                                value={data.incident_location}
                                onChange={setStr("incident_location")}
                                disabled={processing}
                                aria-invalid={!!errors.incident_location}
                                placeholder="e.g. near the market"
                            />
                        </Field>
                    </FormCard>
                )}

                {/* RESPONSE */}
                {tab === "response" && (
                    <FormCard columns={2}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={ShieldAlert}
                                title="Police & medical response"
                                description="Track external interventions for this case"
                            />
                        </div>

                        <div className="col-span-full">
                            <label
                                htmlFor="reported_to_police"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.reported_to_police
                                        ? "border-sky-300 bg-sky-50 dark:border-sky-900/50 dark:bg-sky-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="reported_to_police"
                                    checked={data.reported_to_police}
                                    onCheckedChange={(c) =>
                                        setData(
                                            "reported_to_police",
                                            Boolean(c),
                                        )
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Reported to police
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Survivor has filed or is filing a report
                                    </p>
                                </div>
                            </label>
                        </div>

                        {data.reported_to_police && (
                            <>
                                <Field
                                    label="Police station"
                                    htmlFor="police_station"
                                    error={errors.police_station}
                                    required
                                >
                                    <Input
                                        id="police_station"
                                        value={data.police_station}
                                        onChange={setStr("police_station")}
                                        disabled={processing}
                                        aria-invalid={!!errors.police_station}
                                    />
                                </Field>
                                <Field
                                    label="OB number"
                                    htmlFor="ob_number"
                                    error={errors.ob_number}
                                    optional
                                >
                                    <Input
                                        id="ob_number"
                                        value={data.ob_number}
                                        onChange={setStr("ob_number")}
                                        disabled={processing}
                                        aria-invalid={!!errors.ob_number}
                                    />
                                </Field>
                            </>
                        )}

                        <div className="col-span-full">
                            <label
                                htmlFor="medical_attention"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.medical_attention
                                        ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="medical_attention"
                                    checked={data.medical_attention}
                                    onCheckedChange={(c) =>
                                        setData("medical_attention", Boolean(c))
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Medical attention sought
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Survivor has received or is receiving
                                        care
                                    </p>
                                </div>
                            </label>
                        </div>

                        {data.medical_attention && (
                            <Field
                                label="Health facility"
                                htmlFor="health_facility"
                                error={errors.health_facility}
                                required
                                className="sm:col-span-2"
                            >
                                <Input
                                    id="health_facility"
                                    value={data.health_facility}
                                    onChange={setStr("health_facility")}
                                    disabled={processing}
                                    aria-invalid={!!errors.health_facility}
                                />
                            </Field>
                        )}
                    </FormCard>
                )}

                {/* WORKFLOW */}
                {tab === "workflow" && (
                    <FormCard columns={2}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={Check}
                                title="Case workflow"
                                description="Set the case status, priority, and confidentiality level"
                            />
                        </div>

                        <Field
                            label="Status"
                            htmlFor="case_status_id"
                            error={errors.case_status_id}
                            required
                        >
                            <LabelSelect
                                id="case_status_id"
                                value={data.case_status_id}
                                onChange={setNum("case_status_id")}
                                options={statusOptions}
                                placeholder="Select status"
                                invalid={!!errors.case_status_id}
                            />
                        </Field>

                        <Field
                            label="Priority"
                            htmlFor="priority_level_id"
                            error={errors.priority_level_id}
                            required
                        >
                            <LabelSelect
                                id="priority_level_id"
                                value={data.priority_level_id}
                                onChange={setNum("priority_level_id")}
                                options={priorityOptions}
                                placeholder="Select priority"
                                invalid={!!errors.priority_level_id}
                            />
                        </Field>

                        <Field
                            label="Confidentiality"
                            htmlFor="confidentiality_level_id"
                            error={errors.confidentiality_level_id}
                            required
                        >
                            <LabelSelect
                                id="confidentiality_level_id"
                                value={data.confidentiality_level_id}
                                onChange={setNum("confidentiality_level_id")}
                                options={confidentialityOptions}
                                placeholder="Select level"
                                invalid={!!errors.confidentiality_level_id}
                            />
                        </Field>

                        <Field
                            label="Primary officer"
                            htmlFor="primary_officer_id"
                            error={errors.primary_officer_id}
                            hint="Defaults to you if left empty"
                            optional
                        >
                            <Input
                                id="primary_officer_id"
                                type="number"
                                value={data.primary_officer_id}
                                onChange={(e) =>
                                    setData(
                                        "primary_officer_id",
                                        e.target.value
                                            ? Number(e.target.value)
                                            : "",
                                    )
                                }
                                disabled={processing}
                                aria-invalid={!!errors.primary_officer_id}
                            />
                        </Field>
                    </FormCard>
                )}

                {/* PRIVACY */}
                {tab === "privacy" && (
                    <FormCard columns={2}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={ShieldCheck}
                                title="Privacy & consent"
                                description="Sensitivity flags and consent tracking"
                            />
                        </div>

                        <div className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label
                                htmlFor="is_sensitive"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.is_sensitive
                                        ? "border-rose-300 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="is_sensitive"
                                    checked={data.is_sensitive}
                                    onCheckedChange={(c) =>
                                        setData("is_sensitive", Boolean(c))
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Sensitive case
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Restricts visibility to partner and
                                        primary officer only
                                    </p>
                                </div>
                            </label>

                            <label
                                htmlFor="consent_obtained"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.consent_obtained
                                        ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="consent_obtained"
                                    checked={data.consent_obtained}
                                    onCheckedChange={(c) =>
                                        setData("consent_obtained", Boolean(c))
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Consent obtained
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Survivor agreed to sharing and follow-up
                                    </p>
                                </div>
                            </label>
                        </div>

                        {data.consent_obtained && (
                            <Field
                                label="Consent details"
                                htmlFor="consent_details"
                                error={errors.consent_details}
                                required
                                className="col-span-full"
                            >
                                <Textarea
                                    id="consent_details"
                                    rows={3}
                                    value={data.consent_details}
                                    onChange={setStr("consent_details")}
                                    disabled={processing}
                                    aria-invalid={!!errors.consent_details}
                                    placeholder="What the survivor agreed to, and when…"
                                    className="w-full"
                                />
                            </Field>
                        )}
                    </FormCard>
                )}

                <div className="min-w-0 lg:hidden">{asideInspector}</div>

                {/* FOOTER */}
                <FormFooter
                    currentIndex={tabIndex}
                    totalTabs={TABS.length}
                    isFirst={isFirst}
                    isLast={isLast}
                    processing={processing}
                    submitLabel={isEdit ? "Update case" : "Register case"}
                    onPrevious={goPrev}
                    onNext={goNext}
                    onSubmit={handleSubmit}
                />
            </div>
        </form>
    );
}
