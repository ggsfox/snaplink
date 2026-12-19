export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // 1. ENDPOINT UPLOAD: POST /upload
    if (request.method === "POST" && url.pathname === "/upload") {
      try {
        const formData = await request.formData();
        const file = formData.get("file");
        const ttlRaw = formData.get("ttl") || "30d"; // default 30 hari

        if (!file || !(file instanceof File)) {
          return new Response(JSON.stringify({ error: "File tidak ditemukan" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        if (file.size > 10 * 1024 * 1024) {
          return new Response(JSON.stringify({ error: "Ukuran maksimal 10 MB" }), {
            status: 413,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Konversi pilihan durasi ke milidetik
        const ttlMap = {
          "1h": 1 * 60 * 60 * 1000,
          "1d": 1 * 24 * 60 * 60 * 1000,
          "7d": 7 * 24 * 60 * 60 * 1000,
          "15d": 15 * 24 * 60 * 60 * 1000,
          "30d": 30 * 24 * 60 * 60 * 1000,
        };
        const durationMs = ttlMap[ttlRaw] || ttlMap["30d"];
        const expiresAt = Date.now() + durationMs;

        const mimeMap = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
          "image/gif": "gif",
        };
        const ext = mimeMap[file.type] || "png";
        const fileName = `${crypto.randomUUID().slice(0, 8)}.${ext}`;

        // Simpan ke R2 beserta customMetadata expiresAt
        await env.BUCKET.put(fileName, file.stream(), {
          httpMetadata: { contentType: file.type },
          customMetadata: { expiresAt: String(expiresAt), ttl: ttlRaw },
        });

        const directUrl = `${url.origin}/${fileName}`;

        return new Response(
          JSON.stringify({
            success: true,
            url: directUrl,
            name: fileName,
            expiresAt,
            ttl: ttlRaw,
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // 2. ENDPOINT TAMPILKAN GAMBAR: GET /namafile.png
    if (request.method === "GET" && url.pathname.length > 1) {
      const key = url.pathname.slice(1);
      const object = await env.BUCKET.get(key);

      if (!object) {
        return new Response("Gambar tidak ditemukan atau sudah dihapus", { status: 404 });
      }

      // Cek apakah sudah kedaluwarsa saat diakses
      const expiresAt = Number(object.customMetadata?.expiresAt || 0);
      if (expiresAt > 0 && Date.now() > expiresAt) {
        await env.BUCKET.delete(key); // langsung hapus dari R2
        return new Response("Link gambar ini sudah kedaluwarsa dan dihapus.", { status: 410 });
      }

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);
      headers.set("Cache-Control", "public, max-age=3600");
      headers.set("Access-Control-Allow-Origin", "*");

      return new Response(object.body, { headers });
    }

    return new Response("SnapLink API aktif! Gunakan POST /upload", {
      headers: corsHeaders,
    });
  },

  // 3. CRON JOB: Sapu bersih otomatis gambar kedaluwarsa dari R2
  async scheduled(event, env, ctx) {
    let cursor;
    const now = Date.now();

    do {
      const list = await env.BUCKET.list({ cursor, limit: 1000, include: ["customMetadata"] });
      for (const obj of list.objects) {
        const expiresAt = Number(obj.customMetadata?.expiresAt || 0);
        if (expiresAt > 0 && now > expiresAt) {
          await env.BUCKET.delete(obj.key);
        }
      }
      cursor = list.truncated ? list.cursor : undefined;
    } while (cursor);
  },
};