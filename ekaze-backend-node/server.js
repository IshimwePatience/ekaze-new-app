const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');
const { initSocket } = require('./services/socketService');
const redisClient = require('./config/redis');

const PORT = env.PORT || 5000;

// Create HTTP Server
const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

// Start Server
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ PostgreSQL database connected successfully via Sequelize.');

    // Auto-migrate & add missing columns for Worker table
    try {
      await sequelize.query(`
        ALTER TABLE "users" ALTER COLUMN "profile_photo" TYPE TEXT;
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "preferred_language" varchar(10);
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "ussd_pin" varchar(255);
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verified" boolean DEFAULT false;
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone_verified" boolean DEFAULT false;
        ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "must_change_password" boolean DEFAULT false;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "professions" text[] DEFAULT '{}';
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "experience_level" varchar(50);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "languages_spoken" text[] DEFAULT '{}';
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_type_preferences" text[] DEFAULT '{}';
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "preferred_districts" text[] DEFAULT '{}';
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "min_salary" numeric(15, 2);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "max_salary" numeric(15, 2);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "has_insurance" boolean DEFAULT false;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "insurance_type" varchar(100);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "insurance_provider" varchar(255);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "insurance_number" varchar(255);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "wallet_balance" numeric(15, 2) DEFAULT 0.00;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "savings_balance" numeric(15, 2) DEFAULT 0.00;
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "billing_plan" varchar(20);
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "trial_ends_at" TIMESTAMP WITH TIME ZONE;
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "subscription_amount" numeric(15, 2);
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "subscription_cycle" varchar(20);
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "subscription_period_days" integer;
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "subscription_paid_until" TIMESTAMP WITH TIME ZONE;


        CREATE TABLE IF NOT EXISTS "help_feedbacks" (
          "id" BIGSERIAL PRIMARY KEY,
          "ticket_number" VARCHAR(50) UNIQUE NOT NULL,
          "user_id" BIGINT,
          "name" VARCHAR(255),
          "email" VARCHAR(255),
          "phone" VARCHAR(50),
          "role" VARCHAR(50) DEFAULT 'guest',
          "type" VARCHAR(50) DEFAULT 'feedback',
          "category" VARCHAR(100) DEFAULT 'General Feedback',
          "subject" VARCHAR(255),
          "message" TEXT NOT NULL,
          "page_url" VARCHAR(500),
          "screenshot" TEXT,
          "browser_info" TEXT,
          "status" VARCHAR(50) DEFAULT 'pending',
          "admin_notes" TEXT,
          "resolved_at" TIMESTAMP WITH TIME ZONE,
          "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
          "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
      `);
      console.log('✓ Users, Worker, and HelpFeedbacks tables verified successfully.');
    } catch (colErr) {
      console.warn('⚠️ Column alteration notice:', colErr.message);
    }

    // Fleet categories (Heavy Truck / VIP Cars "Abasare"), run separately so a failure here
    // cannot roll back the column checks above.
    try {
      await sequelize.query(`
        -- every existing company/driver is Heavy Truck; VIP Cars (Abasare) is new
        ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "company_category" varchar(20) NOT NULL DEFAULT 'heavy_truck';
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "driver_category" varchar(20) NOT NULL DEFAULT 'heavy_truck';
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "driving_licence_number" varchar(100);
        UPDATE "workers"
          SET "driving_licence_number" = UPPER(TRIM("extended_profile"->>'driving_licence_number'))
          WHERE "driving_licence_number" IS NULL
            AND COALESCE(TRIM("extended_profile"->>'driving_licence_number'), '') <> '';
        UPDATE "workers" w
          SET "driver_category" = c."company_category"
          FROM "companies" c
          WHERE w."company_id" = c."id" AND w."driver_category" IS DISTINCT FROM c."company_category";
        CREATE INDEX IF NOT EXISTS "workers_driving_licence_number_idx" ON "workers" ("driving_licence_number");
        CREATE INDEX IF NOT EXISTS "workers_driver_category_idx" ON "workers" ("driver_category");
      `);
      console.log('✓ Fleet category columns verified (existing companies default to Heavy Truck).');
    } catch (fleetErr) {
      console.warn('⚠️ Fleet category migration notice:', fleetErr.message);
    }

    // Abasare work status (Police / Bar blocking, transfers) + police station admins
    try {
      await sequelize.query(`
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_blocked_at" timestamptz;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_blocked_until" timestamptz;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_block_reason" text;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_blocked_by_role" varchar(20);
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_blocked_by_user_id" bigint;
        ALTER TABLE "workers" ADD COLUMN IF NOT EXISTS "work_blocked_by_company_id" bigint;
        ALTER TABLE "police" ADD COLUMN IF NOT EXISTS "is_station_admin" boolean NOT NULL DEFAULT false;
        CREATE TABLE IF NOT EXISTS "driver_status_logs" (
          "id" bigserial PRIMARY KEY,
          "worker_id" bigint NOT NULL REFERENCES "workers"("id") ON DELETE CASCADE,
          "action" varchar(20) NOT NULL,
          "by_user_id" bigint REFERENCES "users"("id") ON DELETE SET NULL,
          "by_role" varchar(20),
          "reason" text,
          "blocked_until" timestamptz,
          "from_company_id" bigint REFERENCES "companies"("id") ON DELETE SET NULL,
          "to_company_id" bigint REFERENCES "companies"("id") ON DELETE SET NULL,
          "created_at" timestamptz NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS "driver_status_logs_worker_idx" ON "driver_status_logs" ("worker_id");
        CREATE INDEX IF NOT EXISTS "driver_status_logs_created_idx" ON "driver_status_logs" ("created_at");
        CREATE TABLE IF NOT EXISTS "abasare_trips" (
          "id" bigserial PRIMARY KEY,
          "worker_id" bigint NOT NULL REFERENCES "workers"("id") ON DELETE CASCADE,
          "company_id" bigint REFERENCES "companies"("id") ON DELETE SET NULL,
          "plate_number" varchar(20) NOT NULL,
          "plate_photo" varchar(500),
          "client_phone" varchar(20) NOT NULL,
          "client_otp" varchar(10) NOT NULL,
          "status" varchar(20) NOT NULL DEFAULT 'active',
          "started_at" timestamptz NOT NULL DEFAULT NOW(),
          "finished_at" timestamptz,
          "start_lat" numeric(10,7), "start_lng" numeric(10,7),
          "end_lat" numeric(10,7), "end_lng" numeric(10,7),
          "created_at" timestamptz NOT NULL DEFAULT NOW(),
          "updated_at" timestamptz NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS "abasare_trips_worker_idx" ON "abasare_trips" ("worker_id");
        CREATE INDEX IF NOT EXISTS "abasare_trips_started_idx" ON "abasare_trips" ("started_at");
        CREATE INDEX IF NOT EXISTS "abasare_trips_plate_idx" ON "abasare_trips" ("plate_number");
        CREATE UNIQUE INDEX IF NOT EXISTS "abasare_trips_one_active_idx" ON "abasare_trips" ("worker_id") WHERE "status" = 'active';
        CREATE TABLE IF NOT EXISTS "street_reports" (
          "id" bigserial PRIMARY KEY,
          "by_user_id" bigint REFERENCES "users"("id") ON DELETE SET NULL,
          "plate_number" varchar(20),
          "photo" varchar(500),
          "note" text,
          "location" varchar(255),
          "lat" numeric(10,7), "lng" numeric(10,7),
          "worker_id" bigint REFERENCES "workers"("id") ON DELETE SET NULL,
          "created_at" timestamptz NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS "street_reports_created_idx" ON "street_reports" ("created_at");
        CREATE INDEX IF NOT EXISTS "street_reports_plate_idx" ON "street_reports" ("plate_number");
      `);
      console.log('✓ Abasare work status columns verified.');
    } catch (abasareErr) {
      console.warn('⚠️ Abasare status migration notice:', abasareErr.message);
    }

    // Create any missing tables. Altering existing tables is OFF by default because
    // `alter` can drop or rewrite columns (data loss). New columns are added with the
    // ALTER TABLE ... ADD COLUMN IF NOT EXISTS statements above. Set DB_SYNC_ALTER=true
    // only for a one-off, after taking a backup.
    const syncAlter = process.env.DB_SYNC_ALTER === 'true';
    if (syncAlter) console.warn('⚠️ DB_SYNC_ALTER=true: Sequelize will alter existing tables.');
    await sequelize.sync({ alter: syncAlter }).catch((err) => {
      console.warn('⚠️ Sync alter warning (non-fatal):', err.message);
    });

    server.listen(PORT, () => {
      console.log(`===================================================`);
      console.log(`🚀 EKAZE Node.js Server running on port ${PORT}`);
      console.log(`🌐 API Endpoint: http://localhost:${PORT}/api/v1`);
      console.log(`🔒 Environment: ${env.NODE_ENV}`);
      console.log(`===================================================`);

      // Trigger automatic salary payment checks (5-day upcoming reminders, overdue worker/employer/agency/admin notifications)
      try {
        const { checkAndProcessSalaryNotifications } = require('./services/salaryPaymentNotificationService');
        setTimeout(() => {
          checkAndProcessSalaryNotifications().catch(err => console.error('Salary notification check error:', err.message));
        }, 3000);
        // Periodic check every 1 hour
        setInterval(() => {
          checkAndProcessSalaryNotifications().catch(err => console.error('Salary notification check error:', err.message));
        }, 60 * 60 * 1000);
      } catch (cronErr) {
        console.warn('Salary notification background scheduler warning:', cronErr.message);
      }

      // Background MTN MoMo reconciliation for pending transactions so payments never stay stuck pending
      try {
        const { reconcilePendingPayments } = require('./services/paymentService');
        setTimeout(() => {
          reconcilePendingPayments({ maxItems: 25 }).catch((err) =>
            console.warn('Initial MoMo reconciliation warning:', err.message)
          );
        }, 5000);
        setInterval(() => {
          reconcilePendingPayments({ maxItems: 25 }).catch((err) =>
            console.warn('Periodic MoMo reconciliation warning:', err.message)
          );
        }, 60 * 1000);
      } catch (momoCronErr) {
        console.warn('MoMo reconciliation scheduler warning:', momoCronErr.message);
      }
    });
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error.message);
    process.exit(1);
  }
};

startServer();

// Graceful Shutdown Handler
const gracefulShutdown = (signal) => {
  console.log(`\n⚠️ ${signal} received. Initiating graceful shutdown...`);

  server.close(async () => {
    console.log('✓ Closed HTTP server connections.');

    try {
      await sequelize.close();
      console.log('✓ Closed PostgreSQL database connection.');

      if (redisClient && redisClient.status === 'ready') {
        await redisClient.quit().catch(() => { });
        console.log('✓ Closed Redis connection.');
      }

      console.log('👋 Graceful shutdown complete. Exiting.');
      process.exit(0);
    } catch (err) {
      console.error('❌ Error during graceful shutdown:', err.message);
      process.exit(1);
    }
  });

  // Force close after 10s if hanging
  setTimeout(() => {
    console.error('⚠️ Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
