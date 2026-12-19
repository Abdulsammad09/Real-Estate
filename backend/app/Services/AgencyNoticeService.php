<?php

namespace App\Services;

use App\Models\NoticeLog;
use App\Models\Tenant;
use Illuminate\Support\Facades\Log;

class AgencyNoticeService
{
    public function __construct(
        private WhatsAppBusinessClient $whatsapp,
        private SmsGatewayClient $sms,
    ) {}

    public function lead(Tenant $tenant, string $buyerName, string $phone): void
    {
        $body = 'New lead from '.$buyerName.' ('.$phone.') for '.$tenant->name.'.';
        $this->send($tenant, 'lead', $body);
    }

    public function viewing(Tenant $tenant, string $buyerName, string $phone): void
    {
        $body = 'New viewing request from '.$buyerName.' ('.$phone.') for '.$tenant->name.'.';
        $this->send($tenant, 'viewing', $body);
    }

    private function send(Tenant $tenant, string $event, string $body): void
    {
        $settings = $tenant->settings ?? [];

        if (($settings['whatsapp_lead_notice'] ?? true) && $tenant->whatsapp) {
            $sent = $this->whatsapp->send($tenant->whatsapp, $body);
            $this->log($tenant, 'whatsapp', $event, $tenant->whatsapp, $body, $sent ? 'sent' : ($this->whatsapp->configured() ? 'failed' : 'pending_config'));
        }

        if (($settings['sms_alerts_enabled'] ?? true) && $tenant->phone) {
            $sent = $this->sms->send($tenant->phone, $body);
            $this->log($tenant, 'sms', $event, $tenant->phone, $body, $sent ? 'sent' : ($this->sms->configured() ? 'failed' : 'pending_config'));
        }
    }

    private function log(Tenant $tenant, string $channel, string $event, string $recipient, string $body, string $status): void
    {
        $notice = new NoticeLog([
            'channel' => $channel,
            'event' => $event,
            'recipient' => $recipient,
            'body' => $body,
            'status' => $status,
        ]);
        $notice->tenant_id = $tenant->id;
        $notice->save();

        Log::info('Agency '.$channel.' notice', [
            'tenant_id' => $tenant->id,
            'event' => $event,
            'recipient' => $recipient,
            'status' => $status,
            'body' => $body,
        ]);
    }
}
