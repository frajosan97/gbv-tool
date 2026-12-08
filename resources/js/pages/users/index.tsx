import { Head, Link, router } from "@inertiajs/react";
import {
    Eye,
    KeyRound,
    Pencil,
    Plus,
    Power,
    RotateCcw,
    ShieldCheck,
    Trash2,
    UserCog,
    Users,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";

import { index as users, create as createUser } from "@/routes/users";

import type {
    Column,
    Lookup,
    UserFilters,
    UserRow,
    UsersIndexProps,
} from "@/types";

const ACTIVE_OPTIONS = [
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
];

const TRASHED_OPTIONS = [
    { value: "with", label: "Include deleted" },
    { value: "only", label: "Deleted only" },
];

function compactParams(
    obj: Record<string, unknown>,
): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (value === undefined || value === null || value === "") continue;
        out[key] = value as string | number | boolean;
    }
    return out;
}

function initials(name: string): string {
    return name
        .split(" ")
        .map((p) => p[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

function RoleBadges({ roles }: { roles: { id: number; name: string }[] }) {
    if (!roles?.length) return <span className="text-muted-foreground">—</span>;
    return (
        <div className="flex flex-wrap gap-1">
            {roles.map((r) => (
                <Badge
                    key={r.id}
                    variant="outline"
                    className="border-0 bg-indigo-100 text-[10px] text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300"
                >
                    {r.name}
                </Badge>
            ))}
        </div>
    );
}

function ActiveBadge({ active }: { active: boolean }) {
    return active ? (
        <Badge
            variant="outline"
            className="border-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
        >
            Active
        </Badge>
    ) : (
        <Badge
            variant="outline"
            className="border-0 bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300"
        >
            Inactive
        </Badge>
    );
}

export default function UsersIndex({
    users: paginator,
    filters,
    lookups,
    can,
}: UsersIndexProps) {
    const { county_id, partner_id, role, is_active, trashed } = filters;

    const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const applyExtra = useCallback(
        (patch: Partial<UserFilters>) => {
            router.get(users.url(), compactParams({ ...filters, ...patch }), {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters],
    );

    const requestDelete = useCallback((u: UserRow) => setDeleteTarget(u), []);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/users/${deleteTarget.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }, [deleteTarget]);

    const cancelDelete = useCallback(() => {
        if (deleting) return;
        setDeleteTarget(null);
    }, [deleting]);

    const handleRefresh = useCallback(() => {
        setIsRefreshing(true);
        router.reload({ onFinish: () => setIsRefreshing(false) });
    }, []);

    const toggleActive = useCallback((u: UserRow) => {
        router.patch(`/users/${u.id}/toggle-active`, undefined, {
            preserveScroll: true,
        });
    }, []);

    const restore = useCallback((u: UserRow) => {
        router.patch(`/users/${u.id}/restore`, undefined, {
            preserveScroll: true,
        });
    }, []);

    const countyOptions = useMemo(
        () =>
            lookups.counties.map((c: Lookup) => ({
                value: String(c.id),
                label: c.name,
            })),
        [lookups.counties],
    );

    const partnerOptions = useMemo(
        () =>
            lookups.partners.map((p: Lookup) => ({
                value: String(p.id),
                label: p.name,
            })),
        [lookups.partners],
    );

    const roleOptions = useMemo(
        () => lookups.roles.map((r: string) => ({ value: r, label: r })),
        [lookups.roles],
    );

    const extraFilters = useMemo(
        () => [
            {
                key: "county_id" as const,
                placeholder: "County",
                value: county_id,
                options: countyOptions,
                width: "w-[160px]",
            },
            {
                key: "partner_id" as const,
                placeholder: "Partner",
                value: partner_id,
                options: partnerOptions,
                width: "w-[160px]",
            },
            {
                key: "role" as const,
                placeholder: "Role",
                value: role,
                options: roleOptions,
                width: "w-[160px]",
            },
            {
                key: "is_active" as const,
                placeholder: "Status",
                value: is_active,
                options: ACTIVE_OPTIONS,
                width: "w-[120px]",
            },
            {
                key: "trashed" as const,
                placeholder: "Deleted",
                value: trashed,
                options: TRASHED_OPTIONS,
                width: "w-[150px]",
            },
        ],
        [
            county_id,
            partner_id,
            role,
            is_active,
            trashed,
            countyOptions,
            partnerOptions,
            roleOptions,
        ],
    );

    const toolbar = useMemo(
        () => (
            <>
                {extraFilters.map((f) => (
                    <Select
                        key={f.key}
                        value={f.value || "all"}
                        onValueChange={(v) =>
                            applyExtra({ [f.key]: v === "all" ? "" : v })
                        }
                    >
                        <SelectTrigger className={`h-9 ${f.width}`}>
                            <SelectValue placeholder={f.placeholder} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                All {f.placeholder.toLowerCase()}
                            </SelectItem>
                            {f.options.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                    {o.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ))}
            </>
        ),
        [extraFilters, applyExtra],
    );

    const columns = useMemo<Column<UserRow>[]>(
        () => [
            {
                key: "name",
                label: "User",
                icon: Users,
                sortable: true,
                headerClassName: "w-[28%]",
                cell: (u) => (
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                            {initials(u.name)}
                        </div>
                        <div className="flex min-w-0 flex-col">
                            <Link
                                href={`/users/${u.id}`}
                                className="truncate font-medium hover:underline"
                            >
                                {u.name}
                            </Link>
                            <span className="truncate text-xs text-muted-foreground">
                                {u.email}
                            </span>
                        </div>
                    </div>
                ),
            },
            {
                key: "phone",
                label: "Phone",
                headerClassName: "w-[14%]",
                cell: (u) => u.phone || "—",
            },
            {
                key: "roles",
                label: "Roles",
                headerClassName: "w-[20%]",
                cell: (u) => <RoleBadges roles={u.roles ?? []} />,
            },
            {
                key: "partner_id",
                label: "Partner",
                headerClassName: "w-[14%]",
                cell: (u) => u.partner?.name ?? "—",
            },
            {
                key: "county_id",
                label: "County",
                headerClassName: "w-[12%]",
                cell: (u) => u.county?.name ?? "—",
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                headerClassName: "w-[10%] text-center",
                className: "text-center",
                cell: (u) => <ActiveBadge active={u.is_active} />,
            },
        ],
        [],
    );

    const rowKey = useCallback((u: UserRow) => u.id, []);

    const rowActions = useCallback(
        (u: UserRow) => {
            const busy = deleting && deleteTarget?.id === u.id;
            const isDeleted = !!u.deleted_at;

            return (
                <>
                    <Button variant="ghost" size="icon" asChild title="View">
                        <Link href={`/users/${u.id}`}>
                            <Eye className="h-4 w-4" />
                        </Link>
                    </Button>

                    {can.manage && !isDeleted && (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                title={u.is_active ? "Deactivate" : "Activate"}
                                onClick={() => toggleActive(u)}
                            >
                                <Power
                                    className={
                                        u.is_active
                                            ? "h-4 w-4 text-emerald-600"
                                            : "h-4 w-4 text-muted-foreground"
                                    }
                                />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                asChild
                                title="Edit"
                            >
                                <Link href={`/users/${u.id}/edit`}>
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Delete"
                                disabled={busy}
                                onClick={() => requestDelete(u)}
                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 dark:hover:bg-rose-900/20"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}

                    {can.manage && isDeleted && (
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Restore"
                            onClick={() => restore(u)}
                        >
                            <RotateCcw className="h-4 w-4 text-emerald-600" />
                        </Button>
                    )}
                </>
            );
        },
        [
            deleting,
            deleteTarget,
            requestDelete,
            can.manage,
            toggleActive,
            restore,
        ],
    );

    return (
        <>
            <Head title="Users" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="User management"
                    icon={
                        <div className="rounded-lg bg-primary/10 p-2 text-primary">
                            <UserCog className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <span>
                            {paginator.total}{" "}
                            {paginator.total === 1 ? "account" : "accounts"}
                        </span>
                    }
                    onRefresh={handleRefresh}
                    isRefreshing={isRefreshing}
                    actions={
                        can.create && (
                            <Button size="sm" asChild>
                                <Link href={createUser()}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    New user
                                </Link>
                            </Button>
                        )
                    }
                />

                <DataTable<UserRow, UserFilters>
                    paginator={paginator}
                    filters={filters}
                    columns={columns}
                    routeName="users.index"
                    rowKey={rowKey}
                    searchPlaceholder="Search name, email, phone, badge…"
                    toolbar={toolbar}
                    actions={rowActions}
                    emptyIcon={Users}
                    emptyTitle="No users found"
                    emptyDescription="Try adjusting filters or create a new account."
                    defaultSort="created_at"
                    defaultDir="desc"
                />
            </div>

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) cancelDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete user?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will deactivate and soft-delete{" "}
                            <span className="font-medium text-foreground">
                                {deleteTarget?.name ?? ""}
                            </span>
                            . The account can be restored later.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            disabled={deleting}
                            onClick={cancelDelete}
                        >
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleting}
                            onClick={(e) => {
                                e.preventDefault();
                                confirmDelete();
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

UsersIndex.layout = {
    breadcrumbs: [{ title: "Users", href: users() }],
};
