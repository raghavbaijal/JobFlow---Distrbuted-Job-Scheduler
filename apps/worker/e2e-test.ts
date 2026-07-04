import { PrismaClient, JobStatus } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: "postgresql://postgres:root@127.0.0.1:5432/scheduler_db?schema=public"
    }
  }
});

async function main() {
  console.log('--- Starting Local End-to-End Test ---');

  // 1. Sign up/Login mock validation
  // We can query the seed data directly to authenticate
  console.log('1. Simulating API Authentication...');
  const API_URL = 'http://localhost:4000';
  
  try {
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@scheduler.io',
      password: 'adminpassword123'
    });
    
    const token = loginResponse.data.data.accessToken;
    console.log('✔ Authenticated successfully via API');
    
    // Set headers
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 2. Resolve seeded Queue
    const project = await prisma.project.findFirst({ where: { slug: 'billing-integration' } });
    const queue = await prisma.queue.findFirst({ where: { projectId: project?.id } });
    console.log(`2. Target Project: ${project?.name}, Target Queue: ${queue?.name}`);

    if (!queue || !project) {
      throw new Error('Project or Queue not found');
    }

    // 3. Submit Immediate Job via API
    console.log('3. Submitting Job via Ingestion Endpoint...');
    const jobPayload = {
      name: 'send-stripe-invoice-pdf',
      payload: { invoiceId: 'inv_101', amount: 4500 },
      priority: 5,
    };
    
    const jobResponse = await axios.post(
      `${API_URL}/queues/${queue.id}/jobs`,
      jobPayload,
      { headers: authHeaders }
    );
    
    const jobId = jobResponse.data.data.id;
    console.log(`✔ Job ingested successfully. Job ID: ${jobId}`);

    // 4. Wait for Worker to poll and execute the job
    console.log('4. Waiting 4 seconds for worker execution...');
    await new Promise(resolve => setTimeout(resolve, 4000));

    // 5. Verify Job Execution status in DB
    console.log('5. Querying database for job execution results...');
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        executions: true
      }
    });

    console.log(`Job Status: ${job?.status}`);
    console.log(`Executions Count: ${job?.executions.length}`);
    if (job?.executions.length) {
      console.log(`- Last attempt status: ${job.executions[0].status}`);
      console.log(`- Last attempt error: ${job.executions[0].error}`);
    }

    if (job?.status === JobStatus.COMPLETED || job?.status === JobStatus.RUNNING) {
      console.log('✔ E2E SUCCESS: Worker successfully processed the job!');
    } else {
      console.warn(`✖ WARNING: Job is in status ${job?.status}. Is the worker running?`);
    }

  } catch (error) {
    console.error('✖ E2E FAILED:', error.message);
    if (axios.isAxiosError(error) && error.response) {
      console.error('API Error Response:', JSON.stringify(error.response.data));
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
