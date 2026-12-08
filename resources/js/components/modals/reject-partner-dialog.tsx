// components/modals/reject-partner-dialog.tsx
import { useCallback, useEffect, useState } from "react";
import { router } from "@inertiajs/react";
import { ShieldOff } from "lucide-react";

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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import type { Partner } from "@/types";

const REASON_PRESETS = [
    "Incomplete registration details",
    "Invalid registration number",
    "Organization could not be verified",
    "Duplicate partner record",
] as const;

const MIN_REASON_LENGTH = 10;
const MAX_REASON_LENGTH = 1000;

interface RejectPartnerDialogProps {
    /** The partner being rejected. `null` closes the dialog. */
    partner: Partner | null;
    /** Called when the dialog should close (cancel or after submit). */
    onOpenChange: (open: boolean) => void;
    /** Optional callback after the request finishes (success or error). */
    onFinish?: () => void;
    /** Endpoint. Defaults to `/partners/{id}/verify`. */
    endpoint?: (partnerId: number) => string;
}

export function RejectPartnerDialog({
    partner,
    onOpenChange,
    onFinish,
    endpoint = (id) => `/partners/${id}/verify`,
}: RejectPartnerDialogProps) {
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [touched, setTouched] = useState(false);

    // Reset state whenever the target changes (or closes).
    useEffect(() => {
        if (!partner) {
            setReason("");
            setTouched(false);
            setSubmitting(false);
        }
    }, [partner]);

    const trimmed = reason.trim();
    const tooShort = trimmed.length < MIN_REASON_LENGTH;
    const invalid = touched && tooShort;

    const open = partner !== null;

    const handleOpenChange = useCallback(
        (next: boolean) => {
            if (submitting) return; // block dismiss while in flight
            if (!next) {
                setReason("");
                setTouched(false);
            }
            onOpenChange(next);
        },
        [submitting, onOpenChange],
    );

    const handleSubmit = useCallback(() => {
        if (!partner) return;

        setTouched(true);
        if (trimmed.length < MIN_REASON_LENGTH) return;
        if (trimmed.length > MAX_REASON_LENGTH) return;

        setSubmitting(true);
        router.post(
            endpoint(partner.id),
            { action: "reject", reason: trimmed },
            {
                preserveScroll: true,
                preserveState: true,
                onFinish: () => {
                    setSubmitting(false);
                    onFinish?.();
                },
                onSuccess: () => {
                    onOpenChange(false);
                },
            },
        );
    }, [partner, trimmed, endpoint, onFinish, onOpenChange]);

    const applyPreset = useCallback((preset: string) => {
        setReason((prev) => {
            if (!prev.trim()) return preset;
            return `${prev.trim()}\n${preset}`;
        });
        setTouched(true);
    }, []);

    return (
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                        <ShieldOff className="h-5 w-5 text-amber-600" />
                        Reject partner?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        This will mark{" "}
                        <span className="font-medium text-foreground">
                            {partner?.organization_name}
                        </span>{" "}
                        as rejected and remove any verification. The reason
                        below will be shared with the partner by email.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="space-y-2">
                    <Label htmlFor="reject-reason">
                        Reason for rejection{" "}
                        <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                        id="reject-reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        onBlur={() => setTouched(true)}
                        placeholder="Explain why this partner is being rejected…"
                        rows={4}
                        maxLength={MAX_REASON_LENGTH}
                        disabled={submitting}
                        aria-invalid={invalid}
                        aria-describedby="reject-reason-help"
                        className={cn(
                            invalid &&
                                "border-destructive focus-visible:ring-destructive",
                        )}
                    />

                    <div
                        id="reject-reason-help"
                        className="flex items-center justify-between text-xs"
                    >
                        <span
                            className={cn(
                                invalid
                                    ? "text-destructive"
                                    : "text-muted-foreground",
                            )}
                        >
                            {invalid
                                ? `Please provide at least ${MIN_REASON_LENGTH} characters.`
                                : `Minimum ${MIN_REASON_LENGTH} characters.`}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                            {trimmed.length}/{MAX_REASON_LENGTH}
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                        {REASON_PRESETS.map((preset) => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                disabled={submitting}
                                className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                            >
                                + {preset}
                            </button>
                        ))}
                    </div>
                </div>

                <AlertDialogFooter>
                    <AlertDialogCancel
                        disabled={submitting}
                        onClick={() => handleOpenChange(false)}
                    >
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        disabled={submitting || tooShort}
                        onClick={(e) => {
                            e.preventDefault();
                            handleSubmit();
                        }}
                        className="bg-amber-600 text-white hover:bg-amber-700"
                    >
                        {submitting ? "Rejecting…" : "Reject partner"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
