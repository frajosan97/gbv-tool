<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;

class VerifyEmailNotification extends VerifyEmail
{
    /**
     * Build the mail representation of the notification.
     */
    public function toMail($notifiable): MailMessage
    {
        $verificationUrl = $this->verificationUrl($notifiable);

        return (new MailMessage)
            ->theme('kitui')  // ← custom theme, created in step 4
            ->subject('Verify your email — Kitui County GBV Information System')
            ->greeting("Hello {$notifiable->name},")
            ->line('An account has been created for you on the Kitui County GBV Information System.')
            ->line('Please confirm your email address so we can activate your access.')
            ->action('Verify Email Address', $verificationUrl)
            ->line('This verification link will expire in 60 minutes.')
            ->line('If you were not expecting this invitation, you can safely ignore this email.')
            ->salutation('Regards,  
Kitui County GBV Information System');
    }

    /**
     * Re-implemented so the signed URL uses the same expiry the
     * copy above promises (config('auth.verification.expire')).
     */
    protected function verificationUrl($notifiable): string
    {
        return URL::temporarySignedRoute(
            'verification.verify',
            Carbon::now()->addMinutes(Config::get('auth.verification.expire', 60)),
            [
                'id' => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
            ],
        );
    }
}