import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

function isServerFnRequest(request: Request): boolean {
  return request.headers.get("x-tsr-serverFn") === "true";
}

function serverFnErrorResponse(message: string, status = 500): Response {
  return Response.json({ success: false, error: message }, { status });
}

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);

    if (isServerFnRequest(request)) {
      return serverFnErrorResponse(
        "Sunucu hatası oluştu. Lütfen tekrar deneyin.",
      );
    }

    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware],
}));
