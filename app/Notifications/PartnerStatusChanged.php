<?php

// app/Notifications/PartnerStatusChanged.php
namespace App\Notifications;

use App\Models\Partner;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PartnerStatusChanged extends Notification
{
    use Queueable;

    public function __construct(
        public Partner $partner,
        public string $status,       // registered | verified | rejected
        public ?string $reason = null,
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $subject = match ($this->status) {
            'registered' => 'Your partner registration was received',
            'verified' => 'Your partner account has been verified',
            'rejected' => 'Update on your partner registration',
            default => 'Partner account update',
        };

        $name = $this->partner->contact_person ?? $this->partner->organization_name;

        $mail = (new MailMessage)
            ->theme('kitui')
            ->subject($subject)
            ->greeting("Hello {$name},");

        if ($this->status === 'registered') {
            $mail->line("Thank you for registering **{$this->partner->organization_name}**.")
                ->line('Your application is now **pending verification**. We will notify you once it has been reviewed.');
        } elseif ($this->status === 'verified') {
            $mail->line("Good news — **{$this->partner->organization_name}** has been **verified and approved**.")
                ->line('You can now sign in and begin using the platform.')
                ->action('Go to portal', config('app.url') . '/login');
        } elseif ($this->status === 'rejected') {
            $mail->line("We're sorry, but the registration for **{$this->partner->organization_name}** was **not approved**.");
            if ($this->reason) {
                $mail->line("**Reason:** {$this->reason}");
            }
            $mail->line('You may update your details and re-submit if you believe this was in error.');
        }

        return $mail->salutation('Regards,  ' . "\n" . config('app.name'));
    }
}