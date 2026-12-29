import { useForm } from "@inertiajs/react";
import {
    AlertCircle,
    BadgeCheck,
    Check,
    ChevronRight,
    FileBadge,
    Info,
    Lock,
    MapPin,
    Phone,
    ShieldCheck,
    UserRound,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
    type AgeRange,
    type IdType,
} from "@/hooks/use-app-data";
import { cn } from "@/lib/utils";

import type { Survivor, SurvivorFormData } from "@/types";
import { FormFooter } from "./components";

// ---------- Props ----------

export interface SurvivorFormProps {
    survivor?: Survivor;
    mode: "create" | "edit";
    submitUrl: string;
}

// ---------- Constants ----------

type TabKey = "identity" | "location" | "emergency" | "consent";

const TABS: {
    key: TabKey;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    {
        key: "identity",
        label: "Identity",
        description: "Personal & demographic details",
        icon: UserRound,
    },
    {
        key: "location",
        label: "Location",
        description: "Where the survivor resides",
        icon: MapPin,
    },
    {
        key: "emergency",
        label: "Emergency",
        description: "Guardian or next of kin",
        icon: Phone,
    },
    {
        key: "consent",
        label: "Consent",
        description: "Privacy & consent records",
        icon: ShieldCheck,
    },
];

// ---------- Helpers ----------

function defaultsFrom(survivor?: Survivor): SurvivorFormData {
    return {
        partner_id: survivor?.partner?.id ?? "",
        unique_code: survivor?.unique_code ?? "",
        full_name: survivor?.full_name ?? "",
        phone: survivor?.phone ?? "",
        alternate_phone: survivor?.alternate_phone ?? "",
        gender_option_id: survivor?.gender_option?.id ?? "",
        dob: survivor?.dob ?? "",
        age: survivor?.age ?? "",
        age_range_id: survivor?.age_range?.id ?? "",
        is_pwd: survivor?.is_pwd ?? false,
        disability_type_id: survivor?.disability_type?.id ?? "",
        pwd_registration_number: survivor?.pwd_registration_number ?? "",
        id_number: survivor?.id_number ?? "",
        id_type_id: survivor?.id_type?.id ?? "",
        county_id: survivor?.county?.id ?? "",
        sub_county_id: survivor?.sub_county?.id ?? "",
        ward_id: survivor?.ward?.id ?? "",
        village_id: survivor?.village?.id ?? "",
        village_name: "",
        landmark: survivor?.landmark ?? "",
        location_coordinates: survivor?.location_coordinates ?? null,
        anonymous: survivor?.anonymous ?? false,
        consent_given: survivor?.consent_given ?? false,
        consent_details: null,
        emergency_contact_name: survivor?.emergency_contact_name ?? "",
        emergency_contact_phone: survivor?.emergency_contact_phone ?? "",
        emergency_contact_relationship_id:
            survivor?.emergency_contact_relationship?.id ?? "",
        metadata: null,
    };
}

function computeAgeAndRange(
    dob: string,
    ranges: AgeRange[],
): { age: number | ""; ageRangeId: number | "" } {
    if (!dob) return { age: "", ageRangeId: "" };
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return { age: "", ageRangeId: "" };

    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
    if (age < 0 || age > 120) return { age: "", ageRangeId: "" };

    const match = ranges.find((r) => {
        const min = r.min_age ?? 0;
        const max = r.max_age ?? Number.POSITIVE_INFINITY;
        return age >= min && age <= max;
    });

    return { age, ageRangeId: match?.id ?? "" };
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
    hint?: string;
    optional?: boolean;
}) {
    const errorId = error ? `${htmlFor}-error` : undefined;
    const hintId = hint && !error ? `${htmlFor}-hint` : undefined;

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
                <p id={hintId} className="text-[11px] text-muted-foreground">
                    {hint}
                </p>
            )}
            {error && (
                <p
                    id={errorId}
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

function ReadonlyDisplay({
    children,
    empty = true,
    suffix,
    badge,
}: {
    children: React.ReactNode;
    empty?: boolean;
    suffix?: string;
    badge?: React.ReactNode;
}) {
    return (
        <div className="flex h-9 w-full min-w-0 items-center rounded-lg border border-input/80 bg-muted/35 px-3 text-sm">
            {empty ? (
                <span className="text-muted-foreground">—</span>
            ) : (
                <span className="truncate font-medium text-foreground">
                    {children}
                    {suffix && (
                        <span className="ml-1 text-muted-foreground">
                            {suffix}
                        </span>
                    )}
                </span>
            )}
            {badge && <div className="ml-auto shrink-0 pl-2">{badge}</div>}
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

export function SurvivorForm({ survivor, mode, submitUrl }: SurvivorFormProps) {
    const form = useForm<SurvivorFormData>(defaultsFrom(survivor));
    const { data, setData, post, put, processing, errors } = form;

    const {
        counties,
        subCounties,
        wards,
        villages,
        genderOptions,
        ageRanges,
        disabilityTypes,
        idTypes,
        relationshipOptions,
    } = useAppData();

    const isEdit = mode === "edit";
    const [tab, setTab] = useState<TabKey>("identity");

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
        (v: number | "") => {
            setData((prev) => ({
                ...prev,
                county_id: v,
                sub_county_id: "",
                ward_id: "",
                village_id: "",
                village_name: "",
            }));
        },
        [setData],
    );

    const onSubCountyChange = useCallback(
        (v: number | "") => {
            setData((prev) => ({
                ...prev,
                sub_county_id: v,
                ward_id: "",
                village_id: "",
                village_name: "",
            }));
        },
        [setData],
    );

    const onWardChange = useCallback(
        (v: number | "") => {
            setData((prev) => ({
                ...prev,
                ward_id: v,
                village_id: "",
                village_name: "",
            }));
        },
        [setData],
    );

    // ---- Auto-calc age + age range from DOB ----
    const lastDob = useRef(data.dob);
    useEffect(() => {
        if (lastDob.current === data.dob) return;
        lastDob.current = data.dob;

        const { age, ageRangeId } = computeAgeAndRange(data.dob, ageRanges);
        if (age !== "") {
            setData((prev) => ({
                ...prev,
                age,
                age_range_id: ageRangeId,
            }));
        }
    }, [data.dob, ageRanges, setData]);

    // ---- Document type dynamic visibility ----
    const selectedIdType = useMemo<IdType | undefined>(
        () => idTypes.find((t) => String(t.id) === String(data.id_type_id)),
        [idTypes, data.id_type_id],
    );
    const idTypeRequiresNumber = selectedIdType?.requires_number ?? false;

    // ---- Error & completion → tab mapping ----
    const errorMap = useMemo<Record<TabKey, boolean>>(() => {
        const keys = (obj: Record<string, unknown>) => Object.keys(obj);
        const has = (fields: string[]) =>
            fields.some((f) =>
                keys(errors as Record<string, unknown>).includes(f),
            );

        return {
            identity: has([
                "full_name",
                "gender_option_id",
                "dob",
                "age",
                "age_range_id",
                "phone",
                "alternate_phone",
                "id_type_id",
                "id_number",
                "disability_type_id",
                "pwd_registration_number",
                "is_pwd",
            ]),
            location: has([
                "county_id",
                "sub_county_id",
                "ward_id",
                "village_id",
                "village_name",
                "landmark",
                "location_coordinates",
            ]),
            emergency: has([
                "emergency_contact_name",
                "emergency_contact_phone",
                "emergency_contact_relationship_id",
            ]),
            consent: has(["anonymous", "consent_given", "consent_details"]),
        };
    }, [errors]);

    const completedMap = useMemo<Record<TabKey, boolean>>(
        () => ({
            identity: Boolean(
                (data.anonymous || data.full_name.trim()) &&
                data.gender_option_id &&
                data.dob,
            ),
            location: Boolean(data.county_id),
            emergency: Boolean(
                data.anonymous ||
                (data.emergency_contact_name.trim() &&
                    data.emergency_contact_phone.trim()),
            ),
            consent: Boolean(data.consent_given || data.anonymous),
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

        const payload = { ...data, unique_code: "" };

        if (data.village_id) {
            payload.village_name = "";
        }

        if (!idTypeRequiresNumber) payload.id_number = "";

        form.transform(() => payload);

        if (isEdit && survivor) {
            put(submitUrl, { preserveScroll: true });
        } else {
            post(submitUrl, { preserveScroll: true });
        }
    }, [
        form,
        data,
        idTypeRequiresNumber,
        isEdit,
        survivor,
        put,
        post,
        submitUrl,
    ]);

    // ---------- Typed setters ----------
    const setStr =
        <
            K extends
                | "full_name"
                | "phone"
                | "alternate_phone"
                | "id_number"
                | "pwd_registration_number"
                | "landmark"
                | "emergency_contact_name"
                | "emergency_contact_phone"
                | "dob"
                | "village_name",
        >(
            key: K,
        ) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setData(key as never, e.target.value as never);

    const setNum =
        <
            K extends
                | "gender_option_id"
                | "id_type_id"
                | "disability_type_id"
                | "emergency_contact_relationship_id",
        >(
            key: K,
        ) =>
        (v: number | "") =>
            setData(key as never, v as never);

    // ---------- Derived UI state ----------
    const dobFilled = !!data.dob && data.age !== "";
    const ageRangeName =
        ageRanges.find((r) => String(r.id) === String(data.age_range_id))
            ?.name ?? "";

    const countyName =
        counties.find((c) => String(c.id) === String(data.county_id))?.name ??
        "";

    const asideInspector = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Record summary
                </span>
                <Badge
                    variant={data.anonymous ? "secondary" : "outline"}
                    className="h-5 px-1.5 text-[10px]"
                >
                    {data.anonymous ? "Anonymous" : "Standard"}
                </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <SummaryRow
                    label="Survivor"
                    value={
                        data.anonymous ? (
                            <span className="text-violet-700 dark:text-violet-300">
                                Protected (Anonymous)
                            </span>
                        ) : data.full_name.trim() ? (
                            data.full_name
                        ) : (
                            <span className="text-muted-foreground">
                                Not entered
                            </span>
                        )
                    }
                />

                <SummaryRow
                    label="County"
                    value={
                        countyName || (
                            <span className="text-muted-foreground">—</span>
                        )
                    }
                />

                <SummaryRow
                    label="Consent"
                    value={
                        data.consent_given
                            ? "Informed consent recorded"
                            : "Pending consent"
                    }
                />
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/35 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                <p className="flex items-start gap-1.5">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/70" />
                    <span>
                        Sensitive fields stay private when{" "}
                        <span className="font-medium text-foreground">
                            Anonymous
                        </span>{" "}
                        is enabled.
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
                {/* IDENTITY */}
                {tab === "identity" && (
                    <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
                        {data.anonymous && (
                            <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3.5 text-sm text-violet-900 dark:border-violet-900/40 dark:bg-violet-900/20 dark:text-violet-200">
                                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                                <div className="min-w-0">
                                    <p className="font-medium">
                                        Anonymous mode is on
                                    </p>
                                    <p className="text-xs text-violet-800/80 dark:text-violet-200/70">
                                        Name, phone, ID number, and emergency
                                        contact are hidden from this record.
                                    </p>
                                </div>
                            </div>
                        )}

                        <FormCard columns={3}>
                            <div className="col-span-full">
                                <SectionHeader
                                    icon={UserRound}
                                    title="Personal details"
                                    description="Basic demographics of the survivor"
                                />
                            </div>

                            <Field
                                label="Full name"
                                htmlFor="full_name"
                                required={!data.anonymous}
                                error={errors.full_name}
                                className="sm:col-span-2"
                            >
                                <Input
                                    id="full_name"
                                    value={data.full_name}
                                    onChange={setStr("full_name")}
                                    disabled={processing || data.anonymous}
                                    aria-invalid={!!errors.full_name}
                                    placeholder="e.g. Jane Doe"
                                />
                            </Field>

                            <Field
                                label="Gender"
                                htmlFor="gender_option_id"
                                error={errors.gender_option_id}
                                required
                            >
                                <LabelSelect
                                    id="gender_option_id"
                                    value={data.gender_option_id}
                                    onChange={setNum("gender_option_id")}
                                    options={genderOptions}
                                    placeholder="Select gender"
                                    invalid={!!errors.gender_option_id}
                                />
                            </Field>

                            <Field
                                label="Date of birth"
                                htmlFor="dob"
                                error={errors.dob}
                                required
                                hint="Age and age range are auto-calculated"
                            >
                                <Input
                                    id="dob"
                                    type="date"
                                    value={data.dob}
                                    onChange={setStr("dob")}
                                    disabled={processing}
                                    aria-invalid={!!errors.dob}
                                />
                            </Field>

                            <Field
                                label="Age"
                                error={errors.age}
                                hint={
                                    dobFilled
                                        ? "Auto-calculated from date of birth"
                                        : "Enter date of birth to calculate age"
                                }
                            >
                                <ReadonlyDisplay
                                    empty={data.age === ""}
                                    suffix="years"
                                    badge={
                                        dobFilled ? (
                                            <Badge
                                                variant="outline"
                                                className="gap-1 border-0 bg-emerald-100 text-[10px] font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                            >
                                                <BadgeCheck className="h-3 w-3" />
                                                Auto
                                            </Badge>
                                        ) : undefined
                                    }
                                >
                                    {data.age}
                                </ReadonlyDisplay>
                            </Field>

                            <Field
                                label="Age range"
                                error={errors.age_range_id}
                                hint="Auto-matched from age"
                            >
                                <ReadonlyDisplay empty={!ageRangeName}>
                                    {ageRangeName}
                                </ReadonlyDisplay>
                            </Field>
                        </FormCard>

                        <FormCard columns={2}>
                            <div className="col-span-full">
                                <SectionHeader
                                    icon={Phone}
                                    title="Contact"
                                    description="Primary and alternate phone numbers"
                                />
                            </div>

                            <Field
                                label="Primary phone"
                                htmlFor="phone"
                                error={errors.phone}
                                optional
                                hint="Leave empty if the survivor (e.g. a child) has no phone"
                            >
                                <Input
                                    id="phone"
                                    value={data.phone}
                                    onChange={setStr("phone")}
                                    disabled={processing || data.anonymous}
                                    aria-invalid={!!errors.phone}
                                    placeholder="+254 …"
                                />
                            </Field>

                            <Field
                                label="Alternate phone"
                                htmlFor="alternate_phone"
                                error={errors.alternate_phone}
                                optional
                            >
                                <Input
                                    id="alternate_phone"
                                    value={data.alternate_phone}
                                    onChange={setStr("alternate_phone")}
                                    disabled={processing || data.anonymous}
                                    aria-invalid={!!errors.alternate_phone}
                                />
                            </Field>
                        </FormCard>

                        <FormCard columns={2}>
                            <div className="col-span-full">
                                <SectionHeader
                                    icon={FileBadge}
                                    title="Identification"
                                    description="Select the document type — the number field appears only when required"
                                />
                            </div>

                            <Field
                                label="Document Type"
                                htmlFor="id_type_id"
                                error={errors.id_type_id}
                            >
                                <LabelSelect
                                    id="id_type_id"
                                    value={data.id_type_id}
                                    onChange={setNum("id_type_id")}
                                    options={idTypes}
                                    placeholder="Select document type"
                                    invalid={!!errors.id_type_id}
                                />
                            </Field>

                            {idTypeRequiresNumber && (
                                <Field
                                    label={`${selectedIdType?.name ?? "Document"} number`}
                                    htmlFor="id_number"
                                    error={errors.id_number}
                                    hint="Required for this document type"
                                >
                                    <Input
                                        id="id_number"
                                        value={data.id_number}
                                        onChange={setStr("id_number")}
                                        disabled={processing || data.anonymous}
                                        aria-invalid={!!errors.id_number}
                                    />
                                </Field>
                            )}
                        </FormCard>

                        <FormCard columns={2}>
                            <div className="col-span-full">
                                <SectionHeader
                                    icon={ShieldCheck}
                                    title="Disability"
                                    description="Enable only if the survivor has a disability"
                                />
                            </div>

                            <div className="col-span-full">
                                <label
                                    htmlFor="is_pwd"
                                    className={cn(
                                        "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                        data.is_pwd
                                            ? "border-primary/40 bg-primary/[0.04]"
                                            : "border-border/80 hover:bg-muted/40",
                                    )}
                                >
                                    <Checkbox
                                        id="is_pwd"
                                        checked={data.is_pwd}
                                        onCheckedChange={(c) =>
                                            setData("is_pwd", Boolean(c))
                                        }
                                        disabled={processing}
                                        className="mt-0.5"
                                    />
                                    <div className="min-w-0 text-sm">
                                        <p className="font-medium text-foreground">
                                            Person with disability
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Reveals disability type and PWD
                                            registration fields
                                        </p>
                                    </div>
                                </label>
                            </div>

                            {data.is_pwd && (
                                <>
                                    <Field
                                        label="Disability type"
                                        htmlFor="disability_type_id"
                                        error={errors.disability_type_id}
                                        required
                                    >
                                        <LabelSelect
                                            id="disability_type_id"
                                            value={data.disability_type_id}
                                            onChange={setNum(
                                                "disability_type_id",
                                            )}
                                            options={disabilityTypes}
                                            placeholder="Select disability type"
                                            invalid={
                                                !!errors.disability_type_id
                                            }
                                        />
                                    </Field>

                                    <Field
                                        label="PWD registration no."
                                        htmlFor="pwd_registration_number"
                                        error={errors.pwd_registration_number}
                                    >
                                        <Input
                                            id="pwd_registration_number"
                                            value={data.pwd_registration_number}
                                            onChange={setStr(
                                                "pwd_registration_number",
                                            )}
                                            disabled={processing}
                                            aria-invalid={
                                                !!errors.pwd_registration_number
                                            }
                                        />
                                    </Field>
                                </>
                            )}
                        </FormCard>
                    </div>
                )}

                {/* LOCATION */}
                {tab === "location" && (
                    <FormCard columns={3}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={MapPin}
                                title="Location"
                                description="Select county → sub-county → ward. Type a village if it isn't listed — it will be created automatically."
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
                                emptyText="No sub-counties for this county"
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
                                emptyText="No wards for this sub-county"
                            />
                        </Field>

                        <Field
                            label="Village"
                            htmlFor="village_id"
                            error={errors.village_id || errors.village_name}
                            hint={
                                villageOptions.length > 0
                                    ? "Pick a registered village, or type one that isn't listed"
                                    : "Not all villages are registered yet — type the name"
                            }
                        >
                            <div className="flex min-w-0 flex-col gap-2">
                                {villageOptions.length > 0 && (
                                    <LabelSelect
                                        id="village_id"
                                        value={data.village_id}
                                        onChange={(v) =>
                                            setData((prev) => ({
                                                ...prev,
                                                village_id: v,
                                                village_name: v
                                                    ? ""
                                                    : prev.village_name,
                                            }))
                                        }
                                        options={villageOptions}
                                        placeholder="Select registered village"
                                        disabled={processing || !data.ward_id}
                                        invalid={!!errors.village_id}
                                        emptyText="No villages registered for this ward"
                                    />
                                )}
                                <Input
                                    aria-label="Village name (free text)"
                                    placeholder="Or type the village name"
                                    value={data.village_name}
                                    onChange={setStr("village_name")}
                                    disabled={
                                        processing ||
                                        !data.ward_id ||
                                        !!data.village_id
                                    }
                                    aria-invalid={!!errors.village_name}
                                />
                            </div>
                        </Field>

                        <Field
                            label="Landmark"
                            htmlFor="landmark"
                            error={errors.landmark}
                            className="xl:col-span-2"
                            optional
                        >
                            <Input
                                id="landmark"
                                value={data.landmark}
                                onChange={setStr("landmark")}
                                disabled={processing}
                                aria-invalid={!!errors.landmark}
                                placeholder="e.g. near the mosque"
                            />
                        </Field>
                    </FormCard>
                )}

                {/* EMERGENCY */}
                {tab === "emergency" && (
                    <FormCard columns={2}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={Phone}
                                title="Emergency contact"
                                description="Guardian, parent, or next of kin — required"
                            />
                        </div>

                        <Field
                            label="Contact name"
                            htmlFor="emergency_contact_name"
                            required
                            error={errors.emergency_contact_name}
                            className="sm:col-span-2"
                        >
                            <Input
                                id="emergency_contact_name"
                                value={data.emergency_contact_name}
                                onChange={setStr("emergency_contact_name")}
                                disabled={processing || data.anonymous}
                                aria-invalid={!!errors.emergency_contact_name}
                                placeholder="Full name of guardian"
                            />
                        </Field>

                        <Field
                            label="Contact phone"
                            htmlFor="emergency_contact_phone"
                            required
                            error={errors.emergency_contact_phone}
                        >
                            <Input
                                id="emergency_contact_phone"
                                value={data.emergency_contact_phone}
                                onChange={setStr("emergency_contact_phone")}
                                disabled={processing || data.anonymous}
                                aria-invalid={!!errors.emergency_contact_phone}
                                placeholder="+254 …"
                            />
                        </Field>

                        <Field
                            label="Relationship"
                            htmlFor="emergency_contact_relationship_id"
                            error={errors.emergency_contact_relationship_id}
                        >
                            <LabelSelect
                                id="emergency_contact_relationship_id"
                                value={data.emergency_contact_relationship_id}
                                onChange={setNum(
                                    "emergency_contact_relationship_id",
                                )}
                                options={relationshipOptions}
                                placeholder="Select relationship"
                                invalid={
                                    !!errors.emergency_contact_relationship_id
                                }
                            />
                        </Field>
                    </FormCard>
                )}

                {/* CONSENT */}
                {tab === "consent" && (
                    <FormCard columns={2}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={ShieldCheck}
                                title="Consent & privacy"
                                description="Record the survivor's privacy preferences"
                            />
                        </div>

                        <div className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label
                                htmlFor="anonymous"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.anonymous
                                        ? "border-violet-300 bg-violet-50 dark:border-violet-900/50 dark:bg-violet-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="anonymous"
                                    checked={data.anonymous}
                                    onCheckedChange={(c) =>
                                        setData("anonymous", Boolean(c))
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Anonymous
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Hides name, phone, ID, and emergency
                                        contacts
                                    </p>
                                </div>
                            </label>

                            <label
                                htmlFor="consent_given"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.consent_given
                                        ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="consent_given"
                                    checked={data.consent_given}
                                    onCheckedChange={(c) =>
                                        setData("consent_given", Boolean(c))
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Informed consent given
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Survivor has agreed to share this
                                        information
                                    </p>
                                </div>
                            </label>
                        </div>

                        <Field
                            label="Consent notes"
                            htmlFor="consent_notes"
                            className="col-span-full"
                            optional
                        >
                            <Textarea
                                id="consent_notes"
                                rows={3}
                                placeholder="Any additional consent or privacy notes…"
                                value={
                                    (data.consent_details?.notes as
                                        | string
                                        | undefined) ?? ""
                                }
                                onChange={(e) =>
                                    setData("consent_details", {
                                        ...(data.consent_details ?? {}),
                                        notes: e.target.value,
                                    })
                                }
                                disabled={processing}
                                className="w-full"
                            />
                        </Field>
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
                    submitLabel={
                        isEdit ? "Update survivor" : "Register survivor"
                    }
                    onPrevious={goPrev}
                    onNext={goNext}
                    onSubmit={handleSubmit}
                />
            </div>
        </form>
    );
}
