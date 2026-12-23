// Redirect the default Pages hostname to the canonical domain so the
// same content is not served (and indexed) from two addresses.
// Only the exact production pages.dev host is redirected; preview
// deployment subdomains (<hash>.budgetkoreatravel.pages.dev) stay
// reachable for deployment checks. Admin and API work on the .com
// domain, so redirecting them loses nothing.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'budgetkoreatravel.pages.dev') {
    url.protocol = 'https:';
    url.hostname = 'budgetkoreatravel.com';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
