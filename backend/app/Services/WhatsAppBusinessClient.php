<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WhatsAppBusinessClient
{
    public function configured(): bool
    {
        return filled(config('notices.whatsapp.token')) && filled(config('notices.whatsapp.phone_number_id'));
    }

    public function send(string $to, string $body): bool
    {
        if (! $this->configured()) {
            return false;
        }

        $version = config('notices.whatsapp.api_version', 'v21.0');
        $phoneNumberId = config('notices.whatsapp.phone_number_id');
        $template = config('notices.whatsapp.template_name');

        $payload = $template
            ? [
                'messaging_product' => 'whatsapp',
                'to' => $this->digits($to),
                'type' => 'template',
                'template' => [
                    'name' => $template,
                    'language' => ['code' => config('notices.whatsapp.template_language', 'en')],
                    'components' => [[
                        'type' => 'body',
                        'parameters' => [['type' => 'text', 'text' => $body]],
                    ]],
                ],
            ]
            : [
                'messaging_product' => 'whatsapp',
                'to' => $this->digits($to),
                'type' => 'text',
                'text' => ['body' => $body],
            ];

        $response = Http::withToken((string) config('notices.whatsapp.token'))
            ->acceptJson()
            ->post("https://graph.facebook.com/{$version}/{$phoneNumberId}/messages", $payload);

        if (! $response->successful()) {
            Log::warning('WhatsApp Business API send failed', [
                'status' => $response->status(),
                'body' => $response->json(),
            ]);

            return false;
        }

        return true;
    }

    private function digits(string $phone): string
    {
        return preg_replace('/\D+/', '', $phone) ?? $phone;
    }
}
