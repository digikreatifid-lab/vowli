import "server-only";
import crypto from "node:crypto";

export interface R2PresignInput {
  key: string;
  contentType: string;
  byteSize: number;
  expiresInSeconds?: number;
}

export interface R2PresignResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  expiresIn: number;
  requiredHeaders: {
    "Content-Type": string;
  };
}

export interface R2Credentials {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL,
  );
}

export function getR2Credentials(): R2Credentials {
  const endpoint = (process.env.R2_ENDPOINT || "").replace(/\/+$/, "");
  const accessKeyId = process.env.R2_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "";
  const bucket = process.env.R2_BUCKET_NAME || "vowli-media";
  const publicBaseUrl = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/+$/, "");

  if (!endpoint || !accessKeyId || !secretAccessKey || !publicBaseUrl) {
    throw new Error("R2_NOT_CONFIGURED");
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey, publicBaseUrl };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function encodeRfc3986(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function encodeS3KeyPath(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeRfc3986(segment))
    .join("/");
}

function formatAmzTimestamps(now: Date): { amzDate: string; dateStamp: string } {
  const iso = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

function deriveSigningKey(secretAccessKey: string, dateStamp: string, region = "auto"): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

export function buildInvitationMediaKey(params: {
  invitationId: string;
  slot: string;
  extension: "webp" | "jpg" | "png" | "mp3" | "webm" | "m4a" | "ogg";
}): string {
  const id = crypto.randomUUID();
  return `invitations/${params.invitationId}/${params.slot}/${id}.${params.extension}`;
}

export function buildResellerLogoKey(params: {
  userId: string;
  extension: "webp" | "png" | "jpg";
}): string {
  const id = crypto.randomUUID();
  return `resellers/${params.userId}/logo/${id}.${params.extension}`;
}

/**
 * Menghasilkan URL Presigned PUT S3/Cloudflare R2 (AWS Signature V4)
 * dengan penandatanganan host & content-type.
 */
export function signR2PresignedPutUrlWithCreds(
  input: R2PresignInput,
  creds: R2Credentials,
  now = new Date(),
): R2PresignResult {
  const expiresIn = Math.min(Math.max(input.expiresInSeconds ?? 180, 30), 900);
  const endpointUrl = new URL(creds.endpoint);
  const host = endpointUrl.host;
  const region = "auto";
  const { amzDate, dateStamp } = formatAmzTimestamps(now);

  const canonicalUri = `/${encodeRfc3986(creds.bucket)}/${encodeS3KeyPath(input.key)}`;
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  // Ukuran file ikut ditandatangani: R2 menolak unggahan yang ukurannya berbeda dari yang
  // diminta, jadi batas 2 MB / 5 MB tidak bisa diakali. Bisa dimatikan dengan
  // R2_ENFORCE_UPLOAD_SIZE=false bila suatu saat unggahan gagal karena header ini.
  const enforceSize =
    process.env.R2_ENFORCE_UPLOAD_SIZE !== "false" &&
    Number.isInteger(input.byteSize) &&
    input.byteSize > 0;
  const signedHeaders = enforceSize ? "content-length;content-type;host" : "content-type;host";

  const queryEntries: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${creds.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresIn)],
    ["X-Amz-SignedHeaders", signedHeaders],
  ];

  queryEntries.sort(([a], [b]) => a.localeCompare(b));
  const canonicalQueryString = queryEntries
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const canonicalHeaders = enforceSize
    ? `content-length:${input.byteSize}\ncontent-type:${input.contentType.trim()}\nhost:${host}\n`
    : `content-type:${input.contentType.trim()}\nhost:${host}\n`;
  const payloadHash = "UNSIGNED-PAYLOAD";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    canonicalQueryString,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = deriveSigningKey(creds.secretAccessKey, dateStamp, region);
  const signature = crypto
    .createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  const uploadUrl = `${endpointUrl.origin}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;

  return {
    uploadUrl,
    publicUrl: `${creds.publicBaseUrl}/${input.key}`,
    key: input.key,
    expiresIn,
    requiredHeaders: {
      "Content-Type": input.contentType,
    },
  };
}

export async function createR2PresignedPutUrl(
  input: R2PresignInput,
): Promise<R2PresignResult> {
  const creds = getR2Credentials();
  return signR2PresignedPutUrlWithCreds(input, creds);
}

/**
 * Menandatangani request S3 REST (GET ListObjectsV2 / DELETE Object) dengan header Authorization AWS4-HMAC-SHA256.
 */
function buildSignedS3Request(params: {
  method: "GET" | "DELETE";
  canonicalUri: string;
  queryEntries: Array<[string, string]>;
  creds: R2Credentials;
  now?: Date;
}): { url: string; headers: Record<string, string> } {
  const endpointUrl = new URL(params.creds.endpoint);
  const host = endpointUrl.host;
  const region = "auto";
  const { amzDate, dateStamp } = formatAmzTimestamps(params.now ?? new Date());
  const emptyPayloadHash = sha256Hex("");

  const sortedQuery = [...params.queryEntries].sort(([a], [b]) => a.localeCompare(b));
  const canonicalQueryString = sortedQuery
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${emptyPayloadHash}\nx-amz-date:${amzDate}\n`;

  const canonicalRequest = [
    params.method,
    params.canonicalUri,
    canonicalQueryString,
    canonicalHeaders,
    signedHeaders,
    emptyPayloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = deriveSigningKey(params.creds.secretAccessKey, dateStamp, region);
  const signature = crypto
    .createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${params.creds.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const queryPart = canonicalQueryString ? `?${canonicalQueryString}` : "";

  return {
    url: `${endpointUrl.origin}${params.canonicalUri}${queryPart}`,
    headers: {
      "x-amz-date": amzDate,
      "x-amz-content-sha256": emptyPayloadHash,
      Authorization: authorization,
    },
  };
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Menghapus seluruh objek media pada prefix `invitations/<invitationId>/` di Cloudflare R2.
 * Dipakai oleh cron harian `/api/cron/cleanup-r2` setelah melewati grace period 45 hari.
 */
export async function purgeR2InvitationPrefix(invitationId: string): Promise<number> {
  if (!isR2Configured()) {
    return 0;
  }

  const creds = getR2Credentials();
  const prefix = `invitations/${invitationId}/`;
  const bucketUri = `/${encodeRfc3986(creds.bucket)}`;

  let deletedTotal = 0;
  let continuationToken: string | null = null;

  for (let page = 0; page < 10; page += 1) {
    const query: Array<[string, string]> = [
      ["list-type", "2"],
      ["max-keys", "200"],
      ["prefix", prefix],
    ];
    if (continuationToken) {
      query.push(["continuation-token", continuationToken]);
    }

    const listReq = buildSignedS3Request({
      method: "GET",
      canonicalUri: bucketUri,
      queryEntries: query,
      creds,
    });

    const listRes = await fetch(listReq.url, {
      method: "GET",
      headers: listReq.headers,
    });

    if (!listRes.ok) {
      throw new Error(`R2_LIST_FAILED:${listRes.status}`);
    }

    const xml = await listRes.text();
    const keys = Array.from(xml.matchAll(/<Key>([\s\S]*?)<\/Key>/g)).map((m) =>
      decodeXmlEntities(m[1] ?? ""),
    );

    // Hapus paralel dalam kelompok kecil (10 objek)
    for (let i = 0; i < keys.length; i += 10) {
      const batch = keys.slice(i, i + 10);
      await Promise.all(
        batch.map(async (key) => {
          if (!key.startsWith(prefix)) return;
          const delReq = buildSignedS3Request({
            method: "DELETE",
            canonicalUri: `${bucketUri}/${encodeS3KeyPath(key)}`,
            queryEntries: [],
            creds,
          });
          const delRes = await fetch(delReq.url, {
            method: "DELETE",
            headers: delReq.headers,
          });
          if (!delRes.ok && delRes.status !== 404) {
            throw new Error(`R2_DELETE_FAILED:${delRes.status}`);
          }
          deletedTotal += 1;
        }),
      );
    }

    const isTruncated = /<IsTruncated>true<\/IsTruncated>/i.test(xml);
    const nextTokenMatch = /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml);
    if (!isTruncated || !nextTokenMatch?.[1]) {
      break;
    }
    continuationToken = decodeXmlEntities(nextTokenMatch[1]);
  }

  return deletedTotal;
}

/**
 * Memastikan seluruh URL media pada content_json berasal dari prefix R2 undangan tersebut
 * ketika NEXT_PUBLIC_R2_PUBLIC_URL telah dikonfigurasi.
 */
export function isAllowedInvitationMediaUrl(
  mediaUrl: string | null | undefined,
  invitationId: string,
): boolean {
  if (!mediaUrl) return true;
  if (/^\/images\/(?:demo|landing)\/[a-z0-9-]+\.(?:webp|png|jpg)$/.test(mediaUrl)) {
    return true;
  }
  const publicBase = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/+$/, "");
  if (!publicBase) {
    return true;
  }
  const expectedPrefix = `${publicBase}/invitations/${invitationId}/`;
  return mediaUrl.startsWith(expectedPrefix);
}

/**
 * Mengunggah objek ke R2 dari server (dipakai Agent Karyawan, bukan browser).
 * Memakai presigned PUT yang sama dengan jalur unggah customer.
 */
export async function putR2Object(params: {
  key: string;
  contentType: string;
  body: Uint8Array;
}): Promise<string> {
  const signed = await createR2PresignedPutUrl({
    key: params.key,
    contentType: params.contentType,
    byteSize: params.body.byteLength,
  });
  const res = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": params.contentType },
    body: Buffer.from(params.body),
  });
  if (!res.ok) {
    throw new Error(`R2_PUT_FAILED:${res.status}`);
  }
  return signed.publicUrl;
}
