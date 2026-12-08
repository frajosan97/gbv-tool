import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { UserForm } from "@/components/forms/user-form";

import { index as users } from "@/routes/users";

import type { UsersCreateProps } from "@/types";

export default function UsersCreate({ lookups, can }: UsersCreateProps) {
    if (!can.create) {
        return (
            <>
                <Head title="New user" />
                <div className="flex flex-1 items-center justify-center p-6">
                    <p className="text-sm text-muted-foreground">
                        You do not have permission to create users.
                    </p>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="New user" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="New user"
                    icon={
                        <div className="rounded-lg bg-primary/10 p-2 text-primary">
                            <UserPlus className="h-5 w-5" />
                        </div>
                    }
                    meta={<span>Create a staff account and assign roles</span>}
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={users.url()}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                <UserForm
                    mode="create"
                    submitUrl="/users"
                    cancelUrl={users.url()}
                    lookups={lookups}
                />
            </div>
        </>
    );
}

UsersCreate.layout = {
    breadcrumbs: [
        { title: "Users", href: users.url() },
        { title: "New", href: "/users/create" },
    ],
};
