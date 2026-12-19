<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_id')->constrained()->cascadeOnDelete();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->string('number', 32);
            $table->unsignedBigInteger('amount');
            $table->string('status', 16)->default('issued');
            $table->timestamp('issued_at');
            $table->timestamps();

            $table->unique(['tenant_id', 'number']);
            $table->unique('payment_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoices');
    }
};
