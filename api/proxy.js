// api/proxy.js — Vercel Serverless Function v3
// Fix: Google Apps Script redirige (302) antes de devolver JSON.
// node-fetch sigue redirecciones pero pierde el body en algunos casos.
// Solución: seguir manualmente hasta obtener respuesta con body JSON.

const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwOpkPmZ9WM6hIRoBl5ZHRya3_Wlth_fMwN5K0sBc6b7z-SnLx7G_I9DBFj1NtfOUrH/exec';

async function fetchWithRedirect(url, options = {}, maxRedirects = 5) {
  let currentUrl = url;
  for (let i = 0; i < maxRedirects; i++) {
    const res = await fetch(currentUrl, { ...options, redirect: 'manual' });
    // Si es redirección, seguirla manualmente
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) break;
      currentUrl = location;
      // En redirecciones GET, limpiar body y cambiar método
      options = { ...options, method: 'GET', body: undefined, headers: { 'Content-Type': 'application/json' } };
      continue;
    }
    return res;
  }
  throw new Error('Demasiadas redirecciones');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  try {
    // Solo para saber si hay conexión: los datos se piden por POST con la sesión.
    if (req.method === 'GET') return res.status(200).json({ ok: true });

    if (req.method === 'POST') {
      const body = JSON.stringify(req.body);
      const response = await fetchWithRedirect(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });

      const text = await response.text();
      try {
        return res.status(200).json(JSON.parse(text));
      } catch {
        return res.status(200).json({ ok: false, error: 'El Apps Script no respondió bien. Reintentá.' });
      }
    }

    return res.status(405).json({ ok: false, error: 'Método no permitido' });

  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
