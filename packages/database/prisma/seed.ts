import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // 1. Clean existing records
  await prisma.auditLog.deleteMany({});
  await prisma.jobLog.deleteMany({});
  await prisma.jobExecution.deleteMany({});
  await prisma.job.deleteMany({});
  await prisma.cronSchedule.deleteMany({});
  await prisma.worker.deleteMany({});
  await prisma.retryPolicy.deleteMany({});
  await prisma.queue.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.membership.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.organization.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Cleared existing records.');

  // 2. Create Seed User
  const passwordHash = await bcrypt.hash('adminpassword123', 12);
  const user = await prisma.user.create({
    data: {
      email: 'admin@scheduler.io',
      passwordHash,
      firstName: 'Raghav',
      lastName: 'Baijal',
    },
  });
  console.log(`Created User: ${user.email}`);

  // 3. Create Seed Organization
  const org = await prisma.organization.create({
    data: {
      name: 'Stripe Systems Inc.',
      slug: 'stripe-systems',
    },
  });
  console.log(`Created Organization: ${org.name}`);

  // 4. Create Organization Membership
  await prisma.membership.create({
    data: {
      organizationId: org.id,
      userId: user.id,
      role: 'OWNER',
    },
  });

  // 5. Create Seed Project
  const project = await prisma.project.create({
    data: {
      organizationId: org.id,
      name: 'Billing Integration',
      slug: 'billing-integration',
    },
  });
  console.log(`Created Project: ${project.name}`);

  // 6. Create Seed Queues
  const queueData = [
    { name: 'email-delivery', concurrency: 5, maxAttempts: 3 },
    { name: 'stripe-billing-sync', concurrency: 15, maxAttempts: 5 },
    { name: 'video-processing', concurrency: 2, maxAttempts: 2 },
  ];

  for (const q of queueData) {
    const policy = await prisma.retryPolicy.create({
      data: {
        projectId: project.id,
        name: `${q.name}-policy`,
        maxAttempts: q.maxAttempts,
        backoffType: 'EXPONENTIAL',
        backoffDelayMs: 1000,
        maxBackoffDelayMs: 60000,
        backoffMultiplier: 2.0,
      },
    });

    const queue = await prisma.queue.create({
      data: {
        projectId: project.id,
        name: q.name,
        concurrencyLimit: q.concurrency,
        defaultRetryPolicyId: policy.id,
      },
    });

    console.log(`Created Queue: ${queue.name} (Concurrency: ${q.concurrency})`);
  }

  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Error during database seed execution:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
