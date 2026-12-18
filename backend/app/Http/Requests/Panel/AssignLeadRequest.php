<?php

namespace App\Http\Requests\Panel;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class AssignLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isActive() === true && $this->user()?->isAgencyOwner() === true;
    }

    public function rules(): array
    {
        return [
            'agent_id' => ['required', 'integer', 'exists:users,id'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! $this->filled('agent_id')) {
                return;
            }

            $assignee = User::query()->find($this->integer('agent_id'));
            $user = $this->user();

            if (! $assignee || (int) $assignee->tenant_id !== (int) $user?->tenant_id) {
                $validator->errors()->add('agent_id', 'The selected agent does not belong to this agency.');

                return;
            }

            if (! in_array($assignee->role, [User::ROLE_AGENCY_OWNER, User::ROLE_AGENT], true)) {
                $validator->errors()->add('agent_id', 'Leads can only be assigned to an agency owner or agent.');
            }

            if ($assignee->status !== User::STATUS_ACTIVE) {
                $validator->errors()->add('agent_id', 'The selected agent is not active.');
            }
        });
    }
}
