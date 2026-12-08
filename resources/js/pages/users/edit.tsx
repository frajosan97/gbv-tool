import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { UserForm } from "@/components/forms/user-form";

import { index as users } from "@/routes/users";

import type { UsersEditProps } from "@/types";

export default function UsersEdit({ user, lookups, can }: UsersEditProps) {
    const editUrl = `/users/${user.id}`;

    if (!can.update) {
        return (
            <>
                <Head title={`Edit ${user.name}`} />
                <div className="flex flex-1 items-center justify-center p-6">
                    <p className="text-sm text-muted-foreground">
                        You do not have permission to edit this user.
                    </p>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title={`Edit ${user.name}`} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={`Edit ${user.name}`}
                    icon={
                        <div className="rounded-lg bg-primary/10 p-2 text-primary">
                            <Pencil className="h-5 w-5" />
                        </div>
                    }
                    meta={<span>{user.email}</span>}
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={editUrl}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                <UserForm
                    mode="edit"
                    user={user}
                    submitUrl={editUrl}
                    cancelUrl={editUrl}
                    lookups={lookups}
                />
            </div>
        </>
    );
}

UsersEdit.layout = {
    breadcrumbs: [{ title: "Users", href: users.url() }],
};
