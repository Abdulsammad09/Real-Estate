<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('viewing_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->foreignId('agent_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name', 120);
            $table->string('phone', 20);
            $table->string('email')->nullable();
            $table->dateTime('preferred_at');
            $table->dateTime('scheduled_at')->nullable();
            $table->text('message')->nullable();
            $table->string('status', 32)->default('pending');
            $table->text('agency_note')->nullable();
            $table->string('ip', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'agent_id']);
            $table->index(['tenant_id', 'preferred_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('viewing_requests');
    }
};
