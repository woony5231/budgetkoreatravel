// Redirect duplicate hostnames to the canonical domain so the same
// content is not served (and indexed) from two addresses.
// Only the exact production pages.dev host and www are redirected;
// preview deployment subdomains (<hash>.budgetkoreatravel.pages.dev)
// stay reachable for deployment checks. Admin and API work on the
// .com domain, so redirecting them loses nothing.
// README.md stays in the GitHub repo but is not served publicly.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'budgetkoreatravel.pages.dev' ||
      url.hostname === 'www.budgetkoreatravel.com') {
    url.protocol = 'https:';
    url.hostname = 'budgetkoreatravel.com';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  if (url.pathname === '/README.md' || url.pathname === '/readme.md') {
    return new Response('Not found', { status: 404 });
  }
  if (url.pathname === '/favicon.ico') {
    url.pathname = '/assets/logo.svg';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
