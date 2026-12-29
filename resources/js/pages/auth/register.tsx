// resources/js/pages/auth/register.tsx
import { Form, Head, usePage } from "@inertiajs/react";
import {
    AlertCircle,
    Building2,
    Check,
    CheckCircle2,
    KeyRound,
    MapPin,
    UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";

import CustomReactSelect from "@/components/custom-react-select";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import TextLink from "@/components/text-link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    subCountiesOf,
    useAppData,
    villagesOf,
    wardsOf,
} from "@/hooks/use-app-data";
import { cn } from "@/lib/utils";
import { login } from "@/routes";
import { store } from "@/routes/register";
import { FormFooter } from "@/components/forms/components";

type Props = {
    passwordRules: string;
};

type FlashProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

type TabKey = "organization" | "location" | "account" | "security";

const STEPS: {
    key: TabKey;
    label: string;
    shortLabel: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    {
        key: "organization",
        label: "Organization Details",
        shortLabel: "Organization",
        description: "Name, type & registration",
        icon: Building2,
    },
    {
        key: "location",
        label: "Location Details",
        shortLabel: "Location",
        description: "County, ward & village",
        icon: MapPin,
    },
    {
        key: "account",
        label: "Account Details",
        shortLabel: "Account",
        description: "Your contact details",
        icon: UserRound,
    },
    {
        key: "security",
        label: "Security",
        shortLabel: "Security",
        description: "Create a strong password",
        icon: KeyRound,
    },
];

export default function Register({ passwordRules }: Props) {
    const { flash } = usePage<FlashProps>().props;
    const successMessage = flash?.success ?? null;

    const { counties, subCounties, wards, villages, organizationTypes } =
        useAppData();

    const [activeTab, setActiveTab] = useState<TabKey>("organization");

    // State
    const [organizationName, setOrganizationName] = useState("");
    const [organizationTypeId, setOrganizationTypeId] = useState("");
    const [registrationNumber, setRegistrationNumber] = useState("");
    const [yearEstablished, setYearEstablished] = useState("");

    const [countyId, setCountyId] = useState("");
    const [subCountyId, setSubCountyId] = useState("");
    const [wardId, setWardId] = useState("");
    const [villageId, setVillageId] = useState("");

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");

    const [password, setPassword] = useState("");
    const [passwordConfirmation, setPasswordConfirmation] = useState("");

    const [clientErrors, setClientErrors] = useState<Record<string, string>>(
        {},
    );

    const clearClientError = (field: string) => {
        if (!clientErrors[field]) return;
        setClientErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    // Derived Data
    const filteredSubCounties = useMemo(
        () => subCountiesOf(subCounties, countyId ? Number(countyId) : null),
        [subCounties, countyId],
    );
    const filteredWards = useMemo(
        () => wardsOf(wards, subCountyId ? Number(subCountyId) : null),
        [wards, subCountyId],
    );
    const filteredVillages = useMemo(
        () => villagesOf(villages, wardId ? Number(wardId) : null),
        [villages, wardId],
    );

    const organizationTypeOptions = useMemo(
        () =>
            organizationTypes.map((t) => ({
                value: String(t.id),
                label: t.name,
            })),
        [organizationTypes],
    );
    const countyOptions = useMemo(
        () => counties.map((c) => ({ value: String(c.id), label: c.name })),
        [counties],
    );
    const subCountyOptions = useMemo(
        () =>
            filteredSubCounties.map((s) => ({
                value: String(s.id),
                label: s.name,
            })),
        [filteredSubCounties],
    );
    const wardOptions = useMemo(
        () =>
            filteredWards.map((w) => ({ value: String(w.id), label: w.name })),
        [filteredWards],
    );
    const villageOptions = useMemo(
        () =>
            filteredVillages.map((v) => ({
                value: String(v.id),
                label: v.name,
            })),
        [filteredVillages],
    );

    const currentIndex = STEPS.findIndex((t) => t.key === activeTab);
    const currentStep = STEPS[currentIndex];
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === STEPS.length - 1;
    const progressPercent = ((currentIndex + 1) / STEPS.length) * 100;

    const validateStep = (step: TabKey): Record<string, string> => {
        const errors: Record<string, string> = {};

        if (step === "organization") {
            if (!organizationName.trim())
                errors.organization_name = "Organization name is required.";
            if (!organizationTypeId)
                errors.organization_type_id = "Organization type is required.";
        }

        if (step === "location") {
            if (!countyId) errors.county_id = "County is required.";
            if (!subCountyId) errors.sub_county_id = "Sub-county is required.";
            if (!wardId) errors.ward_id = "Ward is required.";
            if (!villageId) errors.village_id = "Village is required.";
        }

        if (step === "account") {
            if (!name.trim()) errors.name = "Full name is required.";
            if (!email.trim()) errors.email = "Email is required.";
            if (!phone.trim()) errors.phone = "Phone is required.";
        }

        if (step === "security") {
            if (!password) errors.password = "Password is required.";
            if (!passwordConfirmation)
                errors.password_confirmation = "Please confirm your password.";
            if (
                password &&
                passwordConfirmation &&
                password !== passwordConfirmation
            ) {
                errors.password_confirmation = "Passwords do not match.";
            }
        }

        return errors;
    };

    const validateCurrentStep = () => {
        const newErrors = validateStep(activeTab);
        setClientErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateAllSteps = (): TabKey | null => {
        const allErrors: Record<string, string> = {};
        let firstInvalidStep: TabKey | null = null;

        for (const step of STEPS) {
            const errors = validateStep(step.key);
            if (Object.keys(errors).length > 0) {
                Object.assign(allErrors, errors);
                if (!firstInvalidStep) firstInvalidStep = step.key;
            }
        }

        setClientErrors(allErrors);
        return firstInvalidStep;
    };

    const handleStepClick = (targetKey: TabKey, targetIndex: number) => {
        if (targetIndex === currentIndex) return;
        if (targetIndex < currentIndex) {
            setActiveTab(targetKey);
            setClientErrors({});
            return;
        }
        // Moving forward: validate current step first
        if (validateCurrentStep()) {
            setActiveTab(targetKey);
            setClientErrors({});
        }
    };

    const handleNext = () => {
        if (validateCurrentStep()) {
            if (currentIndex < STEPS.length - 1) {
                setActiveTab(STEPS[currentIndex + 1].key);
                setClientErrors({});
            }
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setActiveTab(STEPS[currentIndex - 1].key);
            setClientErrors({});
        }
    };

    const handleSubmitClick = (submit: () => void) => {
        const firstInvalidStep = validateAllSteps();
        if (firstInvalidStep) {
            setActiveTab(firstInvalidStep);
            return;
        }
        submit();
    };

    const completedMap = useMemo<Record<TabKey, boolean>>(
        () => ({
            organization: Boolean(
                organizationName.trim() && organizationTypeId,
            ),
            location: Boolean(countyId && subCountyId && wardId && villageId),
            account: Boolean(name.trim() && email.trim() && phone.trim()),
            security: Boolean(
                password &&
                passwordConfirmation &&
                password === passwordConfirmation,
            ),
        }),
        [
            organizationName,
            organizationTypeId,
            countyId,
            subCountyId,
            wardId,
            villageId,
            name,
            email,
            phone,
            password,
            passwordConfirmation,
        ],
    );

    // ─────────────────────────────────────────────────────────────────────
    // SUCCESS SCREEN
    // ─────────────────────────────────────────────────────────────────────
    if (successMessage) {
        return (
            <>
                <Head title="Registration successful" />
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/80 bg-card p-6 text-center shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)] sm:p-8">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:ring-emerald-800/50">
                        <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="space-y-1.5">
                        <h1 className="text-xl font-semibold tracking-tight text-foreground">
                            Registration successful
                        </h1>
                        <p className="max-w-md text-sm text-muted-foreground">
                            {successMessage}
                        </p>
                        <p className="max-w-md text-xs text-muted-foreground">
                            You will be able to log in once your organization
                            has been approved. If you have any questions, please
                            contact your administrator.
                        </p>
                    </div>
                    <div className="pt-2">
                        <TextLink href={login()}>Back to login</TextLink>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Register" />
            <Form
                {...store.form()}
                onSubmit={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        const target = e.target as HTMLElement;
                        if (target.tagName === "TEXTAREA") return;
                        e.preventDefault();
                    }
                }}
                transform={(data) => ({
                    ...data,
                    name: name.trim(),
                    email: email.trim(),
                    phone: phone.trim(),
                    organization_name: organizationName.trim(),
                    organization_type_id: organizationTypeId,
                    registration_number: registrationNumber.trim(),
                    year_established: yearEstablished,
                    county_id: countyId,
                    sub_county_id: subCountyId,
                    ward_id: wardId,
                    village_id: villageId,
                    password,
                    password_confirmation: passwordConfirmation,
                })}
                resetOnSuccess={["password", "password_confirmation"]}
                disableWhileProcessing
                className="flex w-full min-w-0 max-w-full flex-col gap-5"
            >
                {({ processing, errors, submit }) => {
                    const allErrors: Record<string, string | undefined> = {
                        ...errors,
                        ...clientErrors,
                    };

                    const stepErrorMap: Record<TabKey, boolean> = {
                        organization: Boolean(
                            allErrors.organization_name ||
                            allErrors.organization_type_id ||
                            allErrors.registration_number ||
                            allErrors.year_established,
                        ),
                        location: Boolean(
                            allErrors.county_id ||
                            allErrors.sub_county_id ||
                            allErrors.ward_id ||
                            allErrors.village_id,
                        ),
                        account: Boolean(
                            allErrors.name ||
                            allErrors.email ||
                            allErrors.phone,
                        ),
                        security: Boolean(
                            allErrors.password ||
                            allErrors.password_confirmation,
                        ),
                    };

                    return (
                        <>
                            {Object.keys(errors).length > 0 && (
                                <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive dark:bg-destructive/15">
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <p className="text-xs font-medium leading-relaxed sm:text-sm">
                                        Please correct the errors below and try
                                        again.
                                    </p>
                                </div>
                            )}

                            {/* Visual Stepper Header */}
                            <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-2 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
                                <div className="mb-2 flex items-center justify-between gap-2 px-1.5 pt-0.5">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-muted px-1.5 text-[11px] font-semibold tabular-nums text-foreground">
                                            {currentIndex + 1}/{STEPS.length}
                                        </span>
                                        <span className="truncate text-xs font-medium text-foreground">
                                            {currentStep.label}
                                        </span>
                                    </div>
                                    <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
                                        {Math.round(progressPercent)}%
                                    </span>
                                </div>

                                <div className="mx-1.5 mb-2.5 h-1 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>

                                <nav
                                    aria-label="Registration steps"
                                    className="grid w-full min-w-0 grid-cols-4 gap-1"
                                >
                                    {STEPS.map((step, idx) => {
                                        const isActive = step.key === activeTab;
                                        const hasErr = stepErrorMap[step.key];
                                        const isDone =
                                            completedMap[step.key] &&
                                            !hasErr &&
                                            idx !== currentIndex;
                                        const Icon = step.icon;

                                        return (
                                            <button
                                                key={step.key}
                                                type="button"
                                                disabled={processing}
                                                onClick={() =>
                                                    handleStepClick(
                                                        step.key,
                                                        idx,
                                                    )
                                                }
                                                aria-current={
                                                    isActive
                                                        ? "step"
                                                        : undefined
                                                }
                                                className={cn(
                                                    "flex min-w-0 flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-center transition-all sm:flex-row sm:gap-2 sm:px-2.5 sm:text-left",
                                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                                                    isActive
                                                        ? "bg-muted/80 text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]"
                                                        : hasErr
                                                          ? "text-rose-600 hover:bg-rose-500/5"
                                                          : "text-muted-foreground hover:bg-muted/45 hover:text-foreground",
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-semibold transition-colors",
                                                        hasErr
                                                            ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/50"
                                                            : isActive
                                                              ? "border-primary/25 bg-primary text-primary-foreground shadow-sm"
                                                              : isDone
                                                                ? "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-800/70 dark:bg-emerald-950/40"
                                                                : "border-border/70 bg-background text-muted-foreground",
                                                    )}
                                                >
                                                    {hasErr ? (
                                                        <AlertCircle className="h-3.5 w-3.5" />
                                                    ) : isDone ? (
                                                        <Check className="h-3.5 w-3.5" />
                                                    ) : (
                                                        <Icon className="h-3.5 w-3.5" />
                                                    )}
                                                </span>
                                                <span className="w-full truncate text-[11px] font-medium sm:text-xs">
                                                    {step.shortLabel}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </nav>
                            </div>

                            {/* Step Content Card */}
                            <div className="w-full min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)] sm:p-6">
                                <div className="mb-5 flex items-start gap-3 border-b border-border/60 pb-4">
                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                                        <currentStep.icon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                                            {currentStep.label}
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {currentStep.description}
                                        </p>
                                    </div>
                                </div>

                                {/* ============ ORGANIZATION ============ */}
                                {activeTab === "organization" && (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="min-w-0 space-y-1.5 sm:col-span-2">
                                            <Label htmlFor="organization_name">
                                                Organization name{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="organization_name"
                                                name="organization_name"
                                                type="text"
                                                value={organizationName}
                                                onChange={(e) => {
                                                    setOrganizationName(
                                                        e.target.value,
                                                    );
                                                    clearClientError(
                                                        "organization_name",
                                                    );
                                                }}
                                                aria-invalid={Boolean(
                                                    allErrors.organization_name,
                                                )}
                                                className={cn(
                                                    "w-full",
                                                    allErrors.organization_name &&
                                                        "border-destructive",
                                                )}
                                                placeholder="e.g. Hope Community Centre"
                                            />
                                            <InputError
                                                message={
                                                    allErrors.organization_name
                                                }
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5 sm:col-span-2">
                                            <Label htmlFor="organization_type_id">
                                                Organization type{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="w-full min-w-0 [&_.system-select__control]:w-full [&_.system-select__container]:w-full">
                                                <CustomReactSelect
                                                    id="organization_type_id"
                                                    value={organizationTypeId}
                                                    onChange={(val) => {
                                                        setOrganizationTypeId(
                                                            val,
                                                        );
                                                        clearClientError(
                                                            "organization_type_id",
                                                        );
                                                    }}
                                                    options={
                                                        organizationTypeOptions
                                                    }
                                                    placeholder="Select type"
                                                />
                                            </div>
                                            <InputError
                                                message={
                                                    allErrors.organization_type_id
                                                }
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="registration_number">
                                                Registration number
                                            </Label>
                                            <Input
                                                id="registration_number"
                                                name="registration_number"
                                                type="text"
                                                value={registrationNumber}
                                                onChange={(e) =>
                                                    setRegistrationNumber(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Optional"
                                                className="w-full"
                                            />
                                            <InputError
                                                message={
                                                    errors.registration_number
                                                }
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="year_established">
                                                Year established
                                            </Label>
                                            <Input
                                                id="year_established"
                                                name="year_established"
                                                type="number"
                                                min={1900}
                                                max={new Date().getFullYear()}
                                                value={yearEstablished}
                                                onChange={(e) =>
                                                    setYearEstablished(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Optional"
                                                className="w-full tabular-nums"
                                            />
                                            <InputError
                                                message={
                                                    errors.year_established
                                                }
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* ============ LOCATION ============ */}
                                {activeTab === "location" && (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="county_select">
                                                County{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="w-full min-w-0 [&_.system-select__control]:w-full [&_.system-select__container]:w-full">
                                                <CustomReactSelect
                                                    id="county_select"
                                                    value={countyId}
                                                    onChange={(v) => {
                                                        setCountyId(v);
                                                        setSubCountyId("");
                                                        setWardId("");
                                                        setVillageId("");
                                                        clearClientError(
                                                            "county_id",
                                                        );
                                                    }}
                                                    options={countyOptions}
                                                    placeholder="Select county"
                                                />
                                            </div>
                                            <InputError
                                                message={allErrors.county_id}
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="sub_county_select">
                                                Sub-county{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="w-full min-w-0 [&_.system-select__control]:w-full [&_.system-select__container]:w-full">
                                                <CustomReactSelect
                                                    id="sub_county_select"
                                                    value={subCountyId}
                                                    onChange={(v) => {
                                                        setSubCountyId(v);
                                                        setWardId("");
                                                        setVillageId("");
                                                        clearClientError(
                                                            "sub_county_id",
                                                        );
                                                    }}
                                                    options={subCountyOptions}
                                                    placeholder={
                                                        countyId
                                                            ? "Select sub-county"
                                                            : "Select county first"
                                                    }
                                                    isDisabled={!countyId}
                                                />
                                            </div>
                                            <InputError
                                                message={
                                                    allErrors.sub_county_id
                                                }
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="ward_select">
                                                Ward{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="w-full min-w-0 [&_.system-select__control]:w-full [&_.system-select__container]:w-full">
                                                <CustomReactSelect
                                                    id="ward_select"
                                                    value={wardId}
                                                    onChange={(v) => {
                                                        setWardId(v);
                                                        setVillageId("");
                                                        clearClientError(
                                                            "ward_id",
                                                        );
                                                    }}
                                                    options={wardOptions}
                                                    placeholder={
                                                        subCountyId
                                                            ? "Select ward"
                                                            : "Select sub-county first"
                                                    }
                                                    isDisabled={!subCountyId}
                                                />
                                            </div>
                                            <InputError
                                                message={allErrors.ward_id}
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="village_select">
                                                Village{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="w-full min-w-0 [&_.system-select__control]:w-full [&_.system-select__container]:w-full">
                                                <CustomReactSelect
                                                    id="village_select"
                                                    value={villageId}
                                                    onChange={(v) => {
                                                        setVillageId(v);
                                                        clearClientError(
                                                            "village_id",
                                                        );
                                                    }}
                                                    options={villageOptions}
                                                    placeholder={
                                                        wardId
                                                            ? "Select village"
                                                            : "Select ward first"
                                                    }
                                                    isDisabled={!wardId}
                                                />
                                            </div>
                                            <InputError
                                                message={allErrors.village_id}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* ============ ACCOUNT ============ */}
                                {activeTab === "account" && (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="min-w-0 space-y-1.5 sm:col-span-2">
                                            <Label htmlFor="name">
                                                Your full name{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="name"
                                                name="name"
                                                type="text"
                                                value={name}
                                                onChange={(e) => {
                                                    setName(e.target.value);
                                                    clearClientError("name");
                                                }}
                                                aria-invalid={Boolean(
                                                    allErrors.name,
                                                )}
                                                className={cn(
                                                    "w-full",
                                                    allErrors.name &&
                                                        "border-destructive",
                                                )}
                                                placeholder="Full name"
                                            />
                                            <InputError
                                                message={allErrors.name}
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="email">
                                                Email address{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="email"
                                                name="email"
                                                type="email"
                                                value={email}
                                                onChange={(e) => {
                                                    setEmail(e.target.value);
                                                    clearClientError("email");
                                                }}
                                                aria-invalid={Boolean(
                                                    allErrors.email,
                                                )}
                                                className={cn(
                                                    "w-full",
                                                    allErrors.email &&
                                                        "border-destructive",
                                                )}
                                                placeholder="email@example.com"
                                            />
                                            <InputError
                                                message={allErrors.email}
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="phone">
                                                Phone{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="phone"
                                                name="phone"
                                                type="tel"
                                                value={phone}
                                                onChange={(e) => {
                                                    setPhone(e.target.value);
                                                    clearClientError("phone");
                                                }}
                                                aria-invalid={Boolean(
                                                    allErrors.phone,
                                                )}
                                                className={cn(
                                                    "w-full",
                                                    allErrors.phone &&
                                                        "border-destructive",
                                                )}
                                                placeholder="+254 7XX XXX XXX"
                                            />
                                            <InputError
                                                message={allErrors.phone}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* ============ SECURITY ============ */}
                                {activeTab === "security" && (
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="password">
                                                Password{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                value={password}
                                                onChange={(e) => {
                                                    setPassword(e.target.value);
                                                    clearClientError(
                                                        "password",
                                                    );
                                                }}
                                                placeholder="Password"
                                                passwordrules={passwordRules}
                                                className="w-full"
                                            />
                                            <InputError
                                                message={allErrors.password}
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <Label htmlFor="password_confirmation">
                                                Confirm password{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <PasswordInput
                                                id="password_confirmation"
                                                name="password_confirmation"
                                                value={passwordConfirmation}
                                                onChange={(e) => {
                                                    setPasswordConfirmation(
                                                        e.target.value,
                                                    );
                                                    clearClientError(
                                                        "password_confirmation",
                                                    );
                                                }}
                                                placeholder="Confirm password"
                                                passwordrules={passwordRules}
                                                className="w-full"
                                            />
                                            <InputError
                                                message={
                                                    allErrors.password_confirmation
                                                }
                                            />
                                            {password &&
                                                passwordConfirmation &&
                                                password ===
                                                    passwordConfirmation && (
                                                    <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                                        <Check className="h-3 w-3" />
                                                        Passwords match
                                                    </p>
                                                )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ---------------- Footer Actions ---------------- */}
                            <div className="flex flex-col gap-4">
                                <FormFooter
                                    currentIndex={currentIndex}
                                    totalTabs={STEPS.length}
                                    isFirst={isFirst}
                                    isLast={isLast}
                                    processing={processing}
                                    submitLabel="Create account"
                                    onPrevious={handlePrev}
                                    onNext={handleNext}
                                    onSubmit={() => handleSubmitClick(submit)}
                                />

                                <div className="text-center text-sm text-muted-foreground">
                                    Already have an account?{" "}
                                    <TextLink href={login()}>Log in</TextLink>
                                </div>
                            </div>
                        </>
                    );
                }}
            </Form>
        </>
    );
}

Register.layout = {
    title: "Create an account",
    description: "Register your organization and create your account",
};
