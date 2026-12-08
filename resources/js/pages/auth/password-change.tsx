import { Form, Head } from "@inertiajs/react";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { update } from "@/routes/password/change";

type Props = {
    status?: string;
    mustChange?: boolean;
    passwordRules: string;
};

export default function PasswordChange({
    status,
    mustChange,
    passwordRules,
}: Props) {
    return (
        <>
            <Head title="Change password" />

            {status && (
                <div className="mb-4 rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <Form
                {...update.form()}
                resetOnSuccess={[
                    "current_password",
                    "password",
                    "password_confirmation",
                ]}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="current_password">
                                Current password
                            </Label>
                            <PasswordInput
                                id="current_password"
                                name="current_password"
                                autoComplete="current-password"
                                className="mt-1 block w-full"
                                autoFocus
                                placeholder="Current password"
                                passwordrules={passwordRules}
                            />
                            <InputError
                                message={errors.current_password}
                                className="mt-2"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">New password</Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                placeholder="New password"
                                passwordrules={passwordRules}
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                Confirm new password
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                placeholder="Confirm new password"
                                passwordrules={passwordRules}
                            />
                            <InputError
                                message={errors.password_confirmation}
                                className="mt-2"
                            />
                        </div>

                        <Button
                            type="submit"
                            className="mt-4 w-full"
                            disabled={processing}
                            data-test="password-change-button"
                        >
                            {processing && <Spinner />}
                            {mustChange
                                ? "Set new password"
                                : "Update password"}
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

PasswordChange.layout = {
    title: "Change password",
    description: "Choose a strong password you have not used before.",
};
