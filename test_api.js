/**
 * Comprehensive API Test Script
 * Tests all endpoints of the Content Broadcasting System
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3000';
let principalToken = '';
let teacherToken = '';
let contentId = '';
const teacherId = '00000000-0000-0000-0000-000000000002';

function request(method, urlPath, body = null, token = null, isMultipart = false) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE);
    const headers = {};
    let data = null;
    let boundary = null;

    if (token) headers['Authorization'] = `Bearer ${token}`;

    if (isMultipart) {
      boundary = '----FormBoundary' + Date.now();
      headers['Content-Type'] = `multipart/form-data; boundary=${boundary}`;
      const parts = [];
      for (const [key, val] of Object.entries(body.fields || {})) {
        parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}`);
      }
      if (body.file) {
        const fileData = fs.readFileSync(body.file.path);
        parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${body.file.field}"; filename="${body.file.name}"\r\nContent-Type: ${body.file.type}\r\n\r\n`);
        const textPart = Buffer.from(parts.join('\r\n') + '\r\n');
        const endPart = Buffer.from(`\r\n--${boundary}--\r\n`);
        data = Buffer.concat([textPart, fileData, endPart]);
      } else {
        data = Buffer.from(parts.join('\r\n') + `\r\n--${boundary}--\r\n`);
      }
      headers['Content-Length'] = data.length;
    } else if (body) {
      data = Buffer.from(JSON.stringify(body));
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = data.length;
    }

    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers };
    const req = http.request(opts, (res) => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString();
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function test(name, fn) {
  try {
    const result = await fn();
    if (result.pass) console.log(`✅ ${name}`);
    else console.log(`❌ ${name} — ${result.reason}`);
    if (result.data) console.log(`   Response: ${JSON.stringify(result.data).substring(0, 200)}`);
  } catch (e) {
    console.log(`❌ ${name} — EXCEPTION: ${e.message}`);
  }
}

async function run() {
  console.log('\n========================================');
  console.log(' CONTENT BROADCASTING SYSTEM — API TESTS');
  console.log('========================================\n');

  // Create minimal JPEG for upload tests
  const jpegPath = path.join(__dirname, 'test_upload.jpg');
  const jpegHeader = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00]);
  const jpegBody = Buffer.alloc(200, 0x00);
  const jpegEnd = Buffer.from([0xFF, 0xD9]);
  fs.writeFileSync(jpegPath, Buffer.concat([jpegHeader, jpegBody, jpegEnd]));

  // ─── AUTH TESTS ───
  await test('POST /api/auth/login (principal)', async () => {
    const r = await request('POST', '/api/auth/login', { email: 'principal@school.com', password: 'password123' });
    principalToken = r.body?.data?.token || '';
    return { pass: r.status === 200 && r.body.success && principalToken, data: { status: r.status } };
  });

  await test('POST /api/auth/login (teacher1)', async () => {
    const r = await request('POST', '/api/auth/login', { email: 'teacher1@school.com', password: 'password123' });
    teacherToken = r.body?.data?.token || '';
    return { pass: r.status === 200 && r.body.success && teacherToken, data: { status: r.status } };
  });

  await test('POST /api/auth/login (bad password)', async () => {
    const r = await request('POST', '/api/auth/login', { email: 'teacher1@school.com', password: 'wrongpw' });
    return { pass: r.status === 401 && !r.body.success, data: r.body };
  });

  await test('GET /api/auth/me (teacher)', async () => {
    const r = await request('GET', '/api/auth/me', null, teacherToken);
    return { pass: r.status === 200 && r.body.data?.role === 'teacher', data: r.body.data };
  });

  await test('GET /api/auth/me (no token)', async () => {
    const r = await request('GET', '/api/auth/me');
    return { pass: r.status === 401, data: r.body };
  });

  // ─── CONTENT UPLOAD TESTS ───
  await test('POST /api/content/upload (teacher, valid)', async () => {
    const r = await request('POST', '/api/content/upload', {
      fields: { title: 'Maths Chapter 1', subject: 'maths', description: 'Test maths content', start_time: '2026-04-27T00:00:00Z', end_time: '2026-04-28T23:59:59Z', rotation_duration: '5' },
      file: { field: 'file', path: jpegPath, name: 'test.jpg', type: 'image/jpeg' }
    }, teacherToken, true);
    contentId = r.body?.data?.id || '';
    return { pass: r.status === 201 && r.body.success && contentId, reason: JSON.stringify(r.body).substring(0, 300), data: { id: contentId, status: r.status } };
  });

  // Upload 2nd content for rotation test
  await test('POST /api/content/upload (teacher, 2nd content)', async () => {
    const r = await request('POST', '/api/content/upload', {
      fields: { title: 'Maths Chapter 2', subject: 'maths', description: 'Second maths content', start_time: '2026-04-27T00:00:00Z', end_time: '2026-04-28T23:59:59Z', rotation_duration: '10' },
      file: { field: 'file', path: jpegPath, name: 'test2.jpg', type: 'image/jpeg' }
    }, teacherToken, true);
    return { pass: r.status === 201 && r.body.success, data: { id: r.body?.data?.id, status: r.status } };
  });

  await test('POST /api/content/upload (no file)', async () => {
    const r = await request('POST', '/api/content/upload', {
      fields: { title: 'No File', subject: 'science' }
    }, teacherToken, true);
    return { pass: r.status === 400, data: r.body };
  });

  await test('POST /api/content/upload (principal denied)', async () => {
    const r = await request('POST', '/api/content/upload', {
      fields: { title: 'Test', subject: 'test' },
      file: { field: 'file', path: jpegPath, name: 'test.jpg', type: 'image/jpeg' }
    }, principalToken, true);
    return { pass: r.status === 403, data: r.body };
  });

  // ─── CONTENT RETRIEVAL ───
  await test('GET /api/content/my (teacher)', async () => {
    const r = await request('GET', '/api/content/my', null, teacherToken);
    return { pass: r.status === 200 && Array.isArray(r.body.data), data: { count: r.body.data?.length } };
  });

  await test('GET /api/content/:id (teacher, own)', async () => {
    if (!contentId) return { pass: false, reason: 'No contentId' };
    const r = await request('GET', `/api/content/${contentId}`, null, teacherToken);
    return { pass: r.status === 200 && r.body.data?.id === contentId, data: r.body.data };
  });

  // ─── APPROVAL TESTS ───
  await test('GET /api/approval/pending (principal)', async () => {
    const r = await request('GET', '/api/approval/pending', null, principalToken);
    return { pass: r.status === 200 && r.body.success, data: { count: r.body.data?.content?.length } };
  });

  await test('GET /api/approval/all (principal)', async () => {
    const r = await request('GET', '/api/approval/all', null, principalToken);
    return { pass: r.status === 200 && r.body.success, data: { count: r.body.data?.content?.length } };
  });

  await test('GET /api/approval/pending (teacher denied)', async () => {
    const r = await request('GET', '/api/approval/pending', null, teacherToken);
    return { pass: r.status === 403, data: r.body };
  });

  await test('PUT /api/approval/:id/approve (principal)', async () => {
    if (!contentId) return { pass: false, reason: 'No contentId' };
    const r = await request('PUT', `/api/approval/${contentId}/approve`, null, principalToken);
    return { pass: r.status === 200 && r.body.data?.status === 'approved', data: { status: r.body.data?.status } };
  });

  await test('PUT /api/approval/:id/approve (already approved)', async () => {
    if (!contentId) return { pass: false, reason: 'No contentId' };
    const r = await request('PUT', `/api/approval/${contentId}/approve`, null, principalToken);
    return { pass: r.status === 409, data: r.body };
  });

  // Approve 2nd content too (get its ID first)
  let content2Id = '';
  {
    const r = await request('GET', '/api/approval/pending', null, principalToken);
    const pending = r.body?.data?.content || [];
    if (pending.length > 0) content2Id = pending[0].id;
  }
  if (content2Id) {
    await test('PUT /api/approval/:id/approve (2nd content)', async () => {
      const r = await request('PUT', `/api/approval/${content2Id}/approve`, null, principalToken);
      return { pass: r.status === 200 && r.body.data?.status === 'approved', data: { status: r.body.data?.status } };
    });
  }

  // ─── REJECT TEST ───
  // Upload a 3rd content to reject
  let content3Id = '';
  {
    const r = await request('POST', '/api/content/upload', {
      fields: { title: 'To Reject', subject: 'science', start_time: '2026-04-27T00:00:00Z', end_time: '2026-04-28T23:59:59Z' },
      file: { field: 'file', path: jpegPath, name: 'test3.jpg', type: 'image/jpeg' }
    }, teacherToken, true);
    content3Id = r.body?.data?.id || '';
  }

  await test('PUT /api/approval/:id/reject (no reason)', async () => {
    if (!content3Id) return { pass: false, reason: 'No content3Id' };
    const r = await request('PUT', `/api/approval/${content3Id}/reject`, {}, principalToken);
    return { pass: r.status === 400, data: r.body };
  });

  await test('PUT /api/approval/:id/reject (with reason)', async () => {
    if (!content3Id) return { pass: false, reason: 'No content3Id' };
    const r = await request('PUT', `/api/approval/${content3Id}/reject`, { reason: 'Content quality is insufficient' }, principalToken);
    return { pass: r.status === 200 && r.body.data?.status === 'rejected', data: { status: r.body.data?.status, reason: r.body.data?.rejection_reason } };
  });

  await test('PUT /api/approval/:id/reject (already rejected)', async () => {
    if (!content3Id) return { pass: false, reason: 'No content3Id' };
    const r = await request('PUT', `/api/approval/${content3Id}/reject`, { reason: 'Again' }, principalToken);
    return { pass: r.status === 409, data: r.body };
  });

  // ─── BROADCAST / LIVE CONTENT ───
  await test('GET /content/live/:teacherId (public, should have content)', async () => {
    const r = await request('GET', `/content/live/${teacherId}`);
    return { pass: r.status === 200 && r.body.success, data: { teacher: r.body.teacher, activeCount: r.body.activeContent?.length } };
  });

  await test('GET /content/live/:teacherId?subject=maths', async () => {
    const r = await request('GET', `/content/live/${teacherId}?subject=maths`);
    return { pass: r.status === 200 && r.body.success, data: { activeCount: r.body.activeContent?.length, subject: r.body.activeContent?.[0]?.subject } };
  });

  await test('GET /content/live/:teacherId?subject=nonexistent', async () => {
    const r = await request('GET', `/content/live/${teacherId}?subject=nonexistent`);
    return { pass: r.status === 200 && r.body.activeContent?.length === 0, data: r.body };
  });

  await test('GET /content/live/invalid-uuid (bad teacher)', async () => {
    const r = await request('GET', '/content/live/00000000-0000-0000-0000-999999999999');
    return { pass: r.status === 200 && r.body.activeContent?.length === 0, data: r.body };
  });

  // ─── DELETE CONTENT ───
  let deleteContentId = '';
  {
    const r = await request('POST', '/api/content/upload', {
      fields: { title: 'To Delete', subject: 'art' },
      file: { field: 'file', path: jpegPath, name: 'del.jpg', type: 'image/jpeg' }
    }, teacherToken, true);
    deleteContentId = r.body?.data?.id || '';
  }

  await test('DELETE /api/content/:id (teacher, pending)', async () => {
    if (!deleteContentId) return { pass: false, reason: 'No deleteContentId' };
    const r = await request('DELETE', `/api/content/${deleteContentId}`, null, teacherToken);
    return { pass: r.status === 200 && r.body.success, data: r.body };
  });

  await test('DELETE /api/content/:id (approved, should fail)', async () => {
    if (!contentId) return { pass: false, reason: 'No contentId' };
    const r = await request('DELETE', `/api/content/${contentId}`, null, teacherToken);
    return { pass: r.status === 409, data: r.body };
  });

  // ─── ANALYTICS ───
  await test('GET /api/analytics/subjects (principal)', async () => {
    const r = await request('GET', '/api/analytics/subjects', null, principalToken);
    return { pass: r.status === 200 && Array.isArray(r.body.data), data: r.body.data };
  });

  await test('GET /api/analytics/subjects (teacher denied)', async () => {
    const r = await request('GET', '/api/analytics/subjects', null, teacherToken);
    return { pass: r.status === 403, data: r.body };
  });

  // ─── ALL CONTENT (principal) ───
  await test('GET /api/content (principal, paginated)', async () => {
    const r = await request('GET', '/api/content?page=1&limit=10', null, principalToken);
    return { pass: r.status === 200 && r.body.data?.pagination, data: r.body.data?.pagination };
  });

  // ─── STATIC FILE SERVING ───
  await test('GET /uploads/<file> (static serving)', async () => {
    // Get a file_path from existing content
    const cr = await request('GET', `/api/content/${contentId}`, null, teacherToken);
    const fileUrl = cr.body?.data?.file_url;
    if (!fileUrl) return { pass: false, reason: 'No file_url found' };
    const urlPath = new URL(fileUrl).pathname;
    const r = await request('GET', urlPath);
    return { pass: r.status === 200, data: { path: urlPath, status: r.status } };
  });

  // ─── 404 ROUTE ───
  await test('GET /nonexistent (404)', async () => {
    const r = await request('GET', '/nonexistent');
    return { pass: r.status === 404, data: r.body };
  });

  // Cleanup
  try { fs.unlinkSync(jpegPath); } catch {}

  console.log('\n========================================');
  console.log(' TESTS COMPLETE');
  console.log('========================================\n');
}

run().catch(console.error);
