export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
          "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
        },
      });
    }

    if (url.pathname === "/api/health") {
      return Response.json({
        platform: "RIPPLE by DIMA",
        tagline: "LEARN. CONNECT. GROW.",
        status: "ok",
        stage: "Stage 1 Starter",
      });
    }

    return Response.json(
      { error: "Endpoint not implemented yet", path: url.pathname },
      { status: 501 }
    );
  },
};
