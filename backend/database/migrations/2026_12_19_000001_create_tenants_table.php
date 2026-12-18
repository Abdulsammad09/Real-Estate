<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenants', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug');
            $table->string('subdomain');
            $table->string('custom_domain')->nullable();
            $table->string('status', 32)->default('pending');
            $table->string('logo_path')->nullable();
            $table->string('primary_color', 16)->nullable();
            $table->string('secondary_color', 16)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('whatsapp', 32)->nullable();
            $table->string('email')->nullable();
            $table->string('address')->nullable();
            $table->json('settings')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('status');
        });

        // Unique among live rows only, so a soft-deleted subdomain can be reused.
        DB::statement('ALTER TABLE tenants ADD COLUMN slug_live VARCHAR(255) GENERATED ALWAYS AS (IF(deleted_at IS NULL, slug, NULL)) STORED');
        DB::statement('ALTER TABLE tenants ADD COLUMN subdomain_live VARCHAR(255) GENERATED ALWAYS AS (IF(deleted_at IS NULL, subdomain, NULL)) STORED');
        DB::statement('ALTER TABLE tenants ADD COLUMN custom_domain_live VARCHAR(255) GENERATED ALWAYS AS (IF(deleted_at IS NULL, custom_domain, NULL)) STORED');
        DB::statement('CREATE UNIQUE INDEX tenants_slug_live_unique ON tenants (slug_live)');
        DB::statement('CREATE UNIQUE INDEX tenants_subdomain_live_unique ON tenants (subdomain_live)');
        DB::statement('CREATE UNIQUE INDEX tenants_custom_domain_live_unique ON tenants (custom_domain_live)');
    }

    public function down(): void
    {
        Schema::dropIfExists('tenants');
    }
};
