<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->timestamp('featured_starts_at')->nullable()->after('is_featured');
            $table->timestamp('featured_ends_at')->nullable()->after('featured_starts_at');
            $table->unsignedBigInteger('down_payment')->nullable()->after('price_negotiable');
            $table->unsignedBigInteger('installment_amount')->nullable()->after('down_payment');
            $table->unsignedSmallInteger('installment_count')->nullable()->after('installment_amount');
            $table->unsignedBigInteger('commission_amount')->nullable()->after('installment_count');
            $table->string('commission_note', 255)->nullable()->after('commission_amount');
            $table->json('documents')->nullable()->after('commission_note');
        });

        Schema::create('property_price_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('price');
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('recorded_at');
            $table->timestamps();

            $table->index(['tenant_id', 'property_id']);
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 64);
            $table->string('subject_type', 64);
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->string('summary', 255);
            $table->timestamps();

            $table->index(['tenant_id', 'created_at']);
        });

        Schema::create('property_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('phone', 32)->nullable();
            $table->unsignedTinyInteger('rating');
            $table->text('body');
            $table->string('status', 16)->default('pending');
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
        });

        Schema::create('notice_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('channel', 16);
            $table->string('event', 64);
            $table->string('recipient', 64)->nullable();
            $table->string('body', 500);
            $table->string('status', 16)->default('logged');
            $table->timestamps();

            $table->index(['tenant_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notice_logs');
        Schema::dropIfExists('property_reviews');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('property_price_histories');

        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn([
                'featured_starts_at',
                'featured_ends_at',
                'down_payment',
                'installment_amount',
                'installment_count',
                'commission_amount',
                'commission_note',
                'documents',
            ]);
        });
    }
};
