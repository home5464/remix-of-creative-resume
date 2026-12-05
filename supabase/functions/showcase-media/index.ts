import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "GET") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const storagePath = new URL(request.url).searchParams.get("path");
  if (!storagePath) {
    return new Response("Missing file path", { status: 400, headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  const { data: item, error: itemError } = await supabase
    .from("showcase_items")
    .select("id")
    .eq("storage_path", storagePath)
    .maybeSingle();

  if (itemError || !item) {
    return new Response("File not found", { status: 404, headers: corsHeaders });
  }

  const { data, error } = await supabase.storage
    .from("showcase")
    .createSignedUrl(storagePath, 60 * 60);

  if (error || !data?.signedUrl) {
    return new Response("File unavailable", { status: 404, headers: corsHeaders });
  }

  return Response.redirect(data.signedUrl, 302);
});
