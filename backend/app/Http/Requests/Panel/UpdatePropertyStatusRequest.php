<?php

namespace App\Http\Requests\Panel;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePropertyStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(['draft', 'published', 'sold', 'rented', 'archived'])],
            'commission_amount' => ['nullable', 'integer', 'min:0'],
            'commission_note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
