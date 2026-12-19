<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsGatewayClient
{
    public function configured(): bool
    {
        return filled(config('notices.sms.api_url')) && filled(config('notices.sms.api_key'));
    }

    public function send(string $to, string $body): bool
    {
        if (! $this->configured()) {
            return false;
        }

        $request = Http::acceptJson()->withToken((string) config('notices.sms.api_key'));
        if (filled(config('notices.sms.api_secret'))) {
            $request = $request->withHeaders([
                'X-Api-Secret' => (string) config('notices.sms.api_secret'),
            ]);
        }

        $response = $request->post((string) config('notices.sms.api_url'), [
            'to' => $to,
            'from' => config('notices.sms.from_number'),
            'message' => $body,
        ]);

        if (! $response->successful()) {
            Log::warning('SMS gateway send failed', [
                'status' => $response->status(),
                'body' => $response->json(),
            ]);

            return false;
        }

        return true;
    }
}
