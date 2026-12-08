import { Head, router, setLayoutProps } from "@inertiajs/react";
import {
    BadgeCheck,
    Building2,
    Calendar,
    CalendarClock,
    CheckCircle2,
    FileText,
    KeyRound,
    Mail,
    MapPin,
    Pencil,
    Phone,
    ShieldCheck,
    ShieldOff,
    StickyNote,
    Trash2,
    UserCog,
    UserRound,
    XCircle,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/formatters";

import { index as usersIndex, show as usersShow } from "@/routes/users";

import type { UserRow } from "@/types";

// ---------- Helpers ----------

const easeOut = [0.16, 1, 0.3, 1] as const;

function initials(name: string): string {
    return name
        .split(" ")
        .map((p) => p[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

function formatDateTime(iso: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function ActiveBadge({ active }: { active: boolean }) {
    return active ? (
        <Badge className="rounded-full border-none bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-600/90">
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            Active
        </Badge>
    ) : (
        <Badge className="rounded-full border-none bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-600/90">
            <XCircle className="mr-1.5 h-3.5 w-3.5" />
            Inactive
        </Badge>
    );
}

function VerifiedBadge({ verified }: { verified: boolean }) {
    return verified ? (
        <Badge className="rounded-full border-none bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-600/90">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
            Verified
        </Badge>
    ) : (
        <Badge className="rounded-full border-none bg-slate-500 px-3 py-1 font-semibold text-white hover:bg-slate-500/90">
            <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
            Unverified
        </Badge>
    );
}

function RoleBadges({ roles }: { roles: { id: number; name: string }[] }) {
    if (!roles?.length) {
        return <span className="text-muted-foreground">No roles assigned</span>;
    }
    return (
        <div className="flex flex-wrap gap-1.5">
            {roles.map((r) => (
                <Badge
                    key={r.id}
                    variant="outline"
                    className="border-0 bg-indigo-100 text-xs text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300"
                >
                    {r.name}
                </Badge>
            ))}
        </div>
    );
}

// ---------- Timeline (mirrors CaseTimelineTab contract) ----------

/** Same shape as `CaseTimelineTab`'s `TimelineEvent`, narrowed to user events. */
export type UserTimelineEventType =
    | "account"
    | "verification"
    | "login"
    | "role"
    | "status"
    | "note";

export interface UserTimelineEvent {
    id: string;
    type: UserTimelineEventType;
    title: string;
    description?: string;
    actor?: string;
    timestamp: string;
}

const USER_EVENT_ICONS: Record<
    UserTimelineEventType,
    React.ComponentType<{ className?: string }>
> = {
    account: UserRound,
    verification: BadgeCheck,
    login: KeyRound,
    role: ShieldCheck,
    status: CheckCircle2,
    note: StickyNote,
};

const USER_EVENT_COLORS: Record<UserTimelineEventType, string> = {
    account: "bg-primary text-primary-foreground",
    verification: "bg-emerald-600 text-white",
    login: "bg-sky-600 text-white",
    role: "bg-violet-600 text-white",
    status: "bg-amber-500 text-white",
    note: "bg-slate-600 text-white",
};

/** Build a `TimelineEvent[]` from the `UserRow` we already have. */
function buildTimeline(user: UserRow): UserTimelineEvent[] {
    const events: UserTimelineEvent[] = [];

    if (user.created_at) {
        events.push({
            id: "account-created",
            type: "account",
            title: "Account created",
            description: user.partner?.name
                ? `Registered under ${user.partner.name}`
                : undefined,
            timestamp: user.created_at,
        });
    }

    if (user.email_verified_at) {
        events.push({
            id: "email-verified",
            type: "verification",
            title: "Email verified",
            timestamp: user.email_verified_at,
        });
    }

    if (user.roles?.length) {
        events.push({
            id: "roles-assigned",
            type: "role",
            title:
                user.roles.length === 1
                    ? `Role assigned: ${user.roles[0].name}`
                    : `Roles assigned: ${user.roles.map((r) => r.name).join(", ")}`,
            timestamp: user.created_at ?? new Date().toISOString(),
        });
    }

    if (user.last_login_at) {
        events.push({
            id: "last-login",
            type: "login",
            title: "Last sign-in",
            timestamp: user.last_login_at,
        });
    }

    if (!user.is_active) {
        events.push({
            id: "account-inactive",
            type: "status",
            title: "Account deactivated",
            description:
                "Sign-in is blocked until a super admin reactivates the account.",
            timestamp: user.created_at ?? new Date().toISOString(),
        });
    }

    return events;
}

function UserTimeline({ events }: { events: UserTimelineEvent[] }) {
    const sorted = useMemo(
        () =>
            [...events].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
        [events],
    );

    if (sorted.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground/40" />
                <p className="mt-3 text-sm font-medium">No activity yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                    Account activity will appear here as actions are taken.
                </p>
            </div>
        );
    }

    return (
        <ol className="relative space-y-6 border-l border-border pl-6">
            {sorted.map((event) => {
                const Icon = USER_EVENT_ICONS[event.type];
                return (
                    <li key={event.id} className="relative">
                        <span
                            className={cn(
                                "absolute -left-[calc(1.5rem+0.75rem)] flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-background",
                                USER_EVENT_COLORS[event.type],
                            )}
                        >
                            <Icon className="h-3 w-3" />
                        </span>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="text-sm font-semibold">
                                {event.title}
                            </h4>
                            <time className="text-xs text-muted-foreground">
                                {formatDate(event.timestamp)}
                            </time>
                        </div>
                        {event.description && (
                            <p className="mt-1 text-sm text-muted-foreground">
                                {event.description}
                            </p>
                        )}
                        {event.actor && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <UserRound className="h-3 w-3" />
                                {event.actor}
                            </p>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

// ---------- Page ----------

type Tab = "profile" | "roles" | "activity";

interface UserShowProps {
    user: UserRow;
    can?: {
        update?: boolean;
        delete?: boolean;
        restore?: boolean;
    };
}

export default function UserShow({ user, can }: UserShowProps) {
    setLayoutProps({
        breadcrumbs: [
            { title: "Users", href: usersIndex() },
            { title: user.name, href: usersShow(user.id) },
        ],
    });

    const [tab, setTab] = useState<Tab>("profile");
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const [confirmToggleOpen, setConfirmToggleOpen] = useState(false);
    const [toggling, setToggling] = useState(false);

    // ---------- Actions ----------

    const handleDelete = useCallback(() => {
        setDeleting(true);
        router.delete(`/users/${user.id}`, {
            onFinish: () => {
                setDeleting(false);
                setConfirmDeleteOpen(false);
            },
        });
    }, [user.id]);

    const confirmToggle = useCallback(() => {
        setToggling(true);
        router.patch(`/users/${user.id}/toggle-active`, undefined, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    user.is_active ? "User deactivated." : "User activated.",
                );
            },
            onError: () => toast.error("Could not update user status."),
            onFinish: () => {
                setToggling(false);
                setConfirmToggleOpen(false);
            },
        });
    }, [user.id, user.is_active]);

    const refresh = useCallback(() => {
        setRefreshing(true);
        router.reload({
            only: ["user"],
            onSuccess: () => toast.success("User data refreshed."),
            onError: () => toast.error("Failed to refresh user."),
            onFinish: () => setRefreshing(false),
        });
    }, []);

    // ---------- Derived data ----------

    const locationParts = useMemo<string[]>(
        () =>
            [
                user.village?.name,
                user.ward?.name,
                user.sub_county?.name,
                user.county?.name,
            ].filter((v): v is string => Boolean(v)),
        [user],
    );

    const timeline = useMemo(() => buildTimeline(user), [user]);

    // ---------- Stats ----------

    const stats: StatCardData[] = [
        {
            id: "roles",
            label: "Roles",
            value: user.roles?.length ?? 0,
            icon: ShieldCheck,
            accent: true,
        },
        {
            id: "status",
            label: "Status",
            value: user.is_active ? "Active" : "Inactive",
            icon: user.is_active ? CheckCircle2 : XCircle,
            tone: user.is_active ? "success" : "danger",
        },
        {
            id: "partner",
            label: "Partner",
            value: user.partner?.name ?? "—",
            icon: Building2,
        },
        {
            id: "last-login",
            label: "Last login",
            value: user.last_login_at
                ? formatDate(user.last_login_at)
                : "Never",
            icon: CalendarClock,
            tone: "warning",
        },
    ];

    // ---------- Tab metadata ----------

    const tabs: {
        id: Tab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        badge?: number;
    }[] = [
        { id: "profile", label: "Profile", icon: UserRound },
        {
            id: "roles",
            label: "Roles & permissions",
            icon: ShieldCheck,
            badge: user.roles?.length ?? 0,
        },
        {
            id: "activity",
            label: "Activity",
            icon: Calendar,
            badge: timeline.length,
        },
    ];

    // ---------- Render ----------

    return (
        <>
            <Head title={`${user.name} — User Profile`} />

            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                <PageHeader
                    title={user.name}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground ring-1 ring-primary/20">
                            {initials(user.name)}
                        </div>
                    }
                    meta={
                        <>
                            <span>{user.email}</span>
                            {user.phone && (
                                <>
                                    <span className="mx-2">•</span>
                                    <span>{user.phone}</span>
                                </>
                            )}
                            {user.badge_number && (
                                <>
                                    <span className="mx-2">•</span>
                                    <span>
                                        Badge{" "}
                                        <span className="font-medium text-foreground">
                                            {user.badge_number}
                                        </span>
                                    </span>
                                </>
                            )}
                            {user.partner && (
                                <>
                                    <span className="mx-2">•</span>
                                    <span>{user.partner.name}</span>
                                </>
                            )}
                        </>
                    }
                    statuses={
                        <>
                            <ActiveBadge active={user.is_active} />
                            <VerifiedBadge
                                verified={!!user.email_verified_at}
                            />
                        </>
                    }
                    backHref={usersIndex.url()}
                    onRefresh={refresh}
                    isRefreshing={refreshing}
                    actions={
                        <>
                            {can?.update !== false && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConfirmToggleOpen(true)}
                                    disabled={toggling}
                                    className={cn(
                                        user.is_active
                                            ? "text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-900/20"
                                            : "text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20",
                                    )}
                                >
                                    {user.is_active ? (
                                        <>
                                            <ShieldOff className="mr-2 h-4 w-4" />
                                            Deactivate
                                        </>
                                    ) : (
                                        <>
                                            <ShieldCheck className="mr-2 h-4 w-4" />
                                            Activate
                                        </>
                                    )}
                                </Button>
                            )}
                            {can?.update !== false && (
                                <Button variant="outline" size="sm" asChild>
                                    <a href={`/users/${user.id}/edit`}>
                                        <Pencil className="h-4 w-4" />
                                    </a>
                                </Button>
                            )}
                            {can?.delete !== false && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConfirmDeleteOpen(true)}
                                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-900/20"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    }
                />

                <StatsCards data={stats} cols={4} />

                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.25, ease: easeOut }}
                    className="overflow-hidden rounded-xl border bg-card shadow-sm"
                >
                    <div className="flex w-full flex-wrap items-center border-b px-3 pt-1">
                        {tabs.map((t) => {
                            const Icon = t.icon;
                            const active = tab === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setTab(t.id)}
                                    className={cn(
                                        "relative flex items-center gap-1.5 rounded-sm px-3 py-3 text-sm font-medium outline-none transition-colors focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {t.label}
                                    {t.badge !== undefined && t.badge > 0 && (
                                        <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                                            {t.badge}
                                        </span>
                                    )}
                                    {active && (
                                        <motion.div
                                            layoutId="user-tab-underline"
                                            className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-full bg-primary"
                                            transition={{
                                                type: "spring",
                                                stiffness: 380,
                                                damping: 30,
                                            }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="p-5">
                        {tab === "profile" && (
                            <ProfileTab
                                user={user}
                                locationParts={locationParts}
                            />
                        )}
                        {tab === "roles" && (
                            <RolesTab roles={user.roles ?? []} />
                        )}
                        {tab === "activity" && (
                            <UserTimeline events={timeline} />
                        )}
                    </div>
                </motion.div>
            </div>

            {/* ---------- Toggle active dialog ---------- */}
            <AlertDialog
                open={confirmToggleOpen}
                onOpenChange={(open) => !toggling && setConfirmToggleOpen(open)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {user.is_active
                                ? "Deactivate user?"
                                : "Activate user?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {user.is_active ? (
                                <>
                                    This will prevent{" "}
                                    <span className="font-medium text-foreground">
                                        {user.name}
                                    </span>{" "}
                                    from signing in. Their data and history
                                    remain intact and they can be reactivated at
                                    any time.
                                </>
                            ) : (
                                <>
                                    This will allow{" "}
                                    <span className="font-medium text-foreground">
                                        {user.name}
                                    </span>{" "}
                                    to sign in and resume work.
                                </>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            disabled={toggling}
                            onClick={() => setConfirmToggleOpen(false)}
                        >
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={toggling}
                            onClick={(e) => {
                                e.preventDefault();
                                confirmToggle();
                            }}
                            className={
                                user.is_active
                                    ? "bg-rose-600 text-white hover:bg-rose-700"
                                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }
                        >
                            {toggling
                                ? "Working…"
                                : user.is_active
                                  ? "Deactivate"
                                  : "Activate"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* ---------- Delete dialog ---------- */}
            <AlertDialog
                open={confirmDeleteOpen}
                onOpenChange={(open) => !deleting && setConfirmDeleteOpen(open)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete user?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will soft-delete{" "}
                            <span className="font-medium text-foreground">
                                {user.name}
                            </span>
                            . They will lose access immediately. The account can
                            be restored by a super admin.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            disabled={deleting}
                            onClick={() => setConfirmDeleteOpen(false)}
                        >
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleting}
                            onClick={(e) => {
                                e.preventDefault();
                                handleDelete();
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? "Deleting…" : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

UserShow.layout = {
    breadcrumbs: [{ title: "Users", href: usersIndex.url() }],
};

// ---------- Sub-tab components ----------

function ProfileTab({
    user,
    locationParts,
}: {
    user: UserRow;
    locationParts: string[];
}) {
    return (
        <div className="grid gap-5 sm:grid-cols-2">
            <Field icon={Mail} label="Email">
                {user.email}
            </Field>
            <Field icon={Phone} label="Phone">
                {user.phone || "—"}
            </Field>
            <Field icon={UserCog} label="Badge number">
                {user.badge_number || "—"}
            </Field>
            <Field icon={Building2} label="Partner">
                {user.partner?.name ?? "—"}
            </Field>
            <Field icon={MapPin} label="Location">
                {locationParts.length ? locationParts.join(" · ") : "—"}
            </Field>
            <Field icon={CalendarClock} label="Last login">
                {formatDateTime(user.last_login_at)}
            </Field>
            <Field icon={KeyRound} label="Account created">
                {formatDateTime(user.created_at)}
            </Field>
            <Field icon={BadgeCheck} label="Email verified">
                {user.email_verified_at
                    ? formatDateTime(user.email_verified_at)
                    : "Not verified"}
            </Field>
        </div>
    );
}

function Field({
    icon: Icon,
    label,
    children,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex items-start gap-3 rounded-lg border bg-muted/20 p-3">
            <div className="mt-0.5 rounded-md bg-primary/10 p-1.5 text-primary">
                <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                    {label}
                </p>
                <p className="mt-0.5 break-words text-sm font-medium text-foreground">
                    {children}
                </p>
            </div>
        </div>
    );
}

function RolesTab({ roles }: { roles: { id: number; name: string }[] }) {
    if (!roles.length) {
        return (
            <p className="py-6 text-center text-sm text-muted-foreground">
                No roles have been assigned to this user yet.
            </p>
        );
    }
    return (
        <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
                {roles.length} role{roles.length === 1 ? "" : "s"} assigned.
                Permissions are inherited from each role.
            </p>
            <RoleBadges roles={roles} />
        </div>
    );
}
