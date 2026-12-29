import { useForm } from "@inertiajs/react";
import {
    AlertCircle,
    Check,
    ChevronRight,
    Eye,
    EyeOff,
    Info,
    KeyRound,
    MapPin,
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

import { cn } from "@/lib/utils";

import type { Lookup, LookupWithParent, UserFormData, UserRow } from "@/types";
import { FormFooter } from "./components";

export interface UserLookups {
    counties: Lookup[];
    subCounties: LookupWithParent[];
    partners: Lookup[];
    roles: string[];
}

export interface UserFormProps {
    user?: UserRow;
    mode: "create" | "edit";
    submitUrl: string;
    lookups: UserLookups;
}

type TabKey = "identity" | "roles" | "location" | "security";

const TABS: {
    key: TabKey;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    {
        key: "identity",
        label: "Identity",
        description: "Name, contact, status",
        icon: UserRound,
    },
    {
        key: "roles",
        label: "Roles",
        description: "Access & permissions",
        icon: ShieldCheck,
    },
    {
        key: "location",
        label: "Location",
        description: "County, ward, partner",
        icon: MapPin,
    },
    {
        key: "security",
        label: "Security",
        description: "Password & verification",
        icon: KeyRound,
    },
];

function defaultsFrom(user?: UserRow): UserFormData {
    return {
        name: user?.name ?? "",
        email: user?.email ?? "",
        phone: user?.phone ?? "",
        password: "",
        password_confirmation: "",
        roles: (user?.roles ?? []).map((r) => r.name),
        county_id: user?.county?.id ?? "",
        sub_county_id: user?.sub_county?.id ?? "",
        ward_id: user?.ward?.id ?? "",
        village_id: user?.village?.id ?? "",
        partner_id: user?.partner?.id ?? "",
        badge_number: user?.badge_number ?? "",
        is_active: user?.is_active ?? true,
    };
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
    return (
        <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
            <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor={htmlFor} className="text-xs font-medium">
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
                        "[&_[data-slot=input]]:border-rose-400 [&_[data-slot=input]]:focus-visible:ring-rose-300",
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

export function UserForm({ user, mode, submitUrl, lookups }: UserFormProps) {
    const form = useForm<UserFormData>(defaultsFrom(user));
    const { data, setData, post, put, processing, errors } = form;

    const isEdit = mode === "edit";
    const [tab, setTab] = useState<TabKey>("identity");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const tabIndex = TABS.findIndex((t) => t.key === tab);
    const isFirst = tabIndex === 0;
    const isLast = tabIndex === TABS.length - 1;

    const subCountyOptions = useMemo(
        () =>
            lookups.subCounties.filter(
                (s) => String(s.county_id) === String(data.county_id),
            ),
        [lookups.subCounties, data.county_id],
    );

    const onCountyChange = useCallback(
        (v: number | "") => {
            setData((prev) => ({
                ...prev,
                county_id: v,
                sub_county_id: "",
                ward_id: "",
                village_id: "",
            }));
        },
        [setData],
    );

    const toggleRole = useCallback(
        (role: string) => {
            setData((prev) => {
                const set = new Set(prev.roles);
                if (set.has(role)) set.delete(role);
                else set.add(role);
                return { ...prev, roles: Array.from(set) };
            });
        },
        [setData],
    );

    const errorMap = useMemo<Record<TabKey, boolean>>(() => {
        const has = (fields: string[]) =>
            fields.some((f) => f in (errors as Record<string, unknown>));
        return {
            identity: has([
                "name",
                "email",
                "phone",
                "badge_number",
                "is_active",
            ]),
            roles: has(["roles", "roles.0"]),
            location: has([
                "county_id",
                "sub_county_id",
                "ward_id",
                "village_id",
                "partner_id",
            ]),
            security: has(["password", "password_confirmation"]),
        };
    }, [errors]);

    const completedMap = useMemo<Record<TabKey, boolean>>(
        () => ({
            identity: Boolean(
                data.name.trim() && data.email.trim() && data.phone.trim(),
            ),
            roles: data.roles.length > 0,
            location: Boolean(data.county_id || data.partner_id),
            security: isEdit
                ? true
                : Boolean(
                      data.password &&
                      data.password === data.password_confirmation,
                  ),
        }),
        [data, isEdit],
    );

    const submittedOnce = useRef(false);
    useEffect(() => {
        if (!submittedOnce.current || processing) return;
        const first = TABS.find((t) => errorMap[t.key]);
        if (first) setTab(first.key);
    }, [errorMap, processing]);

    const goNext = useCallback(() => {
        if (!isLast) setTab(TABS[tabIndex + 1].key);
    }, [isLast, tabIndex]);

    const goPrev = useCallback(() => {
        if (!isFirst) setTab(TABS[tabIndex - 1].key);
    }, [isFirst, tabIndex]);

    /**
     * Only the explicit submit button (via FormFooter's onSubmit) calls this.
     * Never invoked by Enter key, Next, or Previous.
     */
    const handleSubmit = useCallback(() => {
        submittedOnce.current = true;

        const payload: UserFormData = { ...data };
        if (isEdit) payload.password = data.password || "";
        form.transform(() => payload);

        if (isEdit) {
            put(submitUrl, { preserveScroll: true });
        } else {
            post(submitUrl, { preserveScroll: true });
        }
    }, [form, data, isEdit, put, post, submitUrl]);

    const setStr =
        <
            K extends
                | "name"
                | "email"
                | "phone"
                | "password"
                | "password_confirmation"
                | "badge_number",
        >(
            key: K,
        ) =>
        (e: React.ChangeEvent<HTMLInputElement>) =>
            setData(key as never, e.target.value as never);

    const errs = errors as Record<string, string | undefined>;
    const rolesError = errs.roles ?? errs["roles.0"];

    const countyName =
        lookups.counties.find((c) => String(c.id) === String(data.county_id))
            ?.name ?? "";

    const asideInspector = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Account summary
                </span>
                <Badge
                    variant={data.is_active ? "default" : "outline"}
                    className="h-5 px-1.5 text-[10px]"
                >
                    {data.is_active ? "Active" : "Inactive"}
                </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <SummaryRow
                    label="User"
                    value={
                        data.name.trim() ? (
                            data.name
                        ) : (
                            <span className="text-muted-foreground">
                                New user
                            </span>
                        )
                    }
                />

                <SummaryRow
                    label="Roles"
                    value={
                        data.roles.length > 0 ? (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                                {data.roles.map((r) => (
                                    <Badge
                                        key={r}
                                        variant="secondary"
                                        className="h-5 px-1.5 text-[10px]"
                                    >
                                        {r}
                                    </Badge>
                                ))}
                            </div>
                        ) : (
                            <span className="text-muted-foreground">
                                None assigned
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
                {tab === "identity" && (
                    <FormCard columns={3}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={UserRound}
                                title="Basic details"
                                description="Name, contact, and account status"
                            />
                        </div>

                        <Field
                            label="Full name"
                            htmlFor="name"
                            required
                            error={errors.name}
                            className="sm:col-span-2"
                        >
                            <Input
                                id="name"
                                value={data.name}
                                onChange={setStr("name")}
                                disabled={processing}
                                aria-invalid={!!errors.name}
                                placeholder="e.g. Jane Doe"
                            />
                        </Field>

                        <Field
                            label="Email"
                            htmlFor="email"
                            required
                            error={errors.email}
                        >
                            <Input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={setStr("email")}
                                disabled={processing}
                                aria-invalid={!!errors.email}
                                placeholder="jane@example.org"
                            />
                        </Field>

                        <Field
                            label="Phone"
                            htmlFor="phone"
                            required
                            error={errors.phone}
                        >
                            <Input
                                id="phone"
                                value={data.phone}
                                onChange={setStr("phone")}
                                disabled={processing}
                                aria-invalid={!!errors.phone}
                                placeholder="+254 …"
                            />
                        </Field>

                        <Field
                            label="Badge number"
                            htmlFor="badge_number"
                            error={errors.badge_number}
                            optional
                        >
                            <Input
                                id="badge_number"
                                value={data.badge_number}
                                onChange={setStr("badge_number")}
                                disabled={processing}
                                aria-invalid={!!errors.badge_number}
                            />
                        </Field>

                        <div className="col-span-full">
                            <label
                                htmlFor="is_active"
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                                    data.is_active
                                        ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20"
                                        : "border-border/80 hover:bg-muted/40",
                                )}
                            >
                                <Checkbox
                                    id="is_active"
                                    checked={data.is_active}
                                    onCheckedChange={(c) =>
                                        setData("is_active", Boolean(c))
                                    }
                                    disabled={processing}
                                    className="mt-0.5"
                                />
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium text-foreground">
                                        Account active
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Inactive users cannot sign in
                                    </p>
                                </div>
                            </label>
                        </div>
                    </FormCard>
                )}

                {tab === "roles" && (
                    <FormCard columns={1}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={ShieldCheck}
                                title="Roles"
                                description="Assign one or more roles to control access"
                            />
                        </div>
                        <div className="col-span-full min-w-0">
                            {rolesError && (
                                <p
                                    role="alert"
                                    className="mb-3 flex items-center gap-1.5 text-xs font-medium text-rose-600"
                                >
                                    <Info className="h-3.5 w-3.5 shrink-0" />
                                    <span>{rolesError}</span>
                                </p>
                            )}
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {lookups.roles.map((role) => {
                                    const checked = data.roles.includes(role);
                                    return (
                                        <label
                                            key={role}
                                            className={cn(
                                                "flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-all",
                                                checked
                                                    ? "border-primary/45 bg-primary/[0.04] shadow-sm ring-1 ring-primary/15"
                                                    : "border-border/80 hover:bg-muted/40",
                                            )}
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    toggleRole(role)
                                                }
                                                disabled={processing}
                                            />
                                            <span className="min-w-0 truncate text-sm font-medium">
                                                {role}
                                            </span>
                                            {checked && (
                                                <Badge
                                                    variant="outline"
                                                    className="ml-auto shrink-0 border-0 bg-primary/10 text-[10px] text-primary"
                                                >
                                                    Assigned
                                                </Badge>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    </FormCard>
                )}

                {tab === "location" && (
                    <FormCard columns={3}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={MapPin}
                                title="Location & partner"
                                description="Scope the user to a county, sub-county, or partner organization"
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
                                options={lookups.counties}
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
                                onChange={(v) =>
                                    setData((prev) => ({
                                        ...prev,
                                        sub_county_id: v,
                                        ward_id: "",
                                        village_id: "",
                                    }))
                                }
                                options={subCountyOptions}
                                placeholder={
                                    data.county_id
                                        ? "Select sub-county"
                                        : "Select a county first"
                                }
                                disabled={processing || !data.county_id}
                                invalid={!!errors.sub_county_id}
                            />
                        </Field>

                        <Field
                            label="Partner"
                            htmlFor="partner_id"
                            error={errors.partner_id}
                            optional
                        >
                            <LabelSelect
                                id="partner_id"
                                value={data.partner_id}
                                onChange={(v) => setData("partner_id", v)}
                                options={lookups.partners}
                                placeholder="Select partner"
                                invalid={!!errors.partner_id}
                            />
                        </Field>
                    </FormCard>
                )}

                {tab === "security" && (
                    <FormCard columns={2}>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={KeyRound}
                                title="Security"
                                description={
                                    isEdit
                                        ? "Leave blank to keep the current password"
                                        : "Set the initial password for this account"
                                }
                            />
                        </div>

                        <Field
                            label="Password"
                            htmlFor="password"
                            required={!isEdit}
                            error={errors.password}
                            optional={isEdit}
                        >
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    value={data.password}
                                    onChange={setStr("password")}
                                    disabled={processing}
                                    aria-invalid={!!errors.password}
                                    autoComplete="new-password"
                                    className="pr-9"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((prev) => !prev)
                                    }
                                    disabled={processing}
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-3.5 w-3.5" />
                                    ) : (
                                        <Eye className="h-3.5 w-3.5" />
                                    )}
                                </button>
                            </div>
                        </Field>

                        <Field
                            label="Confirm password"
                            htmlFor="password_confirmation"
                            required={!isEdit}
                            error={errors.password_confirmation}
                            optional={isEdit}
                        >
                            <div className="relative">
                                <Input
                                    id="password_confirmation"
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    value={data.password_confirmation}
                                    onChange={setStr("password_confirmation")}
                                    disabled={processing}
                                    aria-invalid={
                                        !!errors.password_confirmation
                                    }
                                    autoComplete="new-password"
                                    className="pr-9"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword((prev) => !prev)
                                    }
                                    disabled={processing}
                                    aria-label={
                                        showConfirmPassword
                                            ? "Hide confirm password"
                                            : "Show confirm password"
                                    }
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff className="h-3.5 w-3.5" />
                                    ) : (
                                        <Eye className="h-3.5 w-3.5" />
                                    )}
                                </button>
                            </div>
                        </Field>
                    </FormCard>
                )}

                <div className="min-w-0 lg:hidden">{asideInspector}</div>

                <FormFooter
                    currentIndex={tabIndex}
                    totalTabs={TABS.length}
                    isFirst={isFirst}
                    isLast={isLast}
                    processing={processing}
                    submitLabel={isEdit ? "Update user" : "Create user"}
                    onPrevious={goPrev}
                    onNext={goNext}
                    onSubmit={handleSubmit}
                />
            </div>
        </form>
    );
}
