/**
 * forese.co.in/Coderforum was the old site's page for the Coders' Forum, and
 * Google still lists it. The forum now lives at codersforum.forese.co.in, and
 * the club does not want the old name shown. "410 Gone" tells Google the page
 * was removed on purpose, so it drops the result. Visitors see the site's
 * usual "This page doesn't exist" screen.
 */
export async function onRequest(context) {
  const page = await context.next();
  return new Response(page.body, { status: 410, headers: page.headers });
}
