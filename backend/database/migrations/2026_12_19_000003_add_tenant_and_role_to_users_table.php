<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('tenant_id')->nullable()->after('id')->constrained()->nullOnDelete();
            $table->string('role', 32)->default('agent')->after('password');
            $table->string('phone', 32)->nullable()->after('role');
            $table->string('status', 32)->default('active')->after('phone');
            $table->timestamp('last_login_at')->nullable()->after('status');

            $table->index(['tenant_id', 'role']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('tenant_id');
            $table->dropColumn(['role', 'phone', 'status', 'last_login_at']);
        });
    }
};
