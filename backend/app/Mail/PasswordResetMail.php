<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PasswordResetMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $token,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Reset your password',
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->body(),
        );
    }

    public function resetUrl(): string
    {
        $query = http_build_query([
            'email' => $this->user->email,
            'token' => $this->token,
        ]);

        if ($this->user->isSuperAdmin()) {
            return $this->origin(config('saas.admin_host')).'/admin/reset-password?'.$query;
        }

        $tenant = $this->user->tenant;
        $host = $tenant?->custom_domain ?: (($tenant?->subdomain ?: 'localhost').'.'.config('saas.base_domain'));

        return $this->origin($host).'/panel/reset-password?'.$query;
    }

    private function origin(string $host): string
    {
        $scheme = parse_url((string) config('app.url'), PHP_URL_SCHEME) ?: 'http';
        $port = config('saas.frontend_port');

        return $scheme.'://'.$host.($port ? ':'.$port : '');
    }

    private function body(): string
    {
        $url = e($this->resetUrl());
        $name = e($this->user->name);

        return <<<HTML
<p>Hello {$name},</p>
<p>We received a request to reset your password.</p>
<p><a href="{$url}">Reset password</a></p>
<p>If you did not request a password reset, you can ignore this email.</p>
HTML;
    }
}
