<?php

namespace App\Mail;

use App\Models\Lead;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewLeadMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Lead $lead,
        public Tenant $tenant,
        public User $owner,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New inquiry for '.$this->tenant->name,
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->body(),
        );
    }

    private function body(): string
    {
        $owner = e($this->owner->name);
        $agency = e($this->tenant->name);
        $name = e($this->lead->name);
        $phone = e($this->lead->phone);
        $email = e($this->lead->email ?: 'Not provided');
        $message = e($this->lead->message ?: 'Not provided');
        $property = e($this->lead->property?->title ?: 'General inquiry');

        return <<<HTML
<p>Hello {$owner},</p>
<p>A new inquiry was submitted on {$agency}.</p>
<p>Name: {$name}<br>Phone: {$phone}<br>Email: {$email}<br>Property: {$property}<br>Message: {$message}</p>
HTML;
    }
}
