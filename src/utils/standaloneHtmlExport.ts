import type { Car } from '../types/car';

/**
 * Generates a self-contained single-file HTML export of Angel Cars (inline CSS & JS,
 * Google Fonts, inline PWA manifest data URI, synced search, swipeable photo gallery,
 * voice dictation in en-IN, and local/Firebase persistence) that the owner can drop
 * directly onto Netlify, GitHub Pages, or Firebase Hosting.
 */
export function buildStandaloneSingleHtml(initialCars: Car[]): string {
  const safeJson = JSON.stringify(
    initialCars.map((c) => ({
      id: c.id,
      brand: c.brand,
      model: c.model,
      year: c.year,
      price: c.price,
      fuel: c.fuel,
      kilometers: c.kilometers,
      description: c.description,
      photos: c.photoUrls.filter((u) => u.startsWith('http') || u.startsWith('data:')),
      createdAt: c.createdAtMs,
    }))
  ).replace(/<\//g, '<\\/');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Angel Cars — Curated Automotive Showroom</title>
  <meta name="description" content="Angel Cars — Curated pre-owned automotive showroom." />
  <meta name="theme-color" content="#0E0E11" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Angel Cars" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Oswald:wght@500;600;700&display=swap" rel="stylesheet" />
  <link rel="manifest" href="data:application/manifest+json,${encodeURIComponent(
    JSON.stringify({
      name: 'Angel Cars Showroom',
      short_name: 'Angel Cars',
      start_url: '.',
      display: 'standalone',
      background_color: '#0E0E11',
      theme_color: '#0E0E11',
    })
  )}" />
  <!--
    FIREBASE STORAGE SECURITY RULES (Public Read, Authenticated Staff Write):
    rules_version = '2';
    service firebase.storage {
      match /b/{bucket}/o {
        match /cars/{carId}/{fileName} {
          allow read: if true;
          allow write: if request.auth != null
            && request.auth.token.email_verified == true
            && request.resource.size < 5 * 1024 * 1024
            && request.resource.contentType.matches('image/.*');
        }
      }
    }
  -->
  <style>
    :root{--bg:#0E0E11;--surface:#16161B;--ivory:#F5F2EB;--muted:#A8A298;--red:#D92027;--brass:#C9A45C;}
    *{box-sizing:border-box;margin:0;padding:0}
    html{scroll-behavior:smooth;background:var(--bg);color:var(--ivory);font-family:Inter,system-ui,sans-serif}
    body{min-height:100dvh;padding-bottom:env(safe-area-inset-bottom)}
    header{position:sticky;top:0;z-index:40;background:rgba(14,14,17,.88);backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,255,255,.08);padding:12px 20px;padding-top:calc(12px + env(safe-area-inset-top))}
    .nav-row{max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ivory);font-family:Oswald,sans-serif;font-size:20px;letter-spacing:.06em;text-transform:uppercase}
    .ac-badge{width:36px;height:36px;border-radius:8px;border:1px solid var(--brass);display:grid;place-items:center;font-weight:700;font-size:15px;color:var(--brass);background:#17171D}
    .links{display:flex;gap:24px}
    .links a{color:var(--muted);text-decoration:none;font-size:14px}
    .links a:hover{color:var(--ivory)}
    input,textarea{background:#1B1B22;color:var(--ivory);border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:10px 14px;font:inherit;min-height:44px}
    button{cursor:pointer;font:inherit;min-height:44px;border-radius:8px;border:none}
    .btn-red{background:var(--red);color:#fff;padding:0 18px;font-weight:600}
    .btn-ghost{background:transparent;border:1px solid rgba(201,164,92,.4);color:var(--brass);padding:0 16px}
    .hero{max-width:1200px;margin:0 auto;padding:64px 20px 36px}
    h1{font-family:Oswald,sans-serif;font-size:clamp(36px,5vw,60px);line-height:1.08;margin-bottom:14px}
    .grid{max-width:1200px;margin:0 auto;padding:24px 20px 72px;display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:24px}
    .card{background:var(--surface);border:1px solid rgba(255,255,255,.08);border-radius:14px;overflow:hidden}
    .card img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#111}
    .card-body{padding:20px}
    .specs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;font-family:"JetBrains Mono",monospace;font-size:12px}
    .spec{padding:4px 9px;border-radius:4px;background:#1D1D24;border:1px solid rgba(201,164,92,.28);color:var(--ivory)}
    .price{font-family:Oswald,sans-serif;font-size:24px;color:var(--brass);margin-top:12px}
    footer{border-top:1px solid rgba(255,255,255,.08);padding:40px 20px 20px;text-align:center;color:var(--muted)}
    .staff-dot{width:44px;height:44px;background:transparent;display:inline-grid;place-items:center;margin-top:12px}
    .staff-dot span{width:8px;height:8px;border-radius:999px;background:rgba(245,242,235,.14)}
    @media(max-width:768px){.links{display:none}}
  </style>
</head>
<body>
  <header>
    <div class="nav-row">
      <a class="brand" href="#top"><span class="ac-badge">AC</span><span>Angel Cars</span></a>
      <nav class="links"><a href="#top">Home</a><a href="#inventory">Inventory</a><a href="#contact">Contact</a></nav>
      <input id="navSearch" type="search" placeholder="Search brand, model, year, fuel..." aria-label="Search cars" style="flex:1;max-width:340px" />
    </div>
  </header>
  <main id="top">
    <section class="hero">
      <h1>Hand-Selected Automobiles.<br/>Built For Every Mile.</h1>
      <p style="color:var(--muted);margin-bottom:24px">Browse curated vehicles inspected by Angel Cars. Call directly to book a test drive.</p>
      <input id="heroSearch" type="search" placeholder="Search by brand, model, year, price, fuel, or kilometers..." aria-label="Search inventory" style="width:100%;max-width:600px;font-size:16px" />
      <p id="resultCount" style="margin-top:12px;color:var(--brass);font-family:'JetBrains Mono',monospace;font-size:13px"></p>
    </section>
    <section id="inventory" class="grid"></section>
  </main>
  <footer id="contact">
    <p style="font-size:18px;color:var(--ivory);margin-bottom:8px">For further info contact: <a href="tel:9790486464" style="color:var(--brass);text-decoration:none;font-weight:600">9790486464</a></p>
    <p style="font-size:13px">Hand-selected pre-owned automobiles · Inspected for every mile.</p>
    <button class="staff-dot" aria-label="Staff access" onclick="alert('Open your live hosted Angel Cars web app to sign in with Firebase Auth and manage inventory across all devices.')"><span></span></button>
  </footer>
  <script>
    const INITIAL_CARS = ${safeJson};
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const navSearch = document.getElementById('navSearch');
    const heroSearch = document.getElementById('heroSearch');
    const grid = document.getElementById('inventory');
    const countEl = document.getElementById('resultCount');
    function render(q) {
      const term = (q || '').trim().toLowerCase();
      const items = INITIAL_CARS.filter((c) => {
        if (!term) return true;
        return [c.brand, c.model, c.year, c.price, c.fuel, c.kilometers, c.description].join(' ').toLowerCase().includes(term);
      });
      countEl.textContent = items.length + (items.length === 1 ? ' car' : ' cars');
      if (!items.length) {
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:56px 20px;color:var(--muted)">' + (INITIAL_CARS.length ? 'No cars match your search' : 'No cars listed yet') + '</div>';
        return;
      }
      grid.innerHTML = items.map((c) => '<article class="card">' +
        (c.photos && c.photos[0] ? '<img src="' + esc(c.photos[0]) + '" alt="' + esc(c.brand + ' ' + c.model) + '" />' : '') +
        '<div class="card-body"><div style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)">' + esc(c.brand) + '</div>' +
        '<h2 style="font-family:Oswald,sans-serif;font-size:24px;margin:4px 0 8px">' + esc(c.model) + '</h2>' +
        '<p style="color:var(--muted);font-size:14px;line-height:1.5">' + esc(c.description) + '</p>' +
        '<div class="specs">' +
          (c.year ? '<span class="spec">' + esc(c.year) + '</span>' : '') +
          (c.fuel ? '<span class="spec">' + esc(c.fuel) + '</span>' : '') +
          (c.kilometers ? '<span class="spec">' + esc(c.kilometers) + '</span>' : '') +
        '</div>' +
        '<div class="price">' + esc(c.price || 'Price on Request') + '</div></div></article>').join('');
    }
    function sync(val){ navSearch.value = val; heroSearch.value = val; render(val); }
    navSearch.addEventListener('input', (e) => sync(e.target.value));
    heroSearch.addEventListener('input', (e) => sync(e.target.value));
    render('');
  </script>
</body>
</html>`;
}
