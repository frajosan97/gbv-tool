import { useForm } from "@inertiajs/react";
import {
    Check,
    ChevronRight,
    Info,
    KeyRound,
    MapPin,
    Save,
    ShieldCheck,
    UserRound,
    X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Card, CardContent } from "@/components/ui/card";

import { cn } from "@/lib/utils";

import type { Lookup, LookupWithParent, UserFormData, UserRow } from "@/types";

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
    cancelUrl: string;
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
        <div className={cn("flex flex-col gap-1.5", className)}>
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
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Optional
                    </span>
                )}
            </div>
            <div
                className={cn(
                    "[&_[data-slot=input]]:h-10",
                    error &&
                        "[&_[data-slot=input]]:border-rose-400 [&_[data-slot=input]]:focus-visible:ring-rose-300",
                )}
            >
                {children}
            </div>
            {hint && !error && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
            {error && (
                <p
                    role="alert"
                    className="flex items-center gap-1 text-xs font-medium text-rose-600"
                >
                    <Info className="h-3 w-3" />
                    {error}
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
                className={cn("h-10", invalid && "border-rose-400")}
            >
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                {options.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                        {emptyText}
                    </div>
                ) : (
                    options.map((o) => (
                        <SelectItem key={o.id} value={String(o.id)}>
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
        <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
                <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
                <h3 className="text-sm font-semibold tracking-tight">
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

function FormCard({ children }: { children: React.ReactNode }) {
    return (
        <Card className="shadow-sm">
            <CardContent className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {children}
            </CardContent>
        </Card>
    );
}

function TabNav({
    active,
    onSelect,
    errorMap,
}: {
    active: TabKey;
    onSelect: (t: TabKey) => void;
    errorMap: Record<TabKey, boolean>;
}) {
    return (
        <nav
            aria-label="Form sections"
            className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-2"
        >
            {TABS.map((t, i) => {
                const isActive = active === t.key;
                const hasError = errorMap[t.key];
                const Icon = t.icon;
                return (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => onSelect(t.key)}
                        className={cn(
                            "group relative flex min-w-fit items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors lg:w-full",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                    >
                        <span
                            className={cn(
                                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                                isActive
                                    ? "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground"
                                    : hasError
                                      ? "border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-900/20"
                                      : "border-muted bg-background text-muted-foreground",
                            )}
                        >
                            {hasError ? (
                                <Info className="h-3.5 w-3.5" />
                            ) : isActive ? (
                                <Check className="h-3.5 w-3.5" />
                            ) : (
                                i + 1
                            )}
                        </span>
                        <span className="hidden min-w-0 flex-col lg:flex">
                            <span className="truncate text-xs font-semibold">
                                {t.label}
                            </span>
                            <span
                                className={cn(
                                    "truncate text-[11px]",
                                    isActive
                                        ? "text-primary-foreground/70"
                                        : "text-muted-foreground/80",
                                )}
                            >
                                {t.description}
                            </span>
                        </span>
                        <span className="text-xs font-medium lg:hidden">
                            {t.label}
                        </span>
                        {!isActive && (
                            <ChevronRight className="ml-auto hidden h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 lg:block" />
                        )}
                        <Icon className="ml-auto h-4 w-4 shrink-0 opacity-60 lg:hidden" />
                    </button>
                );
            })}
        </nav>
    );
}

export function UserForm({
    user,
    mode,
    submitUrl,
    cancelUrl,
    lookups,
}: UserFormProps) {
    const form = useForm<UserFormData>(defaultsFrom(user));
    const { data, setData, post, put, processing, errors, reset } = form;

    const isEdit = mode === "edit";
    const [tab, setTab] = useState<TabKey>("identity");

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

    const submittedOnce = useRef(false);
    useEffect(() => {
        if (!submittedOnce.current || processing) return;
        const first = TABS.find((t) => errorMap[t.key]);
        if (first) setTab(first.key);
    }, [errorMap, processing]);

    const submit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            submittedOnce.current = true;

            const payload: UserFormData = { ...data };
            if (isEdit) payload.password = data.password || "";
            form.transform(() => payload);

            if (isEdit) {
                put(submitUrl, { preserveScroll: true });
            } else {
                post(submitUrl, { preserveScroll: true });
            }
        },
        [form, data, isEdit, put, post, submitUrl],
    );

    const cancel = useCallback(() => {
        reset();
        window.location.href = cancelUrl;
    }, [reset, cancelUrl]);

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

    return (
        <form
            onSubmit={submit}
            className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]"
        >
            <aside className="lg:sticky lg:top-4 lg:self-start">
                <TabNav active={tab} onSelect={setTab} errorMap={errorMap} />
            </aside>

            <div className="flex min-w-0 flex-col gap-4">
                {tab === "identity" && (
                    <FormCard>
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
                                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                                    data.is_active
                                        ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20"
                                        : "border-border hover:bg-muted/50",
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
                                <div className="text-sm">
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
                    <FormCard>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={ShieldCheck}
                                title="Roles"
                                description="Assign one or more roles to control access"
                            />
                        </div>
                        <div className="col-span-full">
                            {errors.roles && (
                                <p
                                    role="alert"
                                    className="mb-2 flex items-center gap-1 text-xs font-medium text-rose-600"
                                >
                                    <Info className="h-3 w-3" />
                                    {errors.roles}
                                </p>
                            )}
                            <div className="grid gap-2 sm:grid-cols-2">
                                {lookups.roles.map((role) => {
                                    const checked = data.roles.includes(role);
                                    return (
                                        <label
                                            key={role}
                                            className={cn(
                                                "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
                                                checked
                                                    ? "border-primary/40 bg-primary/5"
                                                    : "border-border hover:bg-muted/50",
                                            )}
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    toggleRole(role)
                                                }
                                                disabled={processing}
                                            />
                                            <span className="text-sm font-medium">
                                                {role}
                                            </span>
                                            {checked && (
                                                <Badge
                                                    variant="outline"
                                                    className="ml-auto border-0 bg-primary/10 text-primary"
                                                >
                                                    assigned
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
                    <FormCard>
                        <div className="col-span-full">
                            <SectionHeader
                                icon={MapPin}
                                title="Location & partner"
                                description="Scope the user to a county, ward, or partner organization"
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
                    <FormCard>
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
                            <Input
                                id="password"
                                type="password"
                                value={data.password}
                                onChange={setStr("password")}
                                disabled={processing}
                                aria-invalid={!!errors.password}
                                autoComplete="new-password"
                            />
                        </Field>

                        <Field
                            label="Confirm password"
                            htmlFor="password_confirmation"
                            required={!isEdit}
                            error={errors.password_confirmation}
                            optional={isEdit}
                        >
                            <Input
                                id="password_confirmation"
                                type="password"
                                value={data.password_confirmation}
                                onChange={setStr("password_confirmation")}
                                disabled={processing}
                                autoComplete="new-password"
                            />
                        </Field>
                    </FormCard>
                )}

                <div className="sticky bottom-0 z-10 -mx-4 mt-2 flex items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
                    <p className="hidden text-xs text-muted-foreground sm:block">
                        Section{" "}
                        <span className="font-medium text-foreground">
                            {TABS.findIndex((t) => t.key === tab) + 1}
                        </span>{" "}
                        of {TABS.length}
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={cancel}
                            disabled={processing}
                        >
                            <X className="mr-2 h-4 w-4" />
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={processing}
                            className="min-w-[150px]"
                        >
                            <Save className="mr-2 h-4 w-4" />
                            {processing
                                ? "Saving…"
                                : isEdit
                                  ? "Update user"
                                  : "Create user"}
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
}
